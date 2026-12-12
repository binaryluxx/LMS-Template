/**
 * Opaque cursor based on an offset, encoded as standard base64 so it stays
 * compatible with the frontend decoder (`atob`). The frontend can treat it as
 * an opaque token; changing the encoding does not affect its contract.
 */
export function encodeCursor(offset: number): string {
  return Buffer.from(String(offset), "utf8").toString("base64");
}

export function decodeCursor(cursor?: string | null): number {
  if (!cursor) return 0;
  try {
    const raw = Buffer.from(cursor, "base64").toString("utf8");
    const n = parseInt(raw, 10);
    return Number.isFinite(n) && n > 0 ? n : 0;
  } catch {
    return 0;
  }
}

export interface CursorPage<T> {
  items: T[];
  nextCursor: string | null;
  prevCursor: string | null;
  total: number;
}

export function buildCursorPage<T>(
  rows: T[],
  hasMore: boolean,
  offset: number,
  limit: number,
  total: number,
): CursorPage<T> {
  return {
    items: hasMore ? rows.slice(0, limit) : rows,
    nextCursor: hasMore ? encodeCursor(offset + limit) : null,
    prevCursor: offset > 0 ? encodeCursor(Math.max(0, offset - limit)) : null,
    total,
  };
}