import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { compileReferenceSource, serializeReferenceSource } from "../src/core/content-source.js";
import { createCourseEdition, materializeCourseEdition } from "../src/core/course-edition.js";
import { getReferenceRecords, referenceFormat, referenceTemplate } from "../src/core/course-references.js";
import { meetsRequirements } from "../src/core/requirements.js";
import { REFERENCE_COLLECTIONS } from "../src/data/reference/index.js";
import { createEditorDocument, materializeEditorDraft, sanitizeEditorDraft } from "../src/editor/editor-document.js";
import { EditorModel } from "../src/editor/editor-model.js";
import { FREE_WORLD_TEMPLATE } from "../src/editor/free-world.js";
import { SacredIbisPanel } from "../src/editor/sacred-ibis-panel.js";
import { installContentDOM } from "./helpers/content-dom.mjs";

function model(options) {
  let draft;
  const storage = {
    load: () => structuredClone(draft ?? null),
    save: (value) => { draft = structuredClone(value); },
  };
  return { editor: new EditorModel({ storage, ...options }), storage };
}

test("Sacred Ibis compila cada plantilla con el mismo análisis estricto de fuente ORBIT", () => {
  for (const kind of ["formula", "constant", "symbol"]) {
    assert.equal(compileReferenceSource(referenceTemplate(kind), kind).ok, true);
  }
  const formula = referenceTemplate("formula");
  const badSources = [
    formula.replace('"title":', '"title": "Duplicada", "title":'),
    formula.replace('"y=x"', String.raw`"\\href{https://example.org}{x}"`),
    formula.replace("Nueva fórmula", "<span>HTML</span>"),
    formula.replace('"caption":', '"requirements": {}, "caption":'),
  ];
  for (const source of badSources) assert.equal(compileReferenceSource(source, "formula").ok, false);
});

test("el catálogo heredado se puede editar sin cambiar la edición firmada ni sus requisitos", async () => {
  const edition = JSON.parse(await readFile(new URL("../public/data/courses/electromagnetism-applied.edition.json", import.meta.url)));
  const published = await materializeCourseEdition(edition);
  assert.equal(published.edition.revision, edition.revision);
  assert.equal(Object.hasOwn(published.editorDocument, "referenceEntries"), false);
  const all = getReferenceRecords(published.editorDocument);
  assert.equal(all.length, Object.values(REFERENCE_COLLECTIONS).flat().length);
  for (const record of all) assert.equal(compileReferenceSource(record.source, referenceFormat(record)).ok, true, record.id);
  const { editor } = model({ baseDocument: published.editorDocument });
  const result = editor.createReferenceEntry("formula", referenceTemplate("formula"));
  assert.equal(result.ok, true);
  const collections = materializeEditorDraft(editor.getSnapshot().document).referenceCollections;
  for (const [collection, entries] of Object.entries(REFERENCE_COLLECTIONS)) {
    assert.deepEqual(collections[collection].slice(0, entries.length), entries);
  }
});

test("la edición mantiene asignación, fuente e inventario al guardar, exportar y reabrir", async () => {
  const { editor, storage } = model();
  const created = editor.createReferenceEntry("symbol", referenceTemplate("symbol"));
  assert.equal(created.ok, true);
  const { referenceId } = created.detail;
  assert.match(referenceId, /^reference-/);
  const entries = () => materializeEditorDraft(editor.getSnapshot().document).referenceCollections.symbols;
  const active = () => entries().find(({ id }) => id === referenceId);
  const context = { concepts: new Set(), completedLocations: new Set(), rewards: new Set(), unlockedAreas: new Set() };
  assert.equal(meetsRequirements(active().requirements, context), true);
  assert.equal(editor.updateReferenceEntry(referenceId, { unlockLocationId: "base-camp" }).ok, false);
  assert.equal(editor.updateReferenceEntry(referenceId, { unlockLocationId: "vector-workshop" }).ok, true);
  assert.equal(meetsRequirements(active().requirements, context), false);
  context.completedLocations.add("vector-workshop");
  assert.equal(meetsRequirements(active().requirements, context), true);

  const source = referenceTemplate("symbol").replace("Nuevo símbolo", "Magnitud de ensayo");
  assert.equal(editor.updateReferenceEntry(referenceId, { source, lifecycle: "inventory" }).ok, true);
  assert.equal(active(), undefined);
  const reopened = new EditorModel({ storage });
  assert.equal(reopened.updateReferenceEntry(referenceId, { lifecycle: "active" }).ok, true);
  const transported = JSON.parse(JSON.stringify(await createCourseEdition(reopened.getSnapshot().document)));
  const { referenceCollections, editorDocument } = await materializeCourseEdition(transported);
  const restored = referenceCollections.symbols.find(({ id }) => id === referenceId);
  assert.equal(restored.name, "Magnitud de ensayo");
  assert.deepEqual(restored.requirements, { completedLocations: ["vector-workshop"] });
  const snapshot = editorDocument.referenceEntries.find(({ id }) => id === referenceId);
  assert.equal(snapshot.source, source);

  assert.equal(reopened.updateReferenceEntry(referenceId, { lifecycle: "deleted" }).ok, true);
  const deleted = reopened.getSnapshot().document.referenceEntries.find(({ id }) => id === referenceId);
  assert.deepEqual(deleted, { id: referenceId, kind: "symbol", lifecycle: "deleted" });
  assert.equal(reopened.updateReferenceEntry(referenceId, { lifecycle: "active" }).ok, false);
});

