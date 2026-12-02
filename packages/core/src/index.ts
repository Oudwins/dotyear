/**
 * Shared logic for the web and mobile apps. Everything here is plain
 * TypeScript with no rendering, so both apps import it as-is.
 */

const MS_PER_DAY = 86_400_000;

/** Day number within its year, 1 for 1 January. */
export function dayOfYear(date: Date) {
  const start = Date.UTC(date.getFullYear(), 0, 1);
  const current = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  return (current - start) / MS_PER_DAY + 1;
}
