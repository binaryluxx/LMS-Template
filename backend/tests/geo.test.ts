import { describe, expect, it } from "vitest";
import {
  SCHOOL_COORDS,
  computeVerified,
  distanceMeters,
  isInsideSchool,
} from "../src/lib/geo";

describe("geo", () => {
  it("menghitung jarak antar koordinat dengan benar (sekitar 111 km per derajat lintang)", () => {
    const meters = distanceMeters(0, 0, 1, 0);
    expect(meters).toBeGreaterThan(111_000);
    expect(meters).toBeLessThan(112_000);
  });

  it("jarak titik yang sama adalah nol", () => {
    expect(distanceMeters(4.4783, 97.9682, 4.4783, 97.9682)).toBeLessThan(1);
  });

  it("lokasi di dalam geofence sekolah dinilai valid", () => {
    const inside = isInsideSchool(SCHOOL_COORDS.lat + 0.001, SCHOOL_COORDS.lng + 0.001);
    expect(inside).toBe(true);
  });

  it("lokasi jauh dari sekolah dinilai di luar geofence", () => {
    const far = isInsideSchool(0, 0);
    expect(far).toBe(false);
  });

  it("verified benar bila dalam geofence, akurat, dan waktunya wajar", () => {
    const capturedAt = new Date("2026-08-18T07:00:00Z");
    const serverTime = new Date("2026-08-18T07:01:30Z");
    expect(
      computeVerified({
        lat: SCHOOL_COORDS.lat,
        lng: SCHOOL_COORDS.lng,
        accuracy: 20,
        capturedAt,
        serverTime,
      }),
    ).toBe(true);
  });

  it("verified salah bila GPS tidak akurat", () => {
    const capturedAt = new Date("2026-08-18T07:00:00Z");
    const serverTime = new Date("2026-08-18T07:01:30Z");
    expect(
      computeVerified({
        lat: SCHOOL_COORDS.lat,
        lng: SCHOOL_COORDS.lng,
        accuracy: 500,
        capturedAt,
        serverTime,
      }),
    ).toBe(false);
  });

  it("verified salah bila waktu capture di masa depan (anti-palsu)", () => {
    const capturedAt = new Date("2026-08-18T08:00:00Z");
    const serverTime = new Date("2026-08-18T07:01:30Z");
    expect(
      computeVerified({
        lat: SCHOOL_COORDS.lat,
        lng: SCHOOL_COORDS.lng,
        accuracy: 20,
        capturedAt,
        serverTime,
      }),
    ).toBe(false);
  });

  it("verified salah bila selisih waktu terlalu lama", () => {
    const capturedAt = new Date("2026-08-18T06:00:00Z");
    const serverTime = new Date("2026-08-18T07:01:30Z");
    expect(
      computeVerified({
        lat: SCHOOL_COORDS.lat,
        lng: SCHOOL_COORDS.lng,
        accuracy: 20,
        capturedAt,
        serverTime,
      }),
    ).toBe(false);
  });
});