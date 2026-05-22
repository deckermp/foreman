/**
 * Category tags for each point. Used by the shader to fade entire layers
 * in/out as the workflow advances (e.g. after filter_ground, ground +
 * vegetation + noise fade out, building points remain).
 */
export const CATEGORY = {
  GROUND: 0,
  BUILDING: 1,
  TREE: 2,
  NOISE: 3,
} as const;

export type Category = (typeof CATEGORY)[keyof typeof CATEGORY];

export type SyntheticCloud = {
  positions: Float32Array;
  intensities: Float32Array;
  categories: Uint8Array;
  count: number;
  bounds: { min: [number, number, number]; max: [number, number, number] };
};

const GROUND_COUNT = 200_000;
const BUILDING_COUNT = 50_000;
const TREE_CLUSTER_COUNT = 30;
const TREE_COUNT_TOTAL = 30_000;
const NOISE_COUNT = 20_000;

const SITE_HALF = 50;
const BUILDING = { w: 15, d: 10, wallH: 4, ridgeH: 6 };

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function generateSyntheticCloud(seed = 1): SyntheticCloud {
  const rand = mulberry32(seed);
  const total = GROUND_COUNT + BUILDING_COUNT + TREE_COUNT_TOTAL + NOISE_COUNT;
  const positions = new Float32Array(total * 3);
  const intensities = new Float32Array(total);
  const categories = new Uint8Array(total);
  let i = 0;

  // Ground: scattered across the 100x100m site, slight elevation noise
  for (let n = 0; n < GROUND_COUNT; n++) {
    const x = (rand() * 2 - 1) * SITE_HALF;
    const z = (rand() * 2 - 1) * SITE_HALF;
    // Two-scale undulation + per-point jitter
    const broad =
      Math.sin(x * 0.06) * 0.08 + Math.cos(z * 0.05) * 0.07;
    const fine = (rand() - 0.5) * 0.08;
    const y = broad + fine;
    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;
    intensities[i] = 0.55 + rand() * 0.2;
    categories[i] = CATEGORY.GROUND;
    i++;
  }

  // Building: 4 walls + pitched roof, centered at origin
  const halfW = BUILDING.w / 2;
  const halfD = BUILDING.d / 2;
  const wallShare = 0.55;
  const wallCount = Math.floor(BUILDING_COUNT * wallShare);
  const roofCount = BUILDING_COUNT - wallCount;

  for (let n = 0; n < wallCount; n++) {
    // pick a wall: 0=+x, 1=-x, 2=+z, 3=-z
    const wall = Math.floor(rand() * 4);
    const y = rand() * BUILDING.wallH;
    let x: number, z: number;
    const jitter = (rand() - 0.5) * 0.04;
    if (wall === 0) {
      x = halfW + jitter;
      z = (rand() * 2 - 1) * halfD;
    } else if (wall === 1) {
      x = -halfW + jitter;
      z = (rand() * 2 - 1) * halfD;
    } else if (wall === 2) {
      x = (rand() * 2 - 1) * halfW;
      z = halfD + jitter;
    } else {
      x = (rand() * 2 - 1) * halfW;
      z = -halfD + jitter;
    }
    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;
    intensities[i] = 0.75 + rand() * 0.15;
    categories[i] = CATEGORY.BUILDING;
    i++;
  }

  // Roof: two triangular planes, ridge along x-axis at z=0
  for (let n = 0; n < roofCount; n++) {
    const x = (rand() * 2 - 1) * halfW;
    const t = rand(); // 0 = eave, 1 = ridge
    const side = rand() < 0.5 ? 1 : -1;
    const z = side * halfD * (1 - t);
    const y = BUILDING.wallH + t * (BUILDING.ridgeH - BUILDING.wallH);
    const jitter = (rand() - 0.5) * 0.03;
    positions[i * 3] = x;
    positions[i * 3 + 1] = y + jitter;
    positions[i * 3 + 2] = z;
    intensities[i] = 0.8 + rand() * 0.15;
    categories[i] = CATEGORY.BUILDING;
    i++;
  }

  // Trees: ~30 conical clusters at random locations, avoiding the building
  const treeCenters: { x: number; z: number; crown: number; h: number }[] = [];
  while (treeCenters.length < TREE_CLUSTER_COUNT) {
    const x = (rand() * 2 - 1) * (SITE_HALF - 3);
    const z = (rand() * 2 - 1) * (SITE_HALF - 3);
    // Keep a buffer around the building
    if (Math.abs(x) < halfW + 4 && Math.abs(z) < halfD + 4) continue;
    const crown = 1.5 + rand() * 1.8;
    const h = 3 + rand() * 2.5;
    treeCenters.push({ x, z, crown, h });
  }

  const perTree = Math.floor(TREE_COUNT_TOTAL / TREE_CLUSTER_COUNT);
  for (let c = 0; c < TREE_CLUSTER_COUNT; c++) {
    const { x: cx, z: cz, crown, h } = treeCenters[c];
    for (let n = 0; n < perTree; n++) {
      // Cone-ish foliage: lower = wider, higher = narrower
      const u = rand();
      const y = u * h + 0.4;
      const radius = crown * (1 - u * 0.85);
      const ang = rand() * Math.PI * 2;
      const r = radius * Math.sqrt(rand());
      positions[i * 3] = cx + Math.cos(ang) * r;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = cz + Math.sin(ang) * r;
      intensities[i] = 0.35 + rand() * 0.25;
      categories[i] = CATEGORY.TREE;
      i++;
    }
  }

  // Noise: scattered through the volume
  for (let n = 0; n < NOISE_COUNT; n++) {
    const x = (rand() * 2 - 1) * SITE_HALF;
    const z = (rand() * 2 - 1) * SITE_HALF;
    const y = rand() * 6.5;
    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;
    intensities[i] = 0.25 + rand() * 0.5;
    categories[i] = CATEGORY.NOISE;
    i++;
  }

  return {
    positions,
    intensities,
    categories,
    count: i,
    bounds: {
      min: [-SITE_HALF, -0.2, -SITE_HALF],
      max: [SITE_HALF, BUILDING.ridgeH + 0.5, SITE_HALF],
    },
  };
}
