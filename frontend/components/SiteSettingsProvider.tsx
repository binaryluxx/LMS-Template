"use client";

import { createContext, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { DEFAULT_SITE_SETTINGS, type SiteSettings } from "@/lib/site-settings";

const SiteSettingsContext = createContext<SiteSettings>(DEFAULT_SITE_SETTINGS);

export function SiteSettingsProvider({
  initial,
  children,
}: {
  initial: SiteSettings;
  children: ReactNode;
}) {
  const [value, setValue] = useState(initial);

  // Segarkan dari API setelah hidrasi: halaman statis tetap menampilkan
  // perubahan profil tanpa perlu rebuild.
  useEffect(() => {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL;
    const mode = process.env.NEXT_PUBLIC_DATA_MODE ?? "mock";
    if (mode === "mock" || !apiUrl) return;
    let cancelled = false;
    fetch(apiUrl + "/api/settings")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: Partial<SiteSettings> | null) => {
        if (!cancelled && data) setValue({ ...DEFAULT_SITE_SETTINGS, ...data });
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  return <SiteSettingsContext.Provider value={value}>{children}</SiteSettingsContext.Provider>;
}

export function useSiteSettings(): SiteSettings {
  return useContext(SiteSettingsContext);
}
