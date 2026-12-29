import { raw } from "hono/html";
import { artworkPath, borderPath, BORDER_VERSION, dailyName, letteringPath, NAMES, PATTERNS } from "../core/data.js";
import { DebugInspector, type SettingsDebugContext } from "./DebugInspector.js";
import { Layout } from "./Layout.js";

const settingsScript = `
  const form = document.getElementById("display-settings");
  const preview = document.getElementById("daily-preview");
  const border = preview.querySelector("[data-preview-border]");
  const selectedPattern = () => form.querySelector('[name="pattern"]:checked');
  function resizeBorder() {
    if (preview.dataset.shape !== "rectangular") return;
    const { width, height } = border.getBoundingClientRect();
    if (!width || !height) return;
    const bucket = (size) => Math.max(64, Math.min(1024, Math.round(size / 16) * 16));
    const source = "/art/borders/" + selectedPattern().dataset.borderStyle
      + "/preview-" + bucket(width) + "x" + bucket(height) + ".svg?v=${BORDER_VERSION}";
    if (border.getAttribute("src") !== source) border.setAttribute("src", source);
  }
  function updatePreview() {
    const selected = selectedPattern();
    preview.dataset.shape = form.elements.frame_shape.value;
    form.dataset.shape = preview.dataset.shape;
    preview.querySelector("[data-preview-medallion]").src = selected.dataset.medallion;
    form.querySelector("[data-frame-medallion]").src = selected.dataset.medallion;
    form.querySelector("[data-frame-border]").src = selected.dataset.border;
    for (const item of preview.querySelectorAll("[data-preference]")) {
      item.hidden = !form.elements[item.dataset.preference].checked;
    }
    resizeBorder();
  }
  form.addEventListener("change", updatePreview);
  new ResizeObserver(resizeBorder).observe(border);
`;

interface SettingsPageProps {
  pluginName: string;
  trmnlBaseUrl: string;
  today: ReturnType<typeof dailyName>;
  pluginSettingId: number | null;
  saved?: boolean;
  debug?: SettingsDebugContext;
  nonce?: string;
}

export function renderSettingsPage({
  pluginName, trmnlBaseUrl, today, pluginSettingId, saved, debug, nonce,
}: SettingsPageProps) {
  const { entry, pattern, preferences, requestedOrder, pendingOrder } = today;
  const medallion = artworkPath(entry.number, pattern, "regular");
  const border = borderPath(pattern, "og", "landscape", "full");
  const lettering = letteringPath(entry.number, "regular");
  const base = trmnlBaseUrl.replace(/\/+$/, "");
  const backUrl = pluginSettingId ? `${base}/plugin_settings/${pluginSettingId}/edit` : `${base}/plugins`;
  const dayPatterns = [
    { id: "rotate", label: "Rotate patterns", art: today.rotatingPattern },
    ...PATTERNS.map(({ id, label }) => ({ id, label, art: id })),
  ];

  return (
    <Layout title={`${pluginName} — Settings`} patterned>
      <a class="back-link" href={backUrl}>Back to TRMNL</a>
      <h1>Display settings</h1>
      {saved && <p role="status" class="banner banner-success">Preferences saved.</p>}
      <section id="daily-preview" class="preview" data-shape={preferences.frameShape} aria-label="Today’s name preview">
        <div class="preview-border" aria-hidden="true">
          <img data-preview-border="" src={border} alt="" />
        </div>
        <img class="preview-arabic preview-medallion" data-preview-medallion="" src={medallion} alt={entry.arabic} lang="ar" />
        <img class="preview-arabic preview-lettering" src={lettering} alt={entry.arabic} lang="ar" />
        <div class="preview-text">
          <p class="preview-name" data-preference="show_transliteration" hidden={!preferences.showTransliteration}>{entry.transliteration}</p>
          <p class="preview-gloss" data-preference="show_english" hidden={!preferences.showEnglish}>{entry.english}</p>
          <p data-preference="show_explanation" hidden={!preferences.showExplanation}>{entry.meaning}</p>
        </div>
      </section>
      <form method="post" action="/settings" id="display-settings" data-shape={preferences.frameShape}>
        <fieldset>
          <legend>Frame shape</legend>
          <div class="frame-options">
            <label class="artwork-option frame-option">
              <input type="radio" name="frame_shape" value="medallion" checked={preferences.frameShape === "medallion"} />
              <span class="frame-thumbnail" aria-hidden="true">
                <img data-frame-medallion="" src={medallion} alt="" />
              </span>
              <span>Medallion</span>
            </label>
            <label class="artwork-option frame-option">
              <input type="radio" name="frame_shape" value="rectangular" checked={preferences.frameShape === "rectangular"} />
              <span class="frame-thumbnail" aria-hidden="true">
                <img data-frame-border="" src={border} alt="" />
                <img class="frame-lettering" src={lettering} alt="" />
              </span>
              <span>Rectangular border</span>
            </label>
          </div>
        </fieldset>
        <fieldset>
          <legend>Geometric artwork</legend>
          <div class="pattern-options">
            {dayPatterns.map((option) => {
              const optionMedallion = artworkPath(entry.number, option.art, "regular");
              const optionBorder = borderPath(option.art, "og", "landscape", "full");
              return <label class="artwork-option pattern-option">
                <input
                  type="radio" name="pattern" value={option.id} checked={preferences.pattern === option.id}
                  data-medallion={optionMedallion}
                  data-border={optionBorder}
                  data-border-style={option.art}
                />
                <img class="pattern-medallion" src={optionMedallion} alt="" />
                <div class="pattern-rectangle" aria-hidden="true">
                  <img src={optionBorder} alt="" />
                  <img class="pattern-lettering" src={lettering} alt="" />
                </div>
                <span>{option.label}</span>
              </label>;
            })}
          </div>
        </fieldset>
        <div class="settings-options">
          <fieldset>
            <legend>Supporting text</legend>
            <label class="checkbox-row"><input type="checkbox" name="show_transliteration" value="true" checked={preferences.showTransliteration} />Transliteration</label>
            <label class="checkbox-row"><input type="checkbox" name="show_english" value="true" checked={preferences.showEnglish} />English meaning</label>
            <label class="checkbox-row"><input type="checkbox" name="show_explanation" value="true" checked={preferences.showExplanation} />Longer explanation</label>
            <p class="hint">The explanation appears on Full and Half Vertical when space allows.</p>
          </fieldset>
          <fieldset>
            <legend>Name order</legend>
            <label class="checkbox-row"><input type="radio" name="name_order" value="shuffle" checked={requestedOrder === "shuffle"} />Shuffled</label>
            <label class="checkbox-row"><input type="radio" name="name_order" value="canonical" checked={requestedOrder === "canonical"} />Canonical (1–99)</label>
            <p class="hint">Order changes take effect tomorrow for the names remaining in the current cycle.</p>
            {pendingOrder && <p role="status">Scheduled for tomorrow.</p>}
          </fieldset>
        </div>
        <div class="actions">
          <button class="btn-primary" type="submit" name="return_to_trmnl" value="true">Save &amp; Refresh on TRMNL</button>
          <button class="btn-secondary" type="submit">Save Only</button>
        </div>
      </form>
      {debug && <DebugInspector debug={debug} />}
      <script nonce={nonce}>{raw(settingsScript)}</script>
    </Layout>
  );
}

