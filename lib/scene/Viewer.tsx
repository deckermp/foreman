"use client";

import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { Suspense } from "react";
import { PointCloud } from "./PointCloud";
import { PlanView } from "./PlanView";
import { SheetView } from "./SheetView";
import type { SceneSnapshot } from "./types";

export function Viewer({ snapshot }: { snapshot?: SceneSnapshot }) {
  if (snapshot?.mode === "2d_plan") {
    return <PlanView snapshot={snapshot} />;
  }
  if (snapshot?.mode === "sheet") {
    return <SheetView snapshot={snapshot} />;
  }
  return (
    <div className="w-full h-full bg-[#070a10]">
      <Canvas
        camera={{ position: [55, 38, 55], fov: 45, near: 0.1, far: 500 }}
        dpr={[1, 2]}
        gl={{ antialias: true }}
      >
        <color attach="background" args={["#070a10"]} />
        <fog attach="fog" args={["#070a10", 90, 220]} />
        <Suspense fallback={null}>
          <PointCloud seed={7} snapshot={snapshot} />
        </Suspense>
        <gridHelper
          args={[200, 40, "#1c2530", "#0f1620"]}
          position={[0, -0.05, 0]}
        />
        <OrbitControls
          target={[0, 2, 0]}
          enableDamping
          dampingFactor={0.08}
          maxDistance={220}
          minDistance={6}
          maxPolarAngle={Math.PI / 2.05}
        />
      </Canvas>
    </div>
  );
}
