const FIGURE_IDS = Object.freeze([
  "newton", "gravity", "waves", "hydrostatic", "em-wave", "em-spectrum", "diffraction",
  "stars", "fusion", "stellar-temperature", "blackbody", "thermal-radiation", "spectroscopy", "antennas",
  "orbits-intro", "ellipse", "parabola", "hyperbola", "orbits-comparison", "newtonian-limits",
  "gravitational-lens", "propulsion", "hohmann",
]);

export const CONTENT_FIGURES = Object.freeze(Object.fromEntries(FIGURE_IDS.map((id) => [
  id, new URL(`../../public/assets/figures/${id}.png`, import.meta.url).href,
])));
