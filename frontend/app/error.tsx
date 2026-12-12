"use client";

import { useEffect } from "react";
import { WarningCircle } from "@/components/icons";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <section className="flex min-h-[70dvh] items-center justify-center px-6 py-24">
      <div className="mx-auto max-w-xl text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-red-50 text-red-500">
          <WarningCircle size={30} weight="fill" />
        </div>
        <h2 className="mt-6 font-display text-2xl font-bold text-primary-900">
          Terjadi kendala pada halaman
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-slate-600">
          Kami tidak dapat memuat halaman ini untuk sementara waktu. Silakan coba kembali setelah
          beberapa saat.
        </p>
        <button type="button" onClick={reset} className="btn btn--primary mt-8">
          Coba Lagi
        </button>
      </div>
    </section>
  );
}