import type { Metadata } from "next";
import { UjianLogin } from "@/components/ujian/UjianLogin";

export const metadata: Metadata = {
  title: "Login Guru - Ujian",
  robots: { index: false, follow: false },
};

export default function UjianLoginGuruPage() {
  return <UjianLogin role="guru" />;
}
