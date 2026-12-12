"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { getSession as getStudentSession } from "@/lib/ujian-session";
import { getSession as getTeacherSession } from "@/lib/absensi-session";

/** Sudah login = langsung masuk dashboard, tanpa memilih login lagi. */
export function UjianSessionRedirect() {
  const router = useRouter();

  useEffect(() => {
    const handle = setTimeout(() => {
      if (getStudentSession()) {
        router.replace("/ujian/mapel");
        return;
      }
      if (getTeacherSession()) router.replace("/ujian/guru");
    }, 0);
    return () => clearTimeout(handle);
  }, [router]);

  return null;
}
