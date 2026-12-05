import React from "react";
import { render, screen, waitFor, cleanup, act, fireEvent } from "@testing-library/react-native";
import { LabHub } from "../labHub";
import { saveAuth } from "@/lib/auth";
import { executeWorkspaceTransition, setCoordinatorState } from "@/lib/transitionCoordinator";
import { notifyWorkspaceChanged } from "@/lib/storageUtils";
import { loadAll, getWorkspaceIdentity } from "@/lib/recipeStorage";
import { loadCandidates, loadStoredCandidates, StagedShareInspectionError, StagedShareAcknowledgementError, CandidateStorageError, candidatesKeyForOwner } from "@/lib/candidateStorage";
import { DETERMINISTIC_TEST_CANDIDATE } from "@/constants/testCandidateFixture";

const HISTORY = "sourdough_feed_history_v1";
let mockStore: Record<string, string> = {};
let mockFeedReadGate: { promise: Promise<void>; release: () => void; entered: boolean } | null = null;

jest.mock("@react-native-async-storage/async-storage", () => ({
  getItem: jest.fn(async (key: string) => {
    const value = mockStore[key] ?? null;
    if (key === HISTORY && mockFeedReadGate && !mockFeedReadGate.entered) {
      mockFeedReadGate.entered = true;
      await mockFeedReadGate.promise;
    }
    return value;
  }),
  setItem: jest.fn(async (key: string, value: string) => { mockStore[key] = value; }),
  removeItem: jest.fn(async (key: string) => { delete mockStore[key]; }),
  multiSet: jest.fn(async (pairs: [string, string][]) => { pairs.forEach(([key, value]) => { mockStore[key] = value; }); }),
  multiRemove: jest.fn(async (keys: string[]) => { keys.forEach((key) => delete mockStore[key]); }),
  multiGet: jest.fn(async (keys: string[]) => keys.map((key) => [key, mockStore[key] ?? null])),
  getAllKeys: jest.fn(async () => Object.keys(mockStore)),
  clear: jest.fn(async () => { mockStore = {}; }),
}));
jest.mock("@/lib/api", () => require("@/lib/testSupport/fakeApi").makeApiModule());
jest.mock("@/lib/recipeStorage", () => ({
  ...jest.requireActual("@/lib/recipeStorage"),
  loadAll: jest.fn(async () => ({ recipes: [] })),
}));
jest.mock("@/lib/candidateStorage", () => ({
  ...jest.requireActual("@/lib/candidateStorage"),
  loadCandidates: jest.fn(async () => []),
  loadStoredCandidates: jest.fn(jest.requireActual("@/lib/candidateStorage").loadStoredCandidates),
}));
jest.mock("@/contexts/ShareCandidateContext", () => {
  const context = { subscribeCandidatesChanged: () => () => {} };
  return { useShareCandidate: () => context };
});
jest.mock("@/contexts/SyncContext", () => ({
  useSyncStatus: () => ({ reportSyncStart: jest.fn(), reportSyncSuccess: jest.fn(), reportSyncFailure: jest.fn() }),
}));
jest.mock("@/hooks/useColors", () => ({ useColors: () => new Proxy({}, { get: () => "#000" }) }));
jest.mock("react-native-reanimated", () => {
  const { View } = require("react-native");
  return { __esModule: true, default: { View }, FadeIn: { duration: () => ({}) } };
});
jest.mock("@expo/vector-icons", () => ({ Feather: () => null }));
jest.mock("react-native-safe-area-context", () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));
jest.mock("expo-router", () => {
  const React = require("react");
  const router = { navigate: jest.fn(), setParams: jest.fn() };
  const params = {};
  return {
    useFocusEffect: (callback: () => void) => React.useEffect(callback, [callback]),
    useRouter: () => router,
    useLocalSearchParams: () => params,
  };
});
jest.mock("@/components/AcidificationChart", () => () => null);
jest.mock("@/components/LiftingIndexChart", () => () => null);
jest.mock("@/components/FCSScatterPlot", () => {
  const React = require("react");
  const { Text } = require("react-native");
  return ({ sessions }: { sessions: { id: string }[] }) =>
    React.createElement(Text, { testID: "feed-chart" }, sessions.map((session) => session.id).join(","));
});
jest.mock("@/components/recipe/RecipeBuilderListView", () => {
  const React = require("react");
  const { Text } = require("react-native");
  return { RecipeBuilderListView: ({ bakeHistory }: { bakeHistory: { id: string }[] }) =>
    React.createElement(Text, { testID: "bake-history" }, bakeHistory.map((bake) => bake.id).join(",")) };
});
jest.mock("@/components/recipe/RecipeBuilderEditView", () => ({ RecipeBuilderEditView: () => null }));
jest.mock("@/components/feed/PeakWindowAdvisor", () => () => null);
jest.mock("@/components/recipe/PhasePickerModal", () => ({ PhasePickerModal: () => null }));
jest.mock("@/components/recipe/BakerReviewModal", () => ({ BakerReviewModal: () => null }));
jest.mock("@/components/recipe/CandidateReviewController", () => ({ CandidateReviewController: () => null }));
jest.mock("@/components/recipe/PasteCandidateModal", () => ({ PasteCandidateModal: () => null }));
jest.mock("./../labAnalyticsComponents", () => ({
  ReadingHint: () => null,
  ACIDIFICATION_HINT: "", LIFTING_HINT: "", METABOLIC_HINT: "",
}));

