import { APP_CONFIG } from "../config.js";
import { loadCourseEdition } from "./course-edition.js";

export const DEMO_COURSE_ID = "primer-recorrido";
export const DEMO_COURSE_TITLE = "Primer recorrido";
export const DEMO_PROFILES = Object.freeze([APP_CONFIG.defaultProfile, APP_CONFIG.teacherProfile]);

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

export function loadDemoCourse(options = {}) {
  return loadCourseEdition({
    ...options,
    storage: null,
    courseId: DEMO_COURSE_ID,
    sourceUrl: new URL(`../../public/data/courses/${DEMO_COURSE_ID}.edition.json`, import.meta.url),
  });
}
