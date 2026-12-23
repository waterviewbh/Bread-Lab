import React from "react";
import { render, screen, waitFor, cleanup, fireEvent } from "@testing-library/react-native";
import { Alert } from "react-native";
import { api } from "@/lib/api";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { DiagnosticSection } from "../logDiagnostic";
import { BAKE_HISTORY_KEY, BAKE_KEY } from "@/lib/recipeTypes";
import { getOwnerStorageKey } from "@/lib/storageUtils";
import * as recipeStorage from "@/lib/recipeStorage";

jest.mock("expo-router", () => ({
  useRouter: () => ({ push: jest.fn() }),
  useFocusEffect: (effect: () => void) => require("react").useEffect(effect, [effect]),
}));
jest.mock("expo-haptics", () => ({
  impactAsync: jest.fn(), notificationAsync: jest.fn(),
  ImpactFeedbackStyle: { Light: 0 }, NotificationFeedbackType: { Success: 0 },
}));

const owner = "review-owner";
const bake = (id: string, name: string, userId = owner) => ({
  id, userId, recipeId: "recipe-1", recipeName: name,
  startedAt: 1786703077164, status: "completed", phases: [], outcome: {},
});

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.spyOn(require("@/lib/auth"), "getStoredToken").mockResolvedValue(owner);
});
afterEach(() => { cleanup(); jest.restoreAllMocks(); });

test("requested completed bake loads from owner-scoped history instead of default selection", async () => {
  await AsyncStorage.setItem(getOwnerStorageKey(BAKE_HISTORY_KEY, owner), JSON.stringify([
    bake("other", "Other Loaf"), bake("requested", "Requested Loaf"),
  ]));
  render(<DiagnosticSection bakeId="requested" />);
  await waitFor(() => expect(screen.getByText("Requested Loaf")).toBeTruthy());
  expect(screen.queryByText("No bakes found to evaluate.")).toBeNull();
});

test("Diagnostic labels session start and actual completion, never archive time", async () => {
  const startedAt = new Date(2026, 11, 19, 12).getTime();
  const completedAt = new Date(2026, 11, 21, 12).getTime();
  const savedAt = new Date(2026, 11, 22, 12).getTime();
  await AsyncStorage.setItem(getOwnerStorageKey(BAKE_HISTORY_KEY, owner), JSON.stringify([{
    ...bake("dated", "Dated Loaf"), startedAt, completedAt, savedAt,
    phases: [{ key: "baking", name: "Baking", startedAt, completedAt, ingredients: [], instructions: [], readings: [] }],
  }]));
  render(<DiagnosticSection bakeId="dated" />);
  await waitFor(() => expect(screen.getByText("Dated Loaf")).toBeTruthy());
  expect(screen.getByText("Started on 12/19/2026")).toBeTruthy();
  expect(screen.getByText("Completed on 12/21/2026")).toBeTruthy();
  expect(screen.queryByText("Completed on 12/22/2026")).toBeNull();
});

test("owner-matched flat-cache bake remains reviewable", async () => {
  await AsyncStorage.setItem(BAKE_HISTORY_KEY, JSON.stringify([bake("flat", "Flat Loaf")]));
  render(<DiagnosticSection bakeId="flat" />);
  await waitFor(() => expect(screen.getByText("Flat Loaf")).toBeTruthy());
});

test("foreign or unavailable requested bake fails explicitly without falling back", async () => {
  await AsyncStorage.setItem(BAKE_HISTORY_KEY, JSON.stringify([
    bake("foreign", "Foreign Loaf", "another-owner"), bake("other", "Other Loaf"),
  ]));
  render(<DiagnosticSection bakeId="foreign" />);
  await waitFor(() => expect(screen.getByText(/requested bake is unavailable/)).toBeTruthy());
  expect(screen.queryByText("Other Loaf")).toBeNull();
});

test("active owner-scoped bake is unavailable by explicit ID", async () => {
  await AsyncStorage.setItem(getOwnerStorageKey(BAKE_KEY, owner), JSON.stringify([bake("active", "Active Loaf")]));
  render(<DiagnosticSection bakeId="active" />);
  await waitFor(() => expect(screen.getByText(/requested bake is unavailable/)).toBeTruthy());
  expect(screen.queryByText("Active Loaf")).toBeNull();
});

