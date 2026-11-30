import { axialKey, axialNeighbors } from "../core/hex.js";

export const FREE_WORLD_TEMPLATE = "free";

export function isFreeAreaId(id) {
  return typeof id === "string" && /^free-zone-[pn]\d+-[pn]\d+(?:-[1-9]\d*)?$/.test(id);
}

export function freeAreaId(q, r) {
  const component = (value) => value < 0 ? `n${-value}` : `p${value}`;
  return `free-zone-${component(q)}-${component(r)}`;
}

export function freeAreaNeighbors(area, areas) {
  const occupied = new Set(areas.map(({ q, r }) => axialKey(q, r)));
  return axialNeighbors(area.q, area.r)
    .map((position, direction) => ({ ...position, direction }))
    .filter(({ q, r }) => Number.isSafeInteger(q) && Number.isSafeInteger(r)
      && !occupied.has(axialKey(q, r)));
}

export function disconnectedFreeAreas(areas, originId) {
  const byPosition = new Map(areas.map((area) => [axialKey(area.q, area.r), area]));
  const origin = areas.find(({ id }) => id === originId);
  if (!origin) return areas;
  const connected = new Set([origin.id]);
  const pending = [origin];
  while (pending.length > 0) {
    const area = pending.pop();
    for (const { q, r } of axialNeighbors(area.q, area.r)) {
      const neighbor = byPosition.get(axialKey(q, r));
      if (!neighbor || connected.has(neighbor.id)) continue;
      connected.add(neighbor.id);
      pending.push(neighbor);
    }
  }
  return areas.filter(({ id }) => !connected.has(id));
}
