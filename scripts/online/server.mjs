import http from "node:http";
import https from "node:https";
import { randomUUID, createHash, timingSafeEqual } from "node:crypto";
import { readFile, realpath, stat } from "node:fs/promises";
import { resolve, relative, isAbsolute, extname } from "node:path";
import { createCourseEdition, materializeCourseEdition } from "../../src/core/course-edition.js";
import { findIncompatibleLocationIds, reconcileCompletedLocations, sanitizeCompletedLocations }
  from "../../src/core/course-progress-compatibility.js";
import { normalizeMapInvitation } from "../../src/core/map-invitations.js";
import { isLearningLocation, learningPrerequisiteIds } from "../../src/core/knowledge-graph.js";
import { createWorldIndex, deriveUnlockedAreaIds } from "../../src/core/world-graph.js";
import { ServerStore } from "./store.mjs";
import { assertClientVersion } from "./client-policy.mjs";
import { apiError, normalizeAlias, hashPassword, verifyPassword,
  newToken, tokenDigest, AttemptLimiter } from "./auth.mjs";

const PREFIX = "/api/orbit";
const SESSION_MS = 8 * 60 * 60_000;
const MAX_BODY = 1024 * 1024;
const TYPES = new Map(Object.entries({ ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json",
  ".webmanifest": "application/manifest+json", ".svg": "image/svg+xml", ".png": "image/png",
  ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".ogg": "audio/ogg",
  ".woff": "font/woff", ".woff2": "font/woff2", ".ttf": "font/ttf", ".txt": "text/plain; charset=utf-8" }));

function exactFields(body, allowed) {
  if (!body || typeof body !== "object" || Array.isArray(body)
    || Object.keys(body).some((key) => !allowed.includes(key))) {
    throw apiError(400, "invalid-input", "La solicitud contiene campos no admitidos.");
  }
}
function title(value) {
  if (typeof value !== "string" || !value.trim() || value.length > 160) {
    throw apiError(400, "invalid-input", "El título debe tener entre 1 y 160 caracteres.");
  }
  return value.trim();
}
function sameText(a, b) {
  if (typeof a !== "string" || typeof b !== "string") return false;
  const first = Buffer.from(a); const second = Buffer.from(b);
  return first.length === second.length && timingSafeEqual(first, second);
}
function within(root, path) { const rel = relative(root, path); return rel === "" || (!rel.startsWith("..") && !isAbsolute(rel)); }
function studentEnrollment(state, userId, courseId) {
  return state.progress.find((entry) => entry.userId === userId && entry.courseId === courseId);
}
function courseRole(state, user, course) {
  if (user.role === "admin") return "admin";
  if (course.teacherIds.includes(user.id)) return "teacher";
  return studentEnrollment(state, user.id, course.id) ? "student" : null;
}
function viewUser(user, state) {
  return { id: user.id, alias: user.alias, role: user.role, disabled: user.disabled,
    courseIds: state.courses.filter((course) => courseRole(state, user, course)).map(({ id }) => id) };
}
function viewCourse(course, user, state) {
  const role = courseRole(state, user, course);
  return { id: course.id, title: course.title, revision: course.edition.revision, maintenance: course.maintenance, role,
    ...(role === "admin" ? { teacherIds: [...course.teacherIds],
      studentIds: state.progress.filter((entry) => entry.courseId === course.id).map(({ userId }) => userId) } : {}) };
}
function progressOf(state, user, course) {
  const progress = studentEnrollment(state, user.id, course.id);
  return { serverId: state.serverId, userId: user.id, courseId: course.id, generation: `${state.epoch}:${progress.generation}`,
    revision: course.edition.revision, completedLocations: [...progress.completedLocations] };
}
function authorizeCourse(state, user, id, { teacher = false, student = false } = {}) {
  const course = state.courses.find((entry) => entry.id === id);
  const role = course && courseRole(state, user, course);
  if (!role || role === "admin" || (teacher && role !== "teacher") || (student && role !== "student")) {
    throw apiError(403, "access-denied", "No tienes acceso a ese curso o a esa operación.");
  }
  if (role === "student" && course.maintenance) {
    throw apiError(423, "course-maintenance", "El curso está en mantenimiento. Tu avance local se conserva.");
  }
  return course;
}
function requireAdmin(user) {
  if (user.role !== "admin") throw apiError(403, "access-denied", "La operación requiere administración del servidor.");
}
function ensureAliasAvailable(state, alias) {
  if (state.users.some((user) => user.alias === alias)) throw apiError(409, "alias-unavailable", "Ese alias ya está en uso.");
}
function teacherIds(state, ids) {
  if (!Array.isArray(ids) || !ids.length || ids.length > 50 || new Set(ids).size !== ids.length
    || ids.some((id) => !state.users.some((user) => user.id === id && user.role === "account"))) {
    throw apiError(400, "invalid-input", "Selecciona al menos un docente válido, sin duplicados.");
  }
  return [...ids];
}
function assertCompleted(completed, materialized, preserved = []) {
  if (!Array.isArray(completed) || completed.length > 10000
    || completed.some((id) => typeof id !== "string" || id.length > 160)
    || new Set(completed).size !== completed.length) throw apiError(400, "invalid-input", "Finalizaciones inválidas.");
  const sanitized = sanitizeCompletedLocations(completed, materialized.locations);
  if (sanitized.length !== completed.length) throw apiError(400, "invalid-progress", "El avance incluye lugares desconocidos o no progresivos.");
  const ids = new Set(completed);
  const established = new Set(preserved);
  const unlocked = deriveUnlockedAreaIds({ areas: materialized.areas, locations: materialized.locations,
    worldIndex: createWorldIndex(materialized.areas), completedLocations: ids });
  for (const location of materialized.locations) {
    if (ids.has(location.id) && ((!established.has(location.id) && !unlocked.has(location.areaId))
      || (isLearningLocation(location) && !learningPrerequisiteIds(location).every((id) => ids.has(id))))) {
      throw apiError(400, "invalid-progress", "El avance no respeta los prerrequisitos o la apertura de zonas.");
    }
  }
  return sanitized;
}

