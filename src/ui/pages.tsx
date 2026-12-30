import { raw } from "hono/html";
import {
  artworkPath,
  borderPath,
  BORDER_VERSION,
  dailyName,
  LETTERING_STYLES,
  letteringPath,
  MIHRAB_STYLES,
  mihrabPath,
  NAMES,
  PATTERNS,
} from "../core/data.js";
import { DebugInspector, type SettingsDebugContext } from "./DebugInspector.js";
import { Layout } from "./Layout.js";

const settingsScript = `
  const form = document.getElementById("display-settings");
  const preview = document.getElementById("daily-preview");
  const navigation = document.getElementById("name-navigation");
  const catalog = JSON.parse(navigation.dataset.names);
  const todayIndex = Number(preview.dataset.nameNumber) - 1;
  let nameIndex = todayIndex;
  const border = preview.querySelector("[data-preview-border]");
  const selectedPattern = () => form.querySelector('[name="pattern"]:checked');
  const selectedMihrab = () => form.querySelector('[name="mihrab_style"]:checked');
  function setImage(image, source) {
    if (image.getAttribute("src") !== source) image.setAttribute("src", source);
  }
  function resizeBorder() {
    const shape = preview.dataset.shape;
    if (shape === "medallion") return;
    const { width, height } = border.getBoundingClientRect();
    if (!width || !height) return;
    const bucket = (size) => Math.max(64, Math.min(1024, Math.round(size / 16) * 16));
    const source = shape === "mihrab"
      ? "/art/borders/mihrab/" + selectedMihrab().dataset.mihrabStyle + "-preview-" + bucket(width) + "x" + bucket(height) + ".svg?v=${BORDER_VERSION}"
      : "/art/borders/" + selectedPattern().dataset.borderStyle + "/preview-" + bucket(width) + "x" + bucket(height) + ".svg?v=${BORDER_VERSION}";
    if (border.getAttribute("src") !== source) border.setAttribute("src", source);
  }
  function updatePreview() {
    const selected = selectedPattern();
    const mihrab = selectedMihrab();
    const script = form.elements.lettering_style.value;
    const name = catalog[nameIndex];
    const medallion = name.medallions[script][selected.dataset.borderStyle];
    preview.dataset.shape = form.elements.frame_shape.value;
    form.dataset.shape = preview.dataset.shape;
    setImage(preview.querySelector("[data-preview-medallion]"), medallion);
    setImage(form.querySelector("[data-frame-medallion]"), medallion);
    setImage(form.querySelector("[data-frame-border]"), selected.dataset.border);
    setImage(form.querySelector("[data-frame-mihrab]"), mihrab.dataset.mihrab);
    for (const image of form.querySelectorAll("[data-medallion-pattern]")) {
      setImage(image, name.medallions[script][image.dataset.medallionPattern]);
    }
    for (const image of document.querySelectorAll("[data-name-lettering]")) {
      setImage(image, name.lettering[script]);
    }
    for (const image of form.querySelectorAll("[data-script-preview]")) {
      setImage(image, name.lettering[image.dataset.scriptPreview]);
    }
    for (const image of preview.querySelectorAll(".preview-arabic")) image.alt = name.arabic;
    for (const item of preview.querySelectorAll("[data-preference]")) {
      item.hidden = !form.elements[item.dataset.preference].checked;
    }
    resizeBorder();
  }
  function showName(index) {
    nameIndex = index;
    const name = catalog[index];
    preview.dataset.nameNumber = String(index + 1);
    for (const item of document.querySelectorAll("[data-name-text]")) {
      item.textContent = name[item.dataset.nameText];
    }
    updatePreview();
    navigation.querySelector("[data-name-position]").textContent =
      "Name " + (index + 1) + " of " + catalog.length + (index === todayIndex ? " · Today" : "");
  }
  navigation.querySelector("[data-previous]").addEventListener("click", () => {
    showName((nameIndex + catalog.length - 1) % catalog.length);
  });
  navigation.querySelector("[data-next]").addEventListener("click", () => {
    showName((nameIndex + 1) % catalog.length);
  });
  navigation.querySelector("[data-today]").addEventListener("click", () => showName(todayIndex));
  form.addEventListener("change", updatePreview);
  new ResizeObserver(resizeBorder).observe(border);
  navigation.hidden = false;
`;

