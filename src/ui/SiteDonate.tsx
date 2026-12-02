/**
 * Footer tip jar — resolves hosted donate.json (signed) → bunker fallback.
 */
import { useEffect, useState } from "react";
import { resolveDonate, type DonateResolved } from "../data/resolveDonate";
import { FOOTER_DONATION } from "../data/wallets";

function shortAddr(a: string): string {
  if (a.length < 12) return a;
  return `${a.slice(0, 6)}…${a.slice(-4)}`;
}

export function SiteDonate() {
  const [tip, setTip] = useState<DonateResolved>({
    ...FOOTER_DONATION,
    source: "fallback",
  });
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void resolveDonate(FOOTER_DONATION).then((r) => {
      if (!cancelled) setTip(r);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const onCopy = () => {
    void navigator.clipboard.writeText(tip.address).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    });
  };

  return (
    <div
      className="site-donate"
      title={`${tip.label} · ${tip.address} · ${tip.source === "remote" ? "live donate.json" : "bunker fallback"}`}
    >
      <span>Donate</span>
      <code className="site-donate-addr">{shortAddr(tip.address)}</code>
      <button type="button" className="site-donate-copy" onClick={onCopy}>
        {copied ? "Copied" : "Copy"}
      </button>
      <a
        className="site-donate-surveys"
        href="https://ihelpmaybe.github.io/surveys/"
      >
        Surveys
      </a>
      <a
        className="site-donate-surveys"
        href="https://x.com/StakeHEX5555"
        target="_blank"
        rel="noopener noreferrer"
      >
        X
      </a>
    </div>
  );
}
