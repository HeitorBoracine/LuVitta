import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.heitor.luvitta",
  appName: "LuVitta",
  webDir: "dist",
  plugins: {
    // Só o layout (conteúdo abaixo da barra); as cores vêm do plugin ThemeBars.
    StatusBar: { overlaysWebView: false },
  },
};

export default config;
