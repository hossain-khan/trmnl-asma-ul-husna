import sharedLiquid from "../views/shared.liquid";
import fullLiquid from "../views/full.liquid";
import halfHorizontalLiquid from "../views/half_horizontal.liquid";
import halfVerticalLiquid from "../views/half_vertical.liquid";
import quadrantLiquid from "../views/quadrant.liquid";
import { artworkPath, dailyName } from "./data.js";
import type { PluginInstallation, TrmnlMarkupMetadata, TrmnlMarkupResponse } from "./trmnl/types.js";

const COMPOSED_VIEWS = {
  markup: `${sharedLiquid}\n${fullLiquid}`,
  markup_half_horizontal: `${sharedLiquid}\n${halfHorizontalLiquid}`,
  markup_half_vertical: `${sharedLiquid}\n${halfVerticalLiquid}`,
  markup_quadrant: `${sharedLiquid}\n${quadrantLiquid}`,
};

export function buildMarkupResponse(params: {
  pluginName: string;
  installation: PluginInstallation;
  origin: string;
  nowMs: number;
  device?: TrmnlMarkupMetadata["device"];
}): TrmnlMarkupResponse {
  const { entry, pattern, preferences } = dailyName(params.installation, params.nowMs);
  return {
    ...COMPOSED_VIEWS,
    merge_variables: {
      plugin_title: params.pluginName,
      name_number: entry.number,
      arabic_name: entry.arabic,
      transliteration: preferences.showTransliteration ? entry.transliteration : "",
      english_gloss: preferences.showEnglish ? entry.english : "",
      explanation: preferences.showExplanation ? entry.meaning : "",
      pattern,
      is_frame: params.device?.model === "frame" ||
        Math.max(Number(params.device?.width) || 0, Number(params.device?.height) || 0) >= 2000,
      art_regular: new URL(artworkPath(entry.number, pattern, "regular"), params.origin).href,
      art_compact: new URL(artworkPath(entry.number, pattern, "compact"), params.origin).href,
    },
  };
}
