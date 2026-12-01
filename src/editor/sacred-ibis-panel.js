import { compileReferenceSource } from "../core/content-source.js";
import {
  getReferenceRecords,
  REFERENCE_KIND_LABELS,
  referenceFormat,
  referenceRequirements,
  referenceTemplate,
} from "../core/course-references.js";
import { isLearningLocation } from "../core/knowledge-graph.js";
import { normalizeRequirements } from "../core/requirements.js";
import { createFormulaReferenceCard, createReferenceTable } from "../ui/reference-view.js";

const TITLE_ORDER = new Intl.Collator("es", { sensitivity: "base", numeric: true });

function searchable(value) {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase("es");
}

function option(value, label) {
  const node = document.createElement("option");
  node.value = value;
  node.textContent = label;
  return node;
}

export class SacredIbisPanel {
  constructor(root, model, readOnly) {
    this.model = model;
    this.readOnly = readOnly;
    this.controls = Object.fromEntries([...root.querySelectorAll("[data-ibis]")]
      .map((control) => [control.dataset.ibis, control]));
    this.drafts = new Map();
    this.entries = [];
    this.nodes = [];
    const c = this.controls;
    if (readOnly) {
      c.mode.value = "modify";
      c.mode.querySelector('[value="create"]').disabled = true;
      c.source.readOnly = true;
      c["save-source"].hidden = true;
      c["save-node"].hidden = true;
      c["toggle-entry"].hidden = true;
      c["delete-entry"].hidden = true;
      c.node.disabled = true;
    }
    const clearResult = () => { c.result.textContent = ""; };
    for (const control of [c.mode, c.entries, c.kind]) {
      control.addEventListener("change", () => { clearResult(); this.#render(); });
    }
    c.query.addEventListener("input", () => { clearResult(); this.#render(); });
    c["show-all"].addEventListener("click", () => {
      c.query.value = "";
      clearResult();
      this.#render();
      c.entries.focus();
    });
    c.source.addEventListener("input", () => {
      clearResult();
      this.drafts.set(this.editorKey, { base: this.editorBase, source: c.source.value });
      this.#renderPreview();
    });
    c["save-source"].addEventListener("click", () => this.#saveSource());
    c.node.addEventListener("change", () => {
      clearResult();
      c["save-node"].disabled = c.node.value === c.node.dataset.saved;
    });
    c["save-node"].addEventListener("click", () => {
      this.#report(model.updateReferenceEntry(c.entries.value, { unlockLocationId: c.node.value || null }),
        "Asignación guardada.");
    });
    c["toggle-entry"].addEventListener("click", () => {
      const lifecycle = this.#selected()?.lifecycle === "inventory" ? "active" : "inventory";
      this.#report(model.updateReferenceEntry(c.entries.value, { lifecycle }),
        lifecycle === "active" ? "Entrada restaurada al Formulario." : "Entrada guardada en el inventario.");
    });
    c["delete-entry"].addEventListener("click", () => {
      this.#report(model.updateReferenceEntry(c.entries.value, { lifecycle: "deleted" }), "Entrada eliminada.");
    });
  }

  refresh({ document, locations }) {
    this.entries = getReferenceRecords(document).filter(({ lifecycle }) => lifecycle !== "deleted").map((record) => {
      const { entry } = compileReferenceSource(record.source, referenceFormat(record));
      const title = entry.title ?? entry.name ?? entry.term;
      const kindLabel = REFERENCE_KIND_LABELS[record.kind];
      return { ...record, title, kindLabel, query: searchable(`${title} ${kindLabel} ${entry.symbol ?? ""}`) };
    }).sort((a, b) => TITLE_ORDER.compare(a.title, b.title) || TITLE_ORDER.compare(a.kindLabel, b.kindLabel));
    this.nodes = locations.filter(isLearningLocation).sort((a, b) => TITLE_ORDER.compare(a.title, b.title));
    this.#render();
  }

  #selected() {
    return this.entries.find(({ id }) => id === this.controls.entries.value);
  }

  #render() {
    const c = this.controls;
    const mode = c.mode.value;
    const creating = mode === "create";
    c["template-control"].hidden = !creating;
    c.catalog.hidden = creating;
    if (!creating) {
      const selected = c.entries.value;
      const query = searchable(c.query.value.trim());
      const entries = this.entries.filter((entry) => (mode !== "assign" || entry.lifecycle === "active")
        && entry.query.includes(query));
      c.entries.replaceChildren(...entries.map((entry) => option(entry.id, `${entry.title} · ${entry.kindLabel}`)));
      c.entries.value = entries.some(({ id }) => id === selected) ? selected : entries[0]?.id ?? "";
      c.empty.hidden = entries.length > 0;
    }
    const entry = this.#selected();
    c.editor.hidden = !(creating || (mode === "modify" && entry));
    c.assignment.hidden = mode !== "assign" || !entry;
    c.inventory.hidden = mode !== "inventory" || !entry;
    if (!c.editor.hidden) {
      const editorKey = creating ? `new:${c.kind.value}` : entry.id;
      const editorBase = creating ? referenceTemplate(c.kind.value) : entry.source;
      if (editorKey !== this.editorKey || editorBase !== this.editorBase) {
        this.editorKey = editorKey;
        this.editorBase = editorBase;
        const draft = this.drafts.get(editorKey);
        c.source.value = draft?.base === editorBase ? draft.source : editorBase;
      }
      c["save-source"].textContent = creating ? "Crear entrada" : "Guardar cambios";
      this.#renderPreview();
    }
    if (!c.assignment.hidden) this.#renderAssignment(entry);
    if (!c.inventory.hidden) {
      const stored = entry.lifecycle === "inventory";
      c["entry-status"].textContent = stored ? "Guardada en el inventario." : "Activa en Formulario.";
      c["toggle-entry"].textContent = stored ? "Restaurar al Formulario" : "Guardar en inventario";
    }
  }

  #renderAssignment(entry) {
    const { node, "save-node": saveNode } = this.controls;
    const requirements = normalizeRequirements(referenceRequirements(entry));
    const complex = requirements.completedLocations.length > 1
      || requirements.areas.length > 0 || requirements.rewards.length > 0 || requirements.concepts.length > 0;
    const value = complex ? "@legacy" : requirements.completedLocations[0] ?? "";
    node.replaceChildren(option("", "Desde el inicio"),
      ...this.nodes.map(({ id, title }) => option(id, title)));
    if (value && !this.nodes.some(({ id }) => id === value)) {
      const unavailable = option(value, complex ? "Requisito heredado" : `Nodo no disponible · ${value}`);
      unavailable.disabled = true;
      node.append(unavailable);
    }
    node.value = value;
    node.dataset.saved = value;
    saveNode.disabled = true;
  }

