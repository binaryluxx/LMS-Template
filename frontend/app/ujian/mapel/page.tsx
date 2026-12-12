import type { Metadata } from "next";
import { MapelDashboard } from "@/components/ujian/MapelDashboard";

export const metadata: Metadata = {
  title: "Dashboard Mapel - Ujian",
  robots: { index: false, follow: false },
};

export default function UjianMapelPage() {
  return <MapelDashboard />;
}
