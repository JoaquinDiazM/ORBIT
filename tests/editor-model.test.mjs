import { compileContentSource, extractLocationContent, serializeContentSource } from "../src/core/content-source.js";
import test from "node:test";
import assert from "node:assert/strict";

import { ProgressStorage } from "../src/core/storage.js";
import { ProgressionModel } from "../src/core/progression.js";
import { axialToPixel } from "../src/core/hex.js";
import {
  createEditorDocument, DOUBLE_RING_TEMPLATE, EDITOR_DOCUMENT_SCHEMA_VERSION,
  sanitizeEditorDocument, sanitizeEditorDraft, SINGLE_RING_TEMPLATE,
} from "../src/editor/editor-document.js";
import { EditorModel } from "../src/editor/editor-model.js";
import { FREE_WORLD_TEMPLATE, freeAreaId } from "../src/editor/free-world.js";
import { createCourseEdition, materializeCourseEdition } from "../src/core/course-edition.js";
import { LOCATIONS } from "../src/data/locations.js";
import { WORLD_CONFIG } from "../src/data/world.js";

const EDITOR_KEY = "orbit-editor:v6:electromagnetism-applied";

class MemoryStorage {
  constructor(candidate = null) {
    this.value = candidate === null ? null : structuredClone(candidate);
    this.saveCount = 0;
  }

  load() {
    return this.value === null ? null : structuredClone(this.value);
  }

  save(value) {
    this.value = structuredClone(value);
    this.saveCount += 1;
  }

  clear() {
    this.value = null;
  }
}

class RejectingStorage extends MemoryStorage {
  constructor(candidate = null) {
    super(candidate);
    this.rejectWrites = false;
  }

  save(value) {
    if (this.rejectWrites) throw new Error("quota-exceeded");
    super.save(value);
  }
}

function tickingClock() {
  let tick = 0;
  return () => new Date(Date.UTC(2026, 7, 28, 12, 0, tick++));
}

function model(storage = new MemoryStorage()) {
  return new EditorModel({ storage, clock: tickingClock() });
}

function area(snapshot, id) {
  const document = snapshot.document ?? snapshot;
  return document.areas.find((entry) => entry.id === id);
}

function location(snapshot, id) {
  const document = snapshot.document ?? snapshot;
  return document.locations.find((entry) => entry.id === id);
}

test("Libre crece desde Base por lados libres y conserva sus zonas al reabrir", () => {
  const storage = new RejectingStorage();
  const editor = new EditorModel({ storage, worldTemplate: FREE_WORLD_TEMPLATE });
  assert.deepEqual(editor.getSnapshot().document.areas.map(({ id }) => id), ["origin"]);
  assert.deepEqual(editor.getSnapshot().tierLabels, []);
  const east = editor.addAdjacentArea("origin", 0);
  assert.equal(east.ok, true);
  assert.equal(east.detail.areaId, freeAreaId(1, 0));
  assert.equal(editor.addAdjacentArea("origin", 0).ok, false);
  assert.equal(editor.addAdjacentArea("unknown", 3).ok, false);
  const branch = editor.addAdjacentArea(east.detail.areaId, 1);
  assert.equal(branch.ok, true);
  assert.equal(editor.addAdjacentArea("origin", 3).ok, true);
  assert.equal(editor.undo().ok, true);
  assert.equal(area(editor.getSnapshot(), freeAreaId(-1, 0)), undefined);
  assert.equal(editor.redo().ok, true);
  assert.equal(editor.renameArea(branch.detail.areaId, "Rama de ensayo").ok, true);
  const beforeUndo = JSON.parse(editor.exportDocument());
  assert.equal(editor.undo().ok, true);
  assert.notEqual(area(editor.getSnapshot(), branch.detail.areaId).title, "Rama de ensayo");
  assert.equal(editor.redo().ok, true);
  storage.rejectWrites = true;
  assert.equal(editor.addAdjacentArea("origin", 2).reason, "storage-write-failed");
  const reopened = new EditorModel({ storage, worldTemplate: FREE_WORLD_TEMPLATE, readOnly: true });
  assert.deepEqual(JSON.parse(reopened.exportDocument()).areas, beforeUndo.areas);
  assert.equal(reopened.addAdjacentArea("origin", 2).reason, "profile-read-only");

  const island = structuredClone(beforeUndo);
  const style = island.areas[0].appearance;
  for (const q of [6, 7]) {
    island.areas.push({ id: freeAreaId(q, 0), q, r: 0, title: "Isla", shortTitle: "Isla", appearance: style });
  }
  assert.equal(sanitizeEditorDraft(island).ok, true);
  const rejected = sanitizeEditorDocument(island);
  assert.ok(rejected.errors.some(({ code }) => code === "disconnected-free-areas"));
  assert.deepEqual(JSON.parse(editor.exportDocument()).areas, beforeUndo.areas);
});

test("Bee sustituye la zona inicial sin perder IDs ni el punto de aparición publicado", async () => {
  const legacy = createEditorDocument({ worldTemplate: FREE_WORLD_TEMPLATE });
  const previous = await createCourseEdition(legacy);
  const storage = new MemoryStorage(legacy);
  const editor = new EditorModel({ storage, baseDocument: legacy, worldTemplate: FREE_WORLD_TEMPLATE });
  const newStart = editor.addAdjacentArea("origin", 0).detail.areaId;
  assert.ok(editor.renameArea(newStart, { title: "Puerto", shortTitle: "Puerto" }).ok);
  assert.equal(editor.moveLayoutArea("origin", { q: 1, r: 0 }).reason, "duplicate-axial-coordinate");
  assert.ok(editor.moveLayoutArea("origin", { q: 8, r: 8 }).ok);
  assert.ok(editor.getSnapshot().validation.errors.some(({ code }) => code === "disconnected-free-areas"));
  assert.ok(editor.moveLayoutArea("origin", { q: 0, r: 1 }).ok);
  assert.ok(editor.setInitialArea(newStart).ok);
  assert.ok(editor.removeArea("origin").ok);
  assert.ok(editor.getSnapshot().validation.errors.some(({ code }) => code === "unknown-location-area"));
  assert.ok(editor.undo().ok);
  assert.ok(area(editor.getSnapshot(), "origin"));
  assert.ok(editor.redo().ok);
  for (const node of editor.getSnapshot().locations) {
    assert.ok(editor.moveLocation(node.id, { areaId: newStart, offset: node.offset }).ok, node.id);
  }

  const reopened = new EditorModel({ storage, baseDocument: legacy, worldTemplate: FREE_WORLD_TEMPLATE });
  const edition = await createCourseEdition(JSON.parse(reopened.exportDocument()), {
    baseDocument: legacy,
    previousRevision: previous.revision,
  });
  const course = await materializeCourseEdition(edition);
  assert.deepEqual(course.areas.map(({ id, initial }) => [id, initial]), [[newStart, true]]);
  assert.equal(course.locations.find(({ id }) => id === "vector-workshop").areaId, newStart);
  const game = new ProgressionModel({
    profile: "student", storage: new MemoryStorage(), areas: course.areas, locations: course.locations,
  });
  const center = axialToPixel(1, 0, WORLD_CONFIG.hexSize);
  assert.deepEqual(game.getSnapshot().state.player, {
    x: center.x + WORLD_CONFIG.spawnOffset.x,
    y: center.y + WORLD_CONFIG.spawnOffset.y,
  });
  assert.equal((await materializeCourseEdition(previous)).edition.revision, previous.revision);
});

test("Squid conserva la identidad y acción de cada nodo lateral guardado o reinsertado", async () => {
  const storage = new MemoryStorage();
  const editor = model(storage);
  const ids = ["base-camp", ...["gadget", "transport", "debug"].map(
    (kind) => LOCATIONS.find((entry) => entry.kind === kind).id,
  )];
  const base = editor.getLocationRecord("base-camp");
  assert.equal(base.kind, "npc");
  assert.equal(base.title, "ORBIT");
  for (const id of ids) {
    assert.ok(editor.inventoryLocation(id).ok, id);
    assert.ok(!editor.getSnapshot().locations.some((entry) => entry.id === id), id);
  }
  const without = await materializeCourseEdition(await createCourseEdition(editor.getSnapshot().document));
  assert.ok(without.locations.every(({ id }) => !ids.includes(id)));

  const reopened = model(storage);
  for (const id of ids) {
    assert.ok(reopened.getInventoryLocations().some((entry) => entry.id === id), id);
    if (id !== "base-camp") assert.equal(reopened.deleteInventoryLocation(id).reason, "protected-location-delete");
    assert.ok(reopened.restoreLocation(id, { areaId: "origin", offset: { x: 0, y: 0 } }).ok, id);
    if (id !== "base-camp") {
      assert.equal(reopened.renameLocation(id, "Otro").reason, "location-not-editable");
      assert.equal(reopened.updateMapInvitation(id, "Otro").reason, "map-invitation-unavailable");
    }
  }
  const debug = reopened.getSnapshot().locations.find(({ kind }) => kind === "debug");
  assert.equal(debug.exercise.action, "open-debug");
  assert.equal(reopened.getSnapshot().learningNetworkLocationIds.some((id) => ids.includes(id)), false);
  const currentCourse = new EditorModel({ storage: new MemoryStorage(), baseDocument: reopened.getSnapshot().document });
  assert.ok(currentCourse.importDocument(createEditorDocument()).ok);
  assert.equal(currentCourse.getLocationRecord("base-camp").kind, "npc");
});