interface PublicPageProps {
  pluginName: string;
  pluginDescription: string;
  trmnlBaseUrl?: string;
}

export function renderHomePage({ pluginName, pluginDescription, trmnlBaseUrl }: PublicPageProps) {
  const entry = NAMES[0]!;
  return (
    <Layout title={pluginName} patterned>
      <div class="home-hero">
        <div>
          <h1>{pluginName}</h1>
          <p>{pluginDescription}</p>
          <p>A daily Name of Allah on your TRMNL, framed in geometric art.</p>
          <div class="actions"><a class="btn btn-primary" href="/docs">Set up on TRMNL</a><a class="btn btn-secondary" href={`${trmnlBaseUrl}/plugins`}>Marketplace</a></div>
        </div>
        <img src={artworkPath(entry.number, "zellij", "regular")} alt={entry.arabic} lang="ar" />
      </div>
    </Layout>
  );
}

export function renderDocsPage({ pluginName }: PublicPageProps) {
  return (
    <Layout title={`${pluginName} — Setup`} patterned>
      <h1>Set up {pluginName}</h1>
      <section class="card">
        <h2>Add it to your playlist</h2>
        <ol>
          <li>Install Asma ul Husna in TRMNL and save the new instance.</li>
          <li>Add the instance to your playlist. All four TRMNL layouts are supported.</li>
          <li>Open Configure to preview frame shapes and patterns, choose what text to show, and set the name order.</li>
        </ol>
        <h2>How the names change</h2>
        <p>Your cycle begins on installation day and advances by local date. If your device is offline, its next refresh shows the name for that day. Shuffle covers all 99 names once per cycle. A change to the order takes effect tomorrow.</p>
        <h2>Content and privacy</h2>
        <p>The plugin uses the Ummah dataset for Arabic names, transliterations, and English meanings. The artwork is original and inspired by historical geometric designs.</p>
        <p>Your installation, display preferences, and cycle are stored so the device can refresh. Deleting the plugin instance removes that data.</p>
      </section>
    </Layout>
  );
}

export function renderSupportPage({ pluginName }: PublicPageProps) {
  return (
    <Layout title={`${pluginName} — Support`} patterned>
      <h1>Support</h1>
      <section class="card">
        <h2>The screen hasn’t refreshed</h2>
        <p>Open Configure again and choose Save &amp; Refresh on TRMNL. A new name appears after the next refresh that follows local midnight.</p>
        <h2>Report an issue</h2>
        <p>Include the device model, layout, and approximate time. For a content correction, include the name and the source supporting the change.</p>
        <a href="https://github.com/hossain-khan/trmnl-asma-ul-husna/issues">Open an issue on GitHub</a>
      </section>
    </Layout>
  );
}

interface ErrorPageProps {
  pluginName: string;
  title: string;
  message: string;
  trmnlBaseUrl: string;
}

export function renderErrorPage({ pluginName, title, message, trmnlBaseUrl }: ErrorPageProps) {
  return (
    <Layout title={`${pluginName} — ${title}`}>
      <h1>{title}</h1>
      <p>{message}</p>
      <a href={`${trmnlBaseUrl.replace(/\/+$/, "")}/plugins`}>Return to TRMNL</a>
    </Layout>
  );
}
