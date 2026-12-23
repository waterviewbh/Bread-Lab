import { finalBakeCompletionAt, formatBakeSessionDate } from "../bakeSessionDates";

test("session labels use numeric timestamps and never archive time", () => {
  const startedAt = new Date(2026, 11, 19, 12).getTime();
  const completedAt = new Date(2026, 11, 21, 12).getTime();
  expect(formatBakeSessionDate(startedAt)).toBe("12/19/2026");
  expect(formatBakeSessionDate(finalBakeCompletionAt({ completedAt, phases: [{ completedAt }] }))).toBe("12/21/2026");
});

test("invalid completion is absent unless every phase has an actual completion timestamp", () => {
  expect(finalBakeCompletionAt({ completedAt: Number.NaN, phases: [] })).toBeNull();
  expect(finalBakeCompletionAt({ phases: [{ completedAt: 100 }, { completedAt: null }] })).toBeNull();
  expect(finalBakeCompletionAt({ phases: [{ completedAt: 100 }, { completedAt: 200 }] })).toBe(200);
  expect(formatBakeSessionDate(undefined)).toBeNull();
  expect(formatBakeSessionDate(0)).toBeNull();
});
