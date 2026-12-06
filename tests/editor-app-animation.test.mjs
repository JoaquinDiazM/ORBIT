import assert from "node:assert/strict";
import test from "node:test";

import { DEFAULT_AREA_APPEARANCE } from "../src/core/area-appearance.js";
import { EditorApp, hasReachedBeeDragThreshold } from "../src/editor/editor-app.js";
import { axialToPixel } from "../src/core/hex.js";
import { WORLD_CONFIG } from "../src/data/world.js";

function createHarness({
  reducedMotion = false,
  readOnly = false,
  sceneAreas = null,
  sceneLocations = null,
  tierLabels = [],
  motifAnimationStorage = null,
} = {}) {
  const callbacks = new Map();
  const canvasListeners = new Map();
  const areaMoves = [];
  const frames = [];
  const locationMoves = [];
  const connections = [];
  const createdLocations = [];
  const restoredLocations = [];
  const modelListeners = new Set();
  let nextFrame = 1;
  const originalWindow = globalThis.window;
  const originalRequest = globalThis.requestAnimationFrame;
  const originalCancel = globalThis.cancelAnimationFrame;
  const motionListeners = new Set();
  globalThis.window = {
    addEventListener() {},
    removeEventListener() {},
    matchMedia() {
      return {
        matches: reducedMotion,
        addEventListener(_type, listener) {
          motionListeners.add(listener);
        },
        removeEventListener(_type, listener) {
          motionListeners.delete(listener);
        },
      };
    },
  };
  globalThis.requestAnimationFrame = (callback) => {
    const id = nextFrame;
    nextFrame += 1;
    callbacks.set(id, callback);
    return id;
  };
  globalThis.cancelAnimationFrame = (id) => callbacks.delete(id);

  const areas = sceneAreas ?? [{
    id: "waves",
    q: 0,
    r: 0,
    tier: 1,
    order: 0,
    color: "#17364d",
    accent: "#9beaff",
    appearance: { ...DEFAULT_AREA_APPEARANCE },
  }];
  const locations = sceneLocations ?? [{
    id: "vector-workshop",
    areaId: "waves",
    offset: { x: 0, y: 0 },
    kind: "lesson",
  }];
  const snapshot = {
    readOnly,
    areas,
    locations,
    treeTwoTopology: [],
    tierLabels,
  };
  const model = {
    getSnapshot: () => structuredClone(snapshot),
    subscribe(listener) {
      modelListeners.add(listener);
      return () => modelListeners.delete(listener);
    },
    moveLocation(locationId, placement) {
      locationMoves.push([locationId, structuredClone(placement)]);
      return { ok: true, changed: true };
    },
    connectLocations(sourceId, targetId) {
      connections.push([sourceId, targetId]);
      return { ok: true, changed: true };
    },
    moveLayoutArea(areaId, position) {
      areaMoves.push([areaId, position]);
      return { ok: true, changed: true };
    },
    createLocation(candidate) {
      createdLocations.push(structuredClone(candidate));
      return { ok: true, changed: true, detail: { locationId: "new-node-0001" } };
    },
    restoreLocation(locationId, placement) {
      restoredLocations.push([locationId, structuredClone(placement)]);
      return { ok: true, changed: true, detail: { locationId } };
    },
  };
  const capturedPointers = new Set();
  const canvas = {
    addEventListener(type, listener) {
      canvasListeners.set(type, listener);
    },
    removeEventListener(type) {
      canvasListeners.delete(type);
    },
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 960, height: 640 }),
    focus() {},
    setPointerCapture(pointerId) {
      capturedPointers.add(pointerId);
    },
    hasPointerCapture(pointerId) {
      return capturedPointers.has(pointerId);
    },
    releasePointerCapture(pointerId) {
      capturedPointers.delete(pointerId);
    },
  };
  const renderer = {
    width: 960,
    height: 640,
    resize() {},
    render(scene) { frames.push(scene); },
  };
  const app = new EditorApp({ canvas, model, renderer, motifAnimationStorage });

  return {
    app,
    callbacks,
    canvasListeners,
    areaMoves,
    frames,
    locationMoves,
    connections,
    createdLocations,
    restoredLocations,
    setReducedMotion(matches) {
      for (const listener of motionListeners) listener({ matches });
    },
    setLocations(nextLocations) {
      snapshot.locations = structuredClone(nextLocations);
      for (const listener of modelListeners) listener();
    },
    restore() {
      app.destroy();
      globalThis.window = originalWindow;
      globalThis.requestAnimationFrame = originalRequest;
      globalThis.cancelAnimationFrame = originalCancel;
    },
  };
}

