// The mouth and the throat cut down the middle, facing left. The proportions are those of Gray's Anatomy
// (1918), plate 994, with the jaw a little lower so there's room to see the tongue move. Everything is
// written as points along an outline, front to back and top to bottom.

export type Point = readonly [number, number];

const f = (n: number) => Math.round(n * 10) / 10;

/** A smooth line through points (Catmull-Rom as Béziers). A lower `tension` keeps closer to straight lines. */
export function curve(points: readonly Point[], closed = false, tension = 1): string {
  const n = points.length;
  const at = (i: number) => (closed ? points[(i + n) % n] : points[Math.max(0, Math.min(n - 1, i))]);
  let d = `M${f(points[0][0])} ${f(points[0][1])}`;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const k = tension / 6;
    d +=
      `C${f(p1[0] + (p2[0] - p0[0]) * k)} ${f(p1[1] + (p2[1] - p0[1]) * k)} ` +
      `${f(p2[0] - (p3[0] - p1[0]) * k)} ${f(p2[1] - (p3[1] - p1[1]) * k)} ${f(p2[0])} ${f(p2[1])}`;
  }
  return closed ? `${d}Z` : d;
}

// --- What doesn't move ---------------------------------------------------------------------------------

export const NOSE_SKIN: Point[] = [[207, -70], [190, 10], [160, 80], [116, 164], [70, 236], [50, 272], [54, 300], [74, 311], [92, 300]];
/** From inside the nostril over the roof of the nose and down the back of the throat. */
export const ROOF: Point[] = [[92, 300], [88, 264], [110, 218], [148, 160], [204, 96], [284, 44], [400, 12], [530, 12], [650, 40], [748, 96], [830, 172], [886, 262], [910, 360], [920, 470]];
export const BACK_WALL: Point[] = [[920, 470], [924, 600], [928, 760], [930, 950], [932, 1126], [936, 1300], [938, 1520]];
/** The three curled shelves on the side wall of the nose. */
export const SHELVES: Point[][] = [
  [[300, 270], [360, 252], [470, 262], [600, 292], [716, 332], [742, 352], [724, 366], [690, 356]],
  [[330, 170], [420, 156], [540, 184], [652, 230], [716, 262], [732, 284], [712, 294], [682, 282]],
  [[520, 96], [590, 104], [660, 138], [700, 168], [706, 188], [686, 192]],
];

export const UPPER_LIP: Point[] = [[182, 312], [174, 356], [172, 420], [168, 480], [158, 530], [156, 568], [172, 598], [204, 610], [236, 600], [250, 568], [252, 520], [254, 474], [264, 452]];
export const UPPER_GUM_FRONT: Point[] = [[264, 452], [276, 470], [284, 510], [282, 548]];
/** From behind the upper front teeth over the palate to the tip of the uvula. */
export const PALATE: Point[] = [[340, 566], [350, 548], [360, 516], [380, 484], [428, 460], [500, 448], [584, 446], [660, 454], [718, 472], [772, 504], [816, 556], [846, 614], [864, 664], [878, 700]];
export const UVULA: Point[] = [[878, 700], [890, 716], [904, 712], [910, 690], [906, 640]];
/** Back along the top of the palate to the nostril. */
export const NOSE_FLOOR: Point[] = [[906, 640], [890, 578], [852, 512], [800, 462], [736, 430], [650, 412], [532, 402], [420, 398], [350, 382], [300, 350], [262, 322], [222, 308], [182, 312]];

export const UPPER_TOOTH: Point[] = [[264, 656], [256, 636], [266, 594], [282, 548], [304, 498], [334, 450], [352, 434], [362, 444], [358, 490], [342, 562], [312, 620], [278, 656]];
export const PALATE_BONE: Point[] = [[376, 470], [366, 436], [372, 412], [440, 414], [560, 417], [660, 426], [708, 438], [700, 452], [640, 442], [560, 433], [480, 436], [420, 448]];
export const HYOID: Point[] = [[590, 1096], [620, 1076], [666, 1086], [686, 1116], [668, 1134], [634, 1116], [600, 1116]];
export const THYROID: Point[] = [[606, 1228], [628, 1236], [638, 1300], [632, 1376], [612, 1432], [602, 1404], [610, 1320], [598, 1254]];

