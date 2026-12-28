/** Hardcover gives years BC as negative numbers, such as "-800". */
export function formatYear(year?: string) {
  return year?.startsWith("-") ? `${year.slice(1)} BC` : year;
}
