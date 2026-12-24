/** Numeric session dates. Never substitute savedAt or review time for completion. */
export function formatBakeSessionDate(timestamp: number | null | undefined): string | null {
  if (typeof timestamp !== "number" || !Number.isFinite(timestamp) || timestamp <= 0) return null;
  const date = new Date(timestamp);
  return Number.isNaN(date.getTime()) ? null : date.toLocaleDateString();
}

export function finalBakeCompletionAt(bake: {
  completedAt?: number | null;
  phases?: { completedAt?: number | null }[];
}): number | null {
  const phases = bake.phases;
  if (phases?.length) {
    const finalPhaseCompletedAt = phases[phases.length - 1].completedAt;
    return formatBakeSessionDate(finalPhaseCompletedAt) ? finalPhaseCompletedAt! : null;
  }
  return formatBakeSessionDate(bake.completedAt) ? bake.completedAt! : null;
}
