import AsyncStorage from "@react-native-async-storage/async-storage";
import { api } from "@/lib/api";
import { getDeviceId } from "@/lib/deviceId";
import { getStoredToken, getStoredUser, type AuthUser } from "@/lib/auth";
import AuthModal from "@/components/AuthModal";
import NudgeBanner from "@/components/NudgeBanner";
import { Feather, Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import * as Haptics from "expo-haptics";
import React, { useEffect, useMemo, useRef, useState, useCallback } from "react";
import {
  Alert,
  AppState,
  AppStateStatus,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import Animated, {
  FadeIn,
  FadeInDown,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";
import { useSyncStatus } from "@/contexts/SyncContext";
import SegmentedNotepad from "@/components/SegmentedNotepad";
import { YieldPill } from "@/components/YieldPill";
import {
  type Reading,
  type RecipePhaseConfig,
  type SavedRecipe,
  type BakePhase,
  type ActiveBake,
  type BulkCheckInPredictionSnapshot,
  PHASE_CATEGORIES,
  PHASE_DEFINITIONS,
  VOLUME_TRACKING_PHASE_KEYS,
  BAKE_KEY,
  BAKE_HISTORY_KEY,
  NUDGE_KEY,
} from "@/lib/recipeTypes";
import { generateUuid } from "@/lib/recipeImport";
import {
  scalePhaseText,
  formatTimer,
  formatDate,
  sortRecipePhases,
  createEmptyPhase,
  parseIngredientsForMetrics,
  detectYeastType,
} from "@/lib/recipeUtils";
import {
  loadAll as loadAllData,
  writeRecipesLocal,
  appendRecipeLocal,
  writeBakesLocal,
  upsertBakeRemote,
  upsertRecipeRemote,
  archiveBakeWithDiagnostics,
  completeBakePhaseHandoff,
  addToRecipeTombstone,
  removeFromRecipeTombstone,
  getWorkspaceIdentity,
  assertWorkspaceOperationCurrent,
} from "@/lib/recipeStorage";
import {
  buildRecipeHtml,
  buildPhaseHtml,
  buildBakeHtml,
  printHtml,
  shareHtmlAsPdf,
} from "@/lib/recipeHtml";
import { SegmentBar } from "@/components/recipe/SegmentBar";
import { KeycapKey } from "@/components/recipe/KeycapKey";
import {
  PendingPhaseCard,
  DonePhaseCard,
  ActivePhaseCard,
} from "@/components/recipe/PhaseCard";
import { useActiveBakeTimer } from "@/hooks/useActiveBakeTimer";
import { ReadingModal } from "@/components/recipe/ReadingModal";
import { PhasePickerModal } from "@/components/recipe/PhasePickerModal";
import { RecipePickerModal } from "@/components/recipe/RecipePickerModal";
import { RecipeBuilderListView } from "@/components/recipe/RecipeBuilderListView";
import { RecipeBuilderEditView } from "@/components/recipe/RecipeBuilderEditView";
import { RecipeRunnerSetupView } from "@/components/recipe/RecipeRunnerSetupView";
import { RecipeRunnerActiveView } from "@/components/recipe/RecipeRunnerActiveView";
import { scrollToNextPendingPhase } from "@/components/recipe/runnerScroll";
import { BakeSelectorTabs } from "@/components/recipe/BakeSelectorTabs";
import { TourStep, CopilotView } from "@/components/TourStep";
import { computeBulkFermentState } from "@/lib/bulkFermentEngine";
import { fonts, spacing, radius, typography } from "@/constants/theme";
import { estimateInoculationPercent } from "@/lib/bulkFermentEngine";
import { migrateToUniversalCard } from "@/lib/recipeMigration";
import { CheckableLine } from "@/types/recipe";
import { useTransientShareIntent } from "@/lib/useTransientShareIntent";
import { TransientShareBanner } from "@/components/recipe/TransientShareBanner";
import { BakerReviewModal } from "@/components/recipe/BakerReviewModal";
import { CandidateReviewController, CandidateReviewControllerRef } from "@/components/recipe/CandidateReviewController";
import { PasteCandidateModal } from "@/components/recipe/PasteCandidateModal";
import { loadCandidates, loadStoredCandidates, removeCandidate, CandidateRecord, CandidateStorageError, StagedShareAcknowledgementError, StagedShareExtractionError, formatCandidateSharedAt, candidatesKeyForOwner } from "@/lib/candidateStorage";
import { subscribeToWorkspaceChange, StaleWorkspaceError, WorkspaceIdentityError } from "@/lib/storageUtils";
import { useShareCandidate } from "@/contexts/ShareCandidateContext";
import { extractRecipeFromText, ExtractionResult } from "@/lib/recipeExtractor";
import { fetchAndExtractRecipeFromUrl } from "@/lib/webAcquisition";
import { validatePortableRecipe, normalizePortableRecipe, PortableRecipe } from "@/lib/recipeImport";
import { DETERMINISTIC_TEST_CANDIDATE } from "@/constants/testCandidateFixture";

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function RecipeScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const webTop = Platform.OS === "web" ? 67 : 0;
  const tabBarPad = Platform.OS === "web" ? 84 : 49;
  const { reportSyncStart, reportSyncSuccess, reportSyncFailure } = useSyncStatus();

  const [section, setSection] = useState<"builder" | "runner">("builder");
  const [builderSubcard, setBuilderSubcard] = useState<"theories" | "candidates">("theories");

  // ── Candidates State ───────────────────────────────────────────────────────
  const [candidates, setCandidates] = useState<CandidateRecord[]>([]);
  const [candidateLoadMessage, setCandidateLoadMessage] = useState<string | null>(null);
  const [selectedCandidate, setSelectedCandidate] = useState<CandidateRecord | null>(null);
  const [showCandidateReviewModal, setShowCandidateReviewModal] = useState(false);
  const [showPasteModal, setShowPasteModal] = useState(false);
  const reviewControllerRef = useRef<CandidateReviewControllerRef>(null);
  const { subscribeCandidatesChanged } = useShareCandidate();
  const candidateLoadId = useRef(0);

  const reloadCandidates = useCallback(async () => {
    const requestId = ++candidateLoadId.current;
    let identity: Awaited<ReturnType<typeof getWorkspaceIdentity>> | undefined;
    try {
      identity = await getWorkspaceIdentity();
      const key = candidatesKeyForOwner(identity.owner);
      const raw = await AsyncStorage.getItem(key);
      await assertWorkspaceOperationCurrent(identity);
      if (raw === null) {
        const initialFixture: CandidateRecord[] = [
          {
            id: "deterministic-fixture",
            sharedAt: "2026-10-04T08:14:00.000Z",
            extractionResult: DETERMINISTIC_TEST_CANDIDATE,
          },
        ];
        await AsyncStorage.setItem(key, JSON.stringify(initialFixture));
        await assertWorkspaceOperationCurrent(identity);
      }
      let inspectionFailed = false;
      const list = await loadCandidates(identity, () => { inspectionFailed = true; });
      await assertWorkspaceOperationCurrent(identity);
      if (requestId !== candidateLoadId.current) return;
      setCandidates(list);
      setCandidateLoadMessage(inspectionFailed
        ? "Shared recipes could not be checked. Saved Candidates are shown; tap Retry to check again."
        : null);
    } catch (e) {
      if (requestId !== candidateLoadId.current) return;
      console.error("[Recipe] reloadCandidates failed", e);
      const ownershipConflict = e instanceof Error && /belongs to another workspace|owner mismatch/i.test(e.message);
      const recoverableIngestion = e instanceof StagedShareExtractionError ||
        e instanceof StagedShareAcknowledgementError || e instanceof CandidateStorageError;
      if (identity && recoverableIngestion && !ownershipConflict) {
        try {
          const saved = await loadStoredCandidates(identity);
          await assertWorkspaceOperationCurrent(identity);
          if (requestId !== candidateLoadId.current) return;
          setCandidates(saved);
          setCandidateLoadMessage(e instanceof StagedShareAcknowledgementError
            ? "A shared recipe was saved, but its share could not be cleared. Saved Candidates are shown; tap Retry to finish."
            : e instanceof StagedShareExtractionError
              ? "A shared recipe remains pending. Saved Candidates are shown; check your connection, then tap Retry."
              : "Candidate storage needs attention. Saved Candidates are shown; tap Retry to try again.");
          return;
        } catch (readError) {
          if (requestId !== candidateLoadId.current) return;
          console.error("[Recipe] Saved Candidates could not be read", readError);
        }
      }
      if (identity) {
        try {
          await assertWorkspaceOperationCurrent(identity);
        } catch (workspaceError) {
          if (workspaceError instanceof StaleWorkspaceError || workspaceError instanceof WorkspaceIdentityError) return;
          throw workspaceError;
        }
      }
      if (requestId === candidateLoadId.current) {
        setCandidates([]);
        setCandidateLoadMessage(e instanceof CandidateStorageError
          ? "Saved Candidates could not be loaded. Retry after checking local storage."
          : "Candidates could not be loaded. Tap Retry; no saved data was cleared.");
      }
    }
  }, []);

  const handleOpenCandidateReview = (record: CandidateRecord) => {
    setSelectedCandidate(record);
    setShowCandidateReviewModal(true);
  };

  const handlePromptDiscardCard = (record: CandidateRecord) => {
    const candidateName =
      record.extractionResult.status === 'single_candidate'
        ? record.extractionResult.candidate.name
        : record.extractionResult.status === 'multiple_candidates'
        ? record.extractionResult.candidates[0]?.name
        : 'this candidate';

    Alert.alert(
      'Discard Candidate',
      `Are you sure you want to permanently discard "${candidateName}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Discard',
          style: 'destructive',
          onPress: async () => {
            await removeCandidate(record.id);
            await reloadCandidates();
          },
        },
      ]
    );
  };

  const handleDiscardCandidate = () => {
    setShowCandidateReviewModal(false);
    setSelectedCandidate(null);
    reloadCandidates();
  };

  const handleSaveCandidateSuccess = async () => {
    setShowCandidateReviewModal(false);
    setSelectedCandidate(null);
    await Promise.all([
      reloadCandidates(),
      loadAll(),
    ]);
  };

  useEffect(() => {
    reloadCandidates();
    const unsubscribe = subscribeCandidatesChanged(reloadCandidates);
    return () => {
      candidateLoadId.current++;
      unsubscribe();
    };
  }, [reloadCandidates, subscribeCandidatesChanged]);

  useEffect(() => subscribeToWorkspaceChange(() => {
    candidateLoadId.current++;
    setCandidates([]);
    setCandidateLoadMessage(null);
    void reloadCandidates();
  }), [reloadCandidates]);

  const handleSwitchBuilderSubcard = async (target: "theories" | "candidates") => {
    if (builderSubcard === target) return;
    if (builderSubcard === "candidates" && showCandidateReviewModal) {
      const success = await reviewControllerRef.current?.saveChanges();
      if (!success) {
        return;
      }
      setShowCandidateReviewModal(false);
      setSelectedCandidate(null);
      await Promise.all([
        reloadCandidates(),
        loadAll(),
      ]);
    }
    setBuilderSubcard(target);
    Haptics.selectionAsync();
  };

  // ── Transient Share Intent & Step 8C Review State ──────────────────────────
  const { payload: transientSharePayload, dismiss: dismissTransientShare } = useTransientShareIntent();
  const [extractionResult, setExtractionResult] = useState<ExtractionResult | null>(null);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [isExtracting, setIsExtracting] = useState(false);

  // ── Shared data ────────────────────────────────────────────────────────────
  const [recipes, setRecipes] = useState<SavedRecipe[]>([]);
  const [bakes, setBakes] = useState<ActiveBake[]>([]);
  const [activeBakeId, setActiveBakeId] = useState<string | null>(null);
  const [completedPresentation, setCompletedPresentation] = useState<ActiveBake | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const appStateRef = useRef<AppStateStatus>(AppState.currentState);

  // ── Runner auto-scroll ─────────────────────────────────────────────────────
  const runnerScrollRef = useRef<ScrollView>(null) as React.RefObject<ScrollView>;
  /** y-offset of each phase card within the phases container (from onLayout) */
  const phaseCardYOffsets = useRef<Record<string, number>>({});
  /** y-offset of the phases container within the runner ScrollView content */
  const phasesContainerY = useRef(0);

  // ── Builder state ──────────────────────────────────────────────────────────
  const [editingRecipe, setEditingRecipe] = useState<SavedRecipe | null>(null);
  const [isNewRecipe, setIsNewRecipe] = useState(false);
  const [showPhasePicker, setShowPhasePicker] = useState(false);
  // A–Z index filter; null = show all
  const [letterFilter, setLetterFilter] = useState<string | null>(null);

  // ── Item IDs, so that the system knows about each element ────────────────────
  const [sessionChecks, setSessionChecks] = useState<Record<string, boolean>>({});

  const toggleLineCheck = (lineId: string) => {
    setSessionChecks(prev => ({ ...prev, [lineId]: !prev[lineId] }));
    Haptics.selectionAsync();
  };


  // Letters that have at least one recipe (only populated letters are shown as chips).
  const populatedLetters = useMemo(() => {
    const set = new Set<string>();
    recipes.forEach((r) => {
      const ch = r.name.trim()[0]?.toUpperCase() ?? "";
      if (ch >= "A" && ch <= "Z") set.add(ch);
      else if (ch) set.add("#");
    });
    const sorted = [...set].filter((l) => l !== "#").sort();
    if (set.has("#")) sorted.push("#");
    return sorted;
  }, [recipes]);

  // Recipes visible under the active letter filter.
  const displayedRecipes = useMemo(() => {
    if (!letterFilter) return recipes;
    if (letterFilter === "#") {
      return recipes.filter((r) => {
        const ch = r.name.trim()[0]?.toUpperCase() ?? "";
        return !(ch >= "A" && ch <= "Z");
      });
    }
    return recipes.filter(
      (r) => r.name.trim()[0]?.toUpperCase() === letterFilter
    );
  }, [recipes, letterFilter]);

  // ── Runner state ───────────────────────────────────────────────────────────
  const [selectedRecipe, setSelectedRecipe] = useState<SavedRecipe | null>(null);
  // phases the user toggled for this run (keyed booleans)
  const [runPhaseEnabled, setRunPhaseEnabled] = useState<Record<string, boolean>>({});
  const [showRecipePicker, setShowRecipePicker] = useState(false);
  const [scaleMultiplier, setScaleMultiplier] = useState(1);
  const [copiedIngredientsKey, setCopiedIngredientsKey] = useState<string | null>(null);
  const [expandedDone, setExpandedDone] = useState<Set<string>>(new Set());
  const [expandedRecipeInfo, setExpandedRecipeInfo] = useState<Set<string>>(new Set());
  /** Keys of pending (not-yet-started) phase cards the user has tapped open to preview. */
  const [expandedPending, setExpandedPending] = useState<Set<string>>(new Set());

  // ── Phase transition animation state ───────────────────────────────────────
  /** Key of the phase that was just marked complete (drives FadeIn on its Done card). */
  const [recentlyCompletedKey, setRecentlyCompletedKey] = useState<string | null>(null);
  /** Key of the next pending phase to highlight after auto-scroll lands. */
  const [nextHighlightKey, setNextHighlightKey] = useState<string | null>(null);

  // ── Reading modal & check-in snapshot tracking ──────────────────────────────
  const [showReadingModal, setShowReadingModal] = useState(false);
  const [readingPhaseKey, setReadingPhaseKey] = useState<string | null>(null);
  const [activeCheckInId, setActiveCheckInId] = useState<string | null>(null);
  const [activeBeforeSnapshot, setActiveBeforeSnapshot] = useState<BulkCheckInPredictionSnapshot | null>(null);
  const [phaseStartVolumes, setPhaseStartVolumes] = useState<Record<string, string>>({});
  const [phaseTargetTemps, setPhaseTargetTemps] = useState<Record<string, string>>({});
  const [bakeNotes, setBakeNotes] = useState("");
  // FAB notepad overlay
  const [showNotesOverlay, setShowNotesOverlay] = useState(false);
  const [overlayDraft, setOverlayDraft] = useState("");

  // ── Nudge banner ───────────────────────────────────────────────────────────
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [showNudge, setShowNudge] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);

// Derived current bake
const bake = useMemo(() => completedPresentation || bakes.find(b => b.id === activeBakeId) || null, [completedPresentation, bakes, activeBakeId]);

// Timer for both slots
const elapsed1 = useActiveBakeTimer(bakes[0] || null);
const elapsed2 = useActiveBakeTimer(bakes[1] || null);
const elapsed = activeBakeId === bakes[0]?.id ? elapsed1 : elapsed2;

  useEffect(() => {
    loadAll();
    getStoredUser().then(setCurrentUser).catch(() => {});
  }, []);

  useEffect(() => {
    const sub = AppState.addEventListener("change", (nextState: AppStateStatus) => {
      if (appStateRef.current !== "active" && nextState === "active") {
        loadAll();
      }
      appStateRef.current = nextState;
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (bake) {
      const vols: Record<string, string> = {};
      const temps: Record<string, string> = {};
      bake.phases.forEach((p) => {
        vols[p.key] = p.startVolume ?? bake.estimatorState?.startVolume_ml ?? "";
        if (p.key === 'bulk_fermenting') {
          temps[p.key] = bake.estimatorState?.targetTemp ?? "";
        }
      });
      setPhaseStartVolumes(vols);
      setPhaseTargetTemps(temps);
      setBakeNotes(bake.notes ?? "");
    }
  }, [bake]);

  const handleReviewTransientPayload = async () => {
    if (!transientSharePayload) return;
    try {
      setIsExtracting(true);
      let result: ExtractionResult;
      if (transientSharePayload.type === 'url') {
        result = await fetchAndExtractRecipeFromUrl(transientSharePayload.sanitizedUrl || transientSharePayload.rawContent);
      } else {
        result = extractRecipeFromText(transientSharePayload.rawContent);
      }
      setExtractionResult(result);
      setShowReviewModal(true);
    } catch (err: any) {
      Alert.alert('Extraction Error', err.message || 'Could not extract recipe content.');
    } finally {
      setIsExtracting(false);
    }
  };

  const handleLoadTestCandidateFixture = () => {
    // Authoritative reset: replace any current extractionResult with fresh deep clone of DETERMINISTIC_TEST_CANDIDATE
    setExtractionResult(JSON.parse(JSON.stringify(DETERMINISTIC_TEST_CANDIDATE)));
    setShowReviewModal(true);
  };

  const handleDiscardReview = () => {
    setExtractionResult(null);
    setShowReviewModal(false);
    dismissTransientShare();
  };

  const handleSaveConfirmedRecipe = async (portableRecipe: PortableRecipe) => {
    // 1. Strict Persistence Boundary Validation
    const validation = validatePortableRecipe(portableRecipe);
    if (!validation.valid) {
      throw new Error(`Portable recipe validation failed:\n- ${validation.errors.join('\n- ')}`);
    }

    const deviceId = await getDeviceId().catch(() => '');
    const token = await getStoredToken();
    if (token && currentUser?.id !== token) {
      throw new Error("Recipe import owner does not match the active workspace.");
    }

    // 2. Strict Normalization
    const normalizedPayload = normalizePortableRecipe(portableRecipe, {
      id: Date.now().toString(),
      deviceId,
      userId: token ?? undefined,
    });

    // 3. Persist in the active workspace only.
    if (token) {
      await api.recipes.upsert(normalizedPayload);
    } else {
      await appendRecipeLocal({
        id: normalizedPayload.id,
        userId: "anonymous",
        name: normalizedPayload.name,
        overview: normalizedPayload.overview,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        yieldValue: String(normalizedPayload.yield_value ?? 1),
        phases: normalizedPayload.phases.map((p: any) => ({
          key: p.key,
          name: p.name,
          ingredients: Array.isArray(p.ingredients) ? p.ingredients : textToCheckableLines(p.ingredients || "", "ing"),
          instructions: Array.isArray(p.instructions) ? p.instructions : textToCheckableLines(p.instructions || "", "ins"),
        })),
      });
    }

    // 4. Reload recipes & explicit lifecycle state purge
    await refresh();
    setExtractionResult(null);
    setShowReviewModal(false);
    dismissTransientShare();
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const refresh = async () => {
    setRefreshing(true);
    await loadAll();
    setRefreshing(false);
  };

const loadAll = async () => {
  const { bakes: loadedBakes, recipes: loadedRecipes } = await loadAllData();

  if (loadedRecipes.length > 0) setRecipes(loadedRecipes);
  setBakes(loadedBakes);
  if (loadedBakes.length > 0 && !activeBakeId) {
    setActiveBakeId(loadedBakes[0].id);
  }
};

const persistRecipes = async (updated: SavedRecipe[]) => {
  setRecipes(updated);
  await writeRecipesLocal(updated);
};

const persistBakes = async (updatedBakes: ActiveBake[]) => {
  setBakes(updatedBakes);
  await writeBakesLocal(updatedBakes);
  // Remote sync the specific active bake if needed, or all.
  // The original code only synced one. We'll sync the current one for simplicity.
  const current = updatedBakes.find(b => b.id === activeBakeId);
  if (current) upsertBakeRemote(current).catch(() => {});
};

const persistBake = async (updatedBake: ActiveBake) => {
  const next = bakes.map(b => b.id === updatedBake.id ? updatedBake : b);
  if (!bakes.find(b => b.id === updatedBake.id)) {
      next.push(updatedBake);
  }
  await persistBakes(next);
};

const saveBakeToHistory = async (b: ActiveBake) => {
  await archiveBakeWithDiagnostics(b, { reportSyncStart, reportSyncSuccess, reportSyncFailure });
};

  const checkAndShowNudge = async () => {
    try {
      const [nudgeShown, user, historyRaw] = await Promise.all([
        AsyncStorage.getItem(NUDGE_KEY),
        getStoredUser(),
        AsyncStorage.getItem(BAKE_HISTORY_KEY),
      ]);
      if (nudgeShown) return;
      if (user) return;
      const history: unknown[] = historyRaw ? JSON.parse(historyRaw) : [];
      if (history.length !== 1) return;
      await AsyncStorage.setItem(NUDGE_KEY, "1");
      setShowNudge(true);
    } catch {}
  };

  // ── Builder handlers ───────────────────────────────────────────────────────

  const openNewRecipe = () => {
    setEditingRecipe({ id: Date.now().toString(), name: "", createdAt: Date.now(), phases: [] });
    setIsNewRecipe(true);
  };

  const openEditRecipe = (r: SavedRecipe) => {
    setEditingRecipe({ ...r, phases: sortRecipePhases(r.phases || []) });
    setIsNewRecipe(false);
  };

  const duplicateRecipe = (r: SavedRecipe) => {
    setEditingRecipe({ ...r, id: Date.now().toString(), name: `${r.name} (Copy)` });
    setIsNewRecipe(true);
  };

  const updateEditName = (name: string) =>
    setEditingRecipe((prev) => prev ? { ...prev, name } : null);

  // Receives the ordered keys confirmed in PhasePickerModal
  const handleConfirmPhases = (keysToAdd: string[]) => {
    setEditingRecipe((prev) => {
      if (!prev) return null;
      const existingKeys = new Set(prev.phases.map((p) => p.key));
      const newPhases = keysToAdd
        .filter((key) => !existingKeys.has(key))
        .map((key) => {
          const def = PHASE_DEFINITIONS.find((p) => p.key === key)!;
          return createEmptyPhase(key, def.name);
        });
      return { ...prev, phases: sortRecipePhases([...prev.phases, ...newPhases]) };
    });
    setShowPhasePicker(false);
  };

  const removePhaseFromEdit = (key: string) => {
    setEditingRecipe((prev) => {
      if (!prev) return null;
      const filtered = prev.phases.filter((p) => p.key !== key);
      return { ...prev, phases: sortRecipePhases(filtered) };
    });
  };

  const updatePhaseField = (
    key: string,
    field: "ingredients" | "instructions",
    value: CheckableLine[] // Changed from string
  ) =>
    setEditingRecipe((prev) =>
      prev
        ? { ...prev, phases: prev.phases.map((p) => (p.key === key ? { ...p, [field]: value } : p)) }
        : null
    );

  const saveRecipe = async () => {
    if (!editingRecipe) return;
    if (!editingRecipe.name.trim()) {
      Alert.alert("Name required", "Give your recipe a name before saving.");
      return;
    }
    const now = Date.now();
    const saved = {
      ...editingRecipe,
      name: editingRecipe.name.trim(),
      updatedAt: isNewRecipe ? undefined : now,
    };
    const updated = isNewRecipe
      ? [saved, ...recipes]
      : recipes.map((r) => (r.id === saved.id ? saved : r));
    await persistRecipes(updated);
    setEditingRecipe(null);
    setIsNewRecipe(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    reportSyncStart();
    upsertRecipeRemote(saved)
      .then(() => reportSyncSuccess())
      .catch(() => reportSyncFailure());
  };

  const deleteRecipe = (id: string) => {
    const doDelete = async () => {
      try {
        await addToRecipeTombstone(id);
      } catch (err) {
        Alert.alert("Deletion Error", "Failed to record deletion intent locally. Operation aborted.");
        return;
      }
      const updated = recipes.filter((r) => r.id !== id);
      await persistRecipes(updated);
      setEditingRecipe(null);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    };
    if (Platform.OS === "web") {
      doDelete();
    } else {
      Alert.alert("Delete Recipe?", "This cannot be undone.", [
        { text: "Cancel", style: "cancel" },
        { text: "Delete", style: "destructive", onPress: doDelete },
      ]);
    }
  };

  const cancelEdit = () => {
    setEditingRecipe(null);
    setIsNewRecipe(false);
  };

  const printRecipe = async (r: SavedRecipe) => {
    try { await printHtml(buildRecipeHtml(r)); }
    catch { Alert.alert("Could not print", "Something went wrong while printing. Please try again."); }
  };

  const shareAsPdf = async (r: SavedRecipe) => {
    try { await shareHtmlAsPdf(buildRecipeHtml(r), `Share ${r.name}`); }
    catch { Alert.alert("Could not share PDF", "Something went wrong while generating the PDF. Please try again."); }
  };

  const sharePhaseAsPdf = async (phase: BakePhase) => {
    const recipeName = bake?.recipeName ?? "Bake";
    try { await shareHtmlAsPdf(buildPhaseHtml(phase, recipeName, scaleMultiplier), `Share ${phase.name} spec`); }
    catch { Alert.alert("Could not share PDF", "Something went wrong while generating the PDF. Please try again."); }
  };

  // ── Runner handlers ────────────────────────────────────────────────────────

  const selectRecipeForRun = (r: SavedRecipe) => {
    setSelectedRecipe(r);
    const enabled: Record<string, boolean> = {};
    r.phases.forEach((p) => { enabled[p.key] = true; });
    setRunPhaseEnabled(enabled);
    setShowRecipePicker(false);
  };

  const toggleRunPhase = (key: string) => {
    setRunPhaseEnabled((prev) => ({ ...prev, [key]: !prev[key] }));
    Haptics.selectionAsync();
  };

  const startBake = async () => {
    if (!selectedRecipe) return;
    const sortedPhases = sortRecipePhases(selectedRecipe.phases || []);
    const phases: BakePhase[] = sortedPhases
      .filter((p) => runPhaseEnabled[p.key])
      .map((p) => ({ ...p, startedAt: null, completedAt: null, readings: [] }));
    if (phases.length === 0) {
      Alert.alert("Select at least one phase to start.");
      return;
    }

    const { flour, water, starter, yeast, salt } = parseIngredientsForMetrics(phases);

    const newBake: ActiveBake = {
      id: Date.now().toString(),
      recipeId: selectedRecipe.id,
      recipeName: selectedRecipe.name,
      startedAt: Date.now(),
      status: 'active',
      phases,
      yieldValue: selectedRecipe.yieldValue || "1",
      estimatorState: {
        flourG: flour.toString(),
        waterG: water.toString(),
        starterG: starter.toString(),
        yeastG: yeast.toString(),
        saltG: salt.toString(),
        yeastType: detectYeastType(phases),
        targetTemp: "76",
        startVolume_ml: "",
      }
    };

    const nextBakes = [...bakes];
    // If we have room, just add it. If not, this logic shouldn't have been reachable
    // from "New Bake" tab unless there was a free slot.
    if (nextBakes.length < 2) {
      nextBakes.push(newBake);
    } else {
      // Safety fallback: replace current if somehow at limit
      const idx = nextBakes.findIndex(b => b.id === activeBakeId);
      if (idx !== -1) nextBakes[idx] = newBake;
      else nextBakes[0] = newBake;
    }

    await persistBakes(nextBakes);
    setCompletedPresentation(null);
    setActiveBakeId(newBake.id);
    setSelectedRecipe(null);
    setSection("runner");
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const resetBake = () => {
    Alert.alert(
      "New Bake?",
      completedPresentation
        ? "Dismiss this completion view? The bake remains in History."
        : "Clear the current bake? This cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: completedPresentation ? "New Bake" : "Reset",
          style: "destructive",
          onPress: async () => {
            if (completedPresentation) {
              setCompletedPresentation(null);
              return;
            }
            const nextBakes = bakes.filter(b => b.id !== activeBakeId);
            await persistBakes(nextBakes);
            setCompletedPresentation(null);

            if (nextBakes.length > 0) {
              setActiveBakeId(nextBakes[0].id);
            } else {
              setActiveBakeId(null);
            }

            setExpandedDone(new Set());
            setExpandedRecipeInfo(new Set());
            setScaleMultiplier(1);
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          },
        },
      ]
    );
  };

  const startPhase = async (key: string) => {
    if (!bake) return;

    // 1. Update phase timestamps
    const phases = bake.phases.map((p) => {
      if (p.key === key) return { ...p, startedAt: Date.now() };
      if (p.startedAt && !p.completedAt) return { ...p, completedAt: Date.now() };
      return p;
    });

    await persistBake({ ...bake, phases, status: 'active' });

    // 2. Auto-expand the "Phase Specs" panel if there is content to show
    const startedPhase = phases.find((p) => p.key === key);
    const hasContent = (field: any) => Array.isArray(field) ? field.length > 0 : !!field?.trim();

    if (startedPhase && (hasContent(startedPhase.ingredients) || hasContent(startedPhase.instructions))) {
      setExpandedRecipeInfo((prev) => new Set([...prev, key]));
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const completePhase = async (key: string) => {
    if (!bake) return;
    const phases = bake.phases.map((p) =>
      p.key === key ? { ...p, completedAt: Date.now() } : p
    );
    // Set recentlyCompletedKey in the same render batch as persistBake so the
    // Done card's FadeIn entering animation fires on the first mount.
    setRecentlyCompletedKey(key);
    setTimeout(() => setRecentlyCompletedKey(null), 800);

    const isLastPhase = phases.every(p => !!p.completedAt);
    try {
      const result = await completeBakePhaseHandoff(bake, key, { reportSyncStart, reportSyncSuccess, reportSyncFailure });
      if (result.handedOff) {
        const remaining = bakes.filter(item => item.id !== result.bake.id);
        setBakes(remaining);
        setActiveBakeId(remaining[0]?.id ?? null);
        setCompletedPresentation(result.bake);
      } else {
        setBakes(bakes.map(item => item.id === result.bake.id ? result.bake : item));
        upsertBakeRemote(result.bake).catch(() => {});
      }
    } catch (error) {
      Alert.alert("Completion not saved", "Your bake is still available. Retry completing the final phase.");
      return;
    }
    setExpandedRecipeInfo((prev) => {
      const next = new Set(prev);
      next.delete(key);
      return next;
    });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    // Return to the first unfinished phase, then identify it visually.
    const nextPhase = phases.find((p) => !p.completedAt);
    if (nextPhase) {
      setTimeout(() => {
        scrollToNextPendingPhase(
          phases, phaseCardYOffsets.current, phasesContainerY.current, runnerScrollRef.current,
        );
        setNextHighlightKey(nextPhase.key);
        setTimeout(() => setNextHighlightKey(null), 1600);
      }, 320);
    }
  };

  const toggleFold = async (key: string, idx: number) => {
    if (!bake) return;
    const now = Date.now();
    const phases = bake.phases.map((p) => {
      if (p.key !== key) return p;
      // Tapping the nth circle fills circles 0..n, clears if already at n+1
      const current = p.foldCount ?? 0;
      const next = current === idx + 1 ? idx : idx + 1;

      // Handle timing chits (elapsed minutes since phase start)
      let timestamps = [...(p.foldTimestamps || [])];
      if (next > current) {
        // Filling: all newly filled circles get the same current timestamp
        const elapsed = p.startedAt ? Math.max(0, Math.floor((now - p.startedAt) / 60000)) : 0;
        for (let i = 0; i < next; i++) {
          if (timestamps[i] === null || timestamps[i] === undefined) {
            timestamps[i] = elapsed;
          }
        }
      } else {
        // Unfilling: purge timestamps for removed folds
        for (let i = next; i < (p.foldTimestamps?.length || 0); i++) {
          timestamps[i] = null;
        }
      }

      return { ...p, foldCount: next, foldTimestamps: timestamps };
    });
    await persistBake({ ...bake, phases });
    Haptics.selectionAsync();
  };

  const openReadingModal = (key: string) => {
    setReadingPhaseKey(key);
    if (key === "bulk_fermenting") {
      const checkInId = generateUuid();
      setActiveCheckInId(checkInId);
      const bulkPhase = bake?.phases.find(p => p.key === "bulk_fermenting");
      const state = bulkPhase?.bulkFermentState;
      const snapshotTimestamp = Date.now();
      const projectedTargetAt = state?.projectedTargetAt ?? null;
      const remainingSeconds = (projectedTargetAt !== null && typeof projectedTargetAt === "number" && isFinite(projectedTargetAt))
        ? Math.round((projectedTargetAt - snapshotTimestamp) / 1000)
        : null;

      const beforeSnapshot: BulkCheckInPredictionSnapshot = {
        id: generateUuid(),
        bakeSessionId: bake?.id ?? "",
        checkInId,
        readingId: null,
        snapshotType: "before",
        snapshotTimestamp,
        projectedTargetAt,
        remainingSeconds,
        confidenceScore: state?.confidenceScore ?? null,
        diagnosticCode: state?.diagnosticCode ?? null,
        diagnosticTraceId: null,
      };
      setActiveBeforeSnapshot(beforeSnapshot);
    } else {
      setActiveCheckInId(null);
      setActiveBeforeSnapshot(null);
    }
    setShowReadingModal(true);
  };

  const handleSaveReading = async (reading: Reading) => {
    if (!bake || !readingPhaseKey) return;
    const phases = bake.phases.map((p) => {
      if (p.key !== readingPhaseKey) return p;
      const updatedReadings = [...p.readings, reading];
      if (p.key === "bulk_fermenting") {
        const bulkReadings = updatedReadings as import("@/lib/recipeTypes").BulkFermentReading[];
        const updatedState = computeBulkFermentState(
          bulkReadings,
          p.bulkFermentState ?? {},
          bake.phases,
          p.startedAt,
          p.startVolume,
          bake.estimatorState?.targetTemp,
          bake.estimatorState
        );
        return { ...p, readings: updatedReadings, bulkFermentState: updatedState };
      }
      return { ...p, readings: updatedReadings };
    });

    let updatedBake: ActiveBake = { ...bake, phases };

    if (readingPhaseKey === "bulk_fermenting" && activeCheckInId && activeBeforeSnapshot) {
      const bulkPhaseAfter = updatedBake.phases.find(p => p.key === "bulk_fermenting");
      const newState = bulkPhaseAfter?.bulkFermentState;
      const snapshotTimestamp = Date.now();
      const projectedTargetAt = newState?.projectedTargetAt ?? null;
      const remainingSeconds = (projectedTargetAt !== null && typeof projectedTargetAt === "number" && isFinite(projectedTargetAt))
        ? Math.round((projectedTargetAt - snapshotTimestamp) / 1000)
        : null;

      const afterSnapshot: BulkCheckInPredictionSnapshot = {
        id: generateUuid(),
        bakeSessionId: bake.id,
        checkInId: activeCheckInId,
        readingId: reading.id,
        snapshotType: "after",
        snapshotTimestamp,
        projectedTargetAt,
        remainingSeconds,
        confidenceScore: newState?.confidenceScore ?? null,
        diagnosticCode: newState?.diagnosticCode ?? null,
        diagnosticTraceId: null,
      };

      try {
        const existingHistory = bake.bulkCheckInHistory || [];
        updatedBake.bulkCheckInHistory = [
          ...existingHistory,
          activeBeforeSnapshot,
          afterSnapshot,
        ];
      } catch (err) {
        if (__DEV__) {
          console.error("[recipeStorage] failed to record prediction history pair", err);
        }
      }
    }

    await persistBake(updatedBake);
    setShowReadingModal(false);
    setActiveCheckInId(null);
    setActiveBeforeSnapshot(null);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const deleteReading = (phaseKey: string, readingId: string) => {
    const doDelete = async () => {
      if (!bake) return;
      const phases = bake.phases.map((p) =>
        p.key === phaseKey
          ? { ...p, readings: p.readings.filter((r) => r.id !== readingId) }
          : p
      );
      await persistBake({ ...bake, phases });
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    };
    if (Platform.OS === "web") {
      doDelete();
    } else {
      Alert.alert("Delete reading?", "This reading will be permanently removed.", [
        { text: "Cancel", style: "cancel" },
        { text: "Delete", style: "destructive", onPress: doDelete },
      ]);
    }
  };

  const toggleExpandDone = (key: string) =>
    setExpandedDone((prev) => {
      const n = new Set(prev); n.has(key) ? n.delete(key) : n.add(key); return n;
    });

  const toggleExpandRecipeInfo = (key: string) =>
    setExpandedRecipeInfo((prev) => {
      const n = new Set(prev); n.has(key) ? n.delete(key) : n.add(key); return n;
    });

  /** Toggle expand/collapse of a pending phase card to preview its recipe info. */
  const toggleExpandPending = (key: string) =>
    setExpandedPending((prev) => {
      const n = new Set(prev); n.has(key) ? n.delete(key) : n.add(key); return n;
    });

  const updatePhaseStartVolume = async (key: string, value: string) => {
    if (!bake) return;
    const phases = bake.phases.map((p) => {
      if (p.key !== key) return p;
      let nextP = { ...p, startVolume: value };
      if (p.key === "bulk_fermenting") {
        const bulkReadings = p.readings as import("@/lib/recipeTypes").BulkFermentReading[];
        nextP.bulkFermentState = computeBulkFermentState(
          bulkReadings,
          p.bulkFermentState ?? {},
          bake.phases,
          p.startedAt,
          value, // Pass the NEW volume
          bake.estimatorState?.targetTemp, // Pass existing temp override
          bake.estimatorState // Pass formula overrides
        );
      }
      return nextP;
    });

    // Sync estimator state
    const nextEstimator = { ...bake.estimatorState, startVolume_ml: value };
    await persistBake({ ...bake, phases, estimatorState: nextEstimator });
  };

  const updatePhaseTargetTemp = async (key: string, value: string) => {
    if (!bake || key !== 'bulk_fermenting') return;

    const phases = bake.phases.map(p => {
      if (p.key !== 'bulk_fermenting') return p;
      const bulkReadings = p.readings as import("@/lib/recipeTypes").BulkFermentReading[];
      const updatedState = computeBulkFermentState(
        bulkReadings,
        p.bulkFermentState ?? {},
        bake.phases,
        p.startedAt,
        p.startVolume,
        value // Pass the NEW temp
      );
      return { ...p, bulkFermentState: updatedState };
    });

    const nextEstimator = { ...bake.estimatorState, targetTemp: value };
    await persistBake({ ...bake, phases, estimatorState: nextEstimator });
  };

  const handleSaveEstimatorFormula = async (state: import("@/lib/recipeTypes").BulkEstimatorState) => {
    if (!bake) return;

    // Refresh bulk state with new weights
    const phases = bake.phases.map(p => {
        if (p.key !== 'bulk_fermenting') return p;
        const bulkReadings = p.readings as import("@/lib/recipeTypes").BulkFermentReading[];
        const updatedState = computeBulkFermentState(
          bulkReadings,
          p.bulkFermentState ?? {},
          bake.phases,
          p.startedAt,
          p.startVolume,
          state.targetTemp,
          state // Pass the NEW overrides
        );
        return { ...p, bulkFermentState: updatedState };
      });

    await persistBake({ ...bake, phases, estimatorState: state });
  };

  const saveBakeNotes = async (text: string) => {
    if (!bake || completedPresentation) return;
    await persistBake({ ...bake, notes: text });
  };

  /** Open the notepad overlay, seeding the draft with the persisted notes. */
  const openNotesOverlay = () => {
    setOverlayDraft(bakeNotes);
    setShowNotesOverlay(true);
  };

  /** Save the draft, persist it, and close the overlay. */
  const saveNotesOverlay = async () => {
    setBakeNotes(overlayDraft);
    await saveBakeNotes(overlayDraft);
    setShowNotesOverlay(false);
  };

  const printBake = async () => {
    if (!bake) return;
    try { await printHtml(buildBakeHtml(bake, bakeNotes, completedCount)); }
    catch {}
  };

  const shareBakePdf = async () => {
    if (!bake) return;
    try { await shareHtmlAsPdf(buildBakeHtml(bake, bakeNotes, completedCount), `Share ${bake.recipeName} bake summary`); }
    catch { Alert.alert("Could not share PDF", "Something went wrong while generating the PDF. Please try again."); }
  };

  // ── Derived values ─────────────────────────────────────────────────────────

  const activePhase = bake?.phases.find((p) => p.startedAt && !p.completedAt);
  const completedCount = bake?.phases.filter((p) => p.completedAt).length ?? 0;
  const allDone = !!bake && completedCount === bake.phases.length && bake.phases.length > 0;
  const availablePhases = editingRecipe
    ? PHASE_DEFINITIONS.filter((d) => !editingRecipe.phases.find((p) => p.key === d.key))
    : [];

  // Is the source recipe newer than the bake start? (item 5)
  const recipeStale = !!bake && (() => {
    const sourceRecipe = recipes.find((r) => r.id === bake.recipeId);
    return !!(sourceRecipe?.updatedAt && sourceRecipe.updatedAt > bake.startedAt);
  })();

  // Available category groups for phase picker (only categories with remaining phases)
  const availableCategories = PHASE_CATEGORIES.map((cat) => ({
    ...cat,
    phases: cat.phases.filter((d) => availablePhases.some((a) => a.key === d.key)),
  })).filter((cat) => cat.phases.length > 0);

// ── Inoculation anchor: the last mixing phase that contains flour/starter
// (fermentolysing > incorporating > building_levain, in priority order).
// Used to attach the inoculation% badge to the right phase card.
const INOCULATION_ANCHOR_PRIORITY = ["fermentolysing", "incorporating", "building_levain"] as const;
const inoculationAnchorKey: string | null = (() => {
  if (!bake) return null;
  const bakePhaseKeys = new Set(bake.phases.filter(p => !!p).map((p) => p.key));
  return INOCULATION_ANCHOR_PRIORITY.find((k) => bakePhaseKeys.has(k)) ?? null;
})();

// Eagerly calculate inoculation% from ingredient text (available before any reading).
// After the first bulk reading the engine also stores this on bulkFermentState;
// we use the eager value here so the badge appears as soon as the phase is active.
const inoculationPercent: 10 | 20 | 30 | null = bake
  ? estimateInoculationPercent(bake.phases)
  : null;

// Helper for local migration (can be moved to recipeUtils later)
function textToCheckableLines(text: string, prefix: string): CheckableLine[] {
   const lines = (!text || typeof text !== 'string')
      ? []
      : text.split('\n').map(s => s.trim()).filter(s => s.length > 0);

  // Always return at least one empty line if input was empty
  if (lines.length === 0) {
    return [{
      id: `${prefix}-empty`,
      text: '',
      is_checked: false,
      sort_order: 0,
    }];
  }

  return lines.map((line, idx) => ({
    id: `${prefix}-${idx}`,
    text: line,
    is_checked: false,
    sort_order: idx,
  }));
}

  // ══════════════════════════════════════════════════════════════════════════
  // RENDER
  // ══════════════════════════════════════════════════════════════════════════

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>

      {/* ── Transient Share Intent Banner Proof (Issue #65 — Step 8A) ─────── */}
      <TransientShareBanner
        payload={transientSharePayload}
        onDismiss={dismissTransientShare}
        onReview={handleReviewTransientPayload}
        isExtracting={isExtracting}
      />

      {/* ── Top section toggle ─────────────────────────────────────────────── */}
      <View
        style={[
          s.sectionToggleWrap,
          {
            paddingTop: insets.top + webTop + 16,
            paddingHorizontal: 20,
            backgroundColor: colors.background,
            borderBottomColor: colors.border,
          },
        ]}
      >
        {/* ── Top section toggle — one step highlights both tabs ── */}
        <TourStep  order={15} name="recipe-pages">
          <CopilotView>
            <View style={[s.sectionToggle, { backgroundColor: colors.muted, borderColor: colors.border }]}>
              {(["builder", "runner"] as const).map((sec) => (
                <Pressable
                  key={sec}
                  onPress={() => { setSection(sec); Haptics.selectionAsync(); }}
                  style={[
                    s.sectionBtn,
                    section === sec && { backgroundColor: colors.card, shadowColor: "#000", shadowOpacity: 0.06, shadowRadius: 4, shadowOffset: { width: 0, height: 1 }, elevation: 2 },
                  ]}
                >
                  <Text style={[s.sectionBtnText, { color: section === sec ? colors.foreground : colors.mutedForeground, fontFamily: section === sec ? fonts.sansSemiBold : fonts.sans }]}>
                    {sec === "builder" ? "Recipe Builder" : "Recipe Runner"}
                  </Text>
                </Pressable>
              ))}
            </View>
          </CopilotView>
        </TourStep>

        {section === "runner" && (
          <View style={{ marginTop: 12, paddingHorizontal: 4 }}>
            <BakeSelectorTabs
              bakes={bakes}
              activeBakeId={activeBakeId}
              onSelectBake={(id) => {
                setCompletedPresentation(null);
                setActiveBakeId(id);
                setSelectedRecipe(null);
                Haptics.selectionAsync();
              }}
              onNewBake={() => {
                setCompletedPresentation(null);
                setActiveBakeId(null);
                setSelectedRecipe(null);
                setShowRecipePicker(true);
                Haptics.selectionAsync();
              }}
              elapsed1={elapsed1}
              elapsed2={elapsed2}
            />
          </View>
        )}
      </View>

      {/* ═══════════════════════════════════════════════════════════════════ */}
      {/* BUILDER SUBCARD NAV & VIEWS                                         */}
      {/* ═══════════════════════════════════════════════════════════════════ */}

      {section === "builder" && !editingRecipe && (
        <View style={{ marginTop: 12, paddingHorizontal: 20 }}>
          <View style={[s.subcardContainer, { backgroundColor: colors.muted, borderColor: colors.border }]}>
            <Pressable
              onPress={() => handleSwitchBuilderSubcard("candidates")}
              style={[
                s.subcardTab,
                builderSubcard === "candidates" && {
                  backgroundColor: colors.card,
                  shadowColor: "#000",
                  shadowOpacity: 0.06,
                  shadowRadius: 4,
                  shadowOffset: { width: 0, height: 1 },
                  elevation: 2,
                },
              ]}
              testID="candidates-subcard-tab"
            >
              <Text style={[s.subcardTitle, { color: builderSubcard === "candidates" ? colors.foreground : colors.mutedForeground, fontFamily: builderSubcard === "candidates" ? fonts.sansSemiBold : fonts.sans }]}>
                Candidates {candidates.length > 0 ? `(${candidates.length})` : ""}
              </Text>
              <Text style={[s.subcardSubtitle, { color: colors.mutedForeground }]}>
                Awaiting review
              </Text>
            </Pressable>

            <Pressable
              onPress={() => handleSwitchBuilderSubcard("theories")}
              style={[
                s.subcardTab,
                builderSubcard === "theories" && {
                  backgroundColor: colors.card,
                  shadowColor: "#000",
                  shadowOpacity: 0.06,
                  shadowRadius: 4,
                  shadowOffset: { width: 0, height: 1 },
                  elevation: 2,
                },
              ]}
              testID="theories-subcard-tab"
            >
              <Text style={[s.subcardTitle, { color: builderSubcard === "theories" ? colors.foreground : colors.mutedForeground, fontFamily: builderSubcard === "theories" ? fonts.sansSemiBold : fonts.sans }]}>
                Theories
              </Text>
              <Text style={[s.subcardSubtitle, { color: colors.mutedForeground }]}>
                Working recipes
              </Text>
            </Pressable>
          </View>
        </View>
      )}

      {section === "builder" && !editingRecipe && builderSubcard === "theories" && (
        <RecipeBuilderListView
          recipes={recipes}
          displayedRecipes={displayedRecipes}
          populatedLetters={populatedLetters}
          letterFilter={letterFilter}
          refreshing={refreshing}
          onNewRecipe={openNewRecipe}
          onEditRecipe={openEditRecipe}
          onPrintRecipe={printRecipe}
          onShareRecipe={shareAsPdf}
          onDuplicateRecipe={duplicateRecipe}
          onSetLetterFilter={setLetterFilter}
          onRefresh={refresh}
        />
      )}

      {section === "builder" && !editingRecipe && builderSubcard === "candidates" && (
        <ScrollView
          contentContainerStyle={{
            paddingTop: 24,
            paddingBottom: insets.bottom + tabBarPad + 60,
            paddingHorizontal: 20,
          }}
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets={true}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={refresh}
              tintColor={colors.mutedForeground}
            />
          }
        >
          <Animated.View entering={FadeIn.duration(300)}>
            <View style={[s.listHeader, { marginBottom: 16 }]}>
              <Text selectable={true} style={[s.sectionTitle, { color: colors.foreground }]}>
                Candidates
              </Text>
              <Pressable
                onPress={() => setShowPasteModal(true)}
                style={({ pressed }) => [
                  s.addBtn,
                  { backgroundColor: colors.primary, opacity: pressed ? 0.8 : 1 },
                ]}
                testID="paste-recipe-candidate-btn"
              >
                <Feather name="plus" size={14} color={colors.primaryForeground} />
                <Text style={[s.addBtnText, { color: colors.primaryForeground }]}>
                  Paste Recipe Candidate
                </Text>
              </Pressable>
            </View>

            {candidateLoadMessage ? (
              <View style={[s.emptyCard, { borderColor: colors.border, backgroundColor: colors.card, padding: 24, alignItems: 'center', borderRadius: radius.lg, marginBottom: 12 }]} testID="candidate-pending-share">
                <Text style={[s.emptyTitle, { color: colors.foreground, textAlign: 'center', ...typography.titleMd }]}>Candidate loading needs attention</Text>
                <Text style={[s.emptyBody, { color: colors.mutedForeground, textAlign: 'center', marginTop: 8, ...typography.bodySm }]}>{candidateLoadMessage}</Text>
                <Pressable onPress={reloadCandidates} testID="retry-pending-share" style={[s.reviewBtn, { marginTop: 16, paddingVertical: 8, paddingHorizontal: 16, borderRadius: radius.md, backgroundColor: colors.primary }]}>
                  <Text style={[s.reviewBtnText, { color: colors.primaryForeground, fontSize: 12 }]}>Retry</Text>
                </Pressable>
              </View>
            ) : null}

            {candidates.length === 0 && !candidateLoadMessage ? (
              <View style={[s.emptyCard, { borderColor: colors.border, backgroundColor: colors.card, padding: 32, alignItems: 'center', borderRadius: radius.lg, marginHorizontal: 0 }]}>
                <Feather name="check-circle" size={28} color={colors.mutedForeground} />
                <Text selectable={true} style={[s.emptyTitle, { color: colors.foreground, marginTop: 12, ...typography.titleMd }]}>All caught up.</Text>
                <Text selectable={true} style={[s.emptyBody, { color: colors.mutedForeground, textAlign: 'center', marginTop: 4, ...typography.bodySm }]}>
                  No pending candidates awaiting review.
                </Text>
              </View>
            ) : (
              <View style={{ gap: 12 }}>
                {candidates.map((item, idx) => {
                  const candidateObj =
                    item.extractionResult.status === 'single_candidate'
                      ? item.extractionResult.candidate
                      : item.extractionResult.status === 'multiple_candidates'
                      ? item.extractionResult.candidates[0]
                      : null;

                  if (!candidateObj) return null;
                  const sharedAtText = formatCandidateSharedAt(item.sharedAt);

                  return (
                    <View
                      key={item.id || `candidate-${idx}`}
                      style={[s.candidateCard, { backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1, borderRadius: radius.lg, padding: 16, flexDirection: 'row', alignItems: 'center' }]}
                      testID={idx === 0 ? "candidate-card" : `candidate-card-${idx}`}
                    >
                      <View style={{ flex: 1 }}>
                        <Text selectable={true} style={[s.candidateName, { color: colors.foreground, ...typography.cardTitle }]}>
                          {candidateObj.name}
                        </Text>
                        {sharedAtText ? (
                          <Text style={[s.candidateSharedAt, { color: colors.mutedForeground, marginTop: 2, ...typography.metaLabel }]} testID="candidate-shared-at">
                            {sharedAtText}
                          </Text>
                        ) : null}
                      </View>

                      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                        <Pressable
                          style={[s.discardCardBtn, { paddingVertical: 8, paddingHorizontal: 12, borderRadius: radius.md, backgroundColor: colors.muted }]}
                          onPress={() => handlePromptDiscardCard(item)}
                          testID={idx === 0 ? "discard-candidate-card-btn" : `discard-candidate-card-btn-${idx}`}
                        >
                          <Text style={[s.discardCardBtnText, { color: colors.foreground, fontSize: 12 }]}>Discard</Text>
                        </Pressable>

                        <Pressable
                          style={[s.reviewBtn, { paddingVertical: 8, paddingHorizontal: 14, borderRadius: radius.md, backgroundColor: colors.primary }]}
                          onPress={() => handleOpenCandidateReview(item)}
                          testID={idx === 0 ? "review-candidate-btn" : `review-candidate-btn-${idx}`}
                        >
                          <Text style={[s.reviewBtnText, { color: colors.primaryForeground, fontSize: 12 }]}>Review</Text>
                        </Pressable>
                      </View>
                    </View>
                  );
                })}
              </View>
            )}

            <CandidateReviewController
              ref={reviewControllerRef}
              visible={showCandidateReviewModal}
              candidateId={selectedCandidate?.id}
              extractionResult={selectedCandidate ? selectedCandidate.extractionResult : null}
              onSaveSuccess={handleSaveCandidateSuccess}
              onDiscard={handleDiscardCandidate}
            />

            <PasteCandidateModal
              visible={showPasteModal}
              onClose={() => setShowPasteModal(false)}
              onExtractSuccess={async () => {
                setShowPasteModal(false);
                await reloadCandidates();
              }}
            />
          </Animated.View>
        </ScrollView>
      )}

    {/* ── Builder edit view ──────────────────────────────────────────────── */}
    {section === "builder" && !!editingRecipe && (
      <RecipeBuilderEditView
        editingRecipe={editingRecipe}
        isNewRecipe={isNewRecipe}
        availablePhaseCount={availablePhases.length}
        onChangeName={updateEditName}
        onChangeOverview={(v) =>
          setEditingRecipe((prev) => prev ? { ...prev, overview: v } : prev)
        }
        onChangeYield={(t) => setEditingRecipe({ ...editingRecipe, yieldValue: t })}
        onUpdatePhaseField={updatePhaseField}
        onRemovePhase={removePhaseFromEdit}
        onOpenPhasePicker={() => setShowPhasePicker(true)}
        onSave={saveRecipe}
        onCancel={cancelEdit}
        onDuplicate={() => duplicateRecipe(editingRecipe)}
        onDelete={deleteRecipe}
      />
    )}

      {/* ═══════════════════════════════════════════════════════════════════ */}
      {/* RUNNER SECTION                                                      */}
      {/* ═══════════════════════════════════════════════════════════════════ */}

        {/* ── Runner: setup (no active bake) ───────────────────────────────── */}
        {section === "runner" && !bake && (
          <RecipeRunnerSetupView
            hasRecipes={recipes.length > 0}
            refreshing={refreshing}
            onOpenRecipePicker={() => setShowRecipePicker(true)}
            onGoToBuilder={() => setSection("builder")}
            onCreateRecipe={() => { setSection("builder"); openNewRecipe(); }}
            onRefresh={refresh}
          />
        )}

        {/* ── Runner: active bake ───────────────────────────────────────────── */}
        {section === "runner" && !!bake && (
          <RecipeRunnerActiveView
            bake={bake}
            readOnly={!!completedPresentation}
            recipeVersionLabel={recipes.find((recipe) => recipe.id === bake.recipeId)?.versionLabel}
            elapsed={elapsed}
            scaleMultiplier={scaleMultiplier}
            refreshing={refreshing}
            bakeNotes={bakeNotes}
            overlayDraft={overlayDraft}
            showNotesOverlay={showNotesOverlay}
            activePhase={activePhase}
            allDone={allDone}
            completedCount={completedCount}
            recipeStale={recipeStale}
            inoculationAnchorKey={inoculationAnchorKey}
            inoculationPercent={inoculationPercent}
            expandedDone={expandedDone}
            expandedRecipeInfo={expandedRecipeInfo}
            expandedPending={expandedPending}
            recentlyCompletedKey={recentlyCompletedKey}
            nextHighlightKey={nextHighlightKey}
            copiedIngredientsKey={copiedIngredientsKey}
            phaseStartVolumes={phaseStartVolumes}
            phaseTargetTemps={phaseTargetTemps}
            scrollRef={runnerScrollRef}
            phaseCardYOffsets={phaseCardYOffsets}
            phasesContainerY={phasesContainerY}
            onScaleChange={(m) => { setScaleMultiplier(m); Haptics.selectionAsync(); }}
            onStartPhase={startPhase}
            onCompletePhase={completePhase}
            onToggleExpandDone={toggleExpandDone}
            onToggleExpandRecipeInfo={toggleExpandRecipeInfo}
            onToggleExpandPending={toggleExpandPending}
            onOpenReadingModal={openReadingModal}
            onDeleteReading={deleteReading}
            onIncrementFold={toggleFold}
            onStartVolumeChange={(key, v) => setPhaseStartVolumes((prev) => ({ ...prev, [key]: v }))}
            onStartVolumeCommit={updatePhaseStartVolume}
            onTargetTempChange={(key, v) => setPhaseTargetTemps((prev) => ({ ...prev, [key]: v }))}
            onTargetTempCommit={updatePhaseTargetTemp}
            onSaveEstimatorFormula={handleSaveEstimatorFormula}
            onCopyIngredients={async (key) => {
              const phase = bake.phases.find((p) => p.key === key);
              if (!phase) return;
              const ingredientsText = Array.isArray(phase.ingredients)
                ? phase.ingredients.map(i => i.text).join("\n")
                : phase.ingredients || "";
              const text = scalePhaseText(ingredientsText, scaleMultiplier);
              await Clipboard.setStringAsync(text);
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setCopiedIngredientsKey(key);
              setTimeout(() => setCopiedIngredientsKey(null), 2000);
            }}
            onShareSpec={sharePhaseAsPdf}
            onAbandonBake={resetBake}
            onPrint={printBake}
            onSharePdf={shareBakePdf}
            onOpenNotesOverlay={openNotesOverlay}
            onSaveNotesOverlay={saveNotesOverlay}
            onCloseNotesOverlay={() => setShowNotesOverlay(false)}
            onOverlayDraftChange={setOverlayDraft}
            onRefresh={refresh}
            sessionChecks={sessionChecks}
            onToggleLineCheck={toggleLineCheck}
          />
        )}

      {/* ═══════════════════════════════════════════════════════════════════ */}
      {/* PHASE PICKER MODAL (builder "Add Phase")                            */}
      {/* ═══════════════════════════════════════════════════════════════════ */}

      <PhasePickerModal
        visible={showPhasePicker}
        availableCategories={availableCategories}
        onConfirm={handleConfirmPhases}
        onClose={() => setShowPhasePicker(false)}
      />

      {/* ═══════════════════════════════════════════════════════════════════ */}
      {/* RECIPE PICKER MODAL (runner "Select Recipe")                        */}
      {/* ═══════════════════════════════════════════════════════════════════ */}

      <RecipePickerModal
        visible={showRecipePicker}
        recipes={recipes}
        onSelect={selectRecipeForRun}
        onClose={() => setShowRecipePicker(false)}
      />

      {/* ═══════════════════════════════════════════════════════════════════ */}
      {/* READING MODAL                                                       */}
      {/* ═══════════════════════════════════════════════════════════════════ */}

  <ReadingModal
    visible={showReadingModal}
    phaseName={bake?.phases.find((p) => p.key === readingPhaseKey)?.name}
    showVolumeField={VOLUME_TRACKING_PHASE_KEYS.has(readingPhaseKey ?? "")}
    isBulkPhase={readingPhaseKey === "bulk_fermenting"}
    onSave={handleSaveReading}
    onClose={() => setShowReadingModal(false)}
  />

      {/* ═══════════════════════════════════════════════════════════════════ */}
      {/* BAKER REVIEW MODAL (Step 8C Unverified Import Boundary)           */}
      {/* ═══════════════════════════════════════════════════════════════════ */}

      <BakerReviewModal
        visible={showReviewModal}
        extractionResult={extractionResult}
        onSaveConfirmed={handleSaveConfirmedRecipe}
        onDiscard={handleDiscardReview}
      />

      {showNudge && (
        <NudgeBanner
          onNameMyData={() => setShowAuthModal(true)}
          onDismiss={() => setShowNudge(false)}
        />
      )}
      <AuthModal
        visible={showAuthModal}
        currentUser={currentUser}
        onClose={() => setShowAuthModal(false)}
        onAuthChange={(user) => {
          setCurrentUser(user);
          if (user) setShowNudge(false);
        }}
      />
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const s = StyleSheet.create({
  // ── Section toggle — the only styles recipe.tsx renders directly ─────────
  // All other UI is delegated to RecipeBuilderListView, RecipeBuilderEditView,
  // RecipeRunnerSetupView, RecipeRunnerActiveView, and the modal components.
  sectionToggleWrap: {
    paddingBottom: spacing.md,               // 16
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  sectionToggle: {
    flexDirection: "row",
    borderRadius: radius.lg,                 // 12
    borderWidth: 1,
    padding: 3,
    gap: 3,
  },
  sectionBtn: {
    flex: 1,
    paddingVertical: spacing.sm,             // 8
    borderRadius: radius.md,                 // 8
    alignItems: "center",
    justifyContent: "center",
  },
  sectionBtnText: {
    fontSize: 14,
    // fontFamily set inline — fonts.sansSemiBold when active, fonts.sans when inactive
  },
  subcardContainer: {
    flexDirection: "row",
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: 3,
    gap: 3,
    height: 64,
  },
  subcardTab: {
    flex: 1,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 8,
  },
  subcardTitle: {
    fontSize: 13,
    textAlign: 'center',
  },
  subcardSubtitle: {
    fontSize: 11,
    marginTop: 1,
    textAlign: 'center',
  },
  listHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: { ...typography.titleMd },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: radius.md,
  },
  addBtnText: {
    fontFamily: fonts.sansSemiBold,
    fontSize: 12,
  },
  emptyCard: {
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: 32,
    alignItems: 'center',
  },
  emptyTitle: { ...typography.titleMd, marginTop: 12 },
  emptyBody: { ...typography.bodySm, textAlign: 'center', marginTop: 4 },
  candidateCard: {
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
  },
  candidateName: { ...typography.cardTitle },
  candidateSharedAt: { ...typography.metaLabel, marginTop: 2 },
  discardCardBtn: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: radius.md,
  },
  discardCardBtnText: { fontSize: 12 },
  reviewBtn: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: radius.md,
  },
  reviewBtnText: { fontSize: 12 },
});