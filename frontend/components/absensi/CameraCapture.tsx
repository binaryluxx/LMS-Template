"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowsClockwise, Camera, CameraRotate, SpinnerGap, WarningCircle } from "@/components/icons";

type CameraState = "starting" | "active" | "captured" | "error";
type FacingMode = "user" | "environment";

/**
 * Capture foto wajah LANGSUNG dari kamera (getUserMedia). Unggah dari galeri
 * tidak disediakan: mencegah foto lama/stock dipakai sebagai bukti kehadiran.
 *
 * Elemen <video> SELALU ter-mount agar ref tersedia saat stream tiba; visibilitas
 * dikontrol CSS. Tombol flip berpindah kamera depan/belakang (HP). Naikkan
 * `resetKey` dari parent untuk mengulang (mis. setelah submit sukses).
 */
export function CameraCapture({
  onCapture,
  resetKey = 0,
}: {
  onCapture: (blob: Blob | null) => void;
  resetKey?: number;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const urlRef = useRef<string | null>(null);
  const [state, setState] = useState<CameraState>("starting");
  const [error, setError] = useState<string | null>(null);
  const [capturedUrl, setCapturedUrl] = useState<string | null>(null);
  const [facing, setFacing] = useState<FacingMode>("user");

  const stopStream = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  }, []);

  const startCamera = useCallback(
    async (nextFacing: FacingMode = facing) => {
      stopStream();
      setState("starting");
      setError(null);
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: nextFacing, width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        });
        streamRef.current = stream;
        const video = videoRef.current;
        if (video) {
          video.srcObject = stream;
          await video.play().catch(() => {});
        }
        setState("active");
      } catch (err) {
        setState("error");
        if (err instanceof DOMException) {
          if (err.name === "NotAllowedError") {
            setError("Akses kamera ditolak. Izinkan kamera di pengaturan browser, lalu ulangi.");
          } else if (err.name === "NotFoundError") {
            setError("Kamera tidak ditemukan pada perangkat ini.");
          } else if (err.name === "NotReadableError") {
            setError("Kamera sedang dipakai aplikasi lain. Tutup aplikasi lain lalu coba lagi.");
          } else {
            setError("Tidak dapat mengakses kamera.");
          }
        } else {
          setError("Tidak dapat mengakses kamera.");
        }
      }
    },
    [facing, stopStream],
  );

  useEffect(() => {
    const handle = setTimeout(() => void startCamera(), 0);
    return () => {
      clearTimeout(handle);
      stopStream();
      if (urlRef.current?.startsWith("blob:")) URL.revokeObjectURL(urlRef.current);
    };
  }, [startCamera, stopStream, resetKey]);

  const flipCamera = () => {
    const next: FacingMode = facing === "user" ? "environment" : "user";
    setFacing(next);
    void startCamera(next);
  };

  const capture = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    if (facing === "user") {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, 0, 0);
    canvas.toBlob((blob) => {
      if (!blob) return;
      if (urlRef.current?.startsWith("blob:")) URL.revokeObjectURL(urlRef.current);
      const url = URL.createObjectURL(blob);
      urlRef.current = url;
      setCapturedUrl(url);
      setState("captured");
      stopStream();
      onCapture(blob);
    }, "image/jpeg", 0.85);
  };

  const retake = () => {
    if (urlRef.current?.startsWith("blob:")) URL.revokeObjectURL(urlRef.current);
    urlRef.current = null;
    setCapturedUrl(null);
    onCapture(null);
    void startCamera();
  };

  const videoHidden = state === "captured" || state === "error";

  return (
    <div className="overflow-hidden rounded-xl border-[1.5px] border-slate-300 bg-slate-900">
      <div className="relative aspect-[4/3] w-full">
        <video
          ref={videoRef}
          playsInline
          muted
          autoPlay
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-200 ${
            facing === "user" ? "-scale-x-100" : ""
          } ${videoHidden ? "opacity-0" : "opacity-100"}`}
        />

        {state === "starting" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-4 text-center text-slate-300">
            <SpinnerGap size={28} weight="bold" className="animate-spin text-lime-400" />
            <span className="text-xs font-medium">Mengaktifkan kamera...</span>
          </div>
        )}

        {state === "active" && (
          <>
            <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-black/50 px-2.5 py-1 text-[0.65rem] font-bold uppercase tracking-wider text-white">
              <span className="h-2 w-2 rounded-full bg-red-500 pulse-dot" />
              Live
            </span>

            <button
              type="button"
              onClick={flipCamera}
              aria-label="Ganti kamera depan/belakang"
              title="Ganti kamera"
              className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-sm transition-all duration-200 hover:bg-black/70 active:scale-90"
            >
              <CameraRotate size={18} weight="fill" />
            </button>

            <button
              type="button"
              onClick={capture}
              className="absolute inset-x-0 bottom-4 mx-auto flex w-fit max-w-[calc(100%-2rem)] items-center gap-2 rounded-full bg-lime-400 px-5 py-2.5 font-display text-sm font-bold text-primary-900 shadow-lg transition-all duration-200 hover:bg-lime-300 active:scale-[0.96] sm:px-6"
            >
              <Camera size={18} weight="fill" className="shrink-0" />
              <span className="truncate">Ambil Foto Selfie</span>
            </button>
          </>
        )}

        {state === "captured" && capturedUrl && (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={capturedUrl}
              alt="Foto selfie absen"
              className="absolute inset-0 h-full w-full object-cover"
            />
            <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-leaf-600/90 px-2.5 py-1 text-[0.65rem] font-bold uppercase tracking-wider text-white">
              <span className="h-2 w-2 rounded-full bg-white" />
              Foto terambil
            </span>
            <button
              type="button"
              onClick={retake}
              className="absolute inset-x-0 bottom-4 mx-auto flex w-fit max-w-[calc(100%-2rem)] items-center gap-2 rounded-full bg-primary-900 px-5 py-2.5 font-display text-sm font-bold text-white shadow-lg transition-all duration-200 hover:bg-primary-800 active:scale-[0.96] sm:px-6"
            >
              <ArrowsClockwise size={18} weight="bold" className="shrink-0" />
              <span className="truncate">Foto Ulang</span>
            </button>
          </>
        )}

        {state === "error" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-6 text-center">
            <WarningCircle size={30} weight="fill" className="text-amber-400" />
            <p className="text-xs leading-relaxed text-slate-300">{error}</p>
            <button
              type="button"
              onClick={() => void startCamera()}
              className="rounded-full bg-lime-400 px-5 py-2 text-xs font-bold text-primary-900 transition-all hover:bg-lime-300 active:scale-[0.96]"
            >
              Coba Lagi
            </button>
          </div>
        )}
      </div>
    </div>
  );
}