import { isBakeEligibleForHistory } from "../../app/(tabs)/history";

describe("History Eligibility TSX Helper", () => {
  it("passes eligibility helper test", () => {
    expect(isBakeEligibleForHistory({ phases: [{ completedAt: 123 }] })).toBe(true);
  });
});
