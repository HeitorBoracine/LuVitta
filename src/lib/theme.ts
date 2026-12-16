import { registerPlugin } from "@capacitor/core";
import { useSyncExternalStore } from "react";
import type { ThemeId } from "../types";

export const THEMES: { id: ThemeId; nome: string; bg: string; surface: string; accent: string; ink: string }[] = [
  { id: "light-rose", nome: "Branco e rosa", bg: "#f7f5f6", surface: "#ffffff", accent: "#eea0b8", ink: "#1d1b1e" },
  { id: "dark-rose", nome: "Preto e rosa", bg: "#15171c", surface: "#1e2128", accent: "#eea0b8", ink: "#e9eaee" },
  { id: "light-teal", nome: "Branco e turquesa", bg: "#f7f5f6", surface: "#ffffff", accent: "#40c4bd", ink: "#1d1b1e" },
  { id: "dark-teal", nome: "Preto e turquesa", bg: "#15171c", surface: "#1e2128", accent: "#40c8c1", ink: "#e9eaee" },
];

// Plugin nativo (ver android/.../ThemeBarsPlugin.java): colore barra de status e de navegação.
const ThemeBars = registerPlugin<{ apply(o: { color: string; dark: boolean; hue: "rose" | "teal" }): Promise<void>; setIcon(o: { variant: "rose" | "teal" }): Promise<void> }>("ThemeBars");

const KEY = "luvitta.theme";

export function getTheme(): ThemeId {
  try {
    const t = localStorage.getItem(KEY) as ThemeId | null;
    if (t && THEMES.some((x) => x.id === t)) return t;
  } catch {}
  return "light-rose";
}

export async function applyTheme(id: ThemeId) {
  document.documentElement.setAttribute("data-theme", id);
  try { localStorage.setItem(KEY, id); } catch {}
  const t = THEMES.find((x) => x.id === id)!;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", t.bg);
  try {
    const { Capacitor } = await import("@capacitor/core");
    if (!Capacitor.isNativePlatform()) return;
    await ThemeBars.apply({ color: t.bg, dark: id.startsWith("dark"), hue: id.endsWith("teal") ? "teal" : "rose" });
    // ícone do app na tela inicial acompanha a cor do tema
    await ThemeBars.setIcon({ variant: id.endsWith("teal") ? "teal" : "rose" });
  } catch (e) {
    console.warn("Barras do sistema:", e);
  }
}

/** Tema atual, reativo: componentes que dependem da cor (ex.: logo) se atualizam ao trocar. */
export function useThemeId(): ThemeId {
  return useSyncExternalStore(
    (cb) => {
      const mo = new MutationObserver(cb);
      mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
      return () => mo.disconnect();
    },
    () => (document.documentElement.getAttribute("data-theme") as ThemeId) ?? "light-rose"
  );
}
