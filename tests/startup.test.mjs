import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import vm from "node:vm";

const INDEX_PATH = new URL("../index.html", import.meta.url);
const GUARD_PATH = new URL("../src/startup-guard.js", import.meta.url);

function makeClassList() {
  const values = new Set();
  return {
    add(value) {
      values.add(value);
    },
    contains(value) {
      return values.has(value);
    },
  };
}

function createGuardHarness() {
  const elements = new Map([
    ["#loading-screen", { classList: makeClassList() }],
    ["#loading-eyebrow", { textContent: "Inicializando mundo" }],
    ["#loading-title", { textContent: "Cartografiando" }],
    ["#loading-detail", { textContent: "", hidden: true }],
  ]);
  const listeners = new Map();
  const timers = new Map();
  let nextTimer = 1;
  const window = {
    location: { href: "http://127.0.0.1:4173/" },
    addEventListener(type, callback) {
      listeners.set(type, callback);
    },
    removeEventListener(type) {
      listeners.delete(type);
    },
    setTimeout(callback) {
      const id = nextTimer;
      nextTimer += 1;
      timers.set(id, callback);
      return id;
    },
    clearTimeout(id) {
      timers.delete(id);
    },
  };
  const document = {
    querySelector(selector) {
      return elements.get(selector) ?? null;
    },
  };
  return { document, elements, listeners, timers, window };
}

test("la entrada de desarrollo usa recursos instalados que cualquier servidor estático puede resolver", async () => {
  const index = await readFile(INDEX_PATH, "utf8");
  assert.match(index, /\.\/node_modules\/katex\/dist\/katex\.mjs/);
  assert.match(index, /\.\/node_modules\/katex\/dist\/katex\.min\.css/);
  assert.ok(index.indexOf("./src/startup-guard.js") < index.indexOf("./src/bootstrap.js"));
});