const previewCatalog = JSON.stringify(NAMES.map(({ number, arabic, transliteration, english, meaning }) => ({
  arabic,
  transliteration,
  english,
  meaning,
  lettering: {
    naskh: letteringPath(number, "regular", "naskh"),
    thuluth: letteringPath(number, "regular", "thuluth"),
  },
  medallions: {
    naskh: Object.fromEntries(PATTERNS.map(({ id }) => [id, artworkPath(number, id, "regular", "naskh")])),
    thuluth: Object.fromEntries(PATTERNS.map(({ id }) => [id, artworkPath(number, id, "regular", "thuluth")])),
  },
})));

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
  const { entry, pattern, mihrabStyle, preferences, requestedOrder, pendingOrder } = today;
  const selectedScript = preferences.letteringStyle ?? "thuluth";
  const medallion = artworkPath(entry.number, pattern, "regular", selectedScript);
  const border = borderPath(pattern, "og", "landscape", "full");
  const arch = mihrabPath(mihrabStyle, "og", "landscape");
  const lettering = letteringPath(entry.number, "regular", selectedScript);
  const base = trmnlBaseUrl.replace(/\/+$/, "");
  const backUrl = pluginSettingId ? `${base}/plugin_settings/${pluginSettingId}/edit` : `${base}/plugins`;
  const selectedMihrabPref = preferences.mihrabStyle ?? "rotate";

  return (
    <Layout title={`${pluginName} — Settings`} noIndex patterned>
      <a class="back-link" href={backUrl}>Back to TRMNL</a>
      <h1>Display settings</h1>
      {saved && <p role="status" class="banner banner-success">Preferences saved.</p>}
      <nav id="name-navigation" class="name-navigation" aria-label="Browse the 99 names" data-names={previewCatalog} hidden>
        <p class="name-position" data-name-position="" role="status">Name {entry.number} of {NAMES.length} · Today</p>
        <div class="name-navigation-buttons">
          <button class="btn-secondary" type="button" data-previous="" aria-controls="daily-preview">Previous name</button>
          <button class="btn-secondary" type="button" data-today="" aria-controls="daily-preview">Today’s name</button>
          <button class="btn-secondary" type="button" data-next="" aria-controls="daily-preview">Next name</button>
        </div>
      </nav>
      <section id="daily-preview" class="preview" data-name-number={entry.number} data-shape={preferences.frameShape} aria-label="Name preview">
        <div class="preview-border" aria-hidden="true">
          <img data-preview-border="" src={preferences.frameShape === "mihrab" ? arch : border} alt="" />
        </div>
        <img class="preview-arabic preview-medallion" data-preview-medallion="" src={medallion} alt={entry.arabic} lang="ar" />
        <img class="preview-arabic preview-lettering" data-name-lettering="" src={lettering} alt={entry.arabic} lang="ar" />
        <div class="preview-text">
          <p class="preview-name" data-name-text="transliteration" data-preference="show_transliteration" hidden={!preferences.showTransliteration}>{entry.transliteration}</p>
          <p class="preview-gloss" data-name-text="english" data-preference="show_english" hidden={!preferences.showEnglish}>{entry.english}</p>
          <p data-name-text="meaning" data-preference="show_explanation" hidden={!preferences.showExplanation}>{entry.meaning}</p>
        </div>
      </section>
      <form method="post" action="/settings" id="display-settings" data-shape={preferences.frameShape}>
        <fieldset>
          <legend>Frame shape</legend>
          <div class="frame-options">
            <label class="artwork-option frame-option">
              <input type="radio" name="frame_shape" value="mihrab" checked={preferences.frameShape === "mihrab"} aria-describedby="mihrab-help" />
              <span class="frame-thumbnail" aria-hidden="true">
                <img data-frame-mihrab="" src={arch} alt="" />
                <img class="frame-lettering" data-name-lettering="" src={lettering} alt="" />
              </span>
              <span>Mihrab arch <small class="frame-scope">Full layout only</small></span>
            </label>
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
                <img class="frame-lettering" data-name-lettering="" src={lettering} alt="" />
              </span>
              <span>Rectangular border</span>
            </label>
          </div>
          <p id="mihrab-help" class="hint">On Half Horizontal, Half Vertical, and Quadrant, this style uses the rectangular border.</p>
        </fieldset>
        <fieldset class="mihrab-style-fieldset">
          <legend>Mihrab arch style</legend>
          <div class="mihrab-options">
            <label class="artwork-option pattern-option">
              <input
                type="radio" name="mihrab_style" value="rotate" checked={selectedMihrabPref === "rotate"}
                data-mihrab={mihrabPath(today.rotatingMihrabStyle, "og", "landscape")}
                data-mihrab-style={today.rotatingMihrabStyle}
              />
              <div class="mihrab-thumbnail rotate-collage" aria-hidden="true">
                {MIHRAB_STYLES.map(({ id }) => <img src={mihrabPath(id, "og", "landscape")} alt="" />)}
              </div>
              <span>Rotate daily <small class="frame-scope">Cycles all 4 styles</small></span>
            </label>
            {MIHRAB_STYLES.map(({ id, label }) => {
              const optionArch = mihrabPath(id, "og", "landscape");
              return <label class="artwork-option pattern-option">
                <input
                  type="radio" name="mihrab_style" value={id} checked={selectedMihrabPref === id}
                  data-mihrab={optionArch}
                  data-mihrab-style={id}
                />
                <div class="mihrab-thumbnail" aria-hidden="true">
                  <img src={optionArch} alt="" />
                  <img class="pattern-lettering" data-name-lettering="" src={lettering} alt="" />
                </div>
                <span>{label}</span>
              </label>;
            })}
          </div>
        </fieldset>
        <fieldset>
          <legend>Geometric artwork</legend>
          <p class="hint mihrab-fallback-hint">Used for the rectangular fallback border on Half Horizontal, Half Vertical, and Quadrant.</p>
          <div class="pattern-options">
            <label class="artwork-option pattern-option">
              <input
                type="radio" name="pattern" value="rotate" checked={preferences.pattern === "rotate"}
                data-border={borderPath(today.rotatingPattern, "og", "landscape", "full")}
                data-border-style={today.rotatingPattern}
              />
              <div class="pattern-medallion rotate-collage rotate-collage--square" aria-hidden="true">
                {PATTERNS.map(({ id }) => <img data-medallion-pattern={id} src={artworkPath(entry.number, id, "regular", selectedScript)} alt="" />)}
              </div>
              <div class="pattern-rectangle rotate-collage" aria-hidden="true">
                {PATTERNS.map(({ id }) => <img src={borderPath(id, "og", "landscape", "full")} alt="" />)}
              </div>
              <span>Rotate daily <small class="frame-scope">Cycles all 4 patterns</small></span>
            </label>
            {PATTERNS.map(({ id, label }) => {
              const optionMedallion = artworkPath(entry.number, id, "regular", selectedScript);
              const optionBorder = borderPath(id, "og", "landscape", "full");
              return <label class="artwork-option pattern-option">
                <input
                  type="radio" name="pattern" value={id} checked={preferences.pattern === id}
                  data-border={optionBorder}
                  data-border-style={id}
                />
                <img class="pattern-medallion" data-medallion-pattern={id} src={optionMedallion} alt="" />
                <div class="pattern-rectangle" aria-hidden="true">
                  <img data-pattern-border="" src={optionBorder} alt="" />
                  <img class="pattern-lettering" data-name-lettering="" src={lettering} alt="" />
                </div>
                <span>{label}</span>
              </label>;
            })}
          </div>
        </fieldset>
        <fieldset>
          <legend>Arabic script</legend>
          <div class="script-options">
            {LETTERING_STYLES.map(({ id, label }) => (
              <label class="artwork-option script-option">
                <input type="radio" name="lettering_style" value={id} checked={selectedScript === id} />
                <span class="script-thumbnail" aria-hidden="true">
                  <img data-script-preview={id} src={letteringPath(entry.number, "regular", id)} alt="" />
                </span>
                <span>{label} <small class="frame-scope">{id === "thuluth" ? "Classical calligraphic art" : "Crisp e-ink lettering"}</small></span>
              </label>
            ))}
          </div>
        </fieldset>
        <div class="settings-options">
          <fieldset>
            <legend>Supporting text</legend>
            <div class="choice-stack">
              <label class="choice-card">
                <input type="checkbox" name="show_transliteration" value="true" checked={preferences.showTransliteration} />
                <span>
                  <span class="choice-title">Transliteration</span>
                  <span class="choice-desc" data-name-text="transliteration">{entry.transliteration}</span>
                </span>
              </label>
              <label class="choice-card">
                <input type="checkbox" name="show_english" value="true" checked={preferences.showEnglish} />
                <span>
                  <span class="choice-title">English meaning</span>
                  <span class="choice-desc" data-name-text="english">{entry.english}</span>
                </span>
              </label>
              <label class="choice-card">
                <input type="checkbox" name="show_explanation" value="true" checked={preferences.showExplanation} />
                <span>
                  <span class="choice-title">Longer explanation</span>
                  <span class="choice-desc">Shown on Full and Half Vertical layouts when space allows.</span>
                </span>
              </label>
            </div>
          </fieldset>
          <fieldset>
            <legend>Name order</legend>
            <div class="choice-stack">
              <label class="choice-card">
                <input type="radio" name="name_order" value="shuffle" checked={requestedOrder === "shuffle"} />
                <span>
                  <span class="choice-title">Shuffled</span>
                  <span class="choice-desc">A fresh order each 99-day cycle; every name appears once.</span>
                </span>
              </label>
              <label class="choice-card">
                <input type="radio" name="name_order" value="canonical" checked={requestedOrder === "canonical"} />
                <span>
                  <span class="choice-title">Canonical (1–99)</span>
                  <span class="choice-desc">Traditional sequence from Ar-Rahman (#1) to As-Saboor (#99).</span>
                </span>
              </label>
            </div>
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
  origin?: string;
}

export function renderHomePage({ pluginName, pluginDescription, trmnlBaseUrl, origin }: PublicPageProps) {
  const entry = NAMES[0]!;
  return (
    <Layout
      title={`${pluginName} — ${pluginDescription}`}
      description="A daily Name of Allah in classical Thuluth calligraphy and original Islamic geometric frames for TRMNL e-paper displays."
      canonicalUrl={origin ? `${origin}/` : undefined}
      ogImageUrl={origin ? `${origin}/og-image.png` : undefined}
      patterned
    >
      <div class="home-hero">
        <div>
          <h1>{pluginName}</h1>
          <p>{pluginDescription}</p>
          <p>A daily Name of Allah on your TRMNL, framed in geometric art.</p>
          <div class="actions"><a class="btn btn-primary" href="/docs">Set up on TRMNL</a><a class="btn btn-secondary" href={`${trmnlBaseUrl}/plugins`}>Marketplace</a></div>
        </div>
        <img src={artworkPath(entry.number, "strapwork", "regular", "thuluth")} alt={entry.arabic} lang="ar" />
      </div>
    </Layout>
  );
}

export function renderDocsPage({ pluginName, origin }: PublicPageProps) {
  return (
    <Layout
      title={`${pluginName} — Setup`}
      description="Set up Asma ul Husna on TRMNL, choose Mihrab arches, Quranic medallions, or rectangular borders, and customize Arabic calligraphy and supporting text."
      canonicalUrl={origin ? `${origin}/docs` : undefined}
      ogImageUrl={origin ? `${origin}/og-image.png` : undefined}
      patterned
    >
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

export function renderApiDocsPage({ pluginName }: PublicPageProps) {
  return (
    <Layout title={`${pluginName} — Artwork API`} noIndex patterned>
      <h1>Artwork API</h1>
      <p class="hint">Public, unauthenticated SVG endpoints for the 99 Beautiful Names of Allah, Quranic medallions, Mihrab corner arches, and geometric borders.</p>
      <section class="card api-section">
        <h2>Arabic Calligraphy &amp; Lettering</h2>
        <p>Returns a standalone transparent SVG sized to the glyph bounds for any catalog number <code>1</code>–<code>99</code>.</p>
        <pre class="api-code">{`GET /art/thuluth/lettering/{1..99}-regular.svg   # Classical Thuluth calligraphy
GET /art/lettering/{1..99}-regular.svg           # HarfBuzz Naskh (Amiri Bold)
GET /art/lettering/{1..99}-compact.svg           # Compact Naskh (stacks wide 2-word names)`}</pre>
        <div class="api-samples">
          <figure>
            <img src={letteringPath(1, "regular", "thuluth")} alt="Ar-Rahman in Thuluth calligraphy" lang="ar" />
            <figcaption><code>/art/thuluth/lettering/1-regular.svg</code></figcaption>
          </figure>
          <figure>
            <img src={letteringPath(1, "regular", "naskh")} alt="Ar-Rahman in Naskh lettering" lang="ar" />
            <figcaption><code>/art/lettering/1-regular.svg</code></figcaption>
          </figure>
        </div>
        <p class="hint">Catalog #96 (<em>Al-Baaqi</em>) is omitted from the upstream CC0 Thuluth sheet and transparently falls back to HarfBuzz Naskh.</p>
      </section>
      <section class="card api-section">
        <h2>Quranic Medallions</h2>
        <p>Returns a <code>960×960</code> SVG combining a Quranic-illumination medallion with centered Arabic calligraphy (prefix <code>thuluth/</code>) or Naskh lettering.</p>
        <pre class="api-code">{`GET /art/thuluth/{pattern}/{1..99}-{regular|compact}.svg
GET /art/{pattern}/{1..99}-{regular|compact}.svg

# pattern: zellij | girih | rosette | strapwork`}</pre>
        <div class="api-samples api-samples--four">
          {PATTERNS.map(({ id, label }) => (
            <figure>
              <img src={artworkPath(1, id, "regular", "thuluth")} alt={`${label} medallion`} />
              <figcaption><code>{id}</code> · {label}</figcaption>
            </figure>
          ))}
        </div>
      </section>
      <section class="card api-section">
        <h2>Mihrab Corner Arches &amp; Rectangular Borders</h2>
        <p>Dimension-aware, single-color transparent SVG frames for TRMNL device profiles (<code>og</code>, <code>x</code>, <code>frame</code>) or bounded custom preview dimensions (<code>64</code>–<code>1024</code> in 16px steps).</p>
        <pre class="api-code">{`# Mihrab corner arches (Full layout)
GET /art/borders/mihrab/{style}-{og|x|frame}-{landscape|portrait}-full.svg
GET /art/borders/mihrab/{style}-preview-{width}x{height}.svg
# style: arabesque | minimalist | celestial | zellige

# Rectangular borders
GET /art/borders/{pattern}/{og|x|frame}-{landscape|portrait}-{full|half_horizontal|half_vertical|quadrant}.svg
GET /art/borders/{pattern}/preview-{width}x{height}.svg`}</pre>
        <div class="api-samples api-samples--four">
          {MIHRAB_STYLES.map(({ id, label }) => (
            <figure>
              <img src={mihrabPath(id, "og", "landscape")} alt={`${label} Mihrab arch`} />
              <figcaption><code>{id}</code> · {label}</figcaption>
            </figure>
          ))}
        </div>
      </section>
      <section class="card api-section">
        <h2>CORS, Caching &amp; Licensing</h2>
        <ul>
          <li><strong>CORS</strong>: All <code>/art/*.svg</code> routes return <code>Access-Control-Allow-Origin: *</code> and <code>Content-Type: image/svg+xml; charset=utf-8</code>.</li>
          <li><strong>Cloudflare Edge Cache</strong>: Requests bypass Workers KV and are cached at Cloudflare’s edge. Unversioned URLs return <code>Cache-Control: public, max-age=300</code>; versioned URLs (<code>?v=...</code>) return <code>public, max-age=2592000, immutable</code>.</li>
          <li><strong>Licensing &amp; Self-Hosting</strong>: Thuluth calligraphy is derived from Wikimedia Commons <a href="https://commons.wikimedia.org/wiki/File:Allah_names_1.svg">File:Allah_names_1.svg</a> (CC0 1.0 Public Domain by Aklar1). Medallions, borders, and code are MIT-licensed. High-traffic apps can vendor <code>assets/generated/calligraphy.json</code> directly from <a href="https://github.com/hossain-khan/trmnl-asma-ul-husna">GitHub</a>.</li>
        </ul>
      </section>
    </Layout>
  );
}

export function renderSupportPage({ pluginName, origin }: PublicPageProps) {
  return (
    <Layout
      title={`${pluginName} — Support`}
      description="Troubleshooting and support for the Asma ul Husna TRMNL plugin."
      canonicalUrl={origin ? `${origin}/support` : undefined}
      ogImageUrl={origin ? `${origin}/og-image.png` : undefined}
      patterned
    >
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
    <Layout title={`${pluginName} — ${title}`} noIndex>
      <h1>{title}</h1>
      <p>{message}</p>
      <a href={`${trmnlBaseUrl.replace(/\/+$/, "")}/plugins`}>Return to TRMNL</a>
    </Layout>
  );
}