  #renderPreview() {
    const c = this.controls;
    const creating = c.mode.value === "create";
    const record = creating ? { kind: c.kind.value } : this.#selected();
    const result = compileReferenceSource(c.source.value, referenceFormat(record));
    c.diagnostic.textContent = result.ok ? "Fuente válida." : result.diagnostics.map(({ line, column, message }) =>
      `Línea ${line}, columna ${column}. ${message}`).join(" ");
    c.source.setAttribute("aria-invalid", String(!result.ok));
    c["save-source"].disabled = this.readOnly || !result.ok || (!creating && c.source.value === this.editorBase);
    c.preview.replaceChildren();
    if (!result.ok) return;
    c.preview.append(record.kind === "formula" ? createFormulaReferenceCard(result.entry)
      : createReferenceTable(record.kind, [result.entry]));
  }

  #saveSource() {
    const c = this.controls;
    const creating = c.mode.value === "create";
    const result = creating ? this.model.createReferenceEntry(c.kind.value, c.source.value)
      : this.model.updateReferenceEntry(c.entries.value, { source: c.source.value });
    if (result.changed) {
      this.drafts.delete(this.editorKey);
      this.editorKey = null;
      this.#render();
    }
    this.#report(result, creating ? "Entrada creada y disponible desde el inicio." : "Cambios guardados.");
  }

  #report(result, message) {
    this.controls.result.textContent = result.ok ? message : result.errors.map(({ message }) => message).join(" ");
  }
}
