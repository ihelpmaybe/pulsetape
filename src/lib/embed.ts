/** Embed / recycle mode for third-party iframes. */

export type EmbedView = "all" | "board" | "lineage";

export type EmbedMode = {
  embed: boolean;
  view: EmbedView;
};

function parseView(raw: string | null): EmbedView {
  const v = (raw || "all").toLowerCase();
  if (v === "board" || v === "lineage") return v;
  return "all";
}

/** Read once from the page URL (`?embed=1&view=board|lineage|all`). */
export function readEmbed(): EmbedMode {
  if (typeof window === "undefined") {
    return { embed: false, view: "all" };
  }
  const q = new URLSearchParams(window.location.search);
  const raw = (q.get("embed") || "").toLowerCase();
  const embed = raw === "1" || raw === "true" || raw === "yes";
  return { embed, view: parseView(q.get("view")) };
}

/** Mark `<html>` so CSS can strip chrome for iframe hosts. */
export function applyEmbedChrome(embed: boolean): void {
  document.documentElement.classList.toggle("embed", embed);
  if (embed) {
    document.documentElement.classList.add("dark");
    document.body?.classList.add("dark");
  }
}