test("una edición Libre supera 19 zonas y todas son alcanzables al importar", async () => {
  const editor = new EditorModel({ storage: new MemoryStorage(), worldTemplate: FREE_WORLD_TEMPLATE });
  let areaId = "origin";
  let previous = "vector-workshop";
  for (let index = 0; index < 20; index += 1) {
    const added = editor.addAdjacentArea(areaId, 0);
    assert.equal(added.ok, true);
    areaId = added.detail.areaId;
    const created = editor.createLocation({ kind: "lesson", areaId });
    assert.equal(created.ok, true);
    assert.equal(editor.connectLocations(previous, created.detail.locationId).ok, true);
    previous = created.detail.locationId;
  }
  const exported = editor.exportDocument();
  const template = createEditorDocument();
  const edition = await createCourseEdition(exported, {
    courseId: template.courseId,
    baseDocument: template,
    trustedNextLocationSequence: template.nextLocationSequence,
  });
  const loaded = await materializeCourseEdition(edition);
  assert.equal(loaded.editorDocument.worldTemplate, FREE_WORLD_TEMPLATE);
  assert.deepEqual(loaded.editorDocument.areas, JSON.parse(exported).areas);
  assert.equal(loaded.validation.simulation.unlockedAreas.size, 21);
  assert.ok(loaded.areas.some(({ id, q, r }) => id === freeAreaId(20, 0) && q === 20 && r === 0));
});

test("Bee retira una zona ocupada, conserva su contenido y permite reparar el borrador tras recargar", async () => {
  for (const worldTemplate of [DOUBLE_RING_TEMPLATE, SINGLE_RING_TEMPLATE, FREE_WORLD_TEMPLATE]) {
    const storage = new MemoryStorage();
    const editor = new EditorModel({ storage, worldTemplate });
    assert.equal(editor.removeArea("origin").ok, false);
    const free = worldTemplate === FREE_WORLD_TEMPLATE;
    const id = free ? editor.addAdjacentArea("origin", 0).detail.areaId : "magnetism";
    if (free) {
      const lesson = editor.createLocation({ kind: "lesson", areaId: id });
      assert.ok(lesson.ok);
      assert.ok(editor.connectLocations("vector-workshop", lesson.detail.locationId).ok);
      assert.ok(editor.addAdjacentArea(id, 0).ok);
    }
    const stored = editor.createLocation({ kind: "npc", areaId: id });
    assert.ok(stored.ok);
    const storedId = stored.detail.locationId;
    assert.ok(editor.inventoryLocation(storedId).ok);
    const before = editor.getSnapshot().document;
    const pending = before.locations.filter(({ areaId, lifecycle }) => areaId === id && lifecycle === "active");
    assert.ok(pending.length > 0);

    assert.equal(editor.removeArea(id).ok, true);
    assert.ok(editor.undo().ok);
    assert.ok(area(editor.getSnapshot(), id));
    assert.deepEqual(editor.getSnapshot().document.locations, before.locations);
    assert.ok(editor.redo().ok);

    const reopened = new EditorModel({ storage, worldTemplate });
    const draft = reopened.getSnapshot();
    assert.equal(draft.persistenceBlocked, false);
    assert.equal(area(draft, id), undefined);
    assert.ok(draft.document.removedAreaIds.includes(id));
    assert.deepEqual(draft.document.locations, before.locations);
    assert.deepEqual(draft.document.learningNetwork, before.learningNetwork);
    assert.ok(pending.every(({ id }) => draft.locations.some((node) => node.id === id)));
    assert.ok(draft.validation.errors.some(({ code }) => code === "unknown-location-area"));
    assert.equal(reopened.restoreLocation(storedId).reason, "unknown-location-area");
    assert.deepEqual(reopened.getInventoryLocations().find(({ id }) => id === storedId), location(before, storedId));
    const broken = JSON.parse(reopened.exportDocument());
    broken.locations.find(({ id }) => id === pending[0].id).areaId = "zona-inexistente";
    assert.ok(sanitizeEditorDraft(broken).errors.some(({ code }) => code === "unknown-location-area"));

    let destination = "origin";
    if (free) {
      assert.ok(area(draft, freeAreaId(2, 0)));
      assert.ok(draft.validation.errors.some(({ code }) => code === "disconnected-free-areas"));
      await assert.rejects(createCourseEdition(reopened.exportDocument()));
      destination = reopened.addAdjacentArea("origin", 0).detail.areaId;
      assert.notEqual(destination, id);
      assert.ok(reopened.removeArea(freeAreaId(2, 0)).ok);
    }
    for (const record of pending) {
      assert.ok(reopened.moveLocation(record.id, { areaId: destination, offset: record.offset }).ok);
    }
    assert.ok(!reopened.getSnapshot().validation.errors.some(({ code }) => code === "unknown-location-area"));
    if (free) {
      const edition = await createCourseEdition(reopened.exportDocument());
      const published = await materializeCourseEdition(edition);
      assert.equal(published.areas.length, 2);
      assert.equal(published.locations.find(({ id }) => id === pending[0].id).areaId, destination);
      assert.ok(!published.locations.some(({ id }) => id === storedId));
    }
    assert.ok(reopened.restoreLocation(storedId, { areaId: destination }).ok);
  }
});

test("inicializa, persiste y entrega snapshots independientes", () => {
  const storage = new MemoryStorage();
  const editor = model(storage);
  const first = editor.getSnapshot();

  assert.equal(storage.saveCount, 1);
  assert.equal(first.document.areas.length, 19);
  assert.equal(first.document.locations.length, LOCATIONS.length);
  assert.equal(first.treeTwoTopology.length, 30);
  assert.equal(first.learningNetworkTopology.length, 30);
  assert.equal(first.learningNetworkLocationIds.length, 21);
  assert.equal(first.validation.valid, true);
  assert.equal(first.canUndo, false);
  assert.equal(first.canRedo, false);

  first.document.areas[0].q = 99;
  first.areas[0].q = 99;
  first.locations[0].offset.x = 99;
  const second = editor.getSnapshot();
  assert.equal(second.document.areas[0].q, 0);
  assert.equal(second.areas[0].q, 0);
  assert.equal(second.locations[0].offset.x, 0);
});

test("Spider cambia de raíz sin editar conexiones y Squid borra un nodo activo de forma definitiva", async () => {
  const storage = new MemoryStorage();
  const editor = new EditorModel({ storage, worldTemplate: FREE_WORLD_TEMPLATE });
  const first = "vector-workshop";
  const next = editor.createLocation({ kind: "mission", areaId: "origin" }).detail.locationId;
  const side = editor.createLocation({ kind: "lesson", areaId: "origin" }).detail.locationId;
  assert.ok(editor.connectLocations(first, next).ok);
  assert.ok(editor.connectLocations(next, side).ok);
  const before = editor.getSnapshot().document.learningNetwork.connections;
  assert.ok(editor.setLearningNetworkRoot(next).ok);
  assert.deepEqual(editor.getSnapshot().document.learningNetwork.connections, before);
  assert.ok(editor.getSnapshot().validation.errors.some(({ code }) => code === "invalid-learning-network-root"));
  assert.equal(editor.setLearningNetworkRoot("base-camp").ok, false);
  assert.equal(editor.deleteInventoryLocation(first, { fromActive: true }).reason, "protected-location-delete");
  assert.ok(editor.inventoryLocation(first).ok);
  assert.ok(editor.deleteInventoryLocation(side, { fromActive: true }).ok);
  assert.ok(editor.undo().ok);
  assert.equal(editor.getLocationRecord(side).lifecycle, "deleted");
  const reopened = new EditorModel({ storage, worldTemplate: FREE_WORLD_TEMPLATE });
  assert.equal(reopened.getSnapshot().learningNetworkRootId, next);
  const edition = await materializeCourseEdition(await createCourseEdition(reopened.exportDocument()));
  assert.equal(edition.editorDocument.learningNetwork.rootId, next);
  assert.deepEqual(edition.locations.find(({ id }) => id === next).requirements.completedLocations, []);
  assert.ok(edition.locations.every(({ id }) => id !== first && id !== side));
  assert.ok(edition.editorDocument.learningNetwork.connections.every(({ sourceId, targetId }) =>
    ![first, side].includes(sourceId) && ![first, side].includes(targetId)));
});

