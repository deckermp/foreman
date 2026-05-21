"use client";

import { useMemo, useRef } from "react";
import * as THREE from "three";
import { generateSyntheticCloud } from "./synth";

const VERT = /* glsl */ `
attribute float intensity;
varying float vY;
varying float vIntensity;
uniform float uSize;

void main() {
  vY = position.y;
  vIntensity = intensity;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = uSize * (180.0 / -mv.z);
  gl_Position = projectionMatrix * mv;
}
`;

const FRAG = /* glsl */ `
varying float vY;
varying float vIntensity;
uniform float uYLow;
uniform float uYMid;
uniform float uYHigh;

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

  // Soft round point sprite
  vec2 uv = gl_PointCoord - 0.5;
  float d = dot(uv, uv);
  if (d > 0.25) discard;
  float alpha = 1.0 - smoothstep(0.18, 0.25, d);

  gl_FragColor = vec4(col, alpha);
}
`;

export function PointCloud({ seed = 1 }: { seed?: number }) {
  const ref = useRef<THREE.Points>(null);
  const cloud = useMemo(() => generateSyntheticCloud(seed), [seed]);

  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(cloud.positions, 3));
    g.setAttribute("intensity", new THREE.BufferAttribute(cloud.intensities, 1));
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
        },
        transparent: true,
        depthWrite: false,
      }),
    [],
  );

  return <points ref={ref} geometry={geometry} material={material} />;
}
