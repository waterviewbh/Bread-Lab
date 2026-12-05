import AsyncStorage from "@react-native-async-storage/async-storage";
import { AppState } from "react-native";
import { extractRecipeFromText, ExtractionResult } from "@/lib/recipeExtractor";
import { fetchAndExtractRecipeFromUrl } from "@/lib/webAcquisition";
import { peekStagedShares, acknowledgeStagedShares } from "@/lib/stagedShareBridge";
import {
  recordShareDiagnosticLog,
  flushNativeDiagnosticLogs,
} from "@/lib/shareDiagnostics";
import { generateUuid } from "@/lib/recipeImport";
import { storageMutex, AsyncMutex, StaleWorkspaceError, WorkspaceIdentityError } from "@/lib/storageUtils";
import {
  getWorkspaceIdentity,
  assertWorkspaceOperationCurrent,
  type WorkspaceOperationContext,
} from "@/lib/recipeStorage";
import { isNlaOwner } from "@/lib/nlaBoundary";

export const LEGACY_GLOBAL_CANDIDATES_KEY = "bread_lab_candidates_v1";
export const ANONYMOUS_CANDIDATES_KEY = "bread_lab_candidates_v1_anonymous";

export interface CandidateRecord {
  id: string;
  sharedAt: string; // ISO 8601 string
  extractionResult: ExtractionResult;
  acquisitionSource?: 'share' | 'paste';
}

export const ingestionMutex = new AsyncMutex();

/**
 * Candidate storage failed (stored data unreadable, a verification mismatch, ...). Distinct from
 * WorkspaceIdentityError (identity uncertain) and StaleWorkspaceError (workspace changed) so the three are never
 * conflated, and never reported as "no Candidates".
 */
export class CandidateStorageError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CandidateStorageError";
  }
}

/** The destination of an explicit legacy adoption did not read back exactly as written; the legacy source was kept. */
export class LegacyCandidateVerificationError extends CandidateStorageError {
  constructor(message: string) {
    super(message);
    this.name = "LegacyCandidateVerificationError";
  }
}

/** A native staging read failed before any staged item was processed. */
export class StagedShareInspectionError extends CandidateStorageError {
  constructor(public readonly cause: unknown) {
    super('Native staged-share inspection failed; staged shares remain pending.');
    this.name = 'StagedShareInspectionError';
  }
}

/** Native acknowledgement failed after a Candidate was verified in storage. Staging remains retryable. */
export class StagedShareAcknowledgementError extends Error {
  constructor(public readonly cause: unknown) {
    super(`Native staged-share acknowledgement failed; the saved Candidate remains available for retry. ${cause instanceof Error ? cause.message : String(cause)}`);
    this.name = "StagedShareAcknowledgementError";
  }
}

export class StagedShareExtractionError extends CandidateStorageError {
  public readonly consumedCount: number;
  public readonly savedCount: number;
  public readonly unsavedCount: number;
  public readonly failedItemId?: string;
  public readonly failedItemIndex?: number;
  public readonly cause?: any;

  constructor(
    message: string,
    consumedCount: number,
    savedCount: number,
    unsavedCount: number,
    failedItemId?: string,
    failedItemIndex?: number,
    cause?: any
  ) {
    super(message);
    this.name = "StagedShareExtractionError";
    this.consumedCount = consumedCount;
    this.savedCount = savedCount;
    this.unsavedCount = unsavedCount;
    this.failedItemId = failedItemId;
    this.failedItemIndex = failedItemIndex;
    this.cause = cause;
  }
}

/**
 * The Candidate namespace of a workspace owner. The owner comes from a captured, validated WorkspaceOperationContext
 * (auth.ts stays authoritative); "anonymous" is the NLA owner (both credentials absent), never a fallback.
 */
export function candidatesKeyForOwner(owner: string): string {
  return isNlaOwner(owner) ? ANONYMOUS_CANDIDATES_KEY : `bread_lab_candidates_v1_${owner}`;
}

/**
 * Resolves the AsyncStorage key for the current workspace's Candidates (a convenience for callers that only need the
 * key; Candidate operations themselves capture a context and derive the key from it). An uncertain identity rejects.
 */
export async function getCandidatesKey(): Promise<string> {
  const { owner } = await getWorkspaceIdentity();
  return candidatesKeyForOwner(owner);
}

/** Every operation captures ONE workspace context up front (or is handed one) and keeps it for its whole lifecycle. */
const capture = (context?: WorkspaceOperationContext): Promise<WorkspaceOperationContext> =>
  context ? Promise.resolve(context) : getWorkspaceIdentity();

/**
 * The single serialized, ownership-checked storage boundary. Takes the existing storageMutex, verifies the captured
 * context (generation AND owner) while holding it, then runs the read/write against the key derived from that
 * context. A stale context rejects; it is never retried against another workspace. The mutex is never held across
 * extraction or network work: callers do that before calling this.
 */