test("Squid publica una bienvenida de Inicio y deja reparar el borrador si el personaje se retira", async () => {
  const editor = model();
  assert.equal(editor.setWelcomeLocation("vector-workshop").ok, false);
  assert.ok(editor.setWelcomeLocation("base-camp").ok);
  const course = await materializeCourseEdition(await createCourseEdition(editor.exportDocument()));
  assert.equal(course.welcomeLocationId, "base-camp");
  assert.ok(editor.inventoryLocation("base-camp").ok);
  assert.ok(editor.getSnapshot().validation.errors.some(({ code }) => code === "invalid-welcome-location"));
  assert.ok(editor.setWelcomeLocation(null).ok);
  assert.equal(editor.getSnapshot().document.welcomeLocationId, undefined);
  assert.equal(editor.getSnapshot().validation.valid, true);
});

test("Squid guarda y deshace una frase propia del personaje ORBIT", () => {
  const storage = new MemoryStorage();
  const editor = model(storage);
  const id = "base-camp";
  const before = location(editor.getSnapshot(), id);
  assert.equal(editor.updateMapInvitation(id, "  Explora el campo  ").ok, true);
  const after = editor.getSnapshot();
  assert.deepEqual(location(after, id), { ...before, mapInvitation: "Explora el campo" });
  assert.equal(after.locations.find((entry) => entry.id === id).mapInvitation, "Explora el campo");
  assert.equal(location(model(storage).getSnapshot(), id).mapInvitation, "Explora el campo");
  assert.equal(editor.updateMapInvitation(id, "x".repeat(81)).ok, false);
  assert.equal(editor.undo().ok, true);
  assert.deepEqual(location(editor.getSnapshot(), id), before);
});

test("el perfil estudiante consulta el borrador sin persistir ni mutar", () => {
  const storage = new MemoryStorage();
  const editor = new EditorModel({
    storage,
    clock: tickingClock(),
    readOnly: true,
  });
  const before = editor.exportDocument();

  assert.equal(editor.getSnapshot().readOnly, true);
  assert.equal(storage.saveCount, 0);
  for (const result of [
    editor.moveLocation("field-lens-cache", {
      areaId: "electrostatics",
      offset: { x: 0, y: 0 },
    }),
    editor.connectLocations("vector-workshop", "circuit-analysis-bench"),
    editor.disconnectLocations(
      "differential-equations-lab",
      "superconductivity-transition-lab",
    ),
    editor.removeLocationFromLearningNetwork("superconductivity-transition-lab"),
    editor.moveArea("electrostatics", { q: 0, r: -1 }),
    editor.setAreaAppearance("origin", {
      paletteId: "polar",
      motifId: "waves",
      contourId: "double",
    }),
    editor.resetAreaAppearance("origin"),
    editor.renameArea("origin", { title: "Otra base", shortTitle: "Otra" }),
    editor.setTierLabelText(1, "Otro anillo"),
    editor.setTierLabelOffset(1, { x: 20, y: 10 }),
    editor.renameLocation("vector-workshop", { title: "Otro taller", shortTitle: "Otro" }),
    editor.updateLocationContent("vector-workshop", location(editor.getSnapshot(), "vector-workshop").contentSource),
    editor.createLocation({ kind: "npc", areaId: "origin" }),
    editor.inventoryLocation("vector-workshop"),
    editor.undo(),
    editor.redo(),
    editor.resetDraft(),
    editor.importDocument(JSON.parse(before)),
  ]) {
    assert.equal(result.ok, false);
    assert.equal(result.reason, "profile-read-only");
  }
  assert.equal(editor.exportDocument(), before);
  assert.equal(storage.saveCount, 0);
});

test("Bee intercambia zonas del mismo anillo de forma atómica", () => {
  const editor = model();
  const before = editor.getSnapshot();
  const electrostatics = area(before, "electrostatics");
  const magnetism = area(before, "magnetism");
  const events = [];
  editor.subscribe((event) => events.push(event));

  const result = editor.moveArea("electrostatics", {
    q: magnetism.q,
    r: magnetism.r,
  });
  const after = editor.getSnapshot();

  assert.equal(result.ok, true);
  assert.equal(result.changed, true);
  assert.equal(result.detail.swappedAreaId, "magnetism");
  assert.deepEqual(area(after, "electrostatics"), {
    id: "electrostatics",
    q: magnetism.q,
    r: magnetism.r,
    title: "Altiplano Electrostático",
    shortTitle: "Electrostática",
    appearance: {
      paletteId: "canonical",
      motifId: "canonical",
      contourId: "canonical",
    },
  });
  assert.deepEqual(area(after, "magnetism"), {
    id: "magnetism",
    q: electrostatics.q,
    r: electrostatics.r,
    title: "Cuenca Magnetostática",
    shortTitle: "Magnetismo",
    appearance: {
      paletteId: "canonical",
      motifId: "canonical",
      contourId: "canonical",
    },
  });
  assert.equal(new Set(after.document.areas.map((entry) => `${entry.q},${entry.r}`)).size, 19);
  assert.equal(events.length, 1);
  assert.equal(events[0].type, "area-moved");
});

test("Bee fija el origen y nunca mezcla anillos", () => {
  const storage = new MemoryStorage();
  const editor = model(storage);
  const before = editor.exportDocument();
  const saves = storage.saveCount;

  const origin = editor.moveArea("origin", { q: 1, r: 0 });
  const mixed = editor.swapArea("electrostatics", "sensors-instrumentation");
  const outer = editor.moveArea("electrostatics", { q: 2, r: 0 });

  assert.equal(origin.ok, false);
  assert.equal(origin.reason, "origin-fixed");
  assert.equal(mixed.ok, false);
  assert.equal(mixed.reason, "ring-mismatch");
  assert.equal(outer.ok, false);
  assert.equal(outer.reason, "ring-mismatch");
  assert.equal(editor.exportDocument(), before);
  assert.equal(storage.saveCount, saves);
});

test("Spider mueve nodos dentro de otra zona y rechaza offsets inseguros", () => {
  const editor = model();
  const moved = editor.moveLocation("field-lens-cache", {
    areaId: "electrostatics",
    offset: { x: 12, y: -8 },
  });

  assert.equal(moved.ok, true);
  const movedLocation = location(editor.getSnapshot(), "field-lens-cache");
  assert.equal(movedLocation.areaId, "electrostatics");
  assert.deepEqual(movedLocation.offset, { x: 12, y: -8 });
  assert.equal(movedLocation.lifecycle, "active");
  assert.equal(movedLocation.provenance, "canonical");

  const beforeInvalid = editor.exportDocument();
  const outside = editor.moveLocation("field-lens-cache", {
    areaId: "electrostatics",
    offset: { x: 500, y: 0 },
  });
  const nonFinite = editor.moveLocation("field-lens-cache", {
    areaId: "electrostatics",
    offset: { x: Number.NaN, y: 0 },
  });
  assert.equal(outside.reason, "location-outside-safe-margin");
  assert.equal(nonFinite.reason, "invalid-location-offset");
  assert.equal(editor.exportDocument(), beforeInvalid);
});

test("mover la raíz entre zonas solo cambia su ubicación editorial", () => {
  const storage = new MemoryStorage();
  const editor = model(storage);
  const saves = storage.saveCount;

  const result = editor.moveLocation("vector-workshop", {
    areaId: "electrostatics",
    offset: { x: 0, y: 0 },
  });

  assert.equal(result.ok, true);
  assert.equal(result.changed, true);
  assert.equal(location(editor.getSnapshot(), "vector-workshop").areaId, "electrostatics");
  assert.equal(storage.saveCount, saves + 1);
});

test("Spider añade y elimina dependencias explícitas de la Red de aprendizaje", () => {
  const editor = model();
  const canonicalConnectionCount = createEditorDocument().learningNetwork.connections.length;
  const canonicalTopologyCount = editor.getSnapshot().treeTwoTopology.length;
  const connected = editor.connectLocations(
    "vector-workshop",
    "circuit-analysis-bench",
  );

  assert.equal(connected.ok, true);
  assert.equal(
    editor.getSnapshot().document.learningNetwork.connections.length,
    canonicalConnectionCount + 1,
  );
  assert.equal(editor.getSnapshot().treeTwoTopology.length, canonicalTopologyCount + 1);
  assert.deepEqual(
    new Set(
    editor
      .getSnapshot()
      .locations.find((entry) => entry.id === "circuit-analysis-bench")
      .requirements.completedLocations,
    ),
    new Set(["coulomb-observatory", "vector-workshop"]),
  );

  const duplicate = editor.connectLocations(
    "vector-workshop",
    "circuit-analysis-bench",
  );
  assert.equal(duplicate.reason, "duplicate-connection");

  const derivedOnly = editor.disconnectLocations("coulomb-observatory", "gauss-guide-post");
  assert.equal(derivedOnly.reason, "unknown-connection");

  const disconnected = editor.disconnectLocations(
    "vector-workshop",
    "circuit-analysis-bench",
  );
  assert.equal(disconnected.ok, true);
  assert.equal(
    editor.getSnapshot().document.learningNetwork.connections.length,
    canonicalConnectionCount,
  );
  assert.equal(editor.getSnapshot().treeTwoTopology.length, canonicalTopologyCount);
});

