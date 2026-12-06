import { isAnimatedAreaAppearance } from "./area-appearance.js";
import { hexCorners } from "./hex.js";

const TWO_PI = Math.PI * 2;
const DEFAULT_HEX_SIZE = 230;
const DEFAULT_HEX_GAP = 4;

function finite(value, fallback) {
  return Number.isFinite(value) ? value : fallback;
}

function withAlpha(color, alpha) {
  if (typeof color !== "string") return `rgba(120, 227, 255, ${alpha})`;
  const normalized = color.replace("#", "");
  const expanded = normalized.length === 3
    ? normalized.split("").map((character) => character + character).join("")
    : normalized;
  if (!/^[0-9a-f]{6}$/i.test(expanded)) return `rgba(120, 227, 255, ${alpha})`;
  const value = Number.parseInt(expanded, 16);
  return `rgba(${(value >> 16) & 255}, ${(value >> 8) & 255}, ${value & 255}, ${alpha})`;
}

function polygonPath(context, points) {
  context.beginPath();
  context.moveTo(points[0].x, points[0].y);
  for (let index = 1; index < points.length; index += 1) {
    context.lineTo(points[index].x, points[index].y);
  }
  context.closePath();
}

function cornerMarksPath(context, corners) {
  const edgeFraction = 0.22;
  context.beginPath();
  for (const [index, corner] of corners.entries()) {
    const previous = corners.at(index - 1);
    const next = corners[(index + 1) % corners.length];
    context.moveTo(
      corner.x + (previous.x - corner.x) * edgeFraction,
      corner.y + (previous.y - corner.y) * edgeFraction,
    );
    context.lineTo(corner.x, corner.y);
    context.lineTo(
      corner.x + (next.x - corner.x) * edgeFraction,
      corner.y + (next.y - corner.y) * edgeFraction,
    );
  }
}

function alternatingEdgesPath(context, corners, start) {
  context.beginPath();
  for (let index = start; index < corners.length; index += 2) {
    const first = corners[index];
    const last = corners[(index + 1) % corners.length];
    context.moveTo(first.x, first.y);
    context.lineTo(last.x, last.y);
  }
}

const FIREFLIES = [
  [-109, -64], [-84, 46], [-45, -23], [-18, 90],
  [35, -104], [69, 27], [129, -19], [104, 72],
];

const SOUTHERN_CROSS = [
  [-24, -135, 5], [28, 145, 7], [-106, 1, 6], [92, -33, 4], [65, 61, 3],
];

// Project a rectangular grid over a smooth, off-center depression. The points
// are reused at every zoom and in both renderers.
const CURVED_GRID_PATHS = Array.from({ length: 11 }, (_, index) => (index - 5) * 0.22)
  .flatMap((line) => [false, true].map((vertical) => Array.from({ length: 27 }, (_, step) => {
    const position = (step - 13) * 0.088;
    const x = vertical ? line : position;
    const y = vertical ? position : line;
    const dx = x + 0.17;
    const dy = y + 0.06;
    const depth = Math.exp(-(dx ** 2 / 0.30 + dy ** 2 / 0.29));
    return [x * (1 + 0.17 * y) - dx * 0.38 * depth, y * 0.94 + 0.50 * depth];
  })));

const ORBIT_FOCUS = { x: 20, y: -10 };
const ORBIT_ELLIPSE = { a: 104, b: 76 };
const ELLIPSE_CENTER_X = ORBIT_FOCUS.x - Math.sqrt(ORBIT_ELLIPSE.a ** 2 - ORBIT_ELLIPSE.b ** 2);
const ORBIT_HYPERBOLA = { a: 65, b: 20, limit: 2.15 };
const HYPERBOLA_CENTER_X = ORBIT_FOCUS.x - Math.hypot(ORBIT_HYPERBOLA.a, ORBIT_HYPERBOLA.b);

function hyperbolaPoint(parameter) {
  return {
    x: HYPERBOLA_CENTER_X + ORBIT_HYPERBOLA.a * Math.cosh(parameter),
    y: ORBIT_FOCUS.y + ORBIT_HYPERBOLA.b * Math.sinh(parameter),
  };
}

const HYPERBOLA_PATH = Array.from({ length: 29 }, (_, index) =>
  hyperbolaPoint(ORBIT_HYPERBOLA.limit * (index / 14 - 1)),
);

