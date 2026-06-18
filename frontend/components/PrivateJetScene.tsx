"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { Group } from "three";

function JetModel() {
  const group = useRef<Group>(null);

  useFrame(({ clock }) => {
    if (!group.current) return;
    const t = clock.getElapsedTime();
    group.current.position.x = ((t * 1.25) % 8) - 4;
    group.current.position.y = Math.sin(t * 1.4) * 0.18;
    group.current.rotation.z = Math.sin(t * 1.2) * 0.05;
  });

  return (
    <group ref={group} rotation={[0.08, -0.28, 0.02]} scale={0.58}>
      <mesh>
        <capsuleGeometry args={[0.16, 1.7, 12, 24]} />
        <meshStandardMaterial color="#f8fafc" metalness={0.25} roughness={0.34} transparent opacity={0.62} />
      </mesh>
      <mesh position={[0, 0, -0.92]}>
        <boxGeometry args={[0.12, 0.12, 0.45]} />
        <meshStandardMaterial color="#d1d5db" metalness={0.25} roughness={0.34} transparent opacity={0.58} />
      </mesh>
      <mesh position={[0, 0, 0.05]} rotation={[0, 0, Math.PI / 2]}>
        <boxGeometry args={[0.055, 1.55, 0.16]} />
        <meshStandardMaterial color="#f3f4f6" metalness={0.18} roughness={0.36} transparent opacity={0.54} />
      </mesh>
      <mesh position={[0, 0, -0.82]} rotation={[0, 0, Math.PI / 2]}>
        <boxGeometry args={[0.045, 0.65, 0.12]} />
        <meshStandardMaterial color="#f3f4f6" metalness={0.18} roughness={0.36} transparent opacity={0.5} />
      </mesh>
      <mesh position={[0, 0.19, 0.35]}>
        <boxGeometry args={[0.09, 0.025, 0.45]} />
        <meshStandardMaterial color="#202A36" metalness={0.12} roughness={0.4} transparent opacity={0.58} />
      </mesh>
    </group>
  );
}

export function PrivateJetScene() {
  return (
    <div className="pointer-events-none absolute inset-0 z-[1] opacity-70">
      <Canvas camera={{ position: [0, 0, 5], fov: 38 }}>
        <ambientLight intensity={1.8} />
        <directionalLight position={[4, 3, 5]} intensity={2.4} />
        <pointLight position={[-3, -2, 3]} color="#ffffff" intensity={1.2} />
        <JetModel />
      </Canvas>
    </div>
  );
}
