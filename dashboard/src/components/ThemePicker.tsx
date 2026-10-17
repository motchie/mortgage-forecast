import { useEffect, useLayoutEffect, useState } from "react";

import { ApplySelect } from "./ApplySelect";

const storageKey = "mortgage-color-theme";
export type ThemePreference = "system" | "light" | "dark";
const validPreference = (value: string | null): ThemePreference => value === "light" || value === "dark" ? value : "system";

export function useThemePreference() {
  const [preference, setPreference] = useState<ThemePreference>(() => {
    try { return validPreference(localStorage.getItem(storageKey)); } catch { return "system"; }
  });
  useLayoutEffect(() => {
    const media = window.matchMedia?.("(prefers-color-scheme: dark)");
    const apply = () => {
      document.documentElement.dataset.theme = preference === "system" ? (media?.matches ? "dark" : "light") : preference;
    };
    apply();
    media?.addEventListener("change", apply);
    return () => media?.removeEventListener("change", apply);
  }, [preference]);
  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key === storageKey || event.key === null) setPreference(validPreference(event.newValue));
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  const changePreference = (value: ThemePreference) => {
    setPreference(value);
    try { localStorage.setItem(storageKey, value); } catch { /* Still works for this page when storage is unavailable. */ }
  };
  return { preference, changePreference };
}

export function ThemePicker({ preference, onChange }: { preference: ThemePreference; onChange: (value: ThemePreference) => void }) {
  return <ApplySelect className="theme-picker" label="画面の配色" value={preference} onApply={(value) => onChange(value as ThemePreference)}
    options={[{ value: "system", label: "端末の設定に合わせる" }, { value: "light", label: "ライト" }, { value: "dark", label: "ダーク" }]} />;
}
