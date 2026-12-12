import type { Metadata } from "next";
import { ResultsPage } from "@/components/ujian/ResultsPage";

export const metadata: Metadata = {
  title: "Hasil Nilai - Ujian",
  robots: { index: false, follow: false },
};

export default function UjianHasilPage() {
  return <ResultsPage />;
}
