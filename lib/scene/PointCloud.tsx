"use client";

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { CATEGORY, generateSyntheticCloud } from "./synth";
import type { SceneSnapshot } from "./types";

const VERT = /* glsl */ `
attribute float intensity;
attribute float category;
varying float vY;
varying float vIntensity;
varying float vCategory;
uniform float uSize;

void main() {
  vY = position.y;
  vIntensity = intensity;
  vCategory = category;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = uSize * (180.0 / -mv.z);
  gl_Position = projectionMatrix * mv;
}
`;

const FRAG = /* glsl */ `
varying float vY;
varying float vIntensity;
varying float vCategory;
uniform float uYLow;
uniform float uYMid;
uniform float uYHigh;
uniform float uOpacityGround;
uniform float uOpacityBuilding;
uniform float uOpacityTree;
uniform float uOpacityNoise;

void main() {
  vec3 brown = vec3(0.42, 0.30, 0.18);
  vec3 green = vec3(0.32, 0.55, 0.26);
  vec3 blue  = vec3(0.55, 0.72, 0.92);

  vec3 col;
  if (vY < uYMid) {
    float t = smoothstep(uYLow, uYMid, vY);
    col = mix(brown, green, t);
  } else {
    float t = smoothstep(uYMid, uYHigh, vY);
    col = mix(green, blue, t);
  }

  col *= mix(0.72, 1.18, vIntensity);

  // Per-category opacity — fades whole layers as the workflow advances.
  float categoryOpacity = 1.0;
  if (vCategory < 0.5)      categoryOpacity = uOpacityGround;    // 0
  else if (vCategory < 1.5) categoryOpacity = uOpacityBuilding;  // 1
  else if (vCategory < 2.5) categoryOpacity = uOpacityTree;      // 2
  else                      categoryOpacity = uOpacityNoise;     // 3

  if (categoryOpacity < 0.005) discard;

  // Building points get a subtle cyan tint when they are the only thing left,
  // to read as "structural" once the noise is gone.
  float structuralTint = (1.0 - uOpacityGround) * (vCategory > 0.5 && vCategory < 1.5 ? 1.0 : 0.0);
  col = mix(col, vec3(0.55, 0.85, 0.95), structuralTint * 0.25);

  // Soft round point sprite
  vec2 uv = gl_PointCoord - 0.5;
  float d = dot(uv, uv);
  if (d > 0.25) discard;
  float alpha = 1.0 - smoothstep(0.18, 0.25, d);

  gl_FragColor = vec4(col, alpha * categoryOpacity);
}
`;

/**
 * Target per-category opacity for a given scene snapshot. Returns 0–1 per
 * category; the shader interpolates toward these targets each frame for a
 * smooth fade when the user accepts a diff.
 */
function targetOpacities(snapshot: SceneSnapshot): {
  ground: number;
  building: number;
  tree: number;
  noise: number;
} {
  // Once we leave 3D points entirely, hide the cloud — the PlanView / SheetView
  // take over the canvas.
  if (snapshot.mode !== "3d_points") {
    return { ground: 0, building: 0, tree: 0, noise: 0 };
  }
  // Cleaned scan: keep building points, drop the rest (tree gets a faint trace).
  if ((snapshot.pointCount ?? Infinity) <= 120_000) {
    return { ground: 0, building: 1, tree: 0.04, noise: 0 };
  }
  // Raw scan: everything visible.
  return { ground: 1, building: 1, tree: 1, noise: 1 };
}

export function PointCloud({
  seed = 1,
  snapshot,
}: {
  seed?: number;
  snapshot?: SceneSnapshot;
}) {
  const ref = useRef<THREE.Points>(null);
  const cloud = useMemo(() => generateSyntheticCloud(seed), [seed]);

  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(cloud.positions, 3));
    g.setAttribute("intensity", new THREE.BufferAttribute(cloud.intensities, 1));
    // Float32 attribute (varying float) — Uint8 source is fine, the GPU reads it.
    g.setAttribute(
      "category",
      new THREE.BufferAttribute(new Float32Array(cloud.categories), 1),
    );
    g.computeBoundingSphere();
    return g;
  }, [cloud]);

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: VERT,
        fragmentShader: FRAG,
        uniforms: {
          uSize: { value: 1.4 },
          uYLow: { value: -0.2 },
          uYMid: { value: 2.2 },
          uYHigh: { value: 6.0 },
          uOpacityGround: { value: 1 },
          uOpacityBuilding: { value: 1 },
          uOpacityTree: { value: 1 },
          uOpacityNoise: { value: 1 },
        },
        transparent: true,
        depthWrite: false,
      }),
    [],
  );

  // Snap targets immediately on mount so the first frame matches the snapshot.
  useEffect(() => {
    if (!snapshot) return;
    const t = targetOpacities(snapshot);
    material.uniforms.uOpacityGround.value = t.ground;
    material.uniforms.uOpacityBuilding.value = t.building;
    material.uniforms.uOpacityTree.value = t.tree;
    material.uniforms.uOpacityNoise.value = t.noise;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useFrame((_, dt) => {
    if (!snapshot) return;
    const t = targetOpacities(snapshot);
    // Critically-damped lerp toward target. ~0.4s settle time at 60fps.
    const k = 1 - Math.exp(-dt * 6);
    const u = material.uniforms;
    u.uOpacityGround.value += (t.ground - u.uOpacityGround.value) * k;
    u.uOpacityBuilding.value += (t.building - u.uOpacityBuilding.value) * k;
    u.uOpacityTree.value += (t.tree - u.uOpacityTree.value) * k;
    u.uOpacityNoise.value += (t.noise - u.uOpacityNoise.value) * k;
  });

  return <points ref={ref} geometry={geometry} material={material} />;
}

// Re-export for any caller that wants the same category constants
export { CATEGORY };
