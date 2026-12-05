import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { APP_CONFIG } from "../src/config.js";
import { installedReleaseNotes } from "../scripts/stage-native-launcher.mjs";
import { createCourseEdition } from "../src/core/course-edition.js";
import { referenceTemplate } from "../src/core/course-references.js";
import { DEMO_COURSE_ID, demoEditorDraftKey, demoProfile, demoProgressKey, loadDemoCourse } from "../src/core/demo-course.js";
import { ProgressionModel } from "../src/core/progression.js";
import { ProgressStorage } from "../src/core/storage.js";
import { validateProjectData } from "../src/core/validator.js";
import { EditorModel } from "../src/editor/editor-model.js";

function memoryStorage() {
  const entries = new Map();
  return {
    getItem: (key) => entries.get(key) ?? null,
    setItem: (key, value) => entries.set(key, value),
    removeItem: (key) => entries.delete(key),
  };
}

test("el lanzador declara KaTeX local antes de cargar el módulo principal", async () => {
  const html = await readFile(new URL("../desktop/index.html", import.meta.url), "utf8");
  const map = /<script type="importmap">([\s\S]*?)<\/script>/.exec(html);
  assert.ok(map, "El lanzador necesita un mapa de importación para KaTeX.");
  assert.ok(map.index < html.indexOf('<script type="module" src="./main.js">'));
  assert.equal(JSON.parse(map[1]).imports.katex, "./orbit/vendor/katex/katex.mjs");
});

test("las notas empaquetadas corresponden a la versión instalada", async () => {
  const changelog = await readFile(new URL("../CHANGELOG.md", import.meta.url), "utf8");
  const installed = installedReleaseNotes(changelog, APP_CONFIG.version);
  assert.equal(installed.version, APP_CONFIG.version);
  assert.ok(installed.notes.flatMap(({ items }) => items).length > 0);
  const earlier = installedReleaseNotes(changelog, "1.3.0");
  assert.ok(earlier.notes[0].items.some((item) => item.includes("joystick fijo")));
  assert.ok(earlier.notes.some(({ title }) => title === "Verificación"));
  assert.throws(() => installedReleaseNotes(changelog, "99.8.7"), /99\.8\.7/);
});

test("Primer recorrido abre una edición propia con ocho zonas y 23 nodos académicos alcanzables", async () => {
  const source = JSON.parse(await readFile(new URL("../desktop/content/primer-recorrido.orbit.json", import.meta.url)));
  const edition = await createCourseEdition({ ...source, courseId: DEMO_COURSE_ID }, {
    courseId: DEMO_COURSE_ID, appliedAt: source.updatedAt,
  });
  const course = await loadDemoCourse({ fetchImpl: async (url) => {
    assert.equal(url.pathname.split("/").at(-1), "primer-recorrido.edition.json");
    return Response.json(edition);
  } });
  assert.equal(course.courseId, DEMO_COURSE_ID);
  assert.equal(course.acceptsUnversionedProgress, false);
  assert.equal(course.areas.length, 8);
  assert.equal(course.learningNetworkRootId, "new-node-0021");
  assert.equal(course.welcomeLocationId, "base-camp");
  assert.equal(course.editorDocument.learningNetwork.connections.length, 26);
  assert.equal(course.validation.simulation.unlockedAreas.size, 8);
  assert.equal(course.validation.simulation.completedLearningLocations.size, 23);
  assert.equal(demoProfile("teacher"), "teacher");
  assert.equal(demoProfile("debug"), "student");
});

test("el reinicio quita el avance de ambos perfiles de la demo y se puede reintentar", () => {
  const storage = memoryStorage();
  const student = new ProgressStorage(demoProgressKey("student"), storage);
  const teacher = new ProgressStorage(demoProgressKey("teacher"), storage);
  const formerBundledProgress = new ProgressStorage("orbit-progress:v4:student", storage);
  const onlineProgress = new ProgressStorage("orbit-progress:online:v4:another-course", storage);
  const demoEditor = new ProgressStorage("orbit-editor:v6:primer-recorrido", storage);
  const retained = { course: "other" };
  for (const entry of [formerBundledProgress, onlineProgress, demoEditor]) entry.save(retained);
  student.save({ completedLocations: ["vector-workshop"] });
  teacher.save({ completedLocations: [] });
  const reset = ProgressionModel.demoResetStorage(storage);
  const remove = storage.removeItem;
  storage.removeItem = (key) => {
    if (key === teacher.key) throw new Error("falló la eliminación");
    remove(key);
  };
  assert.throws(reset.reset);
  assert.equal(reset.inspect().pending, false);
  assert.ok(storage.getItem(student.key));
  assert.ok(storage.getItem(teacher.key));
  storage.removeItem = remove;
  reset.reset();
  reset.reset();
  assert.equal(storage.getItem(student.key), null);
  assert.equal(storage.getItem(teacher.key), null);
  assert.equal(reset.inspect().pending, false);
  for (const entry of [formerBundledProgress, onlineProgress, demoEditor]) assert.deepEqual(entry.load(), retained);
});

