import type { Metadata } from "next";
import { UjianLogin } from "@/components/ujian/UjianLogin";

export const metadata: Metadata = {
  title: "Login Siswa - Ujian",
  robots: { index: false, follow: false },
};

export default function UjianLoginSiswaPage() {
  return <UjianLogin role="siswa" />;
}