test("las asignaciones inválidas solo producen avisos para entradas activas y cada mapamundi tiene su catálogo", () => {
  const first = createEditorDocument({ courseId: "map-one", worldTemplate: FREE_WORLD_TEMPLATE });
  const second = createEditorDocument({ courseId: "map-two", worldTemplate: FREE_WORLD_TEMPLATE });
  const entry = {
    id: "reference-custom",
    kind: "constant",
    source: serializeReferenceSource({ name: "Constante de ensayo", symbol: "k", tex: "k", value: "3", unit: "1" }),
    lifecycle: "active",
    unlockLocationId: "retired-node",
  };
  const { editor } = model({ baseDocument: { ...first, referenceEntries: [entry] }, courseId: first.courseId });
  const snapshot = editor.getSnapshot();
  const unavailable = materializeEditorDraft(snapshot.document, { courseId: first.courseId }).referenceCollections.constants[0];
  assert.equal(unavailable.assignmentUnavailable, true);
  assert.ok(snapshot.validation.warnings.some(({ message }) => message.includes("retired-node")));

  assert.equal(editor.updateReferenceEntry(entry.id, { lifecycle: "inventory" }).ok, true);
  assert.equal(editor.getSnapshot().validation.warnings.some(({ message }) => message.includes("retired-node")), false);
  assert.equal(editor.updateReferenceEntry(entry.id, { lifecycle: "deleted" }).ok, true);
  assert.equal(editor.getSnapshot().validation.warnings.some(({ message }) => message.includes("retired-node")), false);
  assert.deepEqual(materializeEditorDraft(second, { courseId: second.courseId }).referenceCollections.constants, []);
  const duplicate = sanitizeEditorDraft({ ...first, referenceEntries: [entry, entry] }, { courseId: first.courseId });
  assert.equal(duplicate.ok, false);
});

test("Sacred Ibis conecta los cuatro modos con el borrador y el preview compartido", async () => {
  const html = await readFile(new URL("../editor.html", import.meta.url), "utf8");
  const dom = installContentDOM();
  try {
    const root = dom.document.createElement("section");
    const controls = Object.fromEntries([...html.matchAll(/<(\w+)[^>]*data-ibis="([a-z-]+)"/g)].map(([, tag, key]) => {
      const control = dom.document.createElement(tag);
      control.setAttribute("data-ibis", key);
      root.append(control);
      return [key, control];
    }));
    const { editor } = model({ baseDocument: { ...createEditorDocument(), referenceEntries: [] } });
    const panel = new SacredIbisPanel(root, editor, false);
    editor.subscribe(({ snapshot }) => panel.refresh(snapshot));
    const mode = (value) => { controls.mode.value = value; controls.mode.dispatch("change"); };
    const click = (key) => controls[key].dispatch("click");
    panel.refresh(editor.getSnapshot());

    controls.kind.value = "formula";
    mode("create");
    assert.ok(controls.preview.querySelector("article.reference-card math"));
    controls.source.value = controls.source.value.replace("Nueva fórmula", "Zeta");
    controls.source.dispatch("input");
    click("save-source");
    controls.kind.value = "constant";
    controls.kind.dispatch("change");
    controls.source.value = controls.source.value.replace("Nueva constante", "Álfa");
    controls.source.dispatch("input");
    assert.ok(controls.preview.querySelector("table.constants-table math"));
    click("save-source");

    mode("assign");
    assert.deepEqual(controls.entries.children.map((entry) => entry.textContent), ["Álfa · Constante", "Zeta · Fórmula"]);
    controls.query.value = "formula";
    controls.query.dispatch("input");
    assert.equal(controls.entries.children.length, 1);
    controls.node.value = "vector-workshop";
    controls.node.dispatch("change");
    click("save-node");
    mode("modify");
    controls.source.value = controls.source.value.replace("Zeta", "Beta");
    controls.source.dispatch("input");
    click("save-source");
    assert.equal(editor.getSnapshot().document.referenceEntries[0].unlockLocationId, "vector-workshop");

    mode("inventory");
    click("show-all");
    assert.deepEqual(controls.entries.children.map((entry) => entry.textContent), ["Álfa · Constante", "Beta · Fórmula"]);
    click("toggle-entry");
    assert.equal(controls["toggle-entry"].textContent, "Restaurar al Formulario");
    click("delete-entry");
    assert.deepEqual(controls.entries.children.map((entry) => entry.textContent), ["Álfa · Constante"]);
  } finally {
    dom.restore();
  }
});
