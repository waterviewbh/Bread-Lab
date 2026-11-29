import React from "react";
import { render, cleanup, waitFor } from "@testing-library/react-native";
import { CandidateReviewController } from "./CandidateReviewController";
import { RECIPES_KEY } from "@/lib/recipeTypes";
import { getOwnerStorageKey } from "@/lib/storageUtils";
import { candidatesKeyForOwner } from "@/lib/candidateStorage";

let mockStore: Record<string, string> = {};
let mockOwner: string | null = null;
let mockFail: string | null = null;
let mockPromote: (recipe: any) => Promise<void>;
let mockRemote = new Map<string, any>();
const mockUpsert = jest.fn(async (recipe: any) => {
  if (mockFail === "remote") throw new Error("remote failed");
  mockRemote.set(recipe.id, { ...recipe });
});
const mockList = jest.fn(async () => {
  if (mockFail === "remoteRead") throw new Error("remote read failed");
  return [...mockRemote.values()];
});

jest.mock("@react-native-async-storage/async-storage", () => ({
  getItem: jest.fn(async (key: string) => {
    if (mockFail === "localRead" && key.startsWith("bread_lab_recipes_v1")) throw new Error("local read failed");
    return mockStore[key] ?? null;
  }),
  setItem: jest.fn(async (key: string, value: string) => {
    if (mockFail === "localWrite" && key.startsWith("bread_lab_recipes_v1")) throw new Error("local write failed");
    if (mockFail === "remove" && key.startsWith("bread_lab_candidates_v1")) throw new Error("remove failed");
    mockStore[key] = value;
  }),
  removeItem: jest.fn(async (key: string) => { delete mockStore[key]; }),
}));
jest.mock("@/lib/auth", () => ({
  getStoredToken: jest.fn(async () => mockOwner),
  getStoredUser: jest.fn(async () => mockOwner ? { id: mockOwner, firstName: "Jane", starterName: "Starter" } : null),
}));
jest.mock("@/lib/deviceId", () => ({ getDeviceId: jest.fn(async () => "device-1") }));
jest.mock("@/lib/api", () => ({ api: { recipes: { upsert: (recipe: any) => mockUpsert(recipe), list: () => mockList() } } }));
jest.mock("./BakerReviewModal", () => ({
  BakerReviewModal: (props: any) => { mockPromote = props.onPromote; return null; },
}));

const recipe = {
  schemaVersion: "1.0", name: "Retry loaf",
  phases: [{ key: "incorporating", name: "Mix", ingredients: [{ text: "100g flour" }], instructions: [{ text: "Mix" }] }],
};
const candidateId = "candidate-1";
const records = (owner: string) => JSON.parse(mockStore[getOwnerStorageKey(RECIPES_KEY, owner)] ?? "[]");
const candidates = (owner: string) => JSON.parse(mockStore[candidatesKeyForOwner(owner)] ?? "[]");
async function setup(owner: string | null) {
  mockOwner = owner;
  const scope = owner ?? "anonymous";
  mockStore[candidatesKeyForOwner(scope)] = JSON.stringify([{ id: candidateId, sharedAt: "2026-01-01T00:00:00.000Z", extractionResult: { status: "single_candidate", candidate: recipe } }]);
  const onSaveSuccess = jest.fn();
  render(<CandidateReviewController visible candidateId={candidateId} extractionResult={null} onSaveSuccess={onSaveSuccess} onDiscard={() => {}} />);
  await waitFor(() => expect(typeof mockPromote).toBe("function"));
  return { scope, onSaveSuccess };
}
beforeEach(() => { mockStore = {}; mockOwner = null; mockFail = null; mockRemote.clear(); jest.clearAllMocks(); });
afterEach(cleanup);

test.each(["localRead", "localWrite", "remote", "remoteRead", "remove"] as const)(
  "retains Candidate and one stable Theory across %s failure and retry", async failure => {
    const { scope, onSaveSuccess } = await setup("account-1");
    mockFail = failure;
    await expect(mockPromote(recipe)).rejects.toThrow();
    expect(candidates(scope)).toHaveLength(1);
    expect(onSaveSuccess).not.toHaveBeenCalled();
    expect(records(scope)).toHaveLength(failure.startsWith("local") ? 0 : 1);
    mockFail = null;
    await mockPromote(recipe);
    expect(records(scope)).toHaveLength(1);
    expect(records(scope)[0].id).toBe(candidateId);
    expect(records(scope)[0].provenance.sourceCandidateId).toBe(candidateId);
    expect(mockRemote.size).toBe(1);
    expect(mockRemote.get(candidateId).provenance.sourceCandidateId).toBe(candidateId);
    expect(candidates(scope)).toHaveLength(0);
    expect(onSaveSuccess).toHaveBeenCalledTimes(1);
  }
);

test("NLA retry retains one Theory without a remote write", async () => {
  const { scope } = await setup(null);
  mockFail = "remove";
  await expect(mockPromote(recipe)).rejects.toThrow();
  expect(candidates(scope)).toHaveLength(1);
  mockFail = null;
  await mockPromote(recipe);
  expect(records(scope)).toHaveLength(1);
  expect(records(scope)[0].provenance.sourceCandidateId).toBe(candidateId);
  expect(mockUpsert).not.toHaveBeenCalled();
});
