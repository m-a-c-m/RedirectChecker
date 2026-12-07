const FOLLOWABLE_STATUSES = new Set([301, 302, 303, 307, 308]);

export function isRedirectStatus(status: number): boolean {
  return FOLLOWABLE_STATUSES.has(status);
}

export function decodeLocation(location: string): string {
  return Buffer.from(location, "latin1").toString("utf8");
}

export function resolveLocation(location: string, base: string): string | null {
  try {
    return new URL(decodeLocation(location), base).href;
  } catch {
    return null;
  }
}