test("Spider conserva un borrador inválido hasta que Docente repara la conexión eliminada", () => {
  const storage = new MemoryStorage();
  const editor = model(storage);
  const removed = editor.disconnectLocations(
    "differential-equations-lab",
    "superconductivity-transition-lab",
  );

  assert.equal(removed.ok, true);
  assert.equal(removed.changed, true);
  assert.equal(editor.getSnapshot().validation.valid, false);
  assert.equal(editor.validate().valid, false);
  assert.equal(
    editor.validate().errors.some(({ code }) => code === "missing-learning-predecessor"),
    true,
  );
  assert.equal(
    storage.value.learningNetwork.connections.some(
      ({ sourceId, targetId }) =>
        sourceId === "differential-equations-lab"
        && targetId === "superconductivity-transition-lab",
    ),
    false,
  );

  const reloaded = new EditorModel({
    storage: new MemoryStorage(JSON.parse(editor.exportDocument())),
    clock: tickingClock(),
  });
  assert.equal(reloaded.validate().valid, false);
  const repaired = reloaded.connectLocations(
    "ampere-foundry",
    "superconductivity-transition-lab",
  );
  assert.equal(repaired.ok, true);
  assert.equal(reloaded.validate().valid, true);
  assert.equal(reloaded.getSnapshot().validation.valid, true);
});

test("retirar un nodo académico borra sus aristas, no el lugar, y participa en undo/redo", () => {
  const editor = model();
  const removed = editor.removeLocationFromLearningNetwork(
    "superconductivity-transition-lab",
  );
  let snapshot = editor.getSnapshot();

  assert.equal(removed.ok, true);
  assert.equal(removed.changed, true);
  assert.equal(removed.detail.removedConnectionCount, 3);
  assert.equal(snapshot.learningNetworkLocationIds.includes("superconductivity-transition-lab"), false);
  assert.notEqual(
    snapshot.locations.find(({ id }) => id === "superconductivity-transition-lab"),
    undefined,
  );
  assert.deepEqual(
    snapshot.locations.find(({ id }) => id === "superconductivity-transition-lab")
      .requirements.completedLocations,
    [],
  );
  assert.equal(snapshot.validation.valid, false);
  assert.equal(
    snapshot.validation.errors.some(({ code }) => code === "missing-learning-network-node"),
    true,
  );
  assert.equal(
    editor.connectLocations("maxwell-archive", "superconductivity-transition-lab").reason,
    "location-not-in-learning-network",
  );
  assert.equal(
    editor.removeLocationFromLearningNetwork("gauss-guide-post").reason,
    "non-learning-location",
  );

  assert.equal(editor.undo().ok, true);
  assert.equal(editor.validate().valid, true);
  assert.equal(
    editor.getSnapshot().learningNetworkLocationIds.includes(
      "superconductivity-transition-lab",
    ),
    true,
  );
  assert.equal(editor.redo().ok, true);
  assert.equal(editor.validate().valid, false);

  const added = editor.addLocationToLearningNetwork("superconductivity-transition-lab");
  snapshot = editor.getSnapshot();
  assert.equal(added.ok, true);
  assert.equal(snapshot.learningNetworkLocationIds.includes("superconductivity-transition-lab"), true);
  assert.equal(snapshot.validation.valid, false);
  assert.equal(
    snapshot.validation.errors.some(({ code }) => code === "missing-learning-predecessor"),
    true,
  );
});

test("Bowerbird Docente persiste apariencia y participa en undo/redo", () => {
  const storage = new MemoryStorage();
  const editor = model(storage);
  const original = area(editor.getSnapshot(), "origin").appearance;
  const changed = editor.setAreaAppearance("origin", {
    paletteId: "aurora",
    motifId: "waves",
    contourId: "double",
  });

  assert.equal(changed.ok, true);
  assert.equal(changed.changed, true);
  assert.deepEqual(area(editor.getSnapshot(), "origin").appearance, {
    paletteId: "aurora",
    motifId: "waves",
    contourId: "double",
  });
  assert.equal(JSON.parse(editor.exportDocument()).areas[0].appearance.paletteId, "aurora");
  assert.equal(editor.undo().ok, true);
  assert.deepEqual(area(editor.getSnapshot(), "origin").appearance, original);
  assert.equal(editor.redo().ok, true);
  assert.equal(area(editor.getSnapshot(), "origin").appearance.motifId, "waves");
});

test("Bee renombra zonas y edita rótulos como operaciones deshacibles", () => {
  const editor = model();
  const renamed = editor.renameArea("electrostatics", {
    title: "Laboratorio electrostático",
    shortTitle: "Electrostática lab",
  });
  assert.equal(renamed.ok, true);
  assert.equal(area(editor.getSnapshot(), "electrostatics").title, "Laboratorio electrostático");

  const label = editor.setTierLabel(1, {
    text: "FUNDAMENTOS",
    offset: { x: 20, y: -12 },
  });
  assert.equal(label.ok, true);
  assert.deepEqual(editor.getSnapshot().tierLabels[0], {
    tier: 1,
    text: "FUNDAMENTOS",
    offset: { x: 20, y: -12 },
  });
  assert.equal(editor.undo().ok, true);
  assert.equal(editor.getSnapshot().tierLabels[0].text, "ANILLO 1 · TEORÍA");
  assert.equal(editor.redo().ok, true);
  assert.equal(editor.resetTierLabel(1).ok, true);
  assert.deepEqual(editor.getSnapshot().tierLabels[0].offset, { x: 0, y: 0 });

  assert.equal(editor.renameArea("missing", "Nada").reason, "unknown-area");
  assert.equal(editor.setTierLabelOffset(1, { x: 641, y: 0 }).reason, "invalid-tier-label-offset");
  assert.equal(editor.renameArea("origin", { title: "Línea\nnueva" }).reason, "invalid-area-title");
});

test("Spider crea, conecta, inventaría y restaura sin recuperar aristas", () => {
  const editor = model();
  const created = editor.createLocation({
    kind: "lesson",
    areaId: "origin",
    offset: { x: 38, y: 12 },
    title: "Lección temporal",
    shortTitle: "Temporal",
  });
  const locationId = created.detail.locationId;
  assert.equal(created.ok, true);
  assert.equal(locationId, "new-node-0001");
  assert.equal(editor.getSnapshot().validation.valid, false);
  assert.equal(editor.getSnapshot().locations.find(({ id }) => id === locationId).exercise.type, "choice");

  assert.equal(editor.connectLocations("vector-workshop", locationId).ok, true);
  assert.equal(editor.validate().valid, true);
  const impact = editor.getLocationLifecycleImpact(locationId);
  assert.equal(impact.incidentConnections.length, 1);
  assert.equal(impact.protected, false);

  const inventoried = editor.inventoryLocation(locationId);
  let snapshot = editor.getSnapshot();
  assert.equal(inventoried.ok, true);
  assert.equal(inventoried.detail.removedConnectionCount, 1);
  assert.deepEqual(inventoried.detail.incidentConnections, [
    { sourceId: "vector-workshop", targetId: locationId },
  ]);
  assert.equal(snapshot.locations.some(({ id }) => id === locationId), false);
  assert.equal(snapshot.inventoryLocations[0].id, locationId);
  assert.equal(snapshot.document.learningNetwork.connections.some(
    ({ sourceId, targetId }) => sourceId === locationId || targetId === locationId,
  ), false);

  assert.equal(editor.undo().ok, true);
  assert.equal(editor.validate().valid, true);
  assert.equal(editor.redo().ok, true);
  const restored = editor.restoreLocation({
    id: locationId,
    areaId: "electrostatics",
    offset: { x: 4, y: -6 },
  });
  snapshot = editor.getSnapshot();
  assert.equal(restored.ok, true);
  assert.equal(location(snapshot, locationId).areaId, "electrostatics");
  assert.equal(snapshot.learningNetworkLocationIds.includes(locationId), true);
  assert.equal(snapshot.document.learningNetwork.connections.some(
    ({ sourceId, targetId }) => sourceId === locationId || targetId === locationId,
  ), false);
  assert.equal(editor.validate().valid, false);
  assert.equal(editor.connectLocations("vector-workshop", locationId).ok, true);
  assert.equal(editor.validate().valid, true);
});

