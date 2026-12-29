import type { LetteringStyle, MihrabStyle, Pattern } from "../data.js";

export type NameOrder = "shuffle" | "canonical";
export type FrameShape = "medallion" | "rectangular" | "mihrab";

export interface NameSchedule {
  startDay: number;
  seed: string;
  baseOrder: NameOrder;
  changes: { day: number; order: NameOrder }[];
}

export interface UserPreferences {
  pattern: Pattern | "rotate";
  frameShape: FrameShape;
  mihrabStyle?: MihrabStyle | "rotate";
  letteringStyle?: LetteringStyle;
  showTransliteration: boolean;
  showEnglish: boolean;
  showExplanation: boolean;
}

export const DEFAULT_PREFERENCES: UserPreferences = {
  pattern: "rotate",
  frameShape: "mihrab",
  mihrabStyle: "rotate",
  letteringStyle: "thuluth",
  showTransliteration: true,
  showEnglish: true,
  showExplanation: false,
};

export interface PluginInstallation {
  accessToken: string;
  userUuid: string | null;
  pluginSettingId: number | null;
  timeZoneIana: string;
  utcOffset: number;
  preferences: UserPreferences;
  schedule?: NameSchedule;
  installedAt: string;
  updatedAt: string;
  lastSeenAt: string;
}

export interface LastMarkupCapture {
  receivedAt: string;
  method: string;
  path: string;
  /** Sanitized request headers (Authorization Bearer token is masked) */
  headers: Record<string, string>;
  /** Exact flat form-encoded key/value pairs received from TRMNL */
  rawFormParams: Record<string, string>;
  userUuid?: string;
  trmnl: TrmnlMarkupMetadata;
}

export interface TrmnlInstallWebhookBody {
  user: {
    id: number;
    name?: string;
    email?: string;
    first_name?: string;
    last_name?: string;
    locale?: string;
    time_zone?: string;
    time_zone_iana?: string;
    utc_offset?: number;
    plugin_setting_id: number;
    uuid: string;
  };
}

export interface TrmnlUninstallWebhookBody {
  user_uuid: string;
}

export interface TrmnlMarkupMetadata {
  user?: {
    id?: string | number;
    name?: string;
    first_name?: string;
    last_name?: string;
    locale?: string;
    time_zone?: string;
    time_zone_iana?: string;
    utc_offset?: string | number;
  };
  device?: {
    id?: string | number;
    friendly_id?: string;
    model?: string;
    bit_depth?: string | number;
    firmware_version?: string;
    percent_charged?: string | number;
    wifi_strength?: string | number;
    height?: string | number;
    width?: string | number;
    orientation?: string;
    refresh_interval_seconds?: string | number;
    sleep_mode_enabled?: string | boolean;
    sleep_start_time?: string | number;
    sleep_end_time?: string | number;
  };
  system?: {
    timestamp_utc?: string | number;
  };
  plugin_settings?: {
    instance_name?: string;
    refresh_interval_minutes?: string | number;
  };
}

export interface TrmnlMarkupRequest {
  user_uuid?: string;
  trmnl?: TrmnlMarkupMetadata;
}

export interface TrmnlMarkupResponse {
  markup: string;
  markup_half_horizontal: string;
  markup_half_vertical: string;
  markup_quadrant: string;
  merge_variables: Record<string, unknown>;
}

export interface AppConfig {
  pluginName: string;
  pluginDescription: string;
  trmnlBaseUrl: string;
  clientId: string;
  sessionSecret: string;
  allowDevPreview: boolean;
  devAccessToken?: string;
  /** Show collapsible TRMNL 3P Debug Inspector on /settings (disable before production launch) */
  showDebugInspector: boolean;
}
