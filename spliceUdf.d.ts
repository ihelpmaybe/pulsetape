/** Ambient types for spliceUdf.mjs (Vite middleware). */
export function attachSpliceUdf(middlewares: {
  use: (fn: (...args: unknown[]) => unknown) => void;
}): void;