test("el inventario elimina de forma irreversible solo desde tombstone y protege IDs académicos", () => {
  const editor = model();
  assert.equal(editor.inventoryLocation("vector-workshop").ok, true);
  assert.equal(
    editor.deleteInventoryLocation("vector-workshop").reason,
    "protected-location-delete",
  );
  assert.equal(editor.restoreLocation({ id: "vector-workshop" }).ok, true);

  const created = editor.createLocation({ kind: "npc", areaId: "origin" });
  const locationId = created.detail.locationId;
  assert.equal(editor.getSnapshot().locations.find(({ id }) => id === locationId).exercise.type, "acknowledge");
  assert.equal(editor.deleteInventoryLocation(locationId).reason, "location-not-in-inventory");
  assert.equal(editor.inventoryLocation(locationId).ok, true);
  const deleted = editor.deleteInventoryLocation(locationId);
  assert.equal(deleted.ok, true);
  assert.equal(deleted.detail.tombstone, true);
  assert.deepEqual(editor.getSnapshot().deletedLocationIds, [locationId]);
  assert.equal(editor.restoreLocation({ id: locationId }).reason, "location-deleted");
  assert.equal(editor.renameLocation(locationId, "Revivido").reason, "location-not-editable");
});

test("un tombstone creado permanece eliminado tras undo y redo", () => {
  const editor = model();
  const created = editor.createLocation({ kind: "npc", areaId: "origin" });
  const locationId = created.detail.locationId;
  assert.equal(editor.inventoryLocation(locationId).ok, true);
  assert.equal(editor.deleteInventoryLocation(locationId).ok, true);

  assert.equal(editor.undo().ok, true);
  let snapshot = editor.getSnapshot();
  assert.deepEqual(snapshot.deletedLocationIds, [locationId]);
  assert.equal(snapshot.activeLocationIds.includes(locationId), false);
  assert.equal(snapshot.inventoryLocations.some(({ id }) => id === locationId), false);
  assert.equal(
    snapshot.warnings.some(({ code }) => code === "deleted-location-revival-blocked"),
    true,
  );

  assert.equal(editor.redo().ok, true);
  snapshot = editor.getSnapshot();
  assert.deepEqual(snapshot.deletedLocationIds, [locationId]);
  assert.equal(snapshot.locations.some(({ id }) => id === locationId), false);
});

test("reset e importación no reviven un tombstone ni aceptan JSON manipulado", () => {
  const editor = model();
  const created = editor.createLocation({ kind: "lesson", areaId: "origin" });
  const locationId = created.detail.locationId;
  const activeSnapshot = structuredClone(editor.getSnapshot().document);
  assert.equal(editor.inventoryLocation(locationId).ok, true);
  assert.equal(editor.deleteInventoryLocation(locationId).ok, true);

  assert.equal(editor.resetDraft().ok, true);
  assert.deepEqual(editor.getSnapshot().deletedLocationIds, [locationId]);
  assert.equal(editor.getSnapshot().learningNetworkLocationIds.includes(locationId), false);

  const importedPrevious = editor.importDocument(activeSnapshot);
  assert.equal(importedPrevious.ok, true);
  assert.deepEqual(editor.getSnapshot().deletedLocationIds, [locationId]);
  assert.equal(editor.getSnapshot().learningNetworkLocationIds.includes(locationId), false);
  assert.equal(
    importedPrevious.snapshot.warnings.some(
      ({ code }) => code === "deleted-location-revival-blocked",
    ),
    true,
  );

  const manipulated = structuredClone(activeSnapshot);
  manipulated.locations.find(({ id }) => id === locationId).title = "Intento de reactivación";
  manipulated.learningNetwork.connections.push({
    sourceId: "vector-workshop",
    targetId: locationId,
  });
  const importedManipulated = editor.importDocument(manipulated);
  assert.equal(importedManipulated.ok, true);
  const record = editor.getLocationRecord(locationId);
  assert.equal(record.lifecycle, "deleted");
  assert.notEqual(record.title, "Intento de reactivación");
  assert.equal(
    editor.getSnapshot().document.learningNetwork.connections.some(
      ({ sourceId, targetId }) => sourceId === locationId || targetId === locationId,
    ),
    false,
  );
});

test("un tombstone canónico no protegido tampoco revive", () => {
  const editor = model();
  const beforeDeletion = structuredClone(editor.getSnapshot().document);
  assert.equal(editor.inventoryLocation("gauss-guide-post").ok, true);
  assert.equal(editor.deleteInventoryLocation("gauss-guide-post").ok, true);
  assert.equal(editor.undo().ok, true);
  assert.equal(editor.getLocationRecord("gauss-guide-post").lifecycle, "deleted");
  assert.equal(editor.resetDraft().ok, true);
  assert.equal(editor.getLocationRecord("gauss-guide-post").lifecycle, "deleted");
  assert.equal(editor.importDocument(beforeDeletion).ok, true);
  assert.equal(editor.getLocationRecord("gauss-guide-post").lifecycle, "deleted");
  assert.equal(
    editor.getSnapshot().locations.some(({ id }) => id === "gauss-guide-post"),
    false,
  );
});

test("baseDocument impone tombstones sobre un borrador local anterior", () => {
  const source = model();
  const created = source.createLocation({ kind: "npc", areaId: "origin" });
  const locationId = created.detail.locationId;
  const olderLocalDraft = structuredClone(source.getSnapshot().document);
  assert.equal(source.inventoryLocation(locationId).ok, true);
  assert.equal(source.deleteInventoryLocation(locationId).ok, true);
  const appliedBase = structuredClone(source.getSnapshot().document);
  const storage = new MemoryStorage(olderLocalDraft);

  const editor = new EditorModel({
    storage,
    baseDocument: appliedBase,
    clock: tickingClock(),
  });
  assert.deepEqual(editor.getSnapshot().deletedLocationIds, [locationId]);
  assert.equal(editor.getSnapshot().activeLocationIds.includes(locationId), false);
  assert.equal(storage.value.locations.find(({ id }) => id === locationId).lifecycle, "active");
  assert.equal(
    editor.getSnapshot().warnings.some(
      ({ code }) => ["deleted-location-revival-blocked", "baseline-tombstone-restored"].includes(code),
    ),
    true,
  );
});

test("los IDs creados nunca se reutilizan tras undo, reset o import", () => {
  const editor = model();
  const first = editor.createLocation({ kind: "npc", areaId: "origin" });
  assert.equal(first.detail.locationId, "new-node-0001");
  const firstDocument = structuredClone(editor.getSnapshot().document);
  assert.equal(editor.undo().ok, true);
  assert.equal(editor.getSnapshot().nextLocationSequence, 2);
  const recycled = editor.importDocument(firstDocument);
  assert.equal(recycled.ok, false);
  assert.equal(recycled.reason, "reused-created-location-id");

  const second = editor.createLocation({ kind: "npc", areaId: "origin" });
  assert.equal(second.detail.locationId, "new-node-0002");
  assert.equal(editor.resetDraft().ok, true);
  assert.equal(editor.getSnapshot().nextLocationSequence, 3);

  const lowerSequence = createEditorDocument();
  assert.equal(lowerSequence.nextLocationSequence, 1);
  assert.equal(editor.importDocument(lowerSequence).ok, true);
  assert.equal(editor.getSnapshot().nextLocationSequence, 3);
  const third = editor.createLocation({ kind: "npc", areaId: "origin" });
  assert.equal(third.detail.locationId, "new-node-0003");
});