async function publicationPlan(state, course, body) {
  if (body.baseRevision !== course.edition.revision) throw apiError(409, "revision-conflict", "La edición cambió. Recarga y vuelve a validar.");
  const previous = await materializeCourseEdition(course.edition);
  let edition;
  try {
    edition = await createCourseEdition(body.document, { previousRevision: course.edition.revision,
      courseId: previous.editorDocument.courseId, baseDocument: previous.editorDocument,
      trustedNextLocationSequence: previous.editorDocument.nextLocationSequence });
  } catch (error) {
    throw apiError(400, "invalid-document", "El documento no supera la validación del curso.", { issues: error.issues ?? [] });
  }
  const next = await materializeCourseEdition(edition);
  const invalidated = findIncompatibleLocationIds(previous.locations, next.locations);
  const invalidSet = new Set(invalidated);
  const affectedStudentCount = state.progress.filter((progress) => progress.courseId === course.id
    && progress.completedLocations.some((id) => invalidSet.has(id))).length;
  const requiresDecision = invalidated.length > 0;
  const plan = { baseRevision: course.edition.revision, revision: edition.revision,
    incompatibleLocationIds: invalidated, affectedStudentCount, requiresDecision,
    summary: requiresDecision
      ? `${invalidated.length} actividades incompatibles; ${affectedStudentCount} estudiantes tienen finalizaciones afectadas. Se conservará el resto del avance.`
      : "La edición conserva las finalizaciones existentes." };
  const planDigest = createHash("sha256").update(JSON.stringify({ courseId: course.id, ...plan })).digest("hex");
  return { plan: { ...plan, planDigest }, edition, next };
}

function applyPublication(draft, found, { plan, edition, next }) {
  if (edition.revision !== found.edition.revision) {
    if (found.compatibility.length >= 1000 || found.compatibility.some((step) => step.fromRevision === edition.revision)) {
      throw apiError(409, "revision-reuse", "Esta revisión ya pertenece al historial. Prepara una edición distinta.");
    }
    found.compatibility.push({ fromRevision: found.edition.revision, toRevision: edition.revision,
      invalidatedLocationIds: plan.incompatibleLocationIds });
    for (const saved of draft.progress.filter((entry) => entry.courseId === found.id)) {
      saved.completedLocations = reconcileCompletedLocations({ completedLocations: saved.completedLocations,
        fromRevision: saved.revision, toRevision: edition.revision,
        compatibility: found.compatibility, locations: next.locations });
      saved.revision = edition.revision;
    }
    found.edition = edition;
  }
}

function requireAdminCourse(state, user, courseId) {
  requireAdmin(user);
  const course = state.courses.find(({ id }) => id === courseId);
  if (!course) throw apiError(404, "unknown-course", "El curso ya no está disponible.");
  return course;
}

