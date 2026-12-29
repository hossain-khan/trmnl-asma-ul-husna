import type { LastMarkupCapture } from "../core/trmnl/types.js";

export interface SettingsDebugContext {
  lastMarkup: LastMarkupCapture | null;
  mergeVariablesPreview: Record<string, unknown>;
}

export function DebugInspector({ debug }: { debug: SettingsDebugContext }) {
  return (
    <details class="card">
      <summary>Render diagnostics</summary>
      <h2>Current render variables</h2>
      <pre class="debug-pre">{JSON.stringify(debug.mergeVariablesPreview, null, 2)}</pre>
      <h2>Last device request</h2>
      <pre class="debug-pre">{JSON.stringify(debug.lastMarkup, null, 2)}</pre>
    </details>
  );
}