export const EPIGLOTTIS: Point[] = [[860, 1006], [850, 1050], [810, 1114], [752, 1184], [696, 1240], [658, 1272], [640, 1258], [682, 1204], [732, 1142], [788, 1078], [830, 1030]];
/** The front of the voice box, with the two folds on each side of its small pocket. */
export const LARYNX_FRONT: Point[] = [[658, 1272], [642, 1304], [654, 1330], [680, 1344], [652, 1358], [656, 1370], [694, 1384], [672, 1408], [676, 1450], [686, 1520]];
export const LARYNX_BACK: Point[] = [[876, 1520], [870, 1450], [842, 1412], [818, 1386], [826, 1356], [832, 1306], [852, 1258], [880, 1246], [904, 1288], [914, 1360], [918, 1520]];
/** The edges of the folds along the side wall: the false ones above, the vocal cords below. */
export const FOLDS: Point[][] = [[[680, 1344], [752, 1346], [826, 1352]], [[694, 1384], [756, 1386], [818, 1386]]];

// --- What moves with the jaw, drawn where it is at rest --------------------------------------------------

export const LOWER_TOOTH: Point[] = [[304, 728], [318, 722], [334, 742], [350, 808], [358, 868], [352, 924], [340, 936], [322, 906], [302, 846], [292, 796], [292, 750]];
export const JAW_BONE: Point[] = [[298, 872], [290, 930], [266, 1000], [264, 1062], [300, 1100], [346, 1088], [374, 1030], [384, 950], [372, 892], [360, 930], [340, 950], [318, 922]];
/** From the gum behind the lower front teeth to where the tongue is tied down. */
export const FLOOR: Point[] = [[350, 806], [364, 850], [394, 884], [440, 896]];
export const CHIN: Point[] = [[214, 858], [204, 890], [182, 940], [178, 994], [192, 1050], [232, 1108], [304, 1152], [404, 1180], [486, 1204], [540, 1244], [566, 1310], [576, 1400], [584, 1520]];

/** Lifts points with the jaw. It turns on a hinge behind the ear, so the front moves and the neck stays. */
export const lifted = (points: readonly Point[], jaw: number): Point[] =>
  points.map(([x, y]) => [x, y - jaw * Math.max(0, Math.min(1, (620 - x) / 260)) * Math.max(0, Math.min(1, (1240 - y) / 200))]);

// --- What moves by itself --------------------------------------------------------------------------------

export interface Posture {
  /** Under the tongue, from where it's tied down to its tip. */
  under: Point[];
  /** Over the tongue, from its tip to the root. */
  top: Point[];
  /** The lower lip, from behind it over the edge and down to the chin. */
  lip: Point[];
  /** How far the jaw is lifted. */
  jaw: number;
}

const LIP: Point[] = [[290, 872], [270, 806], [260, 752], [244, 722], [216, 710], [186, 722], [170, 756], [178, 804], [214, 858]];
const ROOT: Point[] = [[874, 904], [866, 980], [842, 1036], [812, 1064]];
const LOW: Point[] = [[440, 896], [404, 850], [372, 796]];

const REST: Posture = {
  under: LOW,
  top: [[350, 750], [370, 718], [412, 688], [474, 654], [552, 628], [632, 618], [712, 630], [782, 668], [834, 732], [864, 812], ...ROOT],
  lip: LIP,
  jaw: 0,
};

