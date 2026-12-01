/** Removes control characters, collapses runs of whitespace and trims. Used on every free-text field. */
export function cleanText(value: string): string {
  return value
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
