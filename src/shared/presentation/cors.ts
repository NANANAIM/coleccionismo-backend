/**
 * Origins allowed to call the API from a browser (the web app).
 *
 * CORS_ORIGINS is a comma-separated list of exact origins, such as
 * "http://localhost:8081". There is no wildcard: each origin is listed on
 * purpose. Missing or empty means no browser origin is allowed; the iOS and
 * Android apps do not need CORS.
 *
 * Throws at startup on an invalid value, without echoing it (it could hold
 * credentials pasted by mistake).
 */
export function parseCorsOrigins(value: string | undefined): string[] {
  const items = (value ?? '')
    .split(',')
    .map((item) => item.trim())
    .filter((item) => item.length > 0);

  return items.map((item, index) => {
    if (!isBareOrigin(item)) {
      throw new Error(
        `CORS_ORIGINS: item ${String(index + 1)} is not a bare http(s) origin such as http://localhost:8081 (no wildcard, path or credentials).`,
      );
    }
    return item;
  });
}

function isBareOrigin(item: string): boolean {
  let url: URL;
  try {
    url = new URL(item);
  } catch {
    return false;
  }
  return (
    (url.protocol === 'http:' || url.protocol === 'https:') &&
    url.origin === item
  );
}
