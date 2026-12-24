import { finalBakeCompletionAt, formatBakeSessionDate } from "../bakeSessionDates";

test("session labels use numeric timestamps and never archive time", () => {
  const startedAt = new Date(2026, 11, 19, 12).getTime();
  const completedAt = new Date(2026, 11, 21, 12).getTime();
  expect(formatBakeSessionDate(startedAt)).toBe("12/19/2026");
  expect(formatBakeSessionDate(finalBakeCompletionAt({ completedAt, phases: [{ completedAt }] }))).toBe("12/21/2026");
});

test("the final phase wins over a different bake-level completion timestamp", () => {
  const finalPhaseAt = new Date(2026, 11, 21, 12).getTime();
  const laterBakeAt = new Date(2026, 11, 22, 12).getTime();
  expect(finalBakeCompletionAt({ completedAt: laterBakeAt, phases: [{ completedAt: finalPhaseAt }] })).toBe(finalPhaseAt);
});

test("missing or invalid final-phase completion never borrows another timestamp", () => {
  expect(finalBakeCompletionAt({ completedAt: Number.NaN, phases: [] })).toBeNull();
  expect(finalBakeCompletionAt({ completedAt: 200, phases: [{ completedAt: 100 }, { completedAt: null }] })).toBeNull();
  expect(finalBakeCompletionAt({ phases: [{ completedAt: 100 }, { completedAt: 200 }] })).toBe(200);
  expect(finalBakeCompletionAt({ completedAt: 200, phases: [] })).toBe(200);
  expect(formatBakeSessionDate(undefined)).toBeNull();
  expect(formatBakeSessionDate(0)).toBeNull();
});