function createRingAreas() {
  return [
    { id: "a", q: 1, r: 0 },
    { id: "b", q: 1, r: -1 },
    { id: "c", q: 0, r: -1 },
    { id: "d", q: -1, r: 0 },
    { id: "e", q: -1, r: 1 },
    { id: "f", q: 0, r: 1 },
  ].map((area, order) => ({
    ...area,
    tier: 1,
    order,
    title: area.id,
    shortTitle: area.id,
    color: "#17364d",
    accent: "#9beaff",
    appearance: { ...DEFAULT_AREA_APPEARANCE },
  }));
}

function runOnlyFrame(callbacks, timestamp = 1000) {
  assert.equal(callbacks.size, 1);
  const [[id, callback]] = callbacks;
  callbacks.delete(id);
  callback(timestamp);
}

test("Bowerbird inicia fijo y el control activa y detiene los cuadros animados", () => {
  const harness = createHarness();
  try {
    assert.equal(harness.app.setActiveTool("bowerbird"), true);
    runOnlyFrame(harness.callbacks);
    assert.equal(harness.frames.at(-1).timeSeconds, 0);
    assert.equal(harness.callbacks.size, 0);

    harness.app.setMotifAnimationEnabled(true);
    runOnlyFrame(harness.callbacks, 2000);
    assert.equal(harness.frames.at(-1).timeSeconds, 2);
    assert.equal(harness.callbacks.size, 1);

    harness.app.setMotifAnimationEnabled(false);
    runOnlyFrame(harness.callbacks, 3000);
    assert.equal(harness.frames.at(-1).timeSeconds, 0);
    assert.equal(harness.callbacks.size, 0);
    harness.app.panCameraByScreen(10, 0);
    runOnlyFrame(harness.callbacks, 4000);
    assert.equal(harness.frames.at(-1).timeSeconds, 0);
    assert.equal(harness.callbacks.size, 0);
  } finally {
    harness.restore();
  }
});

test("movimiento reducido congela el motivo canonical en Editor", () => {
  const harness = createHarness({ reducedMotion: true });
  try {
    assert.equal(harness.app.setActiveTool("bowerbird"), true);
    harness.app.setMotifAnimationEnabled(true);
    runOnlyFrame(harness.callbacks);
    assert.equal(harness.frames.at(-1).timeSeconds, 0);
    assert.equal(harness.callbacks.size, 0);
    harness.setReducedMotion(false);
    runOnlyFrame(harness.callbacks, 2000);
    assert.equal(harness.frames.at(-1).timeSeconds, 2);
    assert.equal(harness.callbacks.size, 1);
  } finally {
    harness.restore();
  }
});

test("Bowerbird programa cuadros para engranajes solo cuando corresponde animarlos", () => {
  const sceneAreas = createRingAreas();
  for (const area of sceneAreas) area.appearance.motifId = "none";
  sceneAreas[0].appearance.motifId = "gears";
  for (const reducedMotion of [false, true]) {
    const harness = createHarness({ sceneAreas, sceneLocations: [], reducedMotion });
    try {
      assert.equal(harness.app.setActiveTool("bowerbird"), true);
      harness.app.setMotifAnimationEnabled(true);
      runOnlyFrame(harness.callbacks);
      assert.equal(harness.callbacks.size, reducedMotion ? 0 : 1);
    } finally {
      harness.restore();
    }
  }
});

test("la preferencia de animación se recuerda en otro Editor", () => {
  let value = null;
  const storage = { load: () => value, save: (enabled) => { value = enabled; } };
  const first = createHarness({ motifAnimationStorage: storage });
  try {
    assert.equal(first.app.getState().motifAnimationEnabled, false);
    first.app.setMotifAnimationEnabled(true);
    assert.equal(value, true);
  } finally { first.restore(); }

  const reopened = createHarness({ motifAnimationStorage: storage });
  try {
    assert.equal(reopened.app.getState().motifAnimationEnabled, true);
    reopened.app.setActiveTool("bowerbird");
    runOnlyFrame(reopened.callbacks);
    assert.equal(reopened.frames.at(-1).timeSeconds, 1);
    assert.equal(reopened.callbacks.size, 1);
  } finally { reopened.restore(); }
});

test("Bee distingue un clic de un movimiento mediante un umbral estable", () => {
  assert.equal(
    hasReachedBeeDragThreshold({ x: 10, y: 10 }, { x: 15, y: 14 }),
    false,
  );
  assert.equal(
    hasReachedBeeDragThreshold({ x: 10, y: 10 }, { x: 17, y: 10 }),
    true,
  );
  assert.equal(hasReachedBeeDragThreshold(null, { x: 17, y: 10 }), false);
});