async function withWorkspaceLock<T>(
  context: WorkspaceOperationContext,
  fn: (key: string) => Promise<T>
): Promise<T> {
  return storageMutex.run(async () => {
    await assertWorkspaceOperationCurrent(context);
    return fn(candidatesKeyForOwner(context.owner));
  });
}

/** Strict read: absent is empty; unreadable stored data is an ERROR (never an empty list that a write could replace). */
function parseCandidates(raw: string | null, key: string): CandidateRecord[] {
  if (!raw) return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new CandidateStorageError(`Stored Candidates under ${key} are unreadable (invalid JSON); nothing was changed.`);
  }
  if (!Array.isArray(parsed)) {
    throw new CandidateStorageError(`Stored Candidates under ${key} are not a list; nothing was changed.`);
  }
  return parsed as CandidateRecord[];
}

export interface LegacyCandidateReport {
  present: boolean;
  /** Number of records, or null when the stored value cannot be read as a list. */
  count: number | null;
  readable: boolean;
}

/**
 * Reports the old global Candidate key WITHOUT touching it. Its records carry no owner, so nothing assigns them to
 * NLA or to an account automatically; they stay where they are until a baker-approved disposition
 * (adoptLegacyCandidates) is wired to a UI. (The NLA transition inventory also counts this key.)
 */
export async function inspectLegacyCandidates(context?: WorkspaceOperationContext): Promise<LegacyCandidateReport> {
  const ctx = await capture(context);
  return withWorkspaceLock(ctx, async () => {
    const raw = await AsyncStorage.getItem(LEGACY_GLOBAL_CANDIDATES_KEY);
    if (!raw) return { present: false, count: 0, readable: true };
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? { present: true, count: parsed.length, readable: true } : { present: true, count: null, readable: false };
    } catch {
      return { present: true, count: null, readable: false };
    }
  });
}

/**
 * EXPLICIT disposition of the legacy global Candidates into the CURRENT workspace's namespace. Never called
 * automatically. Serialized and ownership-checked like every other mutation; the legacy source is removed only after
 * the destination has been written AND read back to contain every legacy record exactly. Any failure leaves the
 * legacy source untouched and throws (storage error, unreadable data, conflicting id, or verification mismatch).
 */
export async function adoptLegacyCandidates(
  context?: WorkspaceOperationContext
): Promise<{ moved: number; alreadyPresent: number }> {
  const ctx = await capture(context);
  return withWorkspaceLock(ctx, async (destKey) => {
    const legacyRaw = await AsyncStorage.getItem(LEGACY_GLOBAL_CANDIDATES_KEY);
    if (!legacyRaw) return { moved: 0, alreadyPresent: 0 };
    const legacy = parseCandidates(legacyRaw, LEGACY_GLOBAL_CANDIDATES_KEY);
    const existing = parseCandidates(await AsyncStorage.getItem(destKey), destKey);

    const byId = new Map(existing.map((c) => [c.id, c]));
    const toAdd: CandidateRecord[] = [];
    let alreadyPresent = 0;
    for (const c of legacy) {
      const have = byId.get(c.id);
      if (!have) {
        toAdd.push(c);
      } else if (JSON.stringify(have) === JSON.stringify(c)) {
        alreadyPresent++;
      } else {
        throw new CandidateStorageError(`Legacy Candidate ${c.id} conflicts with a different Candidate that has the same id; nothing was changed.`);
      }
    }

    if (toAdd.length > 0) {
      await AsyncStorage.setItem(destKey, JSON.stringify([...existing, ...toAdd]));
      const back = parseCandidates(await AsyncStorage.getItem(destKey), destKey);
      const backById = new Map(back.map((c) => [c.id, c]));
      for (const c of legacy) {
        const got = backById.get(c.id);
        if (!got || JSON.stringify(got) !== JSON.stringify(c)) {
          throw new LegacyCandidateVerificationError(`Legacy Candidate ${c.id} did not read back from ${destKey}; the legacy source was kept.`);
        }
      }
    }

    await AsyncStorage.removeItem(LEGACY_GLOBAL_CANDIDATES_KEY);
    if ((await AsyncStorage.getItem(LEGACY_GLOBAL_CANDIDATES_KEY)) !== null) {
      throw new LegacyCandidateVerificationError("The legacy Candidate key could not be removed after a verified copy.");
    }
    return { moved: toAdd.length, alreadyPresent };
  });
}

/**
 * Native staging stays durable until each share has a verified Candidate in its captured workspace.
 * The native share ID is the Candidate ID, so a crash after save but before acknowledgement is retryable.
 */
