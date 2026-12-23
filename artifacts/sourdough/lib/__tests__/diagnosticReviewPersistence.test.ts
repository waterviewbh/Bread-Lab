import AsyncStorage from "@react-native-async-storage/async-storage";
import { api } from "../api";
import { loadRunnerSlots, updateBakeOutcomeInHistory, writeBakeLocal, writeBakesLocal } from "../recipeStorage";
import { APP_STORAGE_KEYS, getOwnerStorageKey } from "../storageUtils";
import { BAKE_KEY, BAKE_SLOTS_KEY } from "../recipeTypes";

const owner = "review-owner";
const bakeId = "1786703077164";
const bake = {
  id: bakeId, userId: owner, recipeId: "recipe-owned-elsewhere",
  recipeName: "Test Loaf #2", startedAt: 1786703077164,
  savedAt: 1786819686111, completedAt: 1786800000000, status: "completed", phases: [
    { key: "bulk_fermenting", name: "Bulk", readings: [{ id: "reading-1", note: "kept" }] },
  ], notes: "keep observations", outcome: {},
};
const outcome: any = {
  crumbScore: 4, crustScore: 3, flavorScore: 5, overallScore: 4,
  defects: [], reflectionNotes: "reviewed",
};

describe("Diagnostic review persistence", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.restoreAllMocks();
    jest.spyOn(require("../auth"), "getStoredToken").mockResolvedValue(owner);
    jest.spyOn(require("../deviceId"), "getDeviceId").mockResolvedValue("review-device");
  });

  it("reviews a flat-cache bake, verifies cloud save, and retains history data", async () => {
    await AsyncStorage.setItem(APP_STORAGE_KEYS.BAKE_HISTORY, JSON.stringify([bake]));
    const list = jest.spyOn(api.history.bakes, "list").mockResolvedValue([{
      ...bake, deviceId: "original-device", yield_value: 1, inProgress: false,
    } as any]);
    const upsert = jest.spyOn(api.history.bakes, "upsert").mockImplementation(async (body: any) => body);
    await updateBakeOutcomeInHistory(bakeId, outcome);
    expect(list).toHaveBeenCalledWith("review-device", owner);
    expect(upsert).toHaveBeenCalledWith(expect.objectContaining({
      id: bakeId, userId: owner, deviceId: "original-device", outcome,
      savedAt: bake.savedAt, completedAt: bake.completedAt,
    }));
    const flat = JSON.parse((await AsyncStorage.getItem(APP_STORAGE_KEYS.BAKE_HISTORY))!);
    expect(flat[0].outcome).toEqual(outcome);
    expect(flat[0].phases).toEqual(bake.phases);
    expect(flat[0].notes).toBe(bake.notes);
    expect(flat.filter((b: any) => !b.outcome?.overallScore)).toHaveLength(0);
  });

  it("marks the existing pending History record reviewed after a verified save", async () => {
    const historyKey = getOwnerStorageKey(APP_STORAGE_KEYS.BAKE_HISTORY, owner);
    await AsyncStorage.setItem(historyKey, JSON.stringify([{ ...bake, reviewStatus: "awaiting_review" }]));
    const slotKey = getOwnerStorageKey(BAKE_SLOTS_KEY, owner);
    await AsyncStorage.setItem(slotKey, JSON.stringify([bakeId, null]));
    jest.spyOn(api.history.bakes, "list").mockResolvedValue([{ ...bake, deviceId: "original-device", yield_value: 1 } as any]);
    jest.spyOn(api.history.bakes, "upsert").mockImplementation(async (body: any) => body);
    await updateBakeOutcomeInHistory(bakeId, outcome);
    const history = JSON.parse((await AsyncStorage.getItem(historyKey))!);
    expect(history).toHaveLength(1);
    expect(history[0]).toMatchObject({ id: bakeId, reviewStatus: "reviewed", outcome, notes: bake.notes });
    expect(history[0].phases).toEqual(bake.phases);
    expect(JSON.parse((await AsyncStorage.getItem(slotKey))!)).toEqual([null, null]);
  });

  it("rejects an unknown bake without a cloud write", async () => {
    const upsert = jest.spyOn(api.history.bakes, "upsert");
    await expect(updateBakeOutcomeInHistory("unknown", outcome)).rejects.toThrow(/not found/);
    expect(upsert).not.toHaveBeenCalled();
  });

  it("rejects another owner's flat bake without copying it into the scoped store", async () => {
    await AsyncStorage.setItem(APP_STORAGE_KEYS.BAKE_HISTORY, JSON.stringify([{ ...bake, userId: "other-owner" }]));
    const upsert = jest.spyOn(api.history.bakes, "upsert");
    await expect(updateBakeOutcomeInHistory(bakeId, outcome)).rejects.toThrow(/owner/);
    expect(upsert).not.toHaveBeenCalled();
    expect(await AsyncStorage.getItem(getOwnerStorageKey(APP_STORAGE_KEYS.BAKE_HISTORY, owner))).toBeNull();
  });

  it("does not acknowledge a failed cloud save or change the local outcome", async () => {
    await AsyncStorage.setItem(APP_STORAGE_KEYS.BAKE_HISTORY, JSON.stringify([bake]));
    const slotKey = getOwnerStorageKey(BAKE_SLOTS_KEY, owner);
    await AsyncStorage.setItem(slotKey, JSON.stringify([bakeId, null]));
    jest.spyOn(api.history.bakes, "list").mockResolvedValue([{
      ...bake, deviceId: "original-device", yield_value: 1,
    } as any]);
    jest.spyOn(api.history.bakes, "upsert").mockRejectedValue(new Error("cloud failed"));
    await expect(updateBakeOutcomeInHistory(bakeId, outcome)).rejects.toThrow("cloud failed");
    const flat = JSON.parse((await AsyncStorage.getItem(APP_STORAGE_KEYS.BAKE_HISTORY))!);
    expect(flat[0].outcome).toEqual({});
    expect(JSON.parse((await AsyncStorage.getItem(slotKey))!)).toEqual([bakeId, null]);
    jest.spyOn(api.history.bakes, "upsert").mockImplementation(async (body: any) => body);
    await updateBakeOutcomeInHistory(bakeId, outcome);
    expect(JSON.parse((await AsyncStorage.getItem(slotKey))!)).toEqual([null, null]);
  });

  it("rejects a completed active bake because review cannot archive it", async () => {
    const completed = { ...bake, phases: [{ ...bake.phases[0], completedAt: 1786703077999 }] };
    const activeKey = getOwnerStorageKey(BAKE_KEY, owner);
    const historyKey = getOwnerStorageKey(APP_STORAGE_KEYS.BAKE_HISTORY, owner);
    await AsyncStorage.setItem(activeKey, JSON.stringify([completed]));
    jest.spyOn(api.history.bakes, "list").mockResolvedValue([{
      ...completed, deviceId: "original-device", yield_value: 1, inProgress: true,
    } as any]);
    jest.spyOn(api.history.bakes, "upsert").mockImplementation(async (body: any) => body);
    await expect(updateBakeOutcomeInHistory(bakeId, outcome)).rejects.toThrow(/archived history/);
    expect(await AsyncStorage.getItem(historyKey)).toBeNull();
    expect(JSON.parse((await AsyncStorage.getItem(activeKey))!)).toEqual([completed]);
  });

  it("keeps a completed active bake when cloud review save fails", async () => {
    const completed = { ...bake, phases: [{ ...bake.phases[0], completedAt: 1786703077999 }] };
    const activeKey = getOwnerStorageKey(BAKE_KEY, owner);
    const historyKey = getOwnerStorageKey(APP_STORAGE_KEYS.BAKE_HISTORY, owner);
    await AsyncStorage.setItem(activeKey, JSON.stringify([completed]));
    jest.spyOn(api.history.bakes, "list").mockResolvedValue([{ ...completed, deviceId: "original-device", yield_value: 1 } as any]);
    jest.spyOn(api.history.bakes, "upsert").mockRejectedValue(new Error("cloud failed"));
    await expect(updateBakeOutcomeInHistory(bakeId, outcome)).rejects.toThrow(/archived history/);
    expect(JSON.parse((await AsyncStorage.getItem(activeKey))!)).toEqual([completed]);
    expect(await AsyncStorage.getItem(historyKey)).toBeNull();
  });

  it("releases only the reviewed slot and permits a new bake in that slot", async () => {
    jest.spyOn(require("../auth"), "getStoredToken").mockResolvedValue("anonymous");
    const historyKey = getOwnerStorageKey(APP_STORAGE_KEYS.BAKE_HISTORY, "anonymous");
    const slotKey = getOwnerStorageKey(BAKE_SLOTS_KEY, "anonymous");
    const a = { ...bake, id: "A", userId: "anonymous", reviewStatus: "awaiting_review", outcome: undefined };
    const b = { ...bake, id: "B", userId: "anonymous", reviewStatus: "awaiting_review", outcome: undefined };
    await AsyncStorage.setItem(historyKey, JSON.stringify([a, b]));
    await AsyncStorage.setItem(slotKey, JSON.stringify(["A", "B"]));
    expect((await loadRunnerSlots([])).map(item => item?.id)).toEqual(["A", "B"]);

    await updateBakeOutcomeInHistory("B", outcome);
    expect(JSON.parse((await AsyncStorage.getItem(slotKey))!)).toEqual(["A", null]);
    expect((await loadRunnerSlots([])).map(item => item?.id)).toEqual(["A", undefined]);

    const c: any = {
      ...bake, id: "C", userId: "anonymous", status: "active", outcome: undefined,
      completedAt: undefined, phases: [{ key: "baking", name: "Baking", startedAt: 100, completedAt: null, ingredients: [], instructions: [], readings: [] }],
    };
    await writeBakeLocal(c, 1);
    expect((await loadRunnerSlots([c])).map(item => item?.id)).toEqual(["A", "C"]);
    await updateBakeOutcomeInHistory("A", outcome);
    expect((await loadRunnerSlots([c])).map(item => item?.id)).toEqual([undefined, "C"]);
    const history = JSON.parse((await AsyncStorage.getItem(historyKey))!);
    expect(history).toHaveLength(2);
    expect(history.map((item: any) => [item.id, item.reviewStatus])).toEqual([["A", "reviewed"], ["B", "reviewed"]]);
  });

  it("does not overwrite either occupied slot when a third bake is requested", async () => {
    jest.spyOn(require("../auth"), "getStoredToken").mockResolvedValue("anonymous");
    const slotKey = getOwnerStorageKey(BAKE_SLOTS_KEY, "anonymous");
    const activeKey = getOwnerStorageKey(BAKE_KEY, "anonymous");
    const b: any = {
      ...bake, id: "B", userId: "anonymous", status: "active", completedAt: undefined,
      phases: [{ key: "baking", name: "Baking", startedAt: 100, completedAt: null, ingredients: [], instructions: [], readings: [] }],
    };
    await AsyncStorage.setItem(slotKey, JSON.stringify(["A", "B"]));
    await AsyncStorage.setItem(activeKey, JSON.stringify([b]));
    await expect(writeBakesLocal([b, { ...b, id: "C" }])).rejects.toThrow(/Both Runner slots/);
    expect(JSON.parse((await AsyncStorage.getItem(slotKey))!)).toEqual(["A", "B"]);
    expect(JSON.parse((await AsyncStorage.getItem(activeKey))!)).toEqual([b]);
  });

  it("rejects a foreign or incomplete active bake without changing either cache", async () => {
    const activeKey = getOwnerStorageKey(BAKE_KEY, owner);
    const historyKey = getOwnerStorageKey(APP_STORAGE_KEYS.BAKE_HISTORY, owner);
    const upsert = jest.spyOn(api.history.bakes, "upsert");
    for (const invalid of [{ ...bake, userId: "other-owner" }, bake]) {
      await AsyncStorage.setItem(activeKey, JSON.stringify([invalid]));
      await expect(updateBakeOutcomeInHistory(bakeId, outcome)).rejects.toThrow(/archived history/);
      expect(JSON.parse((await AsyncStorage.getItem(activeKey))!)).toEqual([invalid]);
      expect(await AsyncStorage.getItem(historyKey)).toBeNull();
    }
    expect(upsert).not.toHaveBeenCalled();
  });
});