function drawOrbits(context, center, motif) {
  context.translate(center.x, center.y);
  context.scale(motif.sizeScale, motif.sizeScale);
  context.lineWidth = motif.lineWidth / motif.sizeScale;
  context.beginPath();
  context.ellipse(ELLIPSE_CENTER_X, ORBIT_FOCUS.y, ORBIT_ELLIPSE.a, ORBIT_ELLIPSE.b, 0, 0, TWO_PI);
  context.stroke();
  context.beginPath();
  context.moveTo(HYPERBOLA_PATH[0].x, HYPERBOLA_PATH[0].y);
  for (let index = 1; index < HYPERBOLA_PATH.length; index += 1) {
    const { x, y } = HYPERBOLA_PATH[index];
    context.lineTo(x, y);
  }
  context.stroke();

  const angle = motif.timeSeconds * 0.56 + 2;
  const phase = motif.timeSeconds / 14 + 0.61;
  const passage = hyperbolaPoint(ORBIT_HYPERBOLA.limit * (2 * (phase - Math.floor(phase)) - 1));
  const bodies = [
    { ...ORBIT_FOCUS, radius: 17 },
    {
      x: ELLIPSE_CENTER_X + ORBIT_ELLIPSE.a * Math.cos(angle),
      y: ORBIT_FOCUS.y + ORBIT_ELLIPSE.b * Math.sin(angle),
      radius: 8,
    },
    { ...passage, radius: 5 },
  ];
  context.globalAlpha = motif.alpha * 2.5;
  for (const { x, y, radius } of bodies) {
    context.beginPath();
    context.arc(x, y, radius, 0, TWO_PI);
    context.fill();
  }
}

function gearOutline(teeth, radius) {
  const toothShape = [
    { offset: -0.5, depth: 0.81 },
    { offset: -0.24, depth: 1 },
    { offset: 0.24, depth: 1 },
    { offset: 0.4, depth: 0.81 },
  ];
  return Array.from({ length: teeth }, (_, tooth) => toothShape.map(({ offset, depth }) => {
    const angle = (tooth + offset) * TWO_PI / teeth;
    return { x: Math.cos(angle) * radius * depth, y: Math.sin(angle) * radius * depth };
  })).flat();
}

const GEARS = [
  { x: -50, y: -23, teeth: 12, radius: 70, angularSpeed: 0.25, phase: 0 },
  { x: 67, y: -31, teeth: 9, radius: 54, angularSpeed: -1 / 3, phase: Math.PI / 9 },
  { x: 7, y: 70, teeth: 8, radius: 47, angularSpeed: -0.375, phase: Math.PI / 8 },
].map((gear) => ({ ...gear, outline: gearOutline(gear.teeth, gear.radius) }));

function drawGears(context, center, motif) {
  context.translate(center.x, center.y);
  context.scale(motif.sizeScale, motif.sizeScale);
  context.lineWidth = motif.lineWidth / motif.sizeScale;
  for (const gear of GEARS) {
    context.save();
    context.translate(gear.x, gear.y);
    context.rotate(gear.phase + motif.timeSeconds * gear.angularSpeed);
    polygonPath(context, gear.outline);
    const hubRadius = gear.radius * 0.29;
    context.moveTo(hubRadius, 0);
    context.arc(0, 0, hubRadius, 0, TWO_PI);
    context.stroke();
    context.restore();
  }
}

function canonicalMotifId(areaId) {
  switch (areaId) {
    case "origin":
      return "canonical-origin";
    case "electrostatics":
      return "canonical-electrostatics";
    case "magnetism":
      return "canonical-magnetism";
    case "differential-equations":
      return "canonical-differential-equations";
    case "maxwell":
      return "canonical-maxwell";
    case "waves":
      return "canonical-waves";
    case "circuits":
      return "canonical-circuits";
    case "applications":
      return "canonical-applications";
    default:
      return "canonical-orbital-arcs";
  }
}

const ANIMATED_CANONICAL_MOTIFS = new Set([
  "canonical-waves",
  "canonical-orbital-arcs",
]);

/**
 * Indica si la receta visual efectiva depende del tiempo. A diferencia del
 * catálogo, el motivo `canonical` necesita el ID de zona para resolver su
 * familia concreta.
 */
