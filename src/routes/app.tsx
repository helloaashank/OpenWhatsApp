import { useEffect } from "react";
import { App, Splash } from "@/components/chatvault/shell";
import { bootGoogle, useGoogle } from "@/lib/chatvault/google-drive";

export default function AppPage() {
  const google = useGoogle();
  const params = new URLSearchParams(window.location.search);
  const samplePreview = import.meta.env.DEV && params.has("ui-preview");
  const theme = params.get("theme");
  const previewTheme = theme === "dark" || theme === "light" ? theme : undefined;
  const previewOpenThread = params.get("thread") === "1";

  useEffect(() => {
    if (!samplePreview) bootGoogle();
  }, [samplePreview]);

  useEffect(() => {
    if (!samplePreview && google.ready && !google.session) window.location.replace("/login");
  }, [samplePreview, google.ready, google.session]);

  if (samplePreview) return <App devSamplePreview devPreviewTheme={previewTheme} devPreviewOpenThread={previewOpenThread} />;
  if (!google.ready || !google.session) return <Splash label={google.ready ? "Opening sign in…" : "Preparing secure Google connection…"} />;
  return <App />;
}
