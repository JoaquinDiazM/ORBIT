import { REFERENCE_COLLECTIONS } from "../data/reference/index.js";
import { compileReferenceSource, serializeReferenceSource } from "./content-source.js";
import { isLearningLocation } from "./knowledge-graph.js";

const COLLECTION_BY_KIND = { formula: "formulas", constant: "constants", symbol: "symbols" };
export const REFERENCE_KIND_LABELS = { formula: "Fórmula", constant: "Constante", symbol: "Símbolo" };
const EMPTY_CATALOG = Object.freeze({ formulas: [], constants: [], symbols: [], glossary: [] });
const LEGACY_COURSE_ID = "electromagnetism-applied";
const LEGACY_FORMULA_TERMS = new Set(REFERENCE_COLLECTIONS.glossary
  .filter(({ id, kind }) => id === "conservative-field" || kind === "Teorema")
  .map(({ id }) => id));
const LEGACY_BY_ID = new Map(Object.entries(REFERENCE_COLLECTIONS).flatMap(([collection, entries]) =>
  entries.map((entry) => [`legacy-${collection}-${entry.id}`, { collection, entry }]),
));
const ENTRY_ID = /^reference-[a-z0-9]+(?:-[a-z0-9]+)*$/;
const LOCATION_ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function isFormulaTerm({ id }) {
  return LEGACY_FORMULA_TERMS.has(id);
}

function legacyKind({ collection, entry }) {
  if (collection === "glossary") return isFormulaTerm(entry) ? "formula" : "symbol";
  return collection.slice(0, -1);
}

export function getReferenceRecords(document) {
  if (document.referenceEntries !== undefined) return document.referenceEntries;
  if (document.courseId !== LEGACY_COURSE_ID) return [];
  return [...LEGACY_BY_ID].map(([id, legacy]) => {
    const { id: originalId, requirements, ...payload } = legacy.entry;
    return { id, kind: legacyKind(legacy), lifecycle: "active", source: serializeReferenceSource(payload) };
  });
}

export function referenceFormat(record) {
  return LEGACY_BY_ID.get(record.id)?.collection === "glossary" ? "glossary" : record.kind;
}

export function referenceTemplate(kind) {
  const templates = {
    formula: { title: "Nueva fórmula", equation: { tex: "y=x", caption: "Describe qué expresa la fórmula." }, conditions: "Indica cuándo se puede aplicar." },
    constant: { name: "Nueva constante", symbol: "k", tex: "k", value: "1", unit: "1" },
    symbol: { name: "Nuevo símbolo", symbol: "x", tex: "x", unit: "1", note: "Describe qué representa el símbolo." },
  };
  return serializeReferenceSource(templates[kind]);
}

export function sanitizeReferenceRecords(records, { courseId, errors }) {
  if (records === undefined) return undefined;
  const addError = (message, index) => errors.push({
    code: "invalid-reference-entry", message,
    path: index === undefined ? "referenceEntries" : `referenceEntries[${index}]`,
  });
  if (!Array.isArray(records) || records.length > 512) {
    addError("El Formulario admite hasta 512 entradas editoriales.");
    return undefined;
  }
  const ids = new Set();
  return records.flatMap((record, index) => {
    const { id, kind, lifecycle, source, unlockLocationId } = record ?? {};
    const legacy = LEGACY_BY_ID.get(id);
    if (typeof id !== "string" || id.length > 96 || ids.has(id)
      || (legacy ? courseId !== LEGACY_COURSE_ID || kind !== legacyKind(legacy) : !ENTRY_ID.test(id))
      || !Object.hasOwn(COLLECTION_BY_KIND, kind)
      || !["active", "inventory", "deleted"].includes(lifecycle)
      || (unlockLocationId != null && (typeof unlockLocationId !== "string" || !LOCATION_ID.test(unlockLocationId)))) {
      addError("La entrada tiene ID, tipo, estado o nodo inválido, o su ID está repetido.", index);
      return [];
    }
    ids.add(id);
    if (lifecycle === "deleted") return [{ id, kind, lifecycle }];
    const compiled = compileReferenceSource(source, referenceFormat(record));
    if (!compiled.ok) {
      const { line, column, message } = compiled.diagnostics[0];
      addError(`${id} · línea ${line}, columna ${column}. ${message}`, index);
      return [];
    }
    return [{ id, kind, lifecycle, source, ...(unlockLocationId !== undefined ? { unlockLocationId } : {}) }];
  });
}

export function referenceRequirements(record) {
  if (record.unlockLocationId !== undefined) {
    return record.unlockLocationId ? { completedLocations: [record.unlockLocationId] } : {};
  }
  return LEGACY_BY_ID.get(record.id)?.entry.requirements ?? {};
}

export function materializeReferenceCollections(document, locations) {
  if (document.referenceEntries === undefined) {
    return document.courseId === LEGACY_COURSE_ID ? REFERENCE_COLLECTIONS : EMPTY_CATALOG;
  }
  const completableIds = new Set(locations.filter(isLearningLocation).map(({ id }) => id));
  const collections = { formulas: [], constants: [], symbols: [], glossary: [] };
  for (const record of document.referenceEntries) {
    if (record.lifecycle !== "active") continue;
    const legacy = LEGACY_BY_ID.get(record.id);
    const { entry } = compileReferenceSource(record.source, referenceFormat(record));
    const collection = legacy?.collection ?? COLLECTION_BY_KIND[record.kind];
    collections[collection].push({
      ...entry,
      id: legacy?.entry.id ?? record.id,
      requirements: referenceRequirements(record),
      ...(record.unlockLocationId && !completableIds.has(record.unlockLocationId) ? { assignmentUnavailable: true } : {}),
    });
  }
  return collections;
}