test("default selection chooses an archived unrated bake, never an active bake", async () => {
  await AsyncStorage.setItem(getOwnerStorageKey(BAKE_KEY, owner), JSON.stringify([bake("active", "Active Loaf")]));
  await AsyncStorage.setItem(getOwnerStorageKey(BAKE_HISTORY_KEY, owner), JSON.stringify([
    { ...bake("rated", "Rated Loaf"), outcome: { overallScore: 4 } },
    bake("unrated", "Unrated Loaf"),
  ]));
  render(<DiagnosticSection />);
  await waitFor(() => expect(screen.getByText("Unrated Loaf")).toBeTruthy());
  expect(screen.queryByText("Active Loaf")).toBeNull();
});

test("anonymous Diagnostic candidates remain in the anonymous archive", async () => {
  (require("@/lib/auth").getStoredToken as jest.Mock).mockResolvedValue(null);
  await AsyncStorage.setItem(getOwnerStorageKey(BAKE_KEY, "anonymous"), JSON.stringify([bake("active", "Active Loaf", "anonymous")]));
  await AsyncStorage.setItem(getOwnerStorageKey(BAKE_HISTORY_KEY, "anonymous"), JSON.stringify([bake("nla", "Anonymous Loaf", "anonymous")]));
  await AsyncStorage.setItem(BAKE_HISTORY_KEY, JSON.stringify([bake("foreign", "Foreign Loaf")]));
  render(<DiagnosticSection />);
  await waitFor(() => expect(screen.getByText("Anonymous Loaf")).toBeTruthy());
  expect(screen.queryByText("Active Loaf")).toBeNull();
  expect(screen.queryByText("Foreign Loaf")).toBeNull();
});

test("NLA iteration creates a permanent local recipe without cloud duplication or upsert", async () => {
  (require("@/lib/auth").getStoredToken as jest.Mock).mockResolvedValue(null);
  const nlaBake = bake("nla-bake", "NLA Loaf", "anonymous");
  await AsyncStorage.setItem(getOwnerStorageKey(BAKE_HISTORY_KEY, "anonymous"), JSON.stringify([nlaBake]));
  const source = {
    id: "recipe-1", userId: "anonymous", name: "NLA Loaf", createdAt: 100,
    phases: [{ key: "mixing", name: "Mix", ingredients: [], instructions: [] }],
  };
  jest.spyOn(recipeStorage, "loadAll").mockResolvedValue({ recipes: [source], bakes: [], bake: null } as any);
  jest.spyOn(recipeStorage, "updateBakeOutcomeInHistory").mockResolvedValue();
  const duplicate = jest.spyOn(api.recipes, "duplicate");
  const upsert = jest.spyOn(api.recipes, "upsert");
  const alert = jest.spyOn(Alert, "alert").mockImplementation((_title, _message, buttons) => {
    if (_title === "Commit Iteration?") buttons?.find(button => button.text === "Commit")?.onPress?.();
  });
  render(<DiagnosticSection bakeId="nla-bake" />);
  await waitFor(() => expect(screen.getByText("NLA Loaf")).toBeTruthy());
  fireEvent.press(screen.getByText("COMMIT ITERATION"));
  const recipeKey = getOwnerStorageKey("bread_lab_recipes_v1", "anonymous");
  await waitFor(async () => {
    const saved = JSON.parse((await AsyncStorage.getItem(recipeKey)) ?? "[]");
    expect(saved[0]).toMatchObject({ userId: "anonymous", parentRecipeId: "recipe-1", isUneditedIteration: true });
    expect(saved[0].id).not.toBe(source.id);
    expect(saved[0].phases).toEqual(source.phases);
  });
  expect(duplicate).not.toHaveBeenCalled();
  expect(upsert).not.toHaveBeenCalled();
  expect(alert).toHaveBeenCalledWith("Commit Iteration?", expect.any(String), expect.any(Array));
});