export async function ingestStagedNativeShares(context?: WorkspaceOperationContext): Promise<void> {
  return ingestionMutex.run(async () => {
    if (AppState.currentState !== "active") return;

    const ctx = await capture(context);
    await assertWorkspaceOperationCurrent(ctx);
    await flushNativeDiagnosticLogs();

    let stagedItems: Awaited<ReturnType<typeof peekStagedShares>>;
    try {
      stagedItems = await peekStagedShares(ctx.owner);
    } catch (error) {
      // Ownership conflicts are integrity failures, not optional bridge outages.
      if (error instanceof Error && /belongs to another workspace|owner mismatch/i.test(error.message)) throw error;
      throw new StagedShareInspectionError(error);
    }
    if (stagedItems.length === 0) return;

    await recordShareDiagnosticLog("js_ingestion_start", {
      source: "native_staging",
      candidateCount: stagedItems.length,
    });

    let savedCount = 0;
    for (let i = 0; i < stagedItems.length; i++) {
      const item = stagedItems[i];
      try {
        if (!item.id || !item.id.trim() || !item.rawContent || !item.rawContent.trim()) {
          throw new Error("Staged share has a missing ID or empty content");
        }
        const sharedAt = new Date(item.sharedAt).toISOString();

        // If a prior attempt saved the Candidate but crashed before native acknowledgement,
        // acknowledge that exact share without creating a second Candidate.
        const alreadySaved = await withWorkspaceLock(ctx, async (key) => {
          const existing = parseCandidates(await AsyncStorage.getItem(key), key).find((c) => c.id === item.id);
          if (!existing) return false;
          if (existing.acquisitionSource !== "share" || existing.sharedAt !== sharedAt) {
            throw new CandidateStorageError(`Staged share ${item.id} conflicts with an existing Candidate; staging was preserved.`);
          }
          return true;
        });

        if (!alreadySaved) {
          const trimmedInput = item.rawContent.trim();
          const isUrl = /^(https?:\/\/[^\s]+)/i.test(trimmedInput);
          let result: ExtractionResult;
          try {
            result = isUrl
              ? await fetchAndExtractRecipeFromUrl(trimmedInput)
              : extractRecipeFromText(trimmedInput);
          } catch (e: any) {
            if (e instanceof WorkspaceIdentityError || e instanceof StaleWorkspaceError) throw e;
            throw new StagedShareExtractionError(
              `[candidateStorage] Extraction failed for item ${item.id}: ${e?.message || e}`,
              stagedItems.length, savedCount, stagedItems.length - savedCount, item.id, i, e
            );
          }
          if (result.status !== "single_candidate" && result.status !== "multiple_candidates") {
            throw new StagedShareExtractionError(
              `[candidateStorage] Extraction produced no usable candidate for item ${item.id} (status: ${result.status})`,
              stagedItems.length, savedCount, stagedItems.length - savedCount, item.id, i
            );
          }

          await withWorkspaceLock(ctx, async (key) => {
            const existing = parseCandidates(await AsyncStorage.getItem(key), key);
            if (existing.some((c) => c.id === item.id)) {
              throw new CandidateStorageError(`Staged share ${item.id} conflicts with an existing Candidate; staging was preserved.`);
            }
            const record: CandidateRecord = {
              id: item.id, sharedAt, extractionResult: result, acquisitionSource: "share",
            };
            await AsyncStorage.setItem(key, JSON.stringify([record, ...existing]));
            const back = parseCandidates(await AsyncStorage.getItem(key), key).find((c) => c.id === item.id);
            if (!back || JSON.stringify(back) !== JSON.stringify(record)) {
              throw new CandidateStorageError(`Staged share ${item.id} did not read back from Candidate storage; staging was preserved.`);
            }
          });
        }
        savedCount++;
        try {
          await acknowledgeStagedShares([item.id], ctx.owner);
        } catch (error) {
          if (error instanceof WorkspaceIdentityError || error instanceof StaleWorkspaceError ||
              (error instanceof Error && /belongs to another workspace|owner mismatch/i.test(error.message))) throw error;
          throw new StagedShareAcknowledgementError(error);
        }
      } catch (e: any) {
        // A URL fetch can fail offline. Keep native staging for retry without raising a dev error overlay.
        if (!(e instanceof StagedShareExtractionError)) {
          console.error(`[candidateStorage] Staged share ${item.id ?? i} was not acknowledged and remains in native staging.`, e);
        }
        throw e;
      }
    }
  });
}

/** Reads saved Candidates in the verified workspace without processing native staging. */
export async function loadStoredCandidates(context?: WorkspaceOperationContext): Promise<CandidateRecord[]> {
  const ctx = await capture(context);
  return withWorkspaceLock(ctx, async (key) => {
    const candidates = parseCandidates(await AsyncStorage.getItem(key), key);
    return candidates.sort((a, b) => {
      const timeA = new Date(a.sharedAt).getTime();
      const timeB = new Date(b.sharedAt).getTime();
      return timeB - timeA;
    });
  });
}