test("el botón del panel superior queda centrado y el panel plegado libera su margen", async () => {
  const [index, css] = await Promise.all([
    readFile(INDEX_PATH, "utf8"),
    readFile(new URL("../src/styles.css", import.meta.url), "utf8"),
  ]);
  assert.match(index, /class="orbit-hud">\s*<button id="hud-toggle"[^>]+aria-controls="hud"[^>]*>[\s\S]*?<section id="hud"/);
  assert.match(css, /#hud-toggle\s*\{[^}]*top: 100%;[^}]*left: 50%;[^}]*width: 3\.2rem;[^}]*height: 1\.6rem;/);
  assert.match(css, /body\[data-hud-collapsed="true"\] #app\s*\{\s*--hud-height: 0px;\s*--hud-gap: 0px;/);
  const hudLayer = Number(css.match(/\.orbit-hud\s*\{[^}]*z-index: (\d+)/)[1]);
  const panelLayer = Number(css.match(/\.side-panel,\s*\.debug-panel\s*\{\s*position: absolute;\s*z-index: (\d+)/)[1]);
  assert.ok(hudLayer < panelLayer);
});

test("el shell expone todos los menús secundarios de ORBIT", async () => {
  const index = await readFile(INDEX_PATH, "utf8");
  const requiredIds = [
    "orbit-menu",
    "lesson-panel",
    "knowledge-panel",
    "zones-panel",
    "gadgets-panel",
    "gadgets-body",
    "visual-panel",
    "reference-panel",
    "sound-panel",
    "help-panel",
    "open-knowledge",
    "open-zones",
    "open-content",
    "content-tools",
    "open-tools",
    "resource-tools",
    "toggle-dock",
    "open-gadgets",
    "open-settings",
    "settings-tools",
    "open-visual",
    "open-symbols",
    "open-constants",
    "open-formulas",
    "open-sound",
    "open-help",
    "sound-ambience",
    "sound-effects",
    "orbit-version-badge",
    "hud-progress",
    "hud-toggle",
    "hud-progress-value",
    "profile-select",
    "open-orbit-editor",
    "world-canvas",
    "controls-hint",
    "debug-audio-teleport",
  ];

  for (const id of requiredIds) assert.match(index, new RegExp(`id=["']${id}["']`));
  for (const obsoleteId of ["atlas-menu", "toggle-audio", "open-glossary", "interaction-prompt", "hud-transport"]) {
    assert.doesNotMatch(index, new RegExp(`id=["']${obsoleteId}["']`));
  }
  assert.doesNotMatch(index, /Prototipo 0\.2/);
  assert.match(index, /Open Roadmap for Building Intuition and Theory/);
  assert.match(index, /id="open-knowledge"[^>]*aria-keyshortcuts="K"/);
  assert.match(index, /id="open-content"[^>]*aria-controls="content-tools"/);
  assert.match(index, /id="open-tools"[^>]*aria-label="Formulario"[^>]*title="Formulario"/);
  assert.match(index, /id="open-formulas"[^>]*aria-label="Fórmulas"/);
  const resourceTools = /id="resource-tools"[^>]*>([\s\S]+?)<\/div>/.exec(index);
  assert.match(resourceTools[1], /id="open-formulas"/);
  assert.doesNotMatch(resourceTools[1], /id="open-gadgets"/);
  assert.doesNotMatch(index, /La arquitectura está preparada para sustituirlo/);
  assert.match(index, /id="open-constants"[^>]*data-mark="π"/);
  assert.match(index, /id="knowledge-title">Red de aprendizaje<\/h2>/);
  assert.match(index, /id="zones-title">Zonas<\/h2>/);
  assert.match(index, /Red de aprendizaje/);
  assert.doesNotMatch(index, />Árboles</);
  assert.match(index, /name="tree-two-visualization" value="hidden"/);
  assert.match(index, /name="tree-two-visualization" value="direct"/);
  assert.match(index, /name="tree-two-visualization" value="total"/);
  assert.match(index, />Interfaz y efectos</);
  assert.match(index, /Confirmar interacción/);
  assert.match(index, /Clic de interfaz/);
  assert.match(index, /Zona desbloqueada/);
  assert.match(index, /id="world-canvas"[\s\S]{0,240}aria-describedby="controls-hint"/);
  assert.match(index, /aria-keyshortcuts="Control\+ArrowLeft Control\+ArrowRight Control\+ArrowUp Control\+ArrowDown"/);
  assert.match(index, /<kbd>Ctrl<\/kbd> \+ clic/);
  assert.match(index, /<kbd>Ctrl<\/kbd> \+ flecha/);
  assert.match(index, /id="debug-audio-teleport"[\s\S]{0,120}>Teletransporte<\/button>/);
  assert.match(index, /aria-label="Cambiar perfil local; no constituye autenticación"/);
  assert.match(index, /title="Perfiles locales sin autenticación"/);
  assert.match(index, /<dt id="hud-progress-heading">Progreso<\/dt>/);
  assert.match(index, /<progress[\s\S]{0,360}id="hud-progress"[\s\S]{0,360}max="100"/);
  assert.match(index, /id="hud-progress-value"[\s\S]{0,120}aria-hidden="true"/);
  assert.doesNotMatch(index, /id=["']hud-concepts["']/);
  assert.match(index, /id="open-settings"[\s\S]{0,240}aria-controls="settings-tools"/);
  const settingsStart = index.indexOf('id="settings-tools"');
  const settingsEnd = index.indexOf("</div>", settingsStart);
  assert.ok(settingsStart > 0 && settingsEnd > settingsStart);
  const settingsGroup = index.slice(settingsStart, settingsEnd);
  assert.match(settingsGroup, /role="group"/);
  assert.match(settingsGroup, /aria-labelledby="open-settings"/);
  assert.match(settingsGroup, /\bhidden\b/);
  for (const childId of ["open-visual", "open-sound", "open-help"]) {
    assert.match(settingsGroup, new RegExp(`id=["']${childId}["']`));
  }
  assert.doesNotMatch(index, /<kbd>[HM]<\/kbd>/);
  assert.doesNotMatch(index, /<kbd>G<\/kbd>/);
  assert.doesNotMatch(index, /Lente de campo/i);
});

test("la guardia convierte un fallo de módulo en un diagnóstico visible", async () => {
  const source = await readFile(GUARD_PATH, "utf8");
  const harness = createGuardHarness();
  vm.runInNewContext(source, {
    URL,
    console,
    document: harness.document,
    Error,
    Object,
    String,
    window: harness.window,
  });

  harness.listeners.get("error")({
    target: { tagName: "SCRIPT", src: "http://127.0.0.1:4173/vendor/katex/katex.mjs" },
  });

  assert.equal(harness.elements.get("#loading-detail").hidden, false);
  assert.match(harness.elements.get("#loading-detail").textContent, /katex\.mjs/);
  assert.equal(harness.elements.get("#loading-eyebrow").textContent, "No se pudo iniciar ORBIT");
  assert.equal(harness.elements.get("#loading-screen").classList.contains("has-error"), true);
  assert.equal(harness.timers.size, 0);
});

test("marcar el inicio como listo cancela el timeout y los listeners", async () => {
  const source = await readFile(GUARD_PATH, "utf8");
  const harness = createGuardHarness();
  vm.runInNewContext(source, {
    URL,
    console,
    document: harness.document,
    Error,
    Object,
    String,
    window: harness.window,
  });

  harness.window.OrbitStartup.ready();

  assert.equal(harness.timers.size, 0);
  assert.equal(harness.listeners.size, 0);
  assert.equal(harness.elements.get("#loading-detail").hidden, true);
});

test("esperar el login cancela el timeout pero sigue mostrando errores de inicio online", async () => {
  const source = await readFile(GUARD_PATH, "utf8");
  const harness = createGuardHarness();
  harness.elements.set('meta[name="orbit-mode"]', { content: "online" });
  vm.runInNewContext(source, { URL, console, document: harness.document, Error, Object, String, window: harness.window });
  harness.window.OrbitStartup.waitForInput();
  assert.equal(harness.timers.size, 0);
  assert.equal(harness.listeners.size, 2);
  harness.elements.get("#loading-screen").hidden = true;
  harness.window.OrbitStartup.fail("Fallo al cargar el curso.");
  assert.equal(harness.elements.get("#loading-screen").hidden, false);
  assert.match(harness.elements.get("#loading-detail").textContent, /conexión/);
  assert.doesNotMatch(harness.elements.get("#loading-detail").textContent, /npm/);
});
