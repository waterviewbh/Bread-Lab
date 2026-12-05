/** Scroll target for the first unfinished Runner phase. Card positions are relative to the phase list. */
export function nextPendingPhaseDestination(
  phases: ReadonlyArray<{ key: string; completedAt?: number | null }>,
  cardYOffsets: Readonly<Record<string, number>>,
  phasesContainerY: number,
): { key: string; y: number } | null {
  const phase = phases.find((item) => !item.completedAt);
  if (!phase) return null;
  const cardY = cardYOffsets[phase.key];
  if (cardY === undefined) return null;
  return { key: phase.key, y: Math.max(0, phasesContainerY + cardY - 16) };
}

/** Sends only a measured destination to the mounted Runner scroll view. */
export function scrollToNextPendingPhase(
  phases: ReadonlyArray<{ key: string; completedAt?: number | null }>,
  cardYOffsets: Readonly<Record<string, number>>,
  phasesContainerY: number,
  scrollView: { scrollTo: (options: { y: number; animated: boolean }) => void } | null,
): void {
  const destination = nextPendingPhaseDestination(phases, cardYOffsets, phasesContainerY);
  if (destination && scrollView) scrollView.scrollTo({ y: destination.y, animated: true });
}
