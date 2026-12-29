import { describe, expect, it } from "vitest";
import { CloudflareKvStore } from "../../src/adapters/cloudflare/kv-store.js";
import { DEFAULT_PREFERENCES, type PluginInstallation } from "../../src/core/trmnl/types.js";

function createMockKv(): KVNamespace {
  const map = new Map<string, string>();
  return {
    get: async (key: string, type?: string) => {
      const val = map.get(key);
      if (val === undefined) return null;
      return type === "json" ? JSON.parse(val) : val;
    },
    put: async (key: string, value: string) => {
      map.set(key, value);
    },
    delete: async (key: string) => {
      map.delete(key);
    },
  } as unknown as KVNamespace;
}

describe("CloudflareKvStore", () => {
  it("saves, looks up by token and uuid, stores display preferences, and deletes cleanly", async () => {
    const store = new CloudflareKvStore(createMockKv());
    const inst: PluginInstallation = {
      accessToken: "tok_cf_1",
      userUuid: "uuid-cf-1",
      pluginSettingId: 42,
      timeZoneIana: "UTC",
      utcOffset: 0,
      preferences: { ...DEFAULT_PREFERENCES, pattern: "girih" },
      installedAt: "2026-12-20T00:00:00Z",
      updatedAt: "2026-12-20T00:00:00Z",
      lastSeenAt: "2026-12-20T00:00:00Z",
    };

    await store.saveByToken(inst);
    expect((await store.getByToken("tok_cf_1"))?.preferences.pattern).toBe("girih");
    expect((await store.getByUuid("uuid-cf-1"))?.accessToken).toBe("tok_cf_1");

    await store.deleteByUuid("uuid-cf-1");
    expect(await store.getByToken("tok_cf_1")).toBeNull();
    expect(await store.getByUuid("uuid-cf-1")).toBeNull();
  });
});