const user = { id: "acct-A", firstName: "A", starterName: "Starter" };
const accountFeed = { id: "account-feed", userId: "acct-A", savedAt: 1, readings: [] };
const nlaFeed = { id: "nla-feed", userId: "anonymous", savedAt: 2, readings: [] };
const chartText = () => screen.getByTestId("feed-chart").props.children;
const savedCandidate = (id: string) => ({
  id, sharedAt: "2026-10-04T08:14:00.000Z", extractionResult: DETERMINISTIC_TEST_CANDIDATE, acquisitionSource: "share",
});
const showCandidates = async () => {
  fireEvent.press(screen.getByTestId("recipe-builder-tab-toggle"));
  await waitFor(() => expect(screen.getByTestId("candidates-subcard-tab")).toBeTruthy());
  fireEvent.press(screen.getByTestId("candidates-subcard-tab"));
};

describe("LabHub workspace isolation", () => {
  beforeEach(() => {
    mockStore = {};
    mockFeedReadGate = null;
    setCoordinatorState("IDLE");
    jest.clearAllMocks();
    (loadAll as jest.Mock).mockResolvedValue({ recipes: [] });
    (loadCandidates as jest.Mock).mockResolvedValue([]);
    jest.spyOn(console, "log").mockImplementation(() => {});
    jest.spyOn(console, "warn").mockImplementation(() => {});
    jest.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    mockFeedReadGate?.release();
    cleanup();
    jest.restoreAllMocks();
  });

  it("clears account feed charts on sign-out and shows genuine NLA history after reloading", async () => {
    await saveAuth(user.id, user);
    mockStore[HISTORY] = JSON.stringify([accountFeed]);
    mockStore["bread_lab_bake_history_v1"] = JSON.stringify([{ id: "account-bake", userId: user.id, savedAt: 1, phases: [] }]);
    render(<LabHub />);
    await waitFor(() => expect(chartText()).toBe("account-feed"));

    await executeWorkspaceTransition(user.id, null, null, null, { activeFeedAcknowledged: true });
    await waitFor(() => expect(chartText()).toBe(""));
    expect(mockStore[HISTORY]).toBeUndefined();
    expect(mockStore["bread_lab_bake_history_v1"]).toBeUndefined();

    mockStore[HISTORY] = JSON.stringify([nlaFeed]);
    notifyWorkspaceChanged();
    await waitFor(() => expect(chartText()).toBe("nla-feed"));
    fireEvent.press(screen.getByTestId("recipe-builder-tab-toggle"));
    await waitFor(() => expect(screen.getByTestId("bake-history").props.children).toBe(""));
  });

  it("rejects an account history read that finishes after sign-out", async () => {
    await saveAuth(user.id, user);
    mockStore[HISTORY] = JSON.stringify([accountFeed]);
    let release!: () => void;
    const promise = new Promise<void>((resolve) => { release = resolve; });
    mockFeedReadGate = { promise, release, entered: false };

    render(<LabHub />);
    await waitFor(() => expect(mockFeedReadGate?.entered).toBe(true));
    await executeWorkspaceTransition(user.id, null, null, null, { activeFeedAcknowledged: true });
    expect(chartText()).toBe("");

    await act(async () => {
      release();
      await promise;
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    expect(mockStore[HISTORY]).toBeUndefined();
    expect(chartText()).toBe("");
  });

  it("shows saved Candidates and a retry warning when native inspection is unavailable", async () => {
    const key = candidatesKeyForOwner("anonymous");
    mockStore[key] = JSON.stringify([savedCandidate("existing")]);
    (loadCandidates as jest.Mock).mockImplementation(async (identity, onInspectionError) => {
      onInspectionError(new StagedShareInspectionError(new Error("peek unavailable")));
      return loadStoredCandidates(identity);
    });

    await render(<LabHub />);
    await waitFor(() => expect(screen.getByTestId("recipe-builder-tab-toggle")).toBeTruthy());
    await showCandidates();
    await waitFor(() => expect(screen.getByText("San Francisco Sourdough Test Fixture")).toBeTruthy());
    expect(screen.getByTestId("candidate-pending-share")).toBeTruthy();
    expect(screen.queryByText("All caught up.")).toBeNull();
  });

  it("shows the verified save after acknowledgement fails and retry leaves one Candidate", async () => {
    const key = candidatesKeyForOwner("anonymous");
    let pendingAcknowledgement = true;
    (loadCandidates as jest.Mock).mockImplementation(async (identity) => {
      if (pendingAcknowledgement) {
        mockStore[key] = JSON.stringify([savedCandidate("share-retry")]);
        throw new StagedShareAcknowledgementError(new Error("ack interrupted"));
      }
      return loadStoredCandidates(identity);
    });

    await render(<LabHub />);
    await waitFor(() => expect(screen.getByTestId("recipe-builder-tab-toggle")).toBeTruthy());
    await showCandidates();
    await waitFor(() => expect(screen.getByTestId("candidate-pending-share")).toBeTruthy());
    expect(screen.getByText("San Francisco Sourdough Test Fixture")).toBeTruthy();
    expect(screen.queryByText("All caught up.")).toBeNull();
    pendingAcknowledgement = false;
    fireEvent.press(screen.getByTestId("retry-pending-share"));
    await waitFor(() => expect(screen.queryByTestId("candidate-pending-share")).toBeNull());
    expect(screen.getAllByText("San Francisco Sourdough Test Fixture")).toHaveLength(1);
    expect(JSON.parse(mockStore[key])).toHaveLength(1);
  });

  it("does not present a Candidate storage read failure as an empty successful workspace", async () => {
    (loadCandidates as jest.Mock).mockRejectedValue(new CandidateStorageError("read failed"));
    (loadStoredCandidates as jest.Mock).mockRejectedValue(new CandidateStorageError("read failed"));

    await render(<LabHub />);
    await waitFor(() => expect(screen.getByTestId("recipe-builder-tab-toggle")).toBeTruthy());
    await showCandidates();
    await waitFor(() => expect(screen.getByText("Saved Candidates could not be loaded. Retry after checking local storage.")).toBeTruthy());
    expect(screen.queryByText("All caught up.")).toBeNull();
  });

  it("does not display an old workspace fallback after switching accounts", async () => {
    await saveAuth(user.id, user);
    mockStore[candidatesKeyForOwner(user.id)] = JSON.stringify([savedCandidate("account-A")]);
    const other = { id: "acct-B", firstName: "B", starterName: "Starter" };
    mockStore[candidatesKeyForOwner(other.id)] = JSON.stringify([]);
    let release!: () => void;
    const gate = new Promise<void>((resolve) => { release = resolve; });
    let fallbackEntered = false;
    const actualRead = jest.requireActual("@/lib/candidateStorage").loadStoredCandidates;
    (loadCandidates as jest.Mock).mockImplementation(async (identity) => {
      if (identity.owner === user.id) throw new StagedShareAcknowledgementError(new Error("ack interrupted"));
      return actualRead(identity);
    });
    (loadStoredCandidates as jest.Mock).mockImplementation(async (identity) => {
      if (identity.owner === user.id) {
        fallbackEntered = true;
        await gate;
      }
      return actualRead(identity);
    });

    await render(<LabHub />);
    await waitFor(() => expect(fallbackEntered).toBe(true));
    await act(async () => {
      await saveAuth(other.id, other);
      notifyWorkspaceChanged();
      release();
    });
    await showCandidates();
    await waitFor(() => expect(screen.getByText("All caught up.")).toBeTruthy());
    expect(screen.queryByText("San Francisco Sourdough Test Fixture")).toBeNull();
  });
});