test("una importación no puede agotar el contador de IDs", () => {
  const editor = model();
  const poisoned = createEditorDocument();
  poisoned.nextLocationSequence = Number.MAX_SAFE_INTEGER;
  const before = editor.exportDocument();

  const imported = editor.importDocument(poisoned);
  assert.equal(imported.ok, false);
  assert.equal(imported.reason, "invalid-next-location-sequence");
  assert.equal(editor.exportDocument(), before);

  const created = editor.createLocation({ kind: "npc", areaId: "origin" });
  assert.equal(created.ok, true);
  assert.equal(created.detail.locationId, "new-node-0001");

  const saturated = model();
  const saturatedDocument = createEditorDocument();
  saturatedDocument.nextLocationSequence = Number.MAX_SAFE_INTEGER - 1;
  const saturationAttempt = saturated.importDocument(saturatedDocument);
  assert.equal(saturationAttempt.ok, false);
  assert.equal(saturationAttempt.reason, "location-sequence-advance-too-large");
  const afterRefusal = saturated.createLocation({ kind: "npc", areaId: "origin" });
  assert.equal(afterRefusal.ok, true);
  assert.equal(afterRefusal.detail.locationId, "new-node-0001");

  const bounded = model();
  const acceptedBoundary = createEditorDocument();
  acceptedBoundary.nextLocationSequence = 10_001;
  assert.equal(bounded.importDocument(acceptedBoundary).ok, true);
  assert.equal(
    bounded.createLocation({ kind: "npc", areaId: "origin" }).detail.locationId,
    "new-node-10001",
  );

  const excessive = model();
  const rejectedBoundary = createEditorDocument();
  rejectedBoundary.nextLocationSequence = 10_002;
  const excessiveAttempt = excessive.importDocument(rejectedBoundary);
  assert.equal(excessiveAttempt.ok, false);
  assert.equal(excessiveAttempt.reason, "location-sequence-advance-too-large");

  const poisonedStorageDocument = createEditorDocument();
  poisonedStorageDocument.nextLocationSequence = Number.MAX_SAFE_INTEGER - 1;
  const poisonedStorage = new MemoryStorage(poisonedStorageDocument);
  const recovered = model(poisonedStorage);
  assert.equal(recovered.getSnapshot().persistenceBlocked, true);
  assert.equal(
    recovered.getSnapshot().warnings.some(
      ({ code }) => code === "location-sequence-advance-too-large",
    ),
    true,
  );
  assert.equal(poisonedStorage.value.nextLocationSequence, Number.MAX_SAFE_INTEGER - 1);
  assert.equal(recovered.resetDraft().ok, true);
  assert.equal(
    recovered.createLocation({ kind: "npc", areaId: "origin" }).detail.locationId,
    "new-node-0001",
  );
});

test("baseDocument conserva inventario y creados al abrir y al restaurar el borrador", () => {
  const source = model();
  const created = source.createLocation({ kind: "npc", areaId: "origin" });
  const locationId = created.detail.locationId;
  assert.equal(source.inventoryLocation(locationId).ok, true);
  const baseDocument = source.getSnapshot().document;

  const editor = new EditorModel({
    storage: new MemoryStorage(),
    baseDocument,
    clock: tickingClock(),
  });
  assert.equal(editor.getSnapshot().inventoryLocations[0].id, locationId);
  assert.equal(editor.restoreLocation({ id: locationId }).ok, true);
  assert.equal(editor.getSnapshot().inventoryLocations.length, 0);
  assert.equal(editor.resetDraft().ok, true);
  assert.equal(editor.getSnapshot().inventoryLocations[0].id, locationId);
  assert.equal(editor.getSnapshot().nextLocationSequence, 2);
});

test("baseDocument completa storage legacy e importaciones parciales sin perder lo publicado", () => {
  const source = model();
  const beforeSwap = source.getSnapshot();
  const electrostaticsPosition = {
    q: area(beforeSwap, "magnetism").q,
    r: area(beforeSwap, "magnetism").r,
  };
  assert.equal(source.moveArea("electrostatics", electrostaticsPosition).ok, true);
  assert.equal(
    source.renameArea("electrostatics", {
      title: "Electrostática publicada",
      shortTitle: "Electro publicada",
    }).ok,
    true,
  );
  assert.equal(
    source.setAreaAppearance("electrostatics", {
      paletteId: "aurora",
      motifId: "waves",
      contourId: "double",
    }).ok,
    true,
  );
  assert.equal(source.setTierLabelText(1, "FUNDAMENTOS PUBLICADOS").ok, true);
  assert.equal(source.setTierLabelOffset(1, { x: 20, y: -12 }).ok, true);
  const activeId = source.createLocation({ kind: "lesson", areaId: "origin" }).detail.locationId;
  assert.equal(source.connectLocations("vector-workshop", activeId).ok, true);
  const inventoryId = source.createLocation({ kind: "npc", areaId: "origin" }).detail.locationId;
  assert.equal(source.inventoryLocation(inventoryId).ok, true);
  const baseDocument = structuredClone(source.getSnapshot().document);

  const legacy = createEditorDocument();
  legacy.schemaVersion = 3;
  legacy.areas = legacy.areas
    .filter(({ id }) => id !== "electrostatics" && id !== "magnetism")
    .map(({ id, q, r, appearance }) => ({ id, q, r, appearance }));
  legacy.locations = legacy.locations.map(({ id, areaId, offset }) => ({ id, areaId, offset }));
  delete legacy.tierLabels;
  delete legacy.nextLocationSequence;

  const editor = new EditorModel({
    storage: new MemoryStorage(legacy),
    baseDocument,
    clock: tickingClock(),
  });
  let snapshot = editor.getSnapshot();
  assert.deepEqual(area(snapshot, "electrostatics"), area(baseDocument, "electrostatics"));
  assert.deepEqual(snapshot.tierLabels[0], baseDocument.tierLabels[0]);
  assert.equal(location(snapshot, activeId).lifecycle, "active");
  assert.equal(location(snapshot, inventoryId).lifecycle, "inventory");
  assert.equal(snapshot.learningNetworkLocationIds.includes(activeId), true);
  assert.equal(
    snapshot.learningNetworkTopology.some(
      ({ sourceId, targetId }) => sourceId === "vector-workshop" && targetId === activeId,
    ),
    true,
  );
  assert.equal(snapshot.nextLocationSequence, baseDocument.nextLocationSequence);

  const partial = structuredClone(baseDocument);
  partial.areas = partial.areas.filter(
    ({ id }) => id !== "electrostatics" && id !== "magnetism",
  );
  partial.tierLabels = partial.tierLabels.filter(({ tier }) => tier !== 1);
  partial.locations = partial.locations.filter(({ id }) => id !== activeId && id !== inventoryId);
  partial.learningNetwork.nodeIds = partial.learningNetwork.nodeIds.filter((id) => id !== activeId);
  partial.learningNetwork.connections = partial.learningNetwork.connections.filter(
    ({ sourceId, targetId }) => sourceId !== activeId && targetId !== activeId,
  );
  partial.nextLocationSequence = 1;
  assert.equal(editor.importDocument(partial).ok, true);

  snapshot = editor.getSnapshot();
  assert.deepEqual(area(snapshot, "electrostatics"), area(baseDocument, "electrostatics"));
  assert.deepEqual(snapshot.tierLabels[0], baseDocument.tierLabels[0]);
  assert.equal(location(snapshot, activeId).lifecycle, "active");
  assert.equal(location(snapshot, inventoryId).lifecycle, "inventory");
  assert.equal(snapshot.learningNetworkLocationIds.includes(activeId), true);
  assert.equal(snapshot.nextLocationSequence, baseDocument.nextLocationSequence);
});

test("baseDocument impide reutilizar un ID publicado con otro tipo", () => {
  const source = model();
  const locationId = source.createLocation({ kind: "lesson", areaId: "origin" }).detail.locationId;
  assert.equal(source.connectLocations("vector-workshop", locationId).ok, true);
  const baseDocument = structuredClone(source.getSnapshot().document);
  const stale = structuredClone(baseDocument);
  stale.locations.find(({ id }) => id === locationId).kind = "npc";
  const storage = new MemoryStorage(stale);

  const editor = new EditorModel({ storage, baseDocument, clock: tickingClock() });
  assert.equal(location(editor.getSnapshot(), locationId).kind, "lesson");
  assert.equal(
    editor.getSnapshot().warnings.some(({ code }) => code === "stored-document-rejected"),
    true,
  );
  assert.equal(location(storage.value, locationId).kind, "npc");

  const beforeImport = editor.exportDocument();
  const imported = editor.importDocument(stale);
  assert.equal(imported.ok, false);
  assert.equal(imported.reason, "invalid-location-kind");
  assert.equal(editor.exportDocument(), beforeImport);
  assert.equal(location(editor.getSnapshot(), locationId).kind, "lesson");
});

test("Docente persiste como v6 un borrador v1 válido sin alterar su cartografía", () => {
  const legacy = createEditorDocument({ updatedAt: "2026-08-28T00:00:00.000Z" });
  legacy.treeTwoConnections = legacy.learningNetwork.connections.map((connection) => ({
    ...connection,
    kind: "completedLocation",
  }));
  delete legacy.learningNetwork;
  legacy.schemaVersion = 1;
  legacy.baseDataVersion = "0.4.0";
  delete legacy.appearanceCatalogVersion;
  legacy.areas = legacy.areas.map(({ id, q, r }) => ({ id, q, r }));
  legacy.locations = legacy.locations.filter(({ id }) => id !== "smith-chart-station");
  legacy.treeTwoConnections = legacy.treeTwoConnections.filter(
    ({ targetId }) => targetId !== "smith-chart-station",
  );
  const storage = new MemoryStorage(legacy);

  const editor = new EditorModel({ storage, clock: tickingClock() });

  assert.equal(storage.saveCount, 1);
  assert.equal(storage.value.schemaVersion, EDITOR_DOCUMENT_SCHEMA_VERSION);
  assert.equal(storage.value.appearanceCatalogVersion, 1);
  assert.equal(storage.value.locations.length, LOCATIONS.length);
  assert.equal(editor.validate().valid, true);
});

