import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  borderPath, dailyName, FRAME_VIEWS, localDay, NAMES, PATTERNS,
  preferencesFor, scheduleFor, scheduleOrder,
} from "../../src/core/data.js";
import { DEFAULT_PREFERENCES, type PluginInstallation } from "../../src/core/trmnl/types.js";
import corrections from "../../resources/names-data/reviewed-corrections.json";
import { fileURLToPath } from "node:url";

const start = Date.UTC(2026, 0, 1, 14);
const dayMs = 86_400_000;

function installation(overrides: Partial<PluginInstallation> = {}): PluginInstallation {
  return {
    accessToken: "test-token",
    userUuid: "test-uuid",
    pluginSettingId: 1,
    timeZoneIana: "UTC",
    utcOffset: 0,
    preferences: DEFAULT_PREFERENCES,
    installedAt: new Date(start).toISOString(),
    updatedAt: new Date(start).toISOString(),
    lastSeenAt: new Date(start).toISOString(),
    ...overrides,
  };
}

function numbers(instance: PluginInstallation, days: number, from = 0) {
  return Array.from({ length: days }, (_, index) =>
    dailyName(instance, start + (from + index) * dayMs).entry.number,
  );
}

describe("Ummah catalog and shipped artwork", () => {
  it("contains each numbered name with all display fields", () => {
    expect(NAMES.map(({ number }) => number)).toEqual(Array.from({ length: 99 }, (_, index) => index + 1));
    for (const entry of NAMES) {
      for (const key of ["arabic", "transliteration", "english", "meaning"] as const) {
        expect(entry[key].trim()).not.toBe("");
      }
    }
  });

  it("ships a border for each pattern, layout, and device profile", () => {
    const paths: string[] = [];
    for (const { id } of PATTERNS) {
      for (const profile of ["og", "x", "frame"] as const) {
        for (const orientation of ["landscape", "portrait"] as const) {
          for (const view of FRAME_VIEWS) paths.push(borderPath(id, profile, orientation, view));
        }
      }
    }
    for (const path of paths) {
      const asset = new URL(`../../assets/public${path}`, import.meta.url);
      const png = readFileSync(fileURLToPath(asset));
      expect(png.toString("ascii", 1, 4)).toBe("PNG");
    }
  });

  it("limits reviewed overrides to the existing names and display fields", () => {
    for (const [number, override] of Object.entries<Record<string, unknown>>(corrections)) {
      expect(String(Number(number))).toBe(number);
      expect(NAMES.some((entry) => entry.number === Number(number))).toBe(true);
      for (const [key, value] of Object.entries(override)) {
        expect(["arabic", "transliteration", "english", "meaning"]).toContain(key);
        expect(typeof value === "string" && value.trim().length > 0).toBe(true);
      }
    }
  });
});

describe("the daily name", () => {
  it("is stable for repeated and out-of-order refreshes across two complete cycles", () => {
    const instance = installation();
    const selected = numbers(instance, 198);
    expect(new Set(selected.slice(0, 99)).size).toBe(99);
    expect(new Set(selected.slice(99)).size).toBe(99);
    expect(selected[98]).not.toBe(selected[99]);
    expect(numbers(instance, 2, 51)).toEqual(selected.slice(51, 53));
    expect(numbers(installation({ userUuid: "another-user" }), 99)).not.toEqual(selected.slice(0, 99));
    expect(dailyName(instance, start + 1000).entry.number).toBe(selected[0]);
  });

  it("applies the last order change the next day and reorders only the remaining names", () => {
    const instance = installation();
    const initial = numbers(instance, 99);
    const changeDate = start + 41 * dayMs;
    instance.schedule = scheduleOrder(instance, "canonical", changeDate);
    const ordered = numbers(instance, 99);
    expect(ordered.slice(0, 42)).toEqual(initial.slice(0, 42));
    expect(ordered.slice(42)).toEqual(initial.slice(42).sort((a, b) => a - b));
    expect(new Set(ordered).size).toBe(99);
    expect(numbers(instance, 3, 99)).toEqual([1, 2, 3]);
    instance.schedule = scheduleOrder(instance, "shuffle", changeDate);
    expect(numbers(instance, 99)).toEqual(initial);
  });

  it("keeps earlier names fixed through multiple mid-cycle changes", () => {
    const instance = installation();
    instance.schedule = { ...scheduleFor(instance), baseOrder: "canonical" };
    expect(numbers(instance, 3)).toEqual([1, 2, 3]);
    instance.schedule = scheduleOrder(instance, "shuffle", start);
    const prefix = numbers(instance, 54);
    instance.schedule = scheduleOrder(instance, "canonical", start + 53 * dayMs);
    const cycle = numbers(instance, 99);
    expect(cycle.slice(0, 54)).toEqual(prefix);
    expect(new Set(cycle).size).toBe(99);
    expect(cycle.slice(54)).toEqual([...cycle.slice(54)].sort((a, b) => a - b));
  });

  it("uses the timezone’s calendar day including a DST transition and a fixed-offset fallback", () => {
    const previous = Date.parse("2026-03-08T04:59:59Z");
    expect(localDay(previous + 1000, "America/Toronto", 0) - localDay(previous, "America/Toronto", 0)).toBe(1);
    const next = Date.parse("2026-03-09T04:00:00Z");
    expect(next - previous).toBe(23 * 3600 * 1000 + 1000);
    expect(localDay(next, "America/Toronto", 0) - localDay(previous + 1000, "America/Toronto", 0)).toBe(1);
    expect(localDay(previous, "Invalid/Zone", -18000)).toBe(localDay(previous, "America/Toronto", 0));
    expect(localDay(previous, "", NaN)).toBe(localDay(previous, "UTC", 0));
  });

  it("rotates the art by calendar day unless fixed in preferences", () => {
    const instance = installation();
    expect([0, 1, 2].map((day) => dailyName(instance, start + day * dayMs).pattern)).toEqual(["zellij", "girih", "rosette"]);
    instance.preferences = { ...DEFAULT_PREFERENCES, pattern: "girih" };
    expect(dailyName(instance, start + 2 * dayMs).pattern).toBe("girih");
  });

  it("uses medallions for older installations with no saved frame shape", () => {
    const { frameShape: _frameShape, ...legacyPreferences } = DEFAULT_PREFERENCES;
    const legacy = installation({ preferences: legacyPreferences as PluginInstallation["preferences"] });
    expect(preferencesFor(legacy).frameShape).toBe("medallion");
  });
});