/** Where the tongue, the lips and the jaw go for each place in makharij.json. The rest leave them at rest. */
export const POSTURES: Record<string, Posture> = {
  rest: REST,
  "aqsa-lisan-1": {
    ...REST,
    top: [[354, 770], [382, 744], [428, 722], [492, 702], [564, 680], [640, 648], [716, 602], [784, 546], [838, 600], [874, 704], [884, 830], [874, 960], [844, 1036], [812, 1064]],
  },
  "aqsa-lisan-2": {
    ...REST,
    top: [[354, 770], [382, 742], [428, 712], [492, 662], [560, 592], [636, 512], [704, 468], [772, 505], [832, 604], [866, 722], [878, 850], [868, 972], [842, 1036], [812, 1064]],
  },
  "wasat-lisan": {
    ...REST,
    top: [[354, 768], [380, 728], [412, 652], [452, 548], [508, 451], [588, 447], [656, 458], [734, 546], [806, 664], [854, 780], [874, 890], [866, 980], [842, 1036], [812, 1064]],
  },
  // The four with the tip up. It thins out in front of where it's tied down.
  "adna-hafat-lisan": {
    ...REST,
    under: [[440, 896], [448, 780], [396, 650]],
    top: [[348, 578], [356, 534], [382, 486], [440, 516], [520, 578], [600, 612], [686, 628], [766, 662], [828, 728], [862, 812], ...ROOT],
  },
  "taraf-lisan-noon": {
    ...REST,
    under: [[440, 896], [446, 786], [388, 664]],
    top: [[340, 600], [348, 556], [364, 514], [420, 540], [502, 590], [590, 616], [682, 628], [764, 662], [828, 728], [862, 812], ...ROOT],
  },
  "taraf-lisan-raa": {
    ...REST,
    under: [[440, 896], [456, 776], [416, 630]],
    top: [[366, 552], [372, 504], [400, 474], [456, 514], [530, 578], [606, 612], [688, 628], [766, 662], [828, 728], [862, 812], ...ROOT],
  },
  "taraf-lisan-upper-teeth": {
    ...REST,
    under: [[440, 896], [438, 794], [376, 686]],
    top: [[320, 634], [334, 586], [354, 540], [410, 562], [494, 602], [586, 620], [682, 630], [764, 662], [828, 728], [862, 812], ...ROOT],
  },
  "taraf-lisan-teeth-edge": {
    ...REST,
    under: [[440, 896], [424, 800], [336, 716]],
    top: [[248, 688], [266, 662], [318, 648], [396, 646], [480, 636], [568, 628], [662, 626], [754, 654], [824, 724], [862, 812], ...ROOT],
  },
  "taraf-lisan-lower-teeth": {
    ...REST,
    under: [[440, 896], [410, 828], [362, 738]],
    top: [[322, 700], [340, 668], [382, 616], [446, 596], [530, 604], [620, 612], [706, 628], [780, 666], [832, 732], [864, 812], ...ROOT],
  },
  "inner-lower-lip": {
    ...REST,
    jaw: 30,
    lip: [[290, 872], [276, 806], [272, 742], [262, 696], [232, 688], [198, 704], [176, 742], [180, 800], [214, 858]],
  },
  "both-lips": {
    ...REST,
    jaw: 62,
    lip: [[290, 872], [272, 800], [262, 734], [242, 682], [206, 673], [174, 686], [156, 730], [170, 796], [214, 858]],
  },
};

export const postureOf = (place: string | null): Posture => (place && POSTURES[place]) || REST;

export const between = (a: Posture, b: Posture, t: number): Posture => {
  const mix = (p: Point[], q: Point[]) => p.map(([x, y], i): Point => [x + (q[i][0] - x) * t, y + (q[i][1] - y) * t]);
  return { under: mix(a.under, b.under), top: mix(a.top, b.top), lip: mix(a.lip, b.lip), jaw: a.jaw + (b.jaw - a.jaw) * t };
};

// --- The places ------------------------------------------------------------------------------------------

/** Where two things meet, as a line along both. */
export const CONTACTS: Record<string, Point[]> = {
  "aqsa-lisan-1": [[802, 536], [826, 570], [850, 622], [866, 668]],
  "aqsa-lisan-2": [[690, 463], [724, 476], [764, 498]],
  "wasat-lisan": [[512, 449], [584, 446], [650, 453]],
  "adna-hafat-lisan": [[342, 566], [351, 545], [362, 512], [384, 480]],
  "taraf-lisan-noon": [[342, 566], [351, 545], [360, 516]],
  "taraf-lisan-raa": [[360, 514], [380, 484], [404, 470]],
  "taraf-lisan-upper-teeth": [[318, 616], [332, 588], [346, 556]],
  "taraf-lisan-teeth-edge": [[258, 664], [278, 660], [300, 642]],
  "taraf-lisan-lower-teeth": [[306, 712], [322, 706], [334, 700]],
  "inner-lower-lip": [[238, 658], [256, 660], [270, 662]],
  "both-lips": [[172, 612], [204, 614], [236, 610]],
};

/** Everything open from the lips to the windpipe with the tongue at rest, in runs that join into one outline. */
export const AIRWAY: Point[][] = [
  [[196, 616], [236, 604], [262, 660], [300, 640], ...PALATE],
  [...UVULA.slice(1, 4), [922, 690], ...BACK_WALL.slice(2, 5), [934, 1240]],
  [[896, 1262], [872, 1244], [852, 1256], [832, 1306], [826, 1356], [818, 1386], [842, 1412], [870, 1450], [876, 1520]],
  [...LARYNX_FRONT].reverse(),
  [[658, 1272], [696, 1240], [752, 1184], [810, 1114], [850, 1050], [860, 1006], [830, 1030], [812, 1060]],
  REST.top.slice(0, -1).reverse(),
  [[334, 742], [318, 722], [300, 730], [262, 752], [244, 722], [216, 710]],
];

