/** Shared navigation contract for reviewing a completed History bake. */
export function bakeReviewRoute(bakeId: string) {
  return { pathname: "/log" as const, params: { section: "diagnostic", bakeId } };
}