test("Spider rechaza autorreferencia, desconocidos, laterales y ciclos", () => {
  const editor = model();
  const before = editor.exportDocument();

  assert.equal(
    editor.connectLocations("vector-workshop", "vector-workshop").reason,
    "self-connection",
  );
  assert.equal(
    editor.connectLocations("not-a-location", "vector-workshop").reason,
    "unknown-location",
  );
  assert.equal(
    editor.connectLocations("gauss-guide-post", "coulomb-observatory").reason,
    "non-learning-location",
  );
  const cyclic = editor.connectLocations("coulomb-observatory", "vector-workshop");
  assert.equal(cyclic.ok, false);
  assert.equal(cyclic.reason, "learning-network-cycle");
  assert.equal(editor.exportDocument(), before);
});

test("undo y redo restauran documentos validados y notifican", () => {
  const editor = model();
  const original = editor.exportDocument();
  const events = [];
  editor.subscribe((event) => events.push(event.type));

  assert.equal(
    editor.moveLocation("field-lens-cache", {
      areaId: "electrostatics",
      offset: { x: 0, y: 0 },
    }).ok,
    true,
  );
  const edited = editor.exportDocument();
  assert.notEqual(edited, original);
  assert.equal(editor.getSnapshot().canUndo, true);

  assert.equal(editor.undo().ok, true);
  assert.deepEqual(
    location(editor.getSnapshot(), "field-lens-cache"),
    location(JSON.parse(original), "field-lens-cache"),
  );
  assert.equal(editor.getSnapshot().canRedo, true);

  assert.equal(editor.redo().ok, true);
  assert.deepEqual(
    location(editor.getSnapshot(), "field-lens-cache"),
    location(JSON.parse(edited), "field-lens-cache"),
  );
  assert.deepEqual(events, ["location-moved", "editor-undo", "editor-redo"]);
});

test("las mutaciones editoriales preservan documento e historial si guardar falla", () => {
  const storage = new RejectingStorage();
  const editor = model(storage);
  assert.equal(
    editor.moveLocation("field-lens-cache", {
      areaId: "electrostatics",
      offset: { x: 0, y: 0 },
    }).ok,
    true,
  );
  const before = editor.exportDocument();
  const historyBefore = editor.getSnapshot();
  const persistedBefore = structuredClone(storage.value);
  const events = [];
  editor.subscribe((event) => events.push(event));
  storage.rejectWrites = true;

  const results = [
    editor.moveLocation("field-lens-cache", {
      areaId: "electrostatics",
      offset: { x: 5, y: 0 },
    }),
    editor.undo(),
    editor.resetDraft(),
    editor.importDocument(createEditorDocument()),
  ];

  for (const result of results) {
    assert.equal(result.ok, false);
    assert.equal(result.changed, false);
    assert.equal(result.reason, "storage-write-failed");
    assert.equal(result.errors[0].code, "storage-write-failed");
  }
  assert.equal(editor.exportDocument(), before);
  assert.equal(editor.getSnapshot().canUndo, historyBefore.canUndo);
  assert.equal(editor.getSnapshot().canRedo, historyBefore.canRedo);
  assert.deepEqual(storage.value, persistedBefore);
  assert.deepEqual(events, []);
});

test("import es atómico, rebasa desconocidos y crea un límite de historial", () => {
  const storage = new MemoryStorage();
  const editor = model(storage);
  editor.moveLocation("field-lens-cache", {
    areaId: "electrostatics",
    offset: { x: 0, y: 0 },
  });
  assert.equal(editor.getSnapshot().canUndo, true);

  const invalid = JSON.parse(editor.exportDocument());
  invalid.kind = "orbit-progress";
  const beforeInvalid = editor.exportDocument();
  const saves = storage.saveCount;
  const failed = editor.importDocument(invalid);
  assert.equal(failed.ok, false);
  assert.equal(failed.reason, "wrong-document-kind");
  assert.equal(editor.exportDocument(), beforeInvalid);
  assert.equal(storage.saveCount, saves);

  const imported = createEditorDocument({ updatedAt: "2026-08-20T00:00:00.000Z" });
  const electrostatics = imported.areas.find((entry) => entry.id === "electrostatics");
  const magnetism = imported.areas.find((entry) => entry.id === "magnetism");
  [electrostatics.q, magnetism.q] = [magnetism.q, electrostatics.q];
  [electrostatics.r, magnetism.r] = [magnetism.r, electrostatics.r];
  imported.schemaVersion = 4;
  delete imported.nextLocationSequence;
  imported.areas.push({ id: "future-area", q: 9, r: 9 });

  const success = editor.importDocument(imported);
  assert.equal(success.ok, true);
  assert.equal(
    success.snapshot.warnings.some((entry) => entry.code === "unknown-area-ignored"),
    true,
  );
  const warningKeys = success.snapshot.warnings.map(
    (entry) => `${entry.code}\u0000${entry.path ?? ""}\u0000${entry.message}`,
  );
  assert.equal(new Set(warningKeys).size, warningKeys.length);
  assert.equal(editor.getSnapshot().canUndo, false);
  assert.equal(editor.getSnapshot().canRedo, false);
});

test("reset vuelve al canónico, persiste y vacía ambos historiales", () => {
  const editor = model();
  editor.moveLocation("field-lens-cache", {
    areaId: "electrostatics",
    offset: { x: 0, y: 0 },
  });
  editor.undo();
  assert.equal(editor.getSnapshot().canRedo, true);

  const result = editor.resetDraft();
  const snapshot = editor.getSnapshot();

  assert.equal(result.ok, true);
  assert.equal(snapshot.canUndo, false);
  assert.equal(snapshot.canRedo, false);
  assert.deepEqual(
    location(snapshot, "field-lens-cache"),
    location(createEditorDocument(), "field-lens-cache"),
  );
});

test("la clave del editor nunca altera ni elimina progreso estudiantil", () => {
  const values = new Map([
    ["orbit-progress:v3:student", JSON.stringify({ schemaVersion: 3, marker: "student" })],
    ["orbit-progress:v3:teacher", JSON.stringify({ schemaVersion: 3, marker: "teacher" })],
    ["orbit-progress:v3:debug", JSON.stringify({ schemaVersion: 3, marker: "debug" })],
  ]);
  const browserStorage = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: (key) => values.delete(key),
  };
  const storage = new ProgressStorage(EDITOR_KEY, browserStorage);
  const editor = new EditorModel({ storage, clock: tickingClock() });

  editor.moveLocation("field-lens-cache", {
    areaId: "electrostatics",
    offset: { x: 0, y: 0 },
  });
  editor.resetDraft();

  for (const profile of ["student", "teacher", "debug"]) {
    assert.deepEqual(JSON.parse(values.get(`orbit-progress:v3:${profile}`)), {
      schemaVersion: 3,
      marker: profile,
    });
  }
  assert.equal(values.has(EDITOR_KEY), true);
});

test("un borrador persistido inválido no se sobrescribe al construir el modelo", () => {
  const corrupt = { kind: "orbit-progress", schemaVersion: 3 };
  const storage = new MemoryStorage(corrupt);
  const editor = model(storage);

  assert.deepEqual(storage.value, corrupt);
  assert.equal(storage.saveCount, 0);
  assert.equal(
    editor.getSnapshot().warnings.some((entry) => entry.code === "stored-document-rejected"),
    true,
  );
  assert.equal(editor.getSnapshot().document.kind, "orbit-editor-project");
  assert.equal(editor.getSnapshot().persistenceBlocked, true);

  const blocked = editor.moveLocation("field-lens-cache", {
    areaId: "electrostatics",
    offset: { x: 0, y: 0 },
  });
  assert.equal(blocked.ok, false);
  assert.equal(blocked.reason, "stored-document-incompatible");
  assert.deepEqual(storage.value, corrupt);
  assert.equal(storage.saveCount, 0);

  const recovered = editor.importDocument(createEditorDocument());
  assert.equal(recovered.ok, true);
  assert.equal(editor.getSnapshot().persistenceBlocked, false);
  assert.equal(storage.saveCount, 1);
});

