import { useEffect } from "react";
import { readEmbed } from "../lib/embed";

const FOOTER_JS = "https://ihelpmaybe.github.io/footer.js";

/** Shared hub footer: tip · Hub · Surveys · X (skipped in embed iframes). */
export function SiteDonate() {
  useEffect(() => {
    if (readEmbed().embed) return;
    const w = window as Window & { ihmbFooter?: { refresh?: () => void } };
    if (document.getElementById("ihmb-footer-script")) {
      w.ihmbFooter?.refresh?.();
      return;
    }
    const s = document.createElement("script");
    s.id = "ihmb-footer-script";
    s.src = FOOTER_JS;
    s.defer = true;
    document.body.appendChild(s);
  }, []);

  if (readEmbed().embed) return null;
  return <div id="ihmb-footer" data-ihmb-site="pulsetape" />;
}
