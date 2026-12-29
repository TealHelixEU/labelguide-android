import type { CapacitorConfig } from "@capacitor/cli";

// LabelGuide android shell (ARCHITECTURE.md "Build matrix & shell wiring").
// Live-reload: CAP_SERVER_URL=http://<mac-ip>:4046 yarn dev — the shell loads
// next dev over the LAN instead of www/.
const devServer = process.env.CAP_SERVER_URL;

const config: CapacitorConfig = {
  appId: "eu.tealhelix.labelguide",
  appName: "LabelGuide",
  webDir: "www",
  ...(devServer ? { server: { url: devServer, cleartext: true } } : {}),
  plugins: {
    SplashScreen: {
      launchAutoHide: false, // hidden by the app once React has painted
      backgroundColor: "#E3FEDA",
      showSpinner: false,
    },
    Keyboard: { resize: "body" },
  },
};

export default config;