test("un borrador de esquema futuro exige una recuperación editorial explícita", () => {
  const future = createEditorDocument();
  future.schemaVersion = 99;
  const storage = new MemoryStorage(future);
  const editor = model(storage);

  const blocked = editor.moveLocation("field-lens-cache", {
    areaId: "electrostatics",
    offset: { x: 0, y: 0 },
  });
  assert.equal(blocked.ok, false);
  assert.equal(blocked.reason, "stored-document-incompatible");
  assert.deepEqual(storage.value, future);
  assert.equal(storage.saveCount, 0);

  const recovery = editor.resetDraft();
  assert.equal(recovery.ok, true);
  assert.equal(editor.getSnapshot().persistenceBlocked, false);
  assert.equal(storage.value.schemaVersion, EDITOR_DOCUMENT_SCHEMA_VERSION);
  assert.equal(storage.saveCount, 1);

  assert.equal(
    editor.moveLocation("field-lens-cache", {
      areaId: "electrostatics",
      offset: { x: 0, y: 0 },
    }).ok,
    true,
  );
  assert.equal(storage.saveCount, 2);
});

test("un JSON editorial malformado abre una copia segura sin sobrescribir el valor crudo", () => {
  const malformed = "{broken";
  const values = new Map([[EDITOR_KEY, malformed]]);
  const browserStorage = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: (key) => values.delete(key),
  };
  const originalWarn = console.warn;
  console.warn = () => {};
  let editor;
  try {
    editor = new EditorModel({
      storage: new ProgressStorage(EDITOR_KEY, browserStorage),
      clock: tickingClock(),
    });
  } finally {
    console.warn = originalWarn;
  }

  assert.equal(values.get(EDITOR_KEY), malformed);
  assert.equal(editor.getSnapshot().document.kind, "orbit-editor-project");
  assert.equal(
    editor.getSnapshot().warnings.some(
      (entry) => entry.code === "stored-document-unreadable",
    ),
    true,
  );
});

test("EditorModel rechaza una clave de progreso estudiantil", () => {
  assert.throws(
    () => new EditorModel({ storageKey: "orbit-progress:v3:normal" }),
    /prefijo orbit-editor:/,
  );
});

test("exportDocument es estable mientras no hay una mutación", () => {
  const editor = model();
  const first = editor.exportDocument();
  const second = editor.exportDocument();
  assert.equal(first, second);
  assert.deepEqual(JSON.parse(first), editor.getSnapshot().document);
  assert.deepEqual(editor.validate().errors, []);
});

test("editar contenido válido persiste, se deshace y rehace sin perderlo al renombrar", () => {
  const storage = new MemoryStorage();
  const editor = model(storage);
  const original = location(editor.getSnapshot(), "vector-workshop").contentSource;
  const body = extractLocationContent(LOCATIONS.find(({ id }) => id === "vector-workshop"));
  body.objective = "Objetivo revisado conservando todas las etapas.";
  const source = serializeContentSource(body);
  const events = [];
  editor.subscribe((event) => events.push(event));
  const result = editor.updateLocationContent("vector-workshop", source);
  assert.equal(result.ok, true);
  assert.equal(result.changed, true);
  assert.equal(events.at(-1).type, "location-content-updated");
  assert.equal(location(storage.value, "vector-workshop").contentSource, source);
  assert.equal(editor.getSnapshot().locations.find(({ id }) => id === "vector-workshop").objective, body.objective);
  assert.equal(editor.undo().ok, true);
  assert.equal(location(editor.getSnapshot(), "vector-workshop").contentSource, original);
  assert.equal(editor.redo().ok, true);
  assert.equal(location(editor.getSnapshot(), "vector-workshop").contentSource, source);
  assert.equal(editor.renameLocation("vector-workshop", { title: "Otro nombre", shortTitle: "Otro" }).ok, true);
  assert.equal(location(editor.getSnapshot(), "vector-workshop").contentSource, source);
  const reloaded = model(storage);
  assert.equal(location(reloaded.getSnapshot(), "vector-workshop").contentSource, source);
  const imported = model();
  assert.equal(imported.importDocument(editor.exportDocument()).ok, true);
  assert.equal(location(imported.getSnapshot(), "vector-workshop").contentSource, source);
  assert.equal("content" in location(imported.getSnapshot(), "vector-workshop"), false);
});

test("cargar la clave v5 guarda v6 conservando el documento antiguo y el progreso ajeno", () => {
  const legacy = createEditorDocument();
  legacy.schemaVersion = 5;
  delete legacy.contentSourceVersion;
  for (const record of legacy.locations) delete record.contentSource;
  const legacyKey = "orbit-editor:v5:electromagnetism-applied";
  const serialized = JSON.stringify(legacy);
  const values = new Map([
    [legacyKey, serialized],
    ["orbit-progress:v4:student", "progreso conservado"],
  ]);
  const backend = {
    getItem(key) { return values.get(key) ?? null; },
    setItem(key, value) { values.set(key, value); },
    removeItem(key) { values.delete(key); },
  };
  const editor = model(new ProgressStorage(EDITOR_KEY, backend, [legacyKey]));
  assert.equal(editor.getSnapshot().document.schemaVersion, 6);
  assert.equal(JSON.parse(values.get(EDITOR_KEY)).contentSourceVersion, 1);
  assert.equal(values.get(legacyKey), serialized);
  assert.equal(values.get("orbit-progress:v4:student"), "progreso conservado");
  const record = location(editor.getSnapshot(), "coulomb-observatory");
  assert.deepEqual(
    compileContentSource(record.contentSource, { kind: record.kind }).content,
    extractLocationContent(LOCATIONS.find(({ id }) => id === record.id)),
  );
});

test("un formato futuro de fuente bloquea las escrituras sin borrar el borrador crudo", () => {
  const future = createEditorDocument();
  future.contentSourceVersion = 99;
  const storage = new MemoryStorage(future);
  const editor = model(storage);
  assert.equal(editor.getSnapshot().persistenceBlocked, true);
  const source = location(editor.getSnapshot(), "vector-workshop").contentSource;
  const result = editor.updateLocationContent("vector-workshop", `${source}\n`);
  assert.equal(result.ok, false);
  assert.equal(result.reason, "stored-document-incompatible");
  assert.deepEqual(storage.value, future);
  assert.equal(storage.saveCount, 0);
});

test("contenido creado se conserva al renombrar, inventariar y reservar un ID eliminado", () => {
  const editor = model();
  const id = editor.createLocation({ kind: "npc", areaId: "origin" }).detail.locationId;
  const before = location(editor.getSnapshot(), id).contentSource;
  const body = compileContentSource(before, { kind: "npc" }).content;
  body.objective = "Un cuerpo docente escrito después de crear el personaje.";
  const source = serializeContentSource(body);
  assert.equal(editor.updateLocationContent(id, source).ok, true);
  assert.equal(editor.renameLocation(id, { title: "Nombre nuevo", shortTitle: "Nuevo" }).ok, true);
  assert.equal(editor.inventoryLocation(id).ok, true);
  assert.equal(editor.getInventoryLocations()[0].contentSource, source);
  body.objective = "Contenido revisado desde inventario.";
  const inventorySource = serializeContentSource(body);
  assert.equal(editor.updateLocationContent(id, inventorySource).ok, true);
  assert.equal(editor.deleteInventoryLocation(id).ok, true);
  assert.equal(editor.updateLocationContent(id, source).reason, "location-not-editable");
  assert.equal(editor.undo().ok, true);
  assert.equal(location(editor.getSnapshot(), id).lifecycle, "deleted");
  assert.equal(location(editor.getSnapshot(), id).contentSource, inventorySource);
});

test("fuente inválida o fallo de persistencia no altera cuerpo, historial ni eventos", () => {
  const storage = new RejectingStorage();
  const editor = model(storage);
  const before = editor.exportDocument();
  const beforeSaves = storage.saveCount;
  const events = [];
  editor.subscribe((event) => events.push(event));
  const invalid = editor.updateLocationContent("vector-workshop", "Fuente incompleta");
  assert.equal(invalid.ok, false);
  assert.ok(invalid.errors.some((error) => Number.isInteger(error.line)));
  assert.equal(editor.exportDocument(), before);
  assert.equal(storage.saveCount, beforeSaves);
  assert.equal(editor.getSnapshot().canUndo, false);
  const body = extractLocationContent(LOCATIONS.find(({ id }) => id === "vector-workshop"));
  body.objective = "No se debe guardar si el almacenamiento falla.";
  storage.rejectWrites = true;
  const rejected = editor.updateLocationContent("vector-workshop", serializeContentSource(body));
  assert.equal(rejected.reason, "storage-write-failed");
  assert.equal(editor.exportDocument(), before);
  assert.equal(editor.getSnapshot().canUndo, false);
  assert.equal(events.length, 0);
  assert.equal(editor.updateLocationContent("missing", "Fuente").reason, "unknown-location");
  assert.equal(editor.updateLocationContent("debug-terminal", "Fuente").reason, "location-not-editable");
});