function requireEnrollmentCourse(state, user, courseId) {
  return user.role === "admin" ? requireAdminCourse(state, user, courseId)
    : authorizeCourse(state, user, courseId, { teacher: true });
}

async function readBody(request) {
  if (request.headers["content-type"]?.split(";")[0].trim().toLowerCase() !== "application/json") {
    throw apiError(415, "json-required", "La solicitud requiere JSON.");
  }
  if (Number(request.headers["content-length"]) > MAX_BODY) throw apiError(413, "body-too-large", "La solicitud supera 1 MiB.");
  let length = 0; const chunks = [];
  for await (const chunk of request) {
    length += chunk.length;
    if (length > MAX_BODY) throw apiError(413, "body-too-large", "La solicitud supera 1 MiB.");
    chunks.push(chunk);
  }
  try { return JSON.parse(Buffer.concat(chunks).toString("utf8")); }
  catch { throw apiError(400, "invalid-json", "El cuerpo no contiene JSON válido."); }
}

export async function createOrbitServer({
  dataDirectory, distDirectory, host = "127.0.0.1", port = 0, publicOrigin = null,
  tls = null, templateEdition = null, clock = Date.now, sessionMs = SESSION_MS,
  allowCompatibleClients = true,
} = {}) {
  const dist = await realpath(resolve(distDirectory));
  const store = await ServerStore.open(dataDirectory);
  let server;
  try {
    if (within(dist, store.lock.root) || within(store.lock.root, dist)) {
      throw apiError(400, "unsafe-data-directory", "El directorio privado y dist deben estar separados.");
    }
    const template = await materializeCourseEdition(templateEdition ?? JSON.parse(await readFile(
      resolve(dist, "public/data/courses/electromagnetism-applied.edition.json"), "utf8")));
    const sessions = new Map();
    const limiter = new AttemptLimiter({ clock });
    const ipLimiter = new AttemptLimiter({ limit: 50, clock });
    const dummy = await hashPassword(newToken());
    let origin;
    let cookieName;
    if (publicOrigin) {
      const parsed = new URL(publicOrigin);
      if (parsed.origin !== publicOrigin || !["http:", "https:"].includes(parsed.protocol)
        || parsed.username || parsed.password || (parsed.protocol === "https:") !== Boolean(tls)) {
        throw apiError(400, "invalid-origin", "El origen público exacto debe coincidir con HTTP/TLS.");
      }
      origin = parsed.origin;
    }
    if (!tls && (!(["127.0.0.1", "::1"].includes(host))
      || (origin && !["127.0.0.1", "[::1]"].includes(new URL(origin).hostname)))) {
      throw apiError(400, "https-required", "HTTP solo está permitido en loopback. Configura TLS para red o Internet.");
    }
    if (!origin && (tls || !["127.0.0.1", "::1"].includes(host))) throw apiError(400, "invalid-origin", "La red requiere un origen público explícito.");
    const security = (response) => {
      response.setHeader("Cache-Control", "no-store");
      response.setHeader("X-Content-Type-Options", "nosniff");
      response.setHeader("Referrer-Policy", "no-referrer");
      response.setHeader("X-Frame-Options", "DENY");
      response.setHeader("Content-Security-Policy", "frame-ancestors 'none'; base-uri 'self'; object-src 'none'");
      if (tls) response.setHeader("Strict-Transport-Security", "max-age=31536000");
    };
    const json = (response, status, value) => {
      response.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
      response.end(JSON.stringify(value));
    };
    const cookie = (token, expire = false) => `${cookieName}=${token}; Path=/api/orbit/; HttpOnly; SameSite=Strict; Max-Age=${expire ? 0 : Math.floor(sessionMs / 1000)}${tls ? "; Secure" : ""}`;
    const pruneSessions = () => {
      for (const [key, session] of sessions) if (session.expires <= clock()) sessions.delete(key);
    };
    const authenticate = (request, state) => {
      pruneSessions();
      const cookies = String(request.headers.cookie ?? "").split(";").map((entry) => entry.trim());
      const matches = cookies.filter((entry) => entry.startsWith(`${cookieName}=`));
      const token = matches.length === 1 ? matches[0].slice(cookieName.length + 1) : "";
      const key = tokenDigest(token); const session = sessions.get(key);
      const user = session && state.users.find((entry) => entry.id === session.userId && !entry.disabled
        && entry.sessionVersion === session.version && state.epoch === session.epoch);
      if (!user) throw apiError(401, "authentication-required", "Ingresa con tu cuenta para continuar.");
      return { user, session, key };
    };
    const sessionView = (state, user, session) => {
      const view = viewUser(user, state);
      return { serverId: state.serverId, user: view, csrfToken: session.csrf,
        courses: state.courses.filter((course) => view.courseIds.includes(course.id))
          .map((course) => viewCourse(course, user, state)) };
    };
    const revokeUser = (id) => { for (const [key, session] of sessions) if (session.userId === id) sessions.delete(key); };

    const handleApi = async (request, response, path) => {
      const method = request.method;
      const mutation = !["GET", "HEAD"].includes(method);
      if (mutation && request.headers.origin !== origin) throw apiError(403, "origin-rejected", "Origen de solicitud no permitido.");
      if (method === "OPTIONS" || method === "HEAD") throw apiError(405, "method-not-allowed", "Método no admitido.");
      assertClientVersion(request.headers, allowCompatibleClients);
      const state = store.snapshot();
      if (path === "/login" && method === "POST") {
        ipLimiter.take(request.socket.remoteAddress ?? "unknown");
        const body = await readBody(request); exactFields(body, ["alias", "password"]);
        const alias = normalizeAlias(body.alias);
        limiter.take(alias);
        if (typeof body.password !== "string" || body.password.length > 256) throw apiError(401, "invalid-credentials", "Alias o contraseña incorrectos.");
        const user = state.users.find((entry) => entry.alias === alias);
        const valid = await verifyPassword(body.password, user?.password ?? dummy);
        const current = store.snapshot();
        if (!user || !valid || !current.users.some((entry) => entry.id === user.id && !entry.disabled && entry.sessionVersion === user.sessionVersion)
          || current.epoch !== state.epoch) throw apiError(401, "invalid-credentials", "Alias o contraseña incorrectos.");
        pruneSessions();
        if (sessions.size >= 2000) throw apiError(503, "session-capacity", "No se pueden abrir más sesiones en este momento.");
        const token = newToken(); const session = { userId: user.id, version: user.sessionVersion,
          epoch: state.epoch, csrf: newToken(), expires: clock() + sessionMs };
        sessions.set(tokenDigest(token), session);
        response.setHeader("Set-Cookie", cookie(token));
        return json(response, 200, sessionView(current, user, session));
      }
      const auth = authenticate(request, state);
      if (mutation && !sameText(request.headers["x-orbit-csrf"], auth.session.csrf)) {
        throw apiError(403, "csrf-rejected", "La sesión de la solicitud no coincide. Vuelve a ingresar.");
      }
      const body = mutation ? await readBody(request) : null;
      if (path === "/session" && method === "GET") return json(response, 200, sessionView(state, auth.user, auth.session));
      if (path === "/logout" && method === "POST") {
        exactFields(body, []); sessions.delete(auth.key); response.setHeader("Set-Cookie", cookie("", true));
        return json(response, 200, { ok: true });
      }
      if (path === "/admin/overview" && method === "GET") {
        requireAdmin(auth.user);
        return json(response, 200, { users: state.users.map((user) => viewUser(user, state)),
          courses: state.courses.map((course) => viewCourse(course, auth.user, state)) });
      }
      // Every mutation checks the live identity/authorization again inside the serialized transaction.
      const mutate = (operation, options) => store.transact(async (draft) => {
        const current = authenticate(request, draft);
        return operation(draft, current.user);
      }, options);
      if (path === "/admin/accounts" && method === "POST") {
        requireAdmin(auth.user); exactFields(body, ["alias", "password"]);
        const alias = normalizeAlias(body.alias); const password = await hashPassword(body.password);
        const user = await mutate((draft, actor) => {
          requireAdmin(actor); ensureAliasAvailable(draft, alias);
          const created = { id: randomUUID(), alias, password, role: "account", disabled: false, sessionVersion: 1 };
          draft.users.push(created); return viewUser(created, draft);
        });
        return json(response, 201, { user });
      }
      const accountPassword = /^\/admin\/accounts\/([a-f0-9-]+)\/password$/.exec(path);
      if (accountPassword && method === "POST") {
        requireAdmin(auth.user); exactFields(body, ["password"]); const password = await hashPassword(body.password);
        await mutate((draft, actor) => {
          requireAdmin(actor); const user = draft.users.find((entry) => entry.id === accountPassword[1] && entry.role === "account");
          if (!user) throw apiError(404, "not-found", "No existe esa cuenta.");
          user.password = password; user.sessionVersion += 1;
        });
        revokeUser(accountPassword[1]); return json(response, 200, { ok: true });
      }
      const accountStatus = /^\/admin\/accounts\/([a-f0-9-]+)\/status$/.exec(path);
      if (accountStatus && method === "PUT") {
        requireAdmin(auth.user); exactFields(body, ["disabled"]);
        if (typeof body.disabled !== "boolean") throw apiError(400, "invalid-input", "Indica el estado de la cuenta.");
        await mutate((draft, actor) => {
          requireAdmin(actor);
          const user = draft.users.find((entry) => entry.id === accountStatus[1] && entry.role === "account");
          if (!user) throw apiError(404, "not-found", "No existe esa cuenta.");
          user.disabled = body.disabled;
          user.sessionVersion += 1;
        });
        revokeUser(accountStatus[1]); return json(response, 200, { ok: true });
      }
      if (path === "/admin/courses" && method === "POST") {
        requireAdmin(auth.user); exactFields(body, ["title", "teacherIds", "document"]);
        const courseTitle = title(body.title);
        let edition = structuredClone(template.edition);
        if (body.document !== undefined) {
          try { edition = await createCourseEdition(body.document, { courseId: template.editorDocument.courseId,
            baseDocument: template.editorDocument, trustedNextLocationSequence: template.editorDocument.nextLocationSequence }); }
          catch (error) { throw apiError(400, "invalid-document", "El curso importado no es válido.", { issues: error.issues ?? [] }); }
        }
        const course = await mutate((draft, actor) => {
          requireAdmin(actor);
          const created = { id: randomUUID(), title: courseTitle, teacherIds: teacherIds(draft, body.teacherIds),
            maintenance: true, edition, compatibility: [] };
          draft.courses.push(created); return viewCourse(created, actor, draft);
        });
        return json(response, 201, { course });
      }
      const mapInvitations = /^\/admin\/courses\/([a-f0-9-]+)\/map-invitations$/.exec(path);
      if (mapInvitations && method === "GET") {
        const course = requireAdminCourse(state, auth.user, mapInvitations[1]);
        const { locations } = await materializeCourseEdition(course.edition);
        return json(response, 200, {
          revision: course.edition.revision,
          maintenance: course.maintenance,
          locations: locations.map(({ id, shortTitle, mapInvitation }) => ({
            id, shortTitle, mapInvitation: mapInvitation ?? "",
          })),
        });
      }
      if (mapInvitations && method === "PUT") {
        requireAdmin(auth.user);
        exactFields(body, ["baseRevision", "locationId", "mapInvitation"]);
        const mapInvitation = normalizeMapInvitation(body.mapInvitation);
        if (mapInvitation === null) throw apiError(400, "invalid-map-invitation", "Escribe una frase breve en una sola línea.");
        const result = await mutate(async (draft, actor) => {
          const course = requireAdminCourse(draft, actor, mapInvitations[1]);
          if (!course.maintenance) throw apiError(409, "maintenance-required", "Activa mantenimiento desde la cuenta docente.");
          if (body.baseRevision !== course.edition.revision) {
            throw apiError(409, "revision-conflict", "La edición cambió. Vuelve a cargar las frases.");
          }
          const { editorDocument } = await materializeCourseEdition(course.edition);
          const location = editorDocument.locations.find(({ id, lifecycle }) => id === body.locationId && lifecycle === "active");
          if (!location) throw apiError(404, "unknown-location", "El nodo no está activo en este curso.");
          if (mapInvitation === (location.mapInvitation ?? "")) return { revision: course.edition.revision };
          if (mapInvitation) location.mapInvitation = mapInvitation;
          else delete location.mapInvitation;
          const publication = await publicationPlan(draft, course, { baseRevision: body.baseRevision, document: editorDocument });
          if (publication.plan.requiresDecision) {
            throw apiError(409, "map-invitation-incompatible", "La frase debe conservar las finalizaciones del curso.");
          }
          applyPublication(draft, course, publication);
          return { revision: course.edition.revision };
        });
        return json(response, 200, result);
      }

      const assignments = /^\/admin\/courses\/([a-f0-9-]+)\/teachers$/.exec(path);
      if (assignments && method === "PUT") {
        requireAdmin(auth.user); exactFields(body, ["teacherIds"]);
        const course = await mutate((draft, actor) => {
          requireAdmin(actor); const found = draft.courses.find((entry) => entry.id === assignments[1]);
          if (!found) throw apiError(404, "not-found", "No existe ese curso.");
          const assigned = teacherIds(draft, body.teacherIds);
          if (assigned.some((id) => studentEnrollment(draft, id, found.id))) {
            throw apiError(409, "course-role-conflict", "Una cuenta matriculada como estudiante no puede ser docente de ese curso.");
          }
          found.teacherIds = assigned;
          return viewCourse(found, actor, draft);
        });
        return json(response, 200, { course });
      }
      const offlineEdition = /^\/admin\/courses\/([a-f0-9-]+)\/offline-edition$/.exec(path);
      if (offlineEdition && method === "GET") {
        requireAdmin(auth.user);
        const course = state.courses.find(({ id }) => id === offlineEdition[1]);
        if (!course) throw apiError(404, "not-found", "No existe ese curso.");
        return json(response, 200, { serverId: state.serverId, userId: auth.user.id,
          course: viewCourse(course, auth.user, state), edition: course.edition, compatibility: course.compatibility });
      }
      const match = /^\/courses\/([a-f0-9-]+)\/(edition|entry|progress|students|maintenance|validate|publish)(?:\/([a-f0-9-]+))?$/.exec(path);
      if (!match) throw apiError(404, "not-found", "No existe esa operación.");
      const [, courseId, action, targetId] = match;
      const course = action === "students" ? requireEnrollmentCourse(state, auth.user, courseId)
        : authorizeCourse(state, auth.user, courseId);
      if (action === "edition" && method === "GET" && !targetId) {
        return json(response, 200, { serverId: state.serverId, userId: auth.user.id,
          course: viewCourse(course, auth.user, state), edition: course.edition, compatibility: course.compatibility });
      }
      if (action === "entry" && method === "POST" && !targetId) {
        exactFields(body, ["revision", "hasPriorProgress"]);
        if (typeof body.hasPriorProgress !== "boolean") {
          throw apiError(400, "invalid-input", "La entrada requiere informar si ya hay avance local.");
        }
        const checkRevision = (current) => {
          if (body.revision !== current.edition.revision) {
            throw apiError(409, "revision-conflict", "La edición cambió. Recarga el curso para entrar.");
          }
        };
        checkRevision(course);
        const welcomeLocationId = auth.user.enteredCourseIds?.includes(courseId) ? null : await mutate((draft, user) => {
          const current = authorizeCourse(draft, user, courseId);
          checkRevision(current);
          if (user.enteredCourseIds?.includes(courseId)) return null;
          const completed = studentEnrollment(draft, user.id, courseId)?.completedLocations.length ?? 0;
          user.enteredCourseIds = [...(user.enteredCourseIds ?? []), courseId];
          return body.hasPriorProgress || completed > 0 ? null : current.edition.document.welcomeLocationId ?? null;
        });
        return json(response, 200, { serverId: state.serverId, userId: auth.user.id,
          courseId, revision: body.revision, welcomeLocationId });
      }
      if (action === "progress" && !targetId) {
        authorizeCourse(state, auth.user, courseId, { student: true });
        if (method === "GET") return json(response, 200, progressOf(state, auth.user, course));
        if (method === "PUT") {
          exactFields(body, ["generation", "revision", "completedLocations"]);
          const progress = await mutate(async (draft, user) => {
            const currentCourse = authorizeCourse(draft, user, courseId, { student: true });
            const current = progressOf(draft, user, currentCourse);
            if (body.generation !== current.generation) throw apiError(409, "progress-generation-mismatch", "La cuenta o su restauración cambió. No se incorporó el avance anterior.", { progress: current });
            if (typeof body.revision !== "string" || !Array.isArray(body.completedLocations)
              || body.completedLocations.length > 10000 || new Set(body.completedLocations).size !== body.completedLocations.length
              || body.completedLocations.some((id) => typeof id !== "string" || id.length > 160)) {
              throw apiError(400, "invalid-input", "El avance enviado no es válido.");
            }
            const loaded = await materializeCourseEdition(currentCourse.edition);
            const saved = studentEnrollment(draft, user.id, currentCourse.id);
            let incoming;
            if (body.revision === currentCourse.edition.revision) incoming = assertCompleted(body.completedLocations, loaded, saved.completedLocations);
            else {
              const historicalIds = new Set([...loaded.locations.map(({ id }) => id),
                ...currentCourse.compatibility.flatMap((step) => step.invalidatedLocationIds)]);
              if (body.completedLocations.some((id) => !historicalIds.has(id))) throw apiError(400, "invalid-progress", "El avance incluye lugares desconocidos.");
              try { incoming = reconcileCompletedLocations({ completedLocations: body.completedLocations,
                fromRevision: body.revision, toRevision: currentCourse.edition.revision,
                compatibility: currentCourse.compatibility, locations: loaded.locations }); }
              catch (error) { throw apiError(409, error.code ?? "unknown-course-revision", error.message); }
            }
            // Publication can close a formerly open zone without invalidating its completed
            // lateral activities. Known historical completions keep that demonstrated state.
            const preserved = body.revision === currentCourse.edition.revision ? saved.completedLocations
              : [...saved.completedLocations, ...incoming];
            saved.completedLocations = assertCompleted([...new Set([...saved.completedLocations, ...incoming])], loaded, preserved);
            saved.revision = currentCourse.edition.revision;
            return progressOf(draft, user, currentCourse);
          });
          return json(response, 200, progress);
        }
      }
      if (action === "students" && method === "GET" && !targetId) {
        const loaded = await materializeCourseEdition(course.edition);
        const academic = new Set(loaded.locations.filter(isLearningLocation).map(({ id }) => id));
        const enrolled = new Map(state.progress.filter((entry) => entry.courseId === courseId)
          .map((entry) => [entry.userId, entry]));
        const students = [];
        const availableAccounts = [];
        for (const user of state.users) {
          const progress = enrolled.get(user.id);
          if (!progress) {
            if (user.role === "account" && !user.disabled && !course.teacherIds.includes(user.id)) {
              availableAccounts.push({ id: user.id, alias: user.alias });
            }
            continue;
          }
          const completedCount = progress.completedLocations.filter((id) => academic.has(id)).length;
          students.push({ id: user.id, alias: user.alias, courseId, completedLocations: progress.completedLocations,
            completedCount, totalCount: academic.size, finished: completedCount === academic.size });
        }
        return json(response, 200, { students, availableAccounts });
      }
      if (action === "students" && targetId && method === "PUT") {
        exactFields(body, []);
        await mutate((draft, actor) => {
          const currentCourse = requireEnrollmentCourse(draft, actor, courseId);
          const account = draft.users.find((user) => user.id === targetId && user.role === "account" && !user.disabled);
          if (!account) throw apiError(404, "not-found", "La cuenta no está disponible para matrícula.");
          if (currentCourse.teacherIds.includes(account.id)) {
            throw apiError(409, "course-role-conflict", "Un docente del curso no puede ser estudiante en ese mismo curso.");
          }
          if (!studentEnrollment(draft, account.id, courseId)) {
            draft.progress.push({ userId: account.id, courseId, generation: randomUUID(),
              revision: currentCourse.edition.revision, completedLocations: [] });
          }
        });
        return json(response, 200, { ok: true });
      }
      if (action === "students" && targetId && method === "DELETE") {
        exactFields(body, ["confirmAlias"]);
        await mutate((draft, actor) => {
          requireEnrollmentCourse(draft, actor, courseId);
          const enrollment = studentEnrollment(draft, targetId, courseId);
          if (!enrollment) throw apiError(404, "not-found", "No existe esa matrícula en el curso.");
          const account = draft.users.find((entry) => entry.id === targetId);
          if (body.confirmAlias !== account.alias) throw apiError(400, "confirmation-required", "Escribe el alias exacto para confirmar la baja de este curso.");
          draft.progress = draft.progress.filter((entry) => entry !== enrollment);
        }, { purgeHistory: true });
        return json(response, 200, { ok: true });
      }
      if (action !== "students") authorizeCourse(state, auth.user, courseId, { teacher: true });
      if (action === "maintenance" && method === "PUT" && !targetId) {
        exactFields(body, ["enabled"]);
        if (typeof body.enabled !== "boolean") throw apiError(400, "invalid-input", "enabled debe ser booleano.");
        const changed = await mutate((draft, actor) => {
          const found = authorizeCourse(draft, actor, courseId, { teacher: true }); found.maintenance = body.enabled;
          return viewCourse(found, actor, draft);
        });
        return json(response, 200, { course: changed });
      }
      if (action === "validate" && method === "POST" && !targetId) {
        exactFields(body, ["baseRevision", "document"]);
        return json(response, 200, (await publicationPlan(state, course, body)).plan);
      }
      if (action === "publish" && method === "POST" && !targetId) {
        exactFields(body, ["baseRevision", "document", "planDigest", "decision"]);
        const result = await mutate(async (draft, actor) => {
          const found = authorizeCourse(draft, actor, courseId, { teacher: true });
          if (!found.maintenance) throw apiError(409, "maintenance-required", "Activa mantenimiento antes de publicar.");
          const { plan, edition, next } = await publicationPlan(draft, found, body);
          if (plan.planDigest !== body.planDigest) throw apiError(409, "plan-stale", "El plan cambió; vuelve a validar el impacto.");
          const decision = plan.requiresDecision ? "reset-affected" : "preserve";
          if (body.decision !== decision) throw apiError(409, "incompatible-progress", "Confirma explícitamente la decisión del plan de publicación.", { plan });
          applyPublication(draft, found, { plan, edition, next });
          return { course: viewCourse(found, actor, draft), edition: found.edition, compatibility: found.compatibility };
        });
        return json(response, 200, result);
      }
      throw apiError(405, "method-not-allowed", "Método u operación no admitidos.");
    };

    const handler = async (request, response) => {
      security(response);
      try {
        if (request.headers.host !== new URL(origin).host
          || !request.url?.startsWith("/") || request.url.startsWith("//")
          || request.headers["x-forwarded-host"] || request.headers["x-forwarded-proto"]) {
          throw apiError(421, "authority-rejected", "La autoridad HTTP no coincide con el servidor.");
        }
        if (request.headers["sec-fetch-site"] === "cross-site") throw apiError(403, "origin-rejected", "Solicitud entre sitios no permitida.");
        const url = new URL(request.url, origin);
        if (url.pathname.startsWith(PREFIX + "/")) return await handleApi(request, response, url.pathname.slice(PREFIX.length));
        if (!["GET", "HEAD"].includes(request.method)) throw apiError(405, "method-not-allowed", "Método no admitido.");
        let pathname;
        try { pathname = decodeURIComponent(url.pathname); } catch { throw apiError(400, "invalid-path", "Ruta inválida."); }
        if (pathname.includes("\u0000") || pathname.includes("\\") || pathname.split("/").some((part) => part.startsWith("."))) {
          throw apiError(404, "not-found", "No existe ese recurso.");
        }
        if (pathname === "/") pathname = "/index.html";
        const candidate = resolve(dist, `.${pathname}`);
        if (!within(dist, candidate) || !TYPES.has(extname(candidate))) throw apiError(404, "not-found", "No existe ese recurso.");
        let target;
        try { target = await realpath(candidate); } catch { throw apiError(404, "not-found", "No existe ese recurso."); }
        if (!within(dist, target) || !(await stat(target)).isFile()) throw apiError(404, "not-found", "No existe ese recurso.");
        let bytes = await readFile(target);
        if (extname(target) === ".html") {
          const html = bytes.toString("utf8");
          if (!html.includes("</head>")) throw new Error("El HTML de distribución no tiene cabecera.");
          bytes = Buffer.from(html.replace("</head>", `<meta name="orbit-mode" content="online"><meta name="orbit-server-id" content="${store.state.serverId}"></head>`));
        }
        response.writeHead(200, { "Content-Type": TYPES.get(extname(target)), "Content-Length": bytes.length });
        response.end(request.method === "HEAD" ? undefined : bytes);
      } catch (error) {
        if (response.headersSent || response.destroyed) return;
        const status = Number.isInteger(error.status) ? error.status : 500;
        json(response, status, { error: { code: error.code && status !== 500 ? error.code : "internal-error",
          message: status === 500 ? "No se pudo completar la operación. El estado anterior se conserva." : error.message,
          ...(error.details && status !== 500 ? { details: error.details } : {}) } });
      }
    };
    server = tls ? https.createServer(tls, handler) : http.createServer(handler);
    server.requestTimeout = 30_000; server.headersTimeout = 10_000; server.keepAliveTimeout = 3000;
    server.maxHeadersCount = 60;
    await new Promise((accept, reject) => {
      server.once("error", reject);
      server.listen(port, host, () => { server.off("error", reject); accept(); });
    });
    if (!origin) origin = `http://${host === "::1" ? "[::1]" : host}:${server.address().port}`;
    // Cookies share a hostname across ports. Include the origin even for restored clones.
    cookieName = `orbit_session_${store.state.serverId}_${tokenDigest(origin).slice(0, 16)}`;
    let closed = false;
    return { server, store, origin, async close() {
      if (closed) return; closed = true;
      const closing = new Promise((accept) => server.close(accept));
      server.closeIdleConnections(); await closing; sessions.clear(); await store.close();
    } };
  } catch (error) {
    if (server?.listening) await new Promise((accept) => server.close(accept));
    await store.close(); throw error;
  }
}
