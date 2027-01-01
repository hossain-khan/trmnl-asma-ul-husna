import sharedLiquid from "../views/shared.liquid";
import fullLiquid from "../views/full.liquid";
import halfHorizontalLiquid from "../views/half_horizontal.liquid";
import halfVerticalLiquid from "../views/half_vertical.liquid";
import quadrantLiquid from "../views/quadrant.liquid";
import { artworkPath, borderPath, dailyName, FRAME_VIEWS, letteringPath, mihrabPath } from "./data.js";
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
  const { entry, pattern, mihrabStyle, preferences } = dailyName(params.installation, params.nowMs);
  const width = Number(params.device?.width) || 0;
  const height = Number(params.device?.height) || 0;
  const model = params.device?.model?.toLowerCase();
  const isFrame = model === "frame" || Math.max(width, height) >= 2000;
  const profile = isFrame ? "frame" : model === "v2" || Math.min(width, height) >= 750 ? "x" : "og";
  const orientation = params.device?.orientation?.toLowerCase() === "portrait" ||
    (!params.device?.orientation && width < height) ? "portrait" : "landscape";
  const url = (path: string) => new URL(path, params.origin).href;
  const script = preferences.letteringStyle ?? "thuluth";
  const borderUrls = (targetProfile: "og" | "x" | "frame") =>
    Object.fromEntries(FRAME_VIEWS.map((view) => [
      view,
      url(preferences.frameShape === "mihrab" && view === "full"
        ? mihrabPath(mihrabStyle, targetProfile, orientation)
        : borderPath(pattern, targetProfile, orientation, view)),
    ]));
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
      mihrab_style: mihrabStyle,
      lettering_style: script,
      is_frame: isFrame,
      frame_shape: preferences.frameShape,
      art_regular: url(artworkPath(entry.number, pattern, "regular", script)),
      art_compact: url(artworkPath(entry.number, pattern, "compact", script)),
      ...(preferences.frameShape !== "medallion" && {
        lettering_regular: url(letteringPath(entry.number, "regular", script)),
        lettering_compact: url(letteringPath(entry.number, "compact", script)),
        borders: borderUrls(profile),
        // When device metadata is omitted or reports an OG profile, include TRMNL X (4:3)
        // border URLs so CSS `lg:` can always select the full-height frame on `screen--lg`.
        ...(profile === "og" && { borders_x: borderUrls("x") }),
      }),
    },
  };
}
