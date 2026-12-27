"use client";

import dynamic from "next/dynamic";

const SeasonalEffectLayerDynamic = dynamic(
  () =>
    import("@/components/seasonal/SeasonalEffectLayer").then(
      (mod) => mod.SeasonalEffectLayer
    ),
  { ssr: false }
);

export function LazySeasonalEffectLayer() {
  return <SeasonalEffectLayerDynamic />;
}