/** How far each open space goes from top to bottom. All of them are cut out of the airway. */
export const SPACES: Record<string, readonly [number, number]> = {
  "al-jawf": [0, 1384],
  "adna-halq": [716, 880],
  "wasat-halq": [985, 1165],
  "aqsa-halq": [1300, 1432],
};

/** The inside of the nose, down to where it opens into the throat. */
export const NOSE_SPACE: Point[][] = [ROOF, [[924, 600]], [[906, 640], ...NOSE_FLOOR.slice(1)]];

// --- The upper jaw from below ----------------------------------------------------------------------------

export interface Tooth {
  at: Point;
  /** Along the row and across it. */
  size: Point;
  /** Which way the row runs here, in degrees. */
  turn: number;
  kind: "front" | "canine" | "premolar" | "molar";
}

// The right half, from the middle to the back.
const HALF: Tooth[] = [
  { at: [434, 92], size: [64, 40], turn: 5, kind: "front" },
  { at: [495, 110], size: [50, 38], turn: 24, kind: "front" },
  { at: [543, 148], size: [50, 50], turn: 48, kind: "canine" },
  { at: [576, 202], size: [46, 64], turn: 66, kind: "premolar" },
  { at: [598, 256], size: [46, 66], turn: 73, kind: "premolar" },
  { at: [620, 326], size: [78, 80], turn: 80, kind: "molar" },
  { at: [634, 410], size: [74, 78], turn: 85, kind: "molar" },
  { at: [638, 486], size: [62, 68], turn: 90, kind: "molar" },
];
export const UPPER_TEETH: Tooth[] = [
  ...HALF,
  ...HALF.map(({ at: [x, y], turn, ...tooth }) => ({ ...tooth, at: [800 - x, y] as Point, turn: -turn })),
];

const mirrored = (points: Point[]): Point[] => [...points, ...points.map(([x, y]): Point => [800 - x, y]).reverse()];

/** A tooth's crown as a rounded block. */
export function crown({ at: [cx, cy], size: [w, d], turn, kind }: Tooth, scale = 1): Point[] {
  const angle = (turn * Math.PI) / 180;
  const corner = kind === "front" ? 0.86 : 0.74;
  const block: Point[] = [[-corner, -corner], [0, -1], [corner, -corner], [1, 0], [corner, corner], [0, 1], [-corner, corner], [-1, 0]];
  return block.map(([u, v]) => {
    const [x, y] = [(u * w * scale) / 2, (v * d * scale) / 2];
    return [cx + x * Math.cos(angle) - y * Math.sin(angle), cy + x * Math.sin(angle) + y * Math.cos(angle)];
  });
}

/** The gum line inside the teeth, from the back of one side round to the other. */
export const GUM: Point[] = mirrored([[592, 540], [592, 486], [586, 410], [570, 330], [552, 262], [530, 214], [498, 172], [456, 142], [414, 132]]);
export const JAW_EDGE: Point[] = mirrored([[690, 560], [694, 480], [690, 400], [674, 300], [646, 210], [600, 126], [534, 72], [466, 48], [410, 44]]);
/** The back edge of the soft palate, with the uvula. */
export const VEIL: Point[] = mirrored([[592, 540], [570, 612], [520, 660], [462, 672], [430, 690], [420, 740]]);
/** The ridges behind the front teeth. */
const RIDGES_RIGHT: Point[][] = [
  [[418, 204], [440, 198], [464, 206], [486, 202]],
  [[418, 238], [444, 232], [474, 244], [506, 238]],
  [[418, 272], [444, 270], [472, 282], [502, 280]],
];
export const RIDGES: Point[][] = RIDGES_RIGHT.flatMap((ridge) => [ridge, ridge.map(([x, y]): Point => [800 - x, y])]);

/** Where the tongue presses, seen from below. */
export const PRESSES: Record<string, Point[][]> = {
  "hafat-lisan": [
    [[566, 304], [578, 356], [586, 420], [590, 492]],
    [[234, 304], [222, 356], [214, 420], [210, 492]],
  ],
  "adna-hafat-lisan": [[[532, 220], [500, 176], [458, 146], [400, 134], [342, 146], [300, 176], [268, 220]]],
};
