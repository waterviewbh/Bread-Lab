import AsyncStorage from "@react-native-async-storage/async-storage";
import { api } from "@/lib/api";
import { archiveBakeWithDiagnostics, loadAll, loadRunnerSlots, completeBakePhaseHandoff, upsertBakeRemote } from "@/lib/recipeStorage";
import { BAKE_HISTORY_KEY, BAKE_KEY, BAKE_SLOTS_KEY, ActiveBake } from "@/lib/recipeTypes";
import { getOwnerStorageKey } from "@/lib/storageUtils";

let mockStore: Record<string, string> = {};

jest.mock("@react-native-async-storage/async-storage", () => ({
  getItem: jest.fn(async (key: string) => mockStore[key] || null),
  setItem: jest.fn(async (key: string, value: string) => {
    mockStore[key] = value;
  }),
  removeItem: jest.fn(async (key: string) => {
    delete mockStore[key];
  }),
  clear: jest.fn(async () => {
    mockStore = {};
  }),
}));

describe("Issue #69 — Bake Reset vs History Archival Suite", () => {
  beforeEach(async () => {
    jest.restoreAllMocks();
    jest.clearAllMocks();
    mockStore = {};
    await AsyncStorage.clear();
  });

  it("1. Completed bakes successfully archive to BAKE_HISTORY_KEY via archiveBakeWithDiagnostics", async () => {
    const mockBake: ActiveBake = {
      id: "bake-123",
      recipeId: "rec-1",
      recipeName: "Sourdough Bread",
      startedAt: Date.now() - 3600000,
      completedAt: Date.now(),
      status: "completed",
      phases: [{ key: "baking", name: "Baking", ingredients: [], instructions: [], startedAt: 1, completedAt: 2, readings: [] }],
      yieldValue: "1",
    };

    const callbacks = {
      reportSyncStart: jest.fn(),
      reportSyncSuccess: jest.fn(),
      reportSyncFailure: jest.fn(),
    };

    await AsyncStorage.setItem(getOwnerStorageKey(BAKE_KEY, "anonymous"), JSON.stringify([mockBake]));
    await archiveBakeWithDiagnostics(mockBake, callbacks);
    await archiveBakeWithDiagnostics(mockBake, callbacks);
    expect(JSON.parse((await AsyncStorage.getItem(getOwnerStorageKey(BAKE_KEY, "anonymous")))!)).toEqual([]);

    const raw = await AsyncStorage.getItem(getOwnerStorageKey(BAKE_HISTORY_KEY, "anonymous"));
    const parsed = JSON.parse(raw || "[]");
    expect(parsed.length).toBe(1);
    expect(parsed[0].id).toBe("bake-123");
    expect(parsed[0].status).toBe("completed");
    expect(parsed[0].reviewStatus).toBe("awaiting_review");
    expect(JSON.parse((await AsyncStorage.getItem(getOwnerStorageKey(BAKE_SLOTS_KEY, "anonymous")))!)).toEqual(["bake-123", null]);
    expect((await loadRunnerSlots([])).map(item => item?.id)).toEqual(["bake-123", undefined]);
  });

  it("retries a remote failure with the same History identity and timestamps", async () => {
    const bake: ActiveBake = {
      id: "retry-bake", recipeId: "recipe", recipeName: "Loaf", userId: "anonymous",
      startedAt: 1, completedAt: 2, status: "completed", yieldValue: "1",
      phases: [{ key: "baking", name: "Baking", ingredients: [], instructions: [], startedAt: 1, completedAt: 2, readings: [] }],
    };
    const upsert = jest.spyOn(api.history.bakes, "upsert")
      .mockRejectedValueOnce(new Error("offline"))
      .mockImplementation(async (body: any) => body);
    const callbacks = { reportSyncStart: jest.fn(), reportSyncSuccess: jest.fn(), reportSyncFailure: jest.fn() };
    await archiveBakeWithDiagnostics(bake, callbacks);
    const historyKey = getOwnerStorageKey(BAKE_HISTORY_KEY, "anonymous");
    const first = JSON.parse((await AsyncStorage.getItem(historyKey))!)[0];
    await archiveBakeWithDiagnostics(bake, callbacks);
    const after = JSON.parse((await AsyncStorage.getItem(historyKey))!);
    expect(after).toHaveLength(1);
    expect(after[0]).toEqual(first);
    expect(upsert).toHaveBeenCalledTimes(2);
    expect(upsert.mock.calls[0][0].savedAt).toBe(first.savedAt);
    expect(upsert.mock.calls[1][0].savedAt).toBe(first.savedAt);
    expect(upsert.mock.calls[0][0].completedAt).toBe(first.completedAt);
    expect(upsert.mock.calls[1][0].completedAt).toBe(first.completedAt);
    expect(callbacks.reportSyncFailure).toHaveBeenCalledTimes(1);
    expect(callbacks.reportSyncSuccess).toHaveBeenCalledTimes(1);
  });

  it("rejects a foreign bake without writing into the current account", async () => {
    jest.spyOn(require("@/lib/auth"), "getStoredToken").mockResolvedValue("account-a");
    const bake: ActiveBake = {
      id: "foreign-bake", userId: "account-b", recipeId: "recipe", recipeName: "Loaf",
      startedAt: 1, completedAt: 2, status: "completed",
      phases: [{ key: "baking", name: "Baking", ingredients: [], instructions: [], startedAt: 1, completedAt: 2, readings: [] }],
    };
    await expect(archiveBakeWithDiagnostics(bake, {
      reportSyncStart: jest.fn(), reportSyncSuccess: jest.fn(), reportSyncFailure: jest.fn(),
    })).rejects.toThrow(/owner/);
    expect(await AsyncStorage.getItem(getOwnerStorageKey(BAKE_HISTORY_KEY, "account-a"))).toBeNull();
    expect(await AsyncStorage.getItem(getOwnerStorageKey(BAKE_HISTORY_KEY, "account-b"))).toBeNull();
  });

  it("does not remove an active bake when local history archival fails", async () => {
    const bake: ActiveBake = {
      id: "failed-archive", recipeId: "recipe", recipeName: "Loaf", userId: "anonymous",
      startedAt: 1, completedAt: 2, status: "completed", yieldValue: "1",
      phases: [{ key: "baking", name: "Baking", ingredients: [], instructions: [], startedAt: 1, completedAt: 2, readings: [] }],
    };
    const activeKey = getOwnerStorageKey(BAKE_KEY, "anonymous");
    const historyKey = getOwnerStorageKey(BAKE_HISTORY_KEY, "anonymous");
    await AsyncStorage.setItem(activeKey, JSON.stringify([bake]));
    jest.spyOn(AsyncStorage, "setItem").mockImplementationOnce(async (key, value) => {
      if (key === historyKey) throw new Error("disk failed");
      mockStore[key] = value;
    });
    await expect(archiveBakeWithDiagnostics(bake, {
      reportSyncStart: jest.fn(), reportSyncSuccess: jest.fn(), reportSyncFailure: jest.fn(),
    })).rejects.toThrow("disk failed");
    expect(JSON.parse((await AsyncStorage.getItem(activeKey))!)).toEqual([bake]);
    expect(await AsyncStorage.getItem(historyKey)).toBeNull();
  });
  it("does not recover a remote active bake over an explicitly empty local slot", async () => {
    jest.spyOn(require("@/lib/auth"), "getStoredToken").mockResolvedValue("account-a");
    jest.spyOn(require("@/lib/deviceId"), "getDeviceId").mockResolvedValue("device-a");
    jest.spyOn(api.recipes, "list").mockResolvedValue([]);
    const active = jest.spyOn(api.history.bakes, "active").mockResolvedValue(null);
    await AsyncStorage.setItem(getOwnerStorageKey(BAKE_KEY, "account-a"), "[]");
    expect((await loadAll()).bakes).toEqual([]);
    expect(active).not.toHaveBeenCalled();
  });

  it("recovers remote work only when the local active key is absent", async () => {
    jest.spyOn(require("@/lib/auth"), "getStoredToken").mockResolvedValue("account-a");
    jest.spyOn(require("@/lib/deviceId"), "getDeviceId").mockResolvedValue("device-a");
    jest.spyOn(api.recipes, "list").mockResolvedValue([]);
    const active = jest.spyOn(api.history.bakes, "active").mockResolvedValue({
      id: "remote-bake", userId: "account-a", deviceId: "device-a",
      recipeId: "recipe", recipeName: "Loaf", startedAt: 1,
      phases: [{ key: "baking", name: "Baking", startedAt: 1, ingredients: [], instructions: [] }],
    } as any);
    expect((await loadAll()).bakes.map(b => b.id)).toEqual(["remote-bake"]);
    expect(active).toHaveBeenCalled();
  });

  it("does not send a stale active write after a local History handoff", async () => {
    jest.spyOn(require("@/lib/auth"), "getStoredToken").mockResolvedValue("account-a");
    const bake: ActiveBake = {
      id: "finished", userId: "account-a", recipeId: "recipe", recipeName: "Loaf",
      startedAt: 1, completedAt: 2, status: "completed",
      phases: [{ key: "baking", name: "Baking", startedAt: 1, completedAt: 2, ingredients: [], instructions: [], readings: [] }],
    };
    await AsyncStorage.setItem(getOwnerStorageKey(BAKE_HISTORY_KEY, "account-a"), JSON.stringify([{ ...bake, savedAt: 3 }]));
    const upsert = jest.spyOn(api.history.bakes, "upsert");
    await upsertBakeRemote(bake);
    expect(upsert).not.toHaveBeenCalled();
  });



  it("hands off a final phase locally while offline and remains idempotent", async () => {
    const bake: ActiveBake = {
      id: "phase-handoff", userId: "anonymous", recipeId: "recipe", recipeName: "Loaf",
      startedAt: 1, status: "active",
      phases: [{ key: "baking", name: "Baking", startedAt: 1, ingredients: [], instructions: [], readings: [] }],
    };
    const activeKey = getOwnerStorageKey(BAKE_KEY, "anonymous");
    const historyKey = getOwnerStorageKey(BAKE_HISTORY_KEY, "anonymous");
    await AsyncStorage.setItem(activeKey, JSON.stringify([bake]));
    jest.spyOn(api.history.bakes, "upsert").mockRejectedValue(new Error("offline"));
    const callbacks = { reportSyncStart: jest.fn(), reportSyncSuccess: jest.fn(), reportSyncFailure: jest.fn() };
    const result = await completeBakePhaseHandoff(bake, "baking", callbacks);
    expect(result.handedOff).toBe(true);
    expect(JSON.parse((await AsyncStorage.getItem(activeKey))!)).toEqual([]);
    expect(JSON.parse((await AsyncStorage.getItem(historyKey))!)[0]).toMatchObject({
      id: bake.id, reviewStatus: "awaiting_review", status: "completed",
    });
    const retry = await completeBakePhaseHandoff(bake, "baking", callbacks);
    expect(retry.bake.completedAt).toBe(result.bake.completedAt);
    expect(JSON.parse((await AsyncStorage.getItem(historyKey))!)).toHaveLength(1);
    expect(JSON.parse((await AsyncStorage.getItem(getOwnerStorageKey(BAKE_SLOTS_KEY, "anonymous")))!)).toEqual([bake.id, null]);
    expect((await loadRunnerSlots([])).map(item => item?.id)).toEqual([bake.id, undefined]);
  });


  it.each([false, true])("keeps the active bake when History readback fails (existing=%s)", async (existing) => {
    const bake: ActiveBake = {
      id: "verify-handoff", userId: "anonymous", recipeId: "recipe", recipeName: "Loaf",
      startedAt: 1, completedAt: 2, status: "completed", notes: "retain",
      phases: [{ key: "baking", name: "Baking", startedAt: 1, completedAt: 2, ingredients: [], instructions: [], readings: [] }],
    };
    const activeKey = getOwnerStorageKey(BAKE_KEY, "anonymous");
    const historyKey = getOwnerStorageKey(BAKE_HISTORY_KEY, "anonymous");
    await AsyncStorage.setItem(activeKey, JSON.stringify([bake]));
    if (existing) await AsyncStorage.setItem(historyKey, JSON.stringify([{ ...bake, savedAt: 3, reviewStatus: "awaiting_review" }]));
    let historyReads = 0;
    jest.spyOn(AsyncStorage, "getItem").mockImplementation(async key => {
      if (key === historyKey && ++historyReads === 2) return null;
      return mockStore[key] ?? null;
    });
    await expect(archiveBakeWithDiagnostics(bake, {
      reportSyncStart: jest.fn(), reportSyncSuccess: jest.fn(), reportSyncFailure: jest.fn(),
    })).rejects.toThrow(/could not be verified/);
    expect(JSON.parse((await AsyncStorage.getItem(activeKey))!)).toEqual([bake]);
  });

});
