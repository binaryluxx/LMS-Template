"use client";

import { useEffect, useRef, useState } from "react";
import { MapPin, NavigationArrow, ShieldCheck, SpinnerGap, WarningCircle } from "@/components/icons";
import { geoDistanceText, isInsideSchool } from "@/lib/absensi";
import type { GeoPoint } from "@/lib/types";

type GeoState = "detecting" | "ok" | "error";

/**
 * Tangkap koordinat GPS saat momen absen. Akurasi tinggi, timeout singkat,
 * lalu dicek terhadap geofence sekolah. Backend nanti menegakkan ulang
 * pemeriksaan ini secara server-side.
 */
export function GeoCapture({ onCapture }: { onCapture: (geo: GeoPoint | null) => void }) {
  const onCaptureRef = useRef(onCapture);
  const [state, setState] = useState<GeoState>("detecting");
  const [geo, setGeo] = useState<GeoPoint | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    onCaptureRef.current = onCapture;
  });

  const locate = () => {
    setState("detecting");
    setError(null);
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      setState("error");
      setError("Browser ini tidak mendukung geolokasi.");
      onCaptureRef.current(null);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const point: GeoPoint = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          accuracy: position.coords.accuracy,
          capturedAt: new Date().toISOString(),
        };
        setGeo(point);
        setState("ok");
        onCaptureRef.current(point);
      },
      (err) => {
        setState("error");
        if (err.code === 1) {
          setError("Akses lokasi diblokir. Izinkan lokasi di pengaturan browser, lalu ulangi.");
        } else if (err.code === 2) {
          setError("Lokasi tidak ditemukan. Coba di luar ruangan atau nyalakan GPS.");
        } else {
          setError("Gagal mengambil lokasi. Coba lagi.");
        }
        onCaptureRef.current(null);
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
    );
  };

  useEffect(() => {
    const handle = setTimeout(() => locate(), 0);
    return () => clearTimeout(handle);
  }, []);

  const inSchool = geo ? isInsideSchool(geo.lat, geo.lng) : false;

  return (
    <div className="flex flex-col gap-2 rounded-xl border-[1.5px] border-slate-300 bg-white px-4 py-3">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
          <MapPin size={16} weight="fill" className="text-primary-600" />
          Lokasi Absen
        </div>
        {state === "detecting" && (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
            <SpinnerGap size={14} weight="bold" className="animate-spin text-primary-600" />
            Mendeteksi lokasi...
          </span>
        )}
        {state === "ok" && geo && (
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[0.68rem] font-bold uppercase tracking-wide ${
              inSchool ? "bg-leaf-400/30 text-leaf-600" : "bg-amber-100 text-amber-700"
            }`}
          >
            <ShieldCheck size={12} weight="fill" />
            {inSchool ? "Dalam area sekolah" : "Di luar area sekolah"}
          </span>
        )}
      </div>

      {state === "detecting" && (
        <p className="text-xs leading-relaxed text-slate-400">
          Koordinat GPS diambil saat foto diambil, bukan dari perangkat lain.
        </p>
      )}

      {state === "ok" && geo && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
          <span className="font-mono">
            {geo.lat.toFixed(5)}, {geo.lng.toFixed(5)}
          </span>
          <span>Akurasi ±{Math.round(geo.accuracy)} m</span>
          <span className="font-medium text-primary-700">{geoDistanceText(geo)}</span>
          <a
            href={`https://www.google.com/maps?q=${geo.lat},${geo.lng}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-semibold text-primary-600 underline-offset-2 hover:underline"
          >
            <NavigationArrow size={12} weight="bold" />
            Buka peta
          </a>
        </div>
      )}

      {state === "error" && (
        <div className="flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2 text-xs font-medium text-red-600">
            <WarningCircle size={14} weight="fill" />
            {error}
          </span>
          <button
            type="button"
            onClick={locate}
            className="rounded-lg border-[1.5px] border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-primary-700 transition-all hover:border-primary-400 active:scale-[0.97]"
          >
            Coba lagi
          </button>
        </div>
      )}
    </div>
  );
}