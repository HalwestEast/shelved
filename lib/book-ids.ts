/**
 * Reads Hardcover ids from an address that ends in `?ids=12,34`. Anything that
 * isn't a number is skipped. Returns null when there is nothing to look up, or
 * too much.
 */
export function parseBookIds(params: URLSearchParams, limit: number) {
  const ids = params.get("ids")?.split(",") ?? [];
  const valid = ids.filter((id) => /^\d{1,9}$/.test(id)).map(Number);
  return valid.length > 0 && valid.length <= limit ? valid : null;
}
