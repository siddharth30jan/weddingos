/** "68 days to go." / "1 day to go." / "It's today!" / "3 days ago." — one wording everywhere. */
export function countdownText(daysToGo: number): string {
  if (daysToGo === 0) return "It's today!";
  if (daysToGo === 1) return "1 day to go.";
  if (daysToGo > 1) return `${daysToGo} days to go.`;
  const ago = -daysToGo;
  return ago === 1 ? "It was yesterday." : `It was ${ago} days ago.`;
}
