import { describe, expect, it } from "vitest";
import { buildCursorPage, decodeCursor, encodeCursor } from "../src/lib/cursor";

describe("cursor", () => {
  it("round-trips an offset", () => {
    const cursor = encodeCursor(42);
    expect(decodeCursor(cursor)).toBe(42);
  });

  it("is opaque but decodable by the frontend base64 decoder", () => {
    const cursor = encodeCursor(6);
    expect(atob(cursor)).toBe("6");
  });

  it("returns 0 for empty, invalid, or negative input", () => {
    expect(decodeCursor()).toBe(0);
    expect(decodeCursor(null)).toBe(0);
    expect(decodeCursor("not-a-cursor")).toBe(0);
    expect(decodeCursor(encodeCursor(-5))).toBe(0);
  });

  it("builds a page with next/prev cursors", () => {
    const page = buildCursorPage(["a", "b", "c"], true, 0, 3, 5);
    expect(page.items).toEqual(["a", "b", "c"]);
    expect(page.nextCursor).not.toBeNull();
    expect(page.prevCursor).toBeNull();
    expect(page.total).toBe(5);

    const page2 = buildCursorPage(["d", "e"], false, 3, 3, 5);
    expect(page2.nextCursor).toBeNull();
    expect(page2.prevCursor).not.toBeNull();
  });
});