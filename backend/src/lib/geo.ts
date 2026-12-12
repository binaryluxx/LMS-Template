/** Koordinat sekolah (harus diverifikasi admin sekolah saat produksi). */
export const SCHOOL_COORDS = { lat: 4.4783, lng: 97.9682 };
export const SCHOOL_GEOFENCE_METERS = 300;

/** Akurasi GPS maksimum yang diterima sebagai bukti (meter). */
export const MAX_GPS_ACCURACY = 100;

/** Selisih waktu capture -> server yang diterima (ms). */
export const MAX_CAPTURE_DELTA_MS = 2 * 60 * 1000;

export function distanceMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function isInsideSchool(lat: number, lng: number): boolean {
  return distanceMeters(lat, lng, SCHOOL_COORDS.lat, SCHOOL_COORDS.lng) <= SCHOOL_GEOFENCE_METERS;
}

/**
 * Penilaian kejujuran bukti absen (server-side):
 * di dalam geofence + akurasi GPS cukup baik + waktu capture tidak di masa
 * depan dan tidak terlalu lama sebelum server menerima.
 */
export function computeVerified(input: {
  lat: number;
  lng: number;
  accuracy: number;
  capturedAt: Date;
  serverTime: Date;
}): boolean {
  if (!isInsideSchool(input.lat, input.lng)) return false;
  if (input.accuracy > MAX_GPS_ACCURACY) return false;
  const delta = input.serverTime.getTime() - input.capturedAt.getTime();
  if (delta < 0 || delta > MAX_CAPTURE_DELTA_MS) return false;
  return true;
}