export function isAreaAppearanceCanvasAnimated(area, appearance = area?.appearance) {
  if (appearance?.motifId && appearance.motifId !== "canonical") {
    return isAnimatedAreaAppearance(appearance);
  }
  return ANIMATED_CANONICAL_MOTIFS.has(canonicalMotifId(area?.id));
}

/**
 * Materializa el contrato visual común que consumen ORBIT estudiante y ORBIT editor.
 * La receta es deliberadamente serializable para poder detectar divergencias entre vistas.
 */
export function createAreaAppearanceCanvasRecipe(
  area,
  appearance,
  {
    center = { x: 0, y: 0 },
    zoom = 1,
    timeSeconds = 0,
    hexSize = DEFAULT_HEX_SIZE,
    hexGap = DEFAULT_HEX_GAP,
  } = {},
) {
  const safeCenter = {
    x: finite(center?.x, 0),
    y: finite(center?.y, 0),
  };
  const safeZoom = Math.max(0.01, finite(zoom, 1));
  const safeHexSize = Math.max(1, finite(hexSize, DEFAULT_HEX_SIZE));
  const safeHexGap = Math.max(0, finite(hexGap, DEFAULT_HEX_GAP));
  const lineScale = 1 / safeZoom;
  const motifId = appearance?.motifId === "canonical"
    ? canonicalMotifId(area?.id)
    : appearance?.motifId;
  const contourId = appearance?.contourId ?? "canonical";
  let lineDash = [];
  if (contourId === "dashed") lineDash = [13 * lineScale, 8 * lineScale];
  else if (contourId === "dotted") lineDash = [0, 8 * lineScale];
  const accent = appearance?.accent ?? "#78e3ff";
  const color = appearance?.color ?? "#214765";

  return {
    fill: {
      gradient: [
        safeCenter.x - 50,
        safeCenter.y - 70,
        20,
        safeCenter.x,
        safeCenter.y,
        safeHexSize * 1.15,
      ],
      stops: [
        [0, withAlpha(accent, 0.32)],
        [0.52, withAlpha(color, 0.75)],
        [1, withAlpha(color, 0.42)],
      ],
    },
    motif: {
      id: motifId,
      accent,
      alpha: 0.22,
      lineWidth: 1.2 * lineScale,
      sizeScale: safeHexSize / DEFAULT_HEX_SIZE,
      order: finite(area?.order, 0),
      timeSeconds: finite(timeSeconds, 0),
    },
    contour: {
      id: contourId,
      strokeStyle: withAlpha(accent, contourId === "canonical" ? 0.48 : 0.88),
      lineWidth: (["solid", "edges-1", "edges-2"].includes(contourId) ? 3.1 : 2.2) * lineScale,
      lineDash,
      innerLineWidth: 1.35 * lineScale,
      innerCorners: contourId === "double"
        ? hexCorners(safeCenter.x, safeCenter.y, safeHexSize - 16)
        : null,
    },
    corners: hexCorners(
      safeCenter.x,
      safeCenter.y,
      Math.max(1, safeHexSize - safeHexGap),
    ),
    center: safeCenter,
  };
}