test("el umbral evita que la vibración de un clic mueva nodos Spider", () => {
  const harness = createHarness();
  try {
    const screen = harness.app.camera.worldToScreen(0, 0);
    const down = { button: 0, pointerId: 23, clientX: screen.x, clientY: screen.y };
    harness.canvasListeners.get("pointerdown")(down);
    harness.canvasListeners.get("pointermove")({ ...down, clientX: screen.x + 6 });
    harness.canvasListeners.get("pointerup")({ ...down, clientX: screen.x + 6 });

    assert.equal(harness.app.getState().selectedLocationId, "vector-workshop");
    assert.equal(harness.app.getState().gesture, null);
    assert.deepEqual(harness.locationMoves, []);

    const drag = { ...down, pointerId: 24 };
    harness.canvasListeners.get("pointerdown")(drag);
    harness.canvasListeners.get("pointermove")({ ...drag, clientX: screen.x + 8 });
    harness.canvasListeners.get("pointerup")({ ...drag, clientX: screen.x + 8 });
    assert.equal(harness.locationMoves.length, 1);
  } finally {
    harness.restore();
  }
});

test("un clic real sobre una zona Bee selecciona sin moverla", () => {
  const harness = createHarness();
  try {
    harness.app.setActiveTool("bee");
    const screen = harness.app.camera.worldToScreen(0, 0);
    const event = {
      button: 0,
      pointerId: 17,
      clientX: screen.x,
      clientY: screen.y,
    };
    harness.canvasListeners.get("pointerdown")(event);
    assert.equal(harness.app.getState().gesture, "area");
    harness.canvasListeners.get("pointerup")(event);
    assert.equal(harness.app.getState().gesture, null);
    assert.equal(harness.app.getState().selectedAreaId, "waves");
    assert.deepEqual(harness.areaMoves, []);
  } finally {
    harness.restore();
  }
});

test("Spider conserva la selección editorial de un nodo sin zona y puede seleccionar otro en el mapa", () => {
  const harness = createHarness({
    sceneLocations: [
      { id: "vector-workshop", areaId: "removed", kind: "lesson", offset: { x: 0, y: 0 } },
      { id: "remaining", areaId: "waves", kind: "lesson", offset: { x: 0, y: 0 } },
    ],
  });
  try {
    assert.equal(harness.app.getState().selectedLocationId, "vector-workshop");
    const screen = harness.app.camera.worldToScreen(0, 0);
    const event = { button: 0, pointerId: 25, clientX: screen.x, clientY: screen.y };
    harness.canvasListeners.get("pointerdown")(event);
    harness.canvasListeners.get("pointerup")(event);
    assert.equal(harness.app.getState().selectedLocationId, "remaining");
    assert.ok(harness.app.selectLocation("vector-workshop"));
    assert.equal(harness.app.getState().selectedLocationId, "vector-workshop");
  } finally {
    harness.restore();
  }
});

test("Bee arrastra una zona a una celda libre y rechaza las celdas ocupadas", () => {
  const sceneAreas = [
    { id: "waves", q: 0, r: 0, initial: true },
    { id: "other", q: 1, r: 0 },
  ];
  const harness = createHarness({ sceneAreas });
  try {
    harness.app.setActiveTool("bee");
    const origin = harness.app.camera.worldToScreen(0, 0);
    const drag = (q, r, pointerId) => {
      const center = axialToPixel(q, r, WORLD_CONFIG.hexSize);
      const destination = harness.app.camera.worldToScreen(center.x, center.y);
      const down = { button: 0, pointerId, clientX: origin.x, clientY: origin.y };
      const release = { ...down, clientX: destination.x, clientY: destination.y };
      harness.canvasListeners.get("pointerdown")(down);
      harness.canvasListeners.get("pointermove")(release);
      harness.canvasListeners.get("pointerup")(release);
    };
    drag(1, 0, 31);
    assert.deepEqual(harness.areaMoves, []);
    drag(0, 1, 32);
    assert.deepEqual(harness.areaMoves, [["waves", { q: 0, r: 1 }]]);
  } finally { harness.restore(); }
});

