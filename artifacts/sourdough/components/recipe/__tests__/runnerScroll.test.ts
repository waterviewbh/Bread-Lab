import { nextPendingPhaseDestination, scrollToNextPendingPhase } from "../runnerScroll";

describe("Runner completion scroll target", () => {
  const phases = [
    { key: "autolyse", completedAt: null },
    { key: "mix", completedAt: 100 },
    { key: "bulk", completedAt: null },
  ];

  it("uses the first unfinished phase and its position inside the phase list", () => {
    expect(nextPendingPhaseDestination(
      phases,
      { autolyse: 440, mix: 570, bulk: 760 },
      180,
    )).toEqual({ key: "autolyse", y: 604 });
  });

  it("uses the next unfinished phase after the earlier phase completes", () => {
    expect(nextPendingPhaseDestination(
      [{ ...phases[0], completedAt: 200 }, ...phases.slice(1)],
      { autolyse: 440, mix: 570, bulk: 760 },
      180,
    )).toEqual({ key: "bulk", y: 924 });
  });

  it("requests a scroll to the measured phase rather than the top", () => {
    const scrollView = { scrollTo: jest.fn() };
    scrollToNextPendingPhase(phases, { autolyse: 440, bulk: 760 }, 180, scrollView);
    expect(scrollView.scrollTo).toHaveBeenCalledTimes(1);
    expect(scrollView.scrollTo).toHaveBeenCalledWith({ y: 604, animated: true });
  });

  it("does not request a scroll from a missing measurement", () => {
    expect(nextPendingPhaseDestination(phases, { bulk: 760 }, 180)).toBeNull();
    const scrollView = { scrollTo: jest.fn() };
    scrollToNextPendingPhase(phases, { bulk: 760 }, 180, scrollView);
    scrollToNextPendingPhase(phases, { autolyse: 440 }, 180, null);
    expect(scrollView.scrollTo).not.toHaveBeenCalled();
    expect(nextPendingPhaseDestination(
      phases.map((phase) => ({ ...phase, completedAt: 200 })),
      { autolyse: 440, bulk: 760 },
      180,
    )).toBeNull();
  });
});