function drawMotif(context, recipe) {
  const { center, motif } = recipe;
  const scale = motif.lineWidth / 1.2;

  context.save();
  context.globalAlpha = motif.alpha;
  context.strokeStyle = motif.accent;
  context.fillStyle = motif.accent;
  context.lineWidth = motif.lineWidth;

  switch (motif.id) {
    case "none":
      break;
    case "constellation": {
      const points = [
        [-116, 62],
        [-65, -82],
        [4, 24],
        [76, -96],
        [125, 54],
        [42, 112],
      ];
      context.beginPath();
      for (const [index, [x, y]] of points.entries()) {
        if (index === 0) context.moveTo(center.x + x, center.y + y);
        else context.lineTo(center.x + x, center.y + y);
      }
      context.stroke();
      for (const [x, y] of points) {
        context.beginPath();
        context.arc(center.x + x, center.y + y, 4.2 * scale, 0, TWO_PI);
        context.fill();
      }
      break;
    }
    case "southern-cross": {
      const point = ([x, y]) => [center.x + x * motif.sizeScale, center.y + y * motif.sizeScale];
      context.beginPath();
      context.moveTo(...point(SOUTHERN_CROSS[0]));
      context.lineTo(...point(SOUTHERN_CROSS[1]));
      context.moveTo(...point(SOUTHERN_CROSS[2]));
      context.lineTo(...point(SOUTHERN_CROSS[3]));
      context.stroke();
      for (const star of SOUTHERN_CROSS) {
        context.beginPath();
        context.arc(...point(star), star[2] * scale, 0, TWO_PI);
        context.fill();
      }
      break;
    }
    case "curved-space-grid": {
      const radius = DEFAULT_HEX_SIZE * motif.sizeScale;
      context.beginPath();
      for (const line of CURVED_GRID_PATHS) {
        const [startX, startY] = line[0];
        context.moveTo(center.x + startX * radius, center.y + startY * radius);
        for (let index = 1; index < line.length; index += 1) {
          const [x, y] = line[index];
          context.lineTo(center.x + x * radius, center.y + y * radius);
        }
      }
      context.stroke();
      break;
    }
    case "waves":
      for (let row = -112; row <= 112; row += 44) {
        context.beginPath();
        for (let x = -190; x <= 190; x += 10) {
          const y = row + Math.sin(x * 0.045 + motif.timeSeconds * 1.2) * 13;
          if (x === -190) context.moveTo(center.x + x, center.y + y);
          else context.lineTo(center.x + x, center.y + y);
        }
        context.stroke();
      }
      break;
    case "triangular-grid": {
      const span = 210 * motif.sizeScale;
      const diagonalOffset = span / Math.sqrt(3);
      const rowSpacing = 42 * motif.sizeScale;
      const columnSpacing = rowSpacing * 2 / Math.sqrt(3);
      context.beginPath();
      for (let index = -6; index <= 6; index += 1) {
        const y = center.y + index * rowSpacing;
        const x = center.x + index * columnSpacing;
        context.moveTo(center.x - span, y);
        context.lineTo(center.x + span, y);
        context.moveTo(x - diagonalOffset, center.y - span);
        context.lineTo(x + diagonalOffset, center.y + span);
        context.moveTo(x + diagonalOffset, center.y - span);
        context.lineTo(x - diagonalOffset, center.y + span);
      }
      context.stroke();
      break;
    }
    case "gears":
      drawGears(context, center, motif);
      break;
    case "rosette":
      for (let petal = 0; petal < 6; petal += 1) {
        const angle = petal * TWO_PI / 6;
        const distance = 53 * motif.sizeScale;
        context.beginPath();
        context.ellipse(
          center.x + distance * Math.cos(angle), center.y + distance * Math.sin(angle),
          70 * motif.sizeScale, 25 * motif.sizeScale, angle, 0, TWO_PI,
        );
        context.stroke();
      }
      break;
    case "fireflies":
      for (const [index, [x, y]] of FIREFLIES.entries()) {
        const phase = index * 2.4 + motif.timeSeconds * (0.7 + index * 0.035);
        context.globalAlpha = motif.alpha * (0.7 + 1.6 * (1 + Math.sin(phase)) / 2);
        context.beginPath();
        context.arc(
          center.x + (x + 17 * Math.cos(phase)) * motif.sizeScale,
          center.y + (y + 13 * Math.sin(phase)) * motif.sizeScale,
          (index % 2 === 0 ? 6 : 4) * motif.sizeScale, 0, TWO_PI,
        );
        context.fill();
      }
      break;
    case "orbits":
      drawOrbits(context, center, motif);
      break;
    case "canonical-origin":
      for (let radius = 46; radius <= 166; radius += 40) {
        context.beginPath();
        context.arc(center.x, center.y, radius, 0, TWO_PI);
        context.stroke();
      }
      break;
    case "canonical-electrostatics": {
      const signs = [
        [-118, -10, "+"],
        [96, 76, "−"],
        [82, -92, "+"],
        [-65, 108, "−"],
      ];
      context.font = `700 ${20 * scale}px Georgia, serif`;
      context.textAlign = "center";
      for (const [x, y, sign] of signs) context.fillText(sign, center.x + x, center.y + y);
      break;
    }
    case "canonical-magnetism":
      for (let radius = 40; radius <= 170; radius += 33) {
        context.beginPath();
        context.arc(center.x, center.y, radius, -Math.PI * 0.78, Math.PI * 0.76);
        context.stroke();
      }
      break;
    case "canonical-differential-equations":
      for (let x = -140; x <= 140; x += 56) {
        for (let y = -120; y <= 120; y += 48) {
          const slope = Math.sin((x + y) * 0.018) * 13;
          context.beginPath();
          context.moveTo(center.x + x - 12, center.y + y + slope);
          context.lineTo(center.x + x + 12, center.y + y - slope);
          context.stroke();
        }
      }
      break;
    case "canonical-maxwell":
      for (let offset = -170; offset <= 170; offset += 38) {
        context.beginPath();
        context.moveTo(center.x - 180, center.y + offset);
        context.lineTo(center.x + 180, center.y + offset);
        context.stroke();
        context.beginPath();
        context.moveTo(center.x + offset, center.y - 180);
        context.lineTo(center.x + offset, center.y + 180);
        context.stroke();
      }
      break;
    case "canonical-waves":
      for (let row = -120; row <= 120; row += 42) {
        context.beginPath();
        for (let x = -180; x <= 180; x += 8) {
          const y = row + Math.sin(x * 0.045 + motif.timeSeconds) * 12;
          if (x === -180) context.moveTo(center.x + x, center.y + y);
          else context.lineTo(center.x + x, center.y + y);
        }
        context.stroke();
      }
      break;
    case "canonical-circuits":
      for (let row = -100; row <= 100; row += 50) {
        context.beginPath();
        context.moveTo(center.x - 150, center.y + row);
        context.lineTo(center.x - 45, center.y + row);
        context.lineTo(center.x - 25, center.y + row - 18);
        context.lineTo(center.x + 15, center.y + row + 18);
        context.lineTo(center.x + 35, center.y + row);
        context.lineTo(center.x + 150, center.y + row);
        context.stroke();
      }
      break;
    case "canonical-applications":
      for (let index = -2; index <= 2; index += 1) {
        const x = center.x + index * 66;
        context.beginPath();
        context.moveTo(x, center.y + 95);
        context.lineTo(x, center.y - 62);
        context.stroke();
        context.beginPath();
        context.arc(x, center.y - 62, 30, Math.PI * 0.05, Math.PI * 0.95);
        context.stroke();
      }
      break;
    case "canonical-orbital-arcs":
    default:
      for (let radius = 44; radius <= 154; radius += 36) {
        const phase = (motif.order % 6) * (Math.PI / 3) + motif.timeSeconds * 0.04;
        context.beginPath();
        context.arc(center.x, center.y, radius, phase, phase + Math.PI * 1.35);
        context.stroke();
      }
      break;
  }
  context.restore();
}