/** Ingests native shares when available, then reads saved Candidates for the same workspace. */
export async function loadCandidates(
  context?: WorkspaceOperationContext,
  onInspectionError?: (error: StagedShareInspectionError) => void,
): Promise<CandidateRecord[]> {
  const ctx = await capture(context);
  try {
    await ingestStagedNativeShares(ctx);
  } catch (error) {
    if (!(error instanceof StagedShareInspectionError)) throw error;
    console.error('[candidateStorage] Native staged-share inspection failed; loading persisted Candidates.', error);
    onInspectionError?.(error);
  }
  return loadStoredCandidates(ctx);
}

/**
 * Saves a new Candidate record locally for the captured workspace.
 */
export async function saveCandidate(
  extractionResult: ExtractionResult,
  clockOverride?: string | number,
  acquisitionSource: 'share' | 'paste' = 'paste',
  context?: WorkspaceOperationContext
): Promise<CandidateRecord> {
  const ctx = await capture(context);
  const sharedAt = clockOverride
    ? new Date(clockOverride).toISOString()
    : new Date().toISOString();

  const record: CandidateRecord = {
    id: generateUuid(),
    sharedAt,
    extractionResult,
    acquisitionSource,
  };

  return withWorkspaceLock(ctx, async (key) => {
    const existing = parseCandidates(await AsyncStorage.getItem(key), key);
    existing.unshift(record);
    await AsyncStorage.setItem(key, JSON.stringify(existing));
    return record;
  });
}

/**
 * Updates an existing Candidate record's extraction result (for draft edits in review workbench).
 */
export async function updateCandidateExtraction(
  id: string,
  newExtractionResult: ExtractionResult,
  context?: WorkspaceOperationContext
): Promise<void> {
  const ctx = await capture(context);
  return withWorkspaceLock(ctx, async (key) => {
    const existing = parseCandidates(await AsyncStorage.getItem(key), key);
    const target = existing.find((c) => c.id === id);
    if (target) {
      target.extractionResult = newExtractionResult;
      await AsyncStorage.setItem(key, JSON.stringify(existing));
    }
  });
}

/**
 * Removes a Candidate record from local storage by ID.
 */
export async function removeCandidate(id: string, context?: WorkspaceOperationContext): Promise<void> {
  const ctx = await capture(context);
  return withWorkspaceLock(ctx, async (key) => {
    const existing = parseCandidates(await AsyncStorage.getItem(key), key);
    if (!existing.some((c) => c.id === id)) return;
    await AsyncStorage.setItem(key, JSON.stringify(existing.filter((c) => c.id !== id)));
    if (parseCandidates(await AsyncStorage.getItem(key), key).some(c => c.id === id)) {
      throw new CandidateStorageError(`Candidate ${id} removal could not be verified.`);
    }
  });
}

/**
 * Clears all Candidate records for the captured workspace.
 */
export async function clearCandidates(context?: WorkspaceOperationContext): Promise<void> {
  const ctx = await capture(context);
  return withWorkspaceLock(ctx, async (key) => {
    await AsyncStorage.removeItem(key);
  });
}

/**
 * Formats a sharedAt timestamp or CandidateRecord for UI cards.
 * Distinguishes shared vs pasted based on authoritative acquisitionSource.
 */
export function formatCandidateSharedAt(
  recordOrIso: CandidateRecord | string,
  nowClock?: Date
): string {
  let sharedAtIso = "";
  let acquisitionSource: 'share' | 'paste' | undefined = undefined;

  if (typeof recordOrIso === "string") {
    sharedAtIso = recordOrIso;
  } else if (recordOrIso && typeof recordOrIso === "object") {
    sharedAtIso = recordOrIso.sharedAt;
    acquisitionSource = recordOrIso.acquisitionSource;
    if (!acquisitionSource && recordOrIso.extractionResult) {
      const res = recordOrIso.extractionResult;
      if ('sourceUrl' in res && res.sourceUrl) {
        acquisitionSource = 'share';
      } else {
        acquisitionSource = 'paste';
      }
    }
  }

  if (!sharedAtIso) return "";
  const date = new Date(sharedAtIso);
  if (isNaN(date.getTime())) return "";

  const now = nowClock || new Date();
  const isToday =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();

  const timeStr = date.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });

  const prefix = acquisitionSource === 'share' ? "Shared" : "Pasted";

  if (isToday) {
    return `${prefix} ${timeStr}`;
  }

  const monthStr = date.toLocaleDateString("en-US", { month: "short" });
  const dayNum = date.getDate();

  return `${prefix} ${monthStr} ${dayNum}, ${timeStr}`;
}
