import { APP_CONFIG } from "../config.js";
import { digestRawEditorDocument, loadCourseEdition } from "./course-edition.js";
import { ProgressStorage } from "./storage.js";
import { EDITOR_DOCUMENT_SCHEMA_VERSION, materializeEditorDraft } from "../editor/editor-document.js";

export const DEMO_COURSE_ID = "primer-recorrido";
export const DEMO_COURSE_TITLE = "Primer recorrido";
export const DEMO_PROFILES = Object.freeze([APP_CONFIG.defaultProfile, APP_CONFIG.teacherProfile]);

export function demoEditorDraftKey(revision) {
  return `orbit-editor:v${EDITOR_DOCUMENT_SCHEMA_VERSION}:${DEMO_COURSE_ID}:${revision}`;
}

export function isDemoCourse(documentRef = globalThis.document) {
  return Boolean(documentRef?.querySelector('meta[name="orbit-bundled"][content="demo"]'));
}

export function demoProfile(requestedProfile) {
  return DEMO_PROFILES.includes(requestedProfile) ? requestedProfile : APP_CONFIG.defaultProfile;
}

export function demoProgressKey(profile) {
  if (!DEMO_PROFILES.includes(profile)) throw new RangeError("Perfil de demostración desconocido.");
  return `orbit-demo-progress:${DEMO_COURSE_ID}:v${APP_CONFIG.progressSchemaVersion}:${profile}`;
}

export async function loadDemoCourse({ useLocalInventory = false, storage, ...options } = {}) {
  const course = await loadCourseEdition({
    ...options,
    storage: null,
    courseId: DEMO_COURSE_ID,
    sourceUrl: new URL(`../../public/data/courses/${DEMO_COURSE_ID}.edition.json`, import.meta.url),
  });
  if (course.editorDocument.referenceEntries !== undefined) {
    // Accept the pre-Formulario edition only if the rest of the document matches.
    const { referenceEntries, ...previous } = course.editorDocument;
    course.previousCompatibleRevision = `sha256:${await digestRawEditorDocument(previous)}`;
  }
  if (!useLocalInventory) return course;
  const draft = new ProgressStorage(demoEditorDraftKey(course.courseRevision), storage).load();
  if (!draft) return course;

  let local;
  try {
    local = materializeEditorDraft(draft, {
      courseId: course.courseId,
      baseDocument: course.editorDocument,
    });
  } catch {
    return course;
  }
  const areaIds = new Set(course.areas.map(({ id }) => id));
  const records = new Map(local.document.locations.map((location) => [location.id, location]));
  const retainedLocationIds = [];
  const locations = [];
  for (const location of course.locations) {
    const record = records.get(location.id);
    const managed = location.id === "base-camp" || ["transport", "gadget", "debug"].includes(location.kind);
    if (managed && record?.lifecycle === "inventory") {
      retainedLocationIds.push(location.id);
    } else if (managed && record?.lifecycle === "active" && areaIds.has(record.areaId)) {
      locations.push({ ...location, areaId: record.areaId, offset: record.offset });
    } else {
      locations.push(location);
    }
  }
  const initialAreaId = course.areas.find(({ initial }) => initial)?.id;
  const selected = records.get(local.document.welcomeLocationId);
  const welcomeLocationId = selected?.lifecycle === "active" && selected.areaId === initialAreaId
    && local.areas.some((area) => area.initial && area.id === initialAreaId)
    && locations.some((location) => location.id === selected.id
      && location.kind === "npc" && location.areaId === initialAreaId)
    ? selected.id : null;
  return { ...course, locations, retainedLocationIds, welcomeLocationId };
}
