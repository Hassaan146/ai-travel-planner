"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { Mesh } from "three";

function GlobeMesh() {
  const meshRef = useRef<Mesh>(null);

  useFrame((_, delta) => {
    if (meshRef.current) {
      meshRef.current.rotation.y += delta * 0.25;
      meshRef.current.rotation.x = -0.25;
    }
  });

  return (
    <mesh ref={meshRef}>
      <sphereGeometry args={[1.6, 48, 48]} />
      <meshStandardMaterial color="#8ecae6" roughness={0.55} metalness={0.12} />
    </mesh>
  );
}

export function TravelGlobe() {
  return (
    <div className="h-[280px] w-full overflow-hidden rounded-lg bg-ink">
      <Canvas camera={{ position: [0, 0, 4.4], fov: 45 }}>
        <ambientLight intensity={0.9} />
        <directionalLight position={[3, 2, 4]} intensity={1.6} />
        <pointLight position={[-3, -2, 2]} color="#e85d4f" intensity={2} />
        <GlobeMesh />
      </Canvas>
    </div>
  );
}