test("Primer recorrido conserva avance al añadir Formulario a la misma edición cartográfica", async () => {
  const source = JSON.parse(await readFile(new URL("../desktop/content/primer-recorrido.orbit.json", import.meta.url)));
  const { referenceEntries, ...before } = source;
  const options = { courseId: DEMO_COURSE_ID };
  const old = await createCourseEdition(before, options);
  const currentDocument = {
    ...before,
    referenceEntries: [{
      id: "reference-demo-acceleration", source: referenceTemplate("symbol"), kind: "symbol",
      unlockLocationId: before.learningNetwork.rootId, lifecycle: "active",
    }],
  };
  const current = await createCourseEdition(currentDocument, options);
  const course = await loadDemoCourse({ fetchImpl: async () => Response.json(current) });
  assert.equal(course.previousCompatibleRevision, old.revision);
  assert.notEqual(course.courseRevision, old.revision);
  const storage = memoryStorage();
  for (const profile of ["student", "teacher"]) {
    const advance = new ProgressStorage(demoProgressKey(profile), storage);
    const playerOptions = { ...options, storage: advance, profile, areas: course.areas, locations: course.locations };
    const previous = new ProgressionModel({ ...playerOptions, courseRevision: old.revision });
    previous.completeLocation(course.learningNetworkRootId);
    previous.setAmbienceVolume(0.25);
    const migrated = new ProgressionModel({ ...playerOptions, courseRevision: course.courseRevision,
      previousCompatibleRevision: course.previousCompatibleRevision });
    assert.equal(migrated.hasPriorProgress, true);
    assert.equal(migrated.isLocationCompleted(course.learningNetworkRootId), true);
    assert.equal(advance.load().courseRevision, current.revision);
    assert.equal(advance.load().settings.ambienceVolume, 0.25);
  }

  currentDocument.locations.find(({ id }) => id === currentDocument.learningNetwork.rootId).title += " · revisión";
  const changed = await createCourseEdition(currentDocument, options);
  const differentMap = await loadDemoCourse({ fetchImpl: async () => Response.json(changed) });
  assert.notEqual(differentMap.previousCompatibleRevision, old.revision);
});

test("ORBIT Offline aplica Inventario al volver del Editor y conserva el avance local", async () => {
  const source = JSON.parse(await readFile(new URL("./fixtures/demo-1.3.6.orbit.json", import.meta.url)));
  const edition = await createCourseEdition({ ...source, courseId: DEMO_COURSE_ID }, {
    courseId: DEMO_COURSE_ID, appliedAt: source.updatedAt,
  });
  const storage = memoryStorage();
  const options = { fetchImpl: async () => Response.json(edition), storage };
  const packaged = await loadDemoCourse(options);
  const editor = new EditorModel({
    baseDocument: packaged.editorDocument,
    storage: new ProgressStorage(demoEditorDraftKey(packaged.courseRevision), storage),
    courseId: DEMO_COURSE_ID,
  });
  assert.ok(editor.setWelcomeLocation("base-camp").ok);
  const nextDocument = JSON.parse(editor.exportDocument());
  assert.equal((await loadDemoCourse({ ...options, useLocalInventory: true })).welcomeLocationId, "base-camp");
  assert.equal((await loadDemoCourse(options)).welcomeLocationId, null);
  const gadgets = packaged.locations.find(({ kind }) => kind === "gadget");
  const ids = ["base-camp", gadgets.id, ...["transport", "debug"].map(
    (kind) => packaged.locations.find((node) => node.kind === kind).id,
  )];
  const profile = "teacher";
  const advance = new ProgressStorage(demoProgressKey(profile), storage);
  const progressionOptions = { profile, storage: advance, courseId: packaged.courseId,
    courseRevision: packaged.courseRevision, areas: packaged.areas };
  const newProfile = new ProgressionModel({ ...progressionOptions, locations: packaged.locations });
  assert.equal(newProfile.hasPriorProgress, false);
  const before = newProfile.getSnapshot().state;
  advance.save({ ...before, completedLocations: [gadgets.id] });

  for (const id of ids) assert.ok(editor.inventoryLocation(id).ok, id);
  assert.ok(editor.inventoryLocation("vector-workshop").ok);
  const playing = await loadDemoCourse({ ...options, useLocalInventory: true });
  assert.equal(playing.welcomeLocationId, null);
  assert.deepEqual([...playing.retainedLocationIds].sort(), ids.sort());
  assert.equal(playing.courseRevision, packaged.courseRevision);
  assert.ok(playing.locations.some(({ id }) => id === "vector-workshop"));
  assert.deepEqual(validateProjectData({ ...playing, allowContentSubset: true }).errors, []);
  const player = new ProgressionModel({
    ...progressionOptions, locations: playing.locations, retainedLocationIds: playing.retainedLocationIds,
  });
  assert.equal(player.hasPriorProgress, true);
  assert.equal(player.getSnapshot().visibleLocationIds.has(gadgets.id), false);
  player.setAmbienceVolume(0.25);
  assert.deepEqual(advance.load().completedLocations, [gadgets.id]);
  assert.equal((await loadDemoCourse(options)).locations.length, packaged.locations.length);

  nextDocument.locations.find(({ id }) => id === "base-camp").mapInvitation = "Una nueva bienvenida";
  const nextEdition = await createCourseEdition(nextDocument, { courseId: DEMO_COURSE_ID });
  const next = await loadDemoCourse({
    ...options, fetchImpl: async () => Response.json(nextEdition), useLocalInventory: true,
  });
  assert.equal(next.welcomeLocationId, "base-camp");
  assert.ok(next.locations.some(({ id }) => id === gadgets.id));
  assert.equal(new ProgressionModel({
    ...progressionOptions, locations: next.locations, courseRevision: next.courseRevision,
  }).hasPriorProgress, false);
  assert.ok(new ProgressStorage(demoEditorDraftKey(packaged.courseRevision), storage).load());

  const target = packaged.areas.find(({ initial }) => !initial);
  assert.ok(editor.restoreLocation(gadgets.id, { areaId: target.id, offset: { x: 0, y: 0 } }).ok);
  const reopened = await loadDemoCourse({ ...options, useLocalInventory: true });
  assert.equal(reopened.locations.find(({ id }) => id === gadgets.id).areaId, target.id);
  assert.ok(!reopened.retainedLocationIds.includes(gadgets.id));
});