/** Dibuja relleno, motivo y contorno mediante una única receta compartida. */
export function drawAreaAppearanceCanvas(context, options) {
  const recipe = createAreaAppearanceCanvasRecipe(
    options.area,
    options.appearance,
    options,
  );

  context.save();
  polygonPath(context, recipe.corners);
  const gradient = context.createRadialGradient(...recipe.fill.gradient);
  for (const [offset, color] of recipe.fill.stops) gradient.addColorStop(offset, color);
  context.fillStyle = gradient;
  context.fill();
  context.clip();
  drawMotif(context, recipe);
  context.restore();

  context.save();
  context.strokeStyle = recipe.contour.strokeStyle;
  context.lineWidth = recipe.contour.lineWidth;
  if (recipe.contour.id === "dotted") context.lineCap = "round";
  context.setLineDash(recipe.contour.lineDash);
  if (recipe.contour.id === "corners") cornerMarksPath(context, recipe.corners);
  else if (recipe.contour.id === "edges-1") alternatingEdgesPath(context, recipe.corners, 0);
  else if (recipe.contour.id === "edges-2") alternatingEdgesPath(context, recipe.corners, 1);
  else polygonPath(context, recipe.corners);
  context.stroke();
  if (recipe.contour.innerCorners) {
    context.lineWidth = recipe.contour.innerLineWidth;
    polygonPath(context, recipe.contour.innerCorners);
    context.stroke();
  }
  context.setLineDash([]);
  context.restore();

  return recipe;
}