test("Squid crea y reinserta mediante una posición elegida con el puntero", () => {
  const harness = createHarness();
  try {
    const screen = harness.app.camera.worldToScreen(0, 0);
    const click = { button: 0, pointerId: 42, clientX: screen.x, clientY: screen.y };
    assert.equal(harness.app.beginCreateLocation("mission"), true);
    harness.canvasListeners.get("pointerdown")(click);
    assert.equal(harness.createdLocations.length, 1);
    assert.equal(harness.createdLocations[0].kind, "mission");
    assert.equal(harness.createdLocations[0].areaId, "waves");
    assert.equal(harness.app.getState().selectedLocationId, "new-node-0001");
    assert.equal(harness.app.getState().pendingPlacement, null);

    assert.equal(harness.app.beginRestoreLocation("stored-node"), true);
    harness.canvasListeners.get("pointerdown")({ ...click, pointerId: 43 });
    assert.equal(harness.restoredLocations.length, 1);
    assert.equal(harness.restoredLocations[0][0], "stored-node");
    assert.equal(harness.restoredLocations[0][1].areaId, "waves");
    assert.equal(harness.app.getState().selectedLocationId, "stored-node");

    assert.equal(harness.app.beginCreateLocation("lesson"), true);
    assert.equal(harness.app.cancelGesture(), true);
    assert.equal(harness.app.getState().pendingPlacement, null);
  } finally {
    harness.restore();
  }
});

test("Estudiante consulta Spider y Bee por DOM/canvas sin activar mutaciones", () => {
  const sceneLocations = [
    { id: "vector-workshop", areaId: "waves", offset: { x: -60, y: 0 }, kind: "lesson" },
    { id: "second-node", areaId: "waves", offset: { x: 60, y: 0 }, kind: "mission" },
  ];
  const spider = createHarness({ readOnly: true, sceneLocations });
  try {
    assert.equal(spider.app.setActiveTool("spider"), true);
    assert.equal(spider.app.setSpiderMode("connect"), true);
    const nodeScreen = spider.app.camera.worldToScreen(60, 0);
    const pointer = { button: 0, pointerId: 71, clientX: nodeScreen.x, clientY: nodeScreen.y };
    spider.canvasListeners.get("pointerdown")(pointer);
    assert.equal(spider.app.getState().selectedLocationId, "second-node");
    assert.equal(spider.app.getState().gesture, "pan");
    spider.canvasListeners.get("pointermove")({ ...pointer, clientX: nodeScreen.x + 20 });
    spider.canvasListeners.get("pointerup")({ ...pointer, clientX: nodeScreen.x + 20 });
    assert.deepEqual(spider.locationMoves, []);
    assert.deepEqual(spider.connections, []);
  } finally {
    spider.restore();
  }

  const areas = createRingAreas();
  const tierLabels = [{ tier: 1, text: "FUNDAMENTOS", offset: { x: 0, y: 0 } }];
  const bee = createHarness({ readOnly: true, sceneAreas: areas, tierLabels });
  try {
    assert.equal(bee.app.setActiveTool("bee"), true);
    const center = axialToPixel(1, 0, WORLD_CONFIG.hexSize);
    const screen = bee.app.camera.worldToScreen(center.x, center.y);
    const pointer = { button: 0, pointerId: 72, clientX: screen.x, clientY: screen.y };
    bee.canvasListeners.get("pointerdown")(pointer);
    assert.equal(bee.app.getState().selectedAreaId, "a");
    assert.equal(bee.app.getState().gesture, "pan");
    bee.canvasListeners.get("pointerup")(pointer);
    assert.deepEqual(bee.areaMoves, []);
  } finally {
    bee.restore();
  }
});

test("Bee abre un mapa histórico sin dibujar anillos ni rótulos", () => {
  const harness = createHarness({
    sceneAreas: createRingAreas(),
    tierLabels: [{ tier: 1, text: "FUNDAMENTOS", offset: { x: 640, y: -640 } }],
  });
  try {
    harness.app.setActiveTool("bee");
    runOnlyFrame(harness.callbacks);
    assert.equal(harness.frames.at(-1).showRings, false);
    assert.deepEqual(harness.frames.at(-1).tierLabels, []);
  } finally { harness.restore(); }
});

test("Inventario y borrado reconcilian la selección con un nodo activo real", () => {
  const locations = [
    { id: "vector-workshop", areaId: "waves", offset: { x: 0, y: 0 }, kind: "lesson" },
    { id: "remaining-node", areaId: "waves", offset: { x: 40, y: 0 }, kind: "mission" },
  ];
  const harness = createHarness({ sceneLocations: locations });
  try {
    assert.equal(harness.app.getState().selectedLocationId, "vector-workshop");

    harness.setLocations([locations[1]]);
    assert.equal(harness.app.getState().selectedLocationId, "remaining-node");

    harness.setLocations([]);
    assert.equal(harness.app.getState().selectedLocationId, null);
  } finally {
    harness.restore();
  }
});
