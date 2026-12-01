import { createEquationFigure, renderMath } from "./math-renderer.js";

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function inlineMath(tex, label) {
  const node = element("span", undefined, "inline-math");
  node.setAttribute("aria-label", label);
  renderMath(node, tex, { displayMode: false });
  return node;
}

function sourceLabel({ label, locator }) {
  return `${label}, ${locator}`;
}

export function createReferenceTable(kind, entries) {
  const constant = kind === "constant";
  const table = element("table", undefined, constant ? "reference-table constants-table" : "reference-table");
  const head = element("thead");
  const headRow = element("tr");
  const labels = constant ? ["Símbolo", "Constante", "Valor", "Unidad SI"] : ["Símbolo", "Magnitud", "Unidad SI"];
  for (const label of labels) {
    const cell = element("th", label);
    cell.setAttribute("scope", "col");
    headRow.append(cell);
  }
  head.append(headRow);
  const body = element("tbody");
  for (const entry of entries) {
    const row = element("tr");
    const symbol = element("td");
    symbol.append(inlineMath(entry.tex ?? entry.notation, entry.symbol ?? entry.term));
    const name = element("td");
    name.append(element("strong", entry.name ?? entry.term));
    const category = entry.category ?? entry.kind;
    if (!constant && category) name.append(element("span", category, "reference-category"));
    const note = entry.note ?? entry.statement;
    if (note) name.append(element("span", note, "reference-note"));
    if (entry.source) name.append(element("small", sourceLabel(entry.source), "reference-note"));
    row.append(symbol, name);
    if (constant) row.append(element("td", entry.value));
    row.append(element("td", entry.unit ?? "—"));
    body.append(row);
  }
  table.append(head, body);
  return table;
}

export function createFormulaReferenceCard(entry, { unlocked = true, unlockHint } = {}) {
  const term = entry.equation === undefined;
  const card = element("article", undefined, `reference-card ${unlocked ? "unlocked" : "locked"}`);
  const title = unlocked ? entry.title ?? entry.term : term ? "Entrada bloqueada" : "Fórmula bloqueada";
  card.append(element("h3", title));
  card.append(element("span", unlocked ? entry.kind ?? "disponible" : "bloqueada", "state-chip"));
  if (!unlocked) {
    card.append(element("p", unlockHint));
    return card;
  }
  if (term) {
    card.append(element("p", entry.statement));
    card.append(inlineMath(entry.notation, `Notación de ${entry.term}`));
  } else {
    card.append(createEquationFigure(entry.equation));
    card.append(element("p", `Condiciones: ${entry.conditions}`));
  }
  if (entry.source) card.append(element("small", sourceLabel(entry.source)));
  return card;
}
