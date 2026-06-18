"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { Group } from "three";

function JetModel() {
  const group = useRef<Group>(null);

  useFrame(({ clock }) => {
    if (!group.current) return;
    const t = clock.getElapsedTime();
    // Stay in place — gentle hover only. (Removed the left-to-right fly-across.)
    group.current.position.y = -0.5 + Math.sin(t * 1.4) * 0.12;
    group.current.rotation.z = Math.sin(t * 1.2) * 0.04;
  });

  return (
    <group ref={group} position={[0, -0.5, 0]} rotation={[0.1, -0.35, 0.02]} scale={0.78}>
      <mesh>
        <capsuleGeometry args={[0.16, 1.7, 12, 24]} />
        <meshStandardMaterial color="#f8fafc" metalness={0.35} roughness={0.22} />
      </mesh>
      <mesh position={[0, 0, 0.92]} rotation={[Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.18, 0.42, 32]} />
        <meshStandardMaterial color="#e5e7eb" metalness={0.45} roughness={0.2} />
      </mesh>
      <mesh position={[0, 0, -0.92]}>
        <boxGeometry args={[0.12, 0.12, 0.45]} />
        <meshStandardMaterial color="#d1d5db" metalness={0.35} roughness={0.25} />
      </mesh>
      <mesh position={[0, 0, 0.05]} rotation={[0, 0, Math.PI / 2]}>
        <boxGeometry args={[0.055, 1.55, 0.16]} />
        <meshStandardMaterial color="#f3f4f6" metalness={0.25} roughness={0.28} />
      </mesh>
      <mesh position={[0, 0, -0.82]} rotation={[0, 0, Math.PI / 2]}>
        <boxGeometry args={[0.045, 0.65, 0.12]} />
        <meshStandardMaterial color="#f3f4f6" metalness={0.25} roughness={0.28} />
      </mesh>
      <mesh position={[0, 0.19, 0.35]}>
        <boxGeometry args={[0.09, 0.025, 0.45]} />
        <meshStandardMaterial color="#202A36" metalness={0.2} roughness={0.35} />
      </mesh>
    </group>
  );
}

export function PrivateJetScene() {
  return (
    <div className="pointer-events-none absolute inset-0 z-[1]">
      <Canvas camera={{ position: [0, 0, 5], fov: 38 }}>
        <ambientLight intensity={1.8} />
        <directionalLight position={[4, 3, 5]} intensity={2.4} />
        <pointLight position={[-3, -2, 3]} color="#ffffff" intensity={1.2} />
        <JetModel />
      </Canvas>
    </div>
  );
}

