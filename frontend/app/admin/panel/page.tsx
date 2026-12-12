import type { Metadata } from "next";
import { AdminPanel } from "@/components/admin/AdminPanel";

export const metadata: Metadata = {
  title: "Dashboard Admin",
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminPanelPage() {
  return <AdminPanel />;
}