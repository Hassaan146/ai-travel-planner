"use client";

// Live 3D "celestial atlas" background rendered behind every page (glass morphism sits
// on top). One shared, performance-capped canvas: drifting starfield + a slowly rotating
// wireframe globe + an orbital ring, with subtle mouse parallax. Respects reduced-motion
// and is SSR-guarded (mounts only on the client).

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";

const REDUCED =
  typeof window !== "undefined" &&
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

function makeStarGeometry(count: number, spread: number, depth: number) {
  const geom = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (Math.random() - 0.5) * spread;
    pos[i * 3 + 1] = (Math.random() - 0.5) * spread;
    pos[i * 3 + 2] = -Math.random() * depth;
  }
  geom.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  return geom;
}

function Starfield() {
  const near = useRef<THREE.Points>(null);
  const far = useRef<THREE.Points>(null);
  const nearGeom = useMemo(() => makeStarGeometry(1100, 26, 14), []);
  const farGeom = useMemo(() => makeStarGeometry(900, 40, 24), []);

  useFrame((_, delta) => {
    if (REDUCED) return;
    if (near.current) near.current.rotation.z += delta * 0.012;
    if (far.current) far.current.rotation.z += delta * 0.005;
  });

  return (
    <group>
      <points ref={far} geometry={farGeom}>
        <pointsMaterial size={0.05} color="#7c9cff" transparent opacity={0.5} sizeAttenuation />
      </points>
      <points ref={near} geometry={nearGeom}>
        <pointsMaterial size={0.07} color="#dbe8ff" transparent opacity={0.85} sizeAttenuation />
      </points>
    </group>
  );
}

function Globe() {
  const group = useRef<THREE.Group>(null);
  const globeGeom = useMemo(() => new THREE.IcosahedronGeometry(2.1, 2), []);
  const ringGeom = useMemo(() => new THREE.TorusGeometry(3.05, 0.012, 8, 140), []);

  useFrame((_, delta) => {
    if (REDUCED || !group.current) return;
    group.current.rotation.y += delta * 0.06;
  });

  return (
    <group ref={group} position={[2.4, -0.3, -1]} rotation={[0.5, 0, 0.18]}>
      <mesh geometry={globeGeom}>
        <meshBasicMaterial color="#5eead4" wireframe transparent opacity={0.16} />
      </mesh>
      <mesh geometry={globeGeom} scale={0.6}>
        <meshBasicMaterial color="#7c9cff" wireframe transparent opacity={0.1} />
      </mesh>
      <mesh geometry={ringGeom} rotation={[Math.PI / 2.1, 0.2, 0]}>
        <meshBasicMaterial color="#e8c477" transparent opacity={0.22} />
      </mesh>
    </group>
  );
}

function Parallax({ children }: { children: React.ReactNode }) {
  const group = useRef<THREE.Group>(null);
  const target = useRef({ x: 0, y: 0 });
  const { size } = useThree();

  useEffect(() => {
    if (REDUCED) return;
    const onMove = (e: PointerEvent) => {
      target.current.x = (e.clientX / size.width - 0.5) * 0.35;
      target.current.y = (e.clientY / size.height - 0.5) * 0.35;
    };
    window.addEventListener("pointermove", onMove);
    return () => window.removeEventListener("pointermove", onMove);
  }, [size.width, size.height]);

  useFrame(() => {
    if (!group.current) return;
    group.current.rotation.y += (target.current.x - group.current.rotation.y) * 0.04;
    group.current.rotation.x += (-target.current.y - group.current.rotation.x) * 0.04;
  });

  return <group ref={group}>{children}</group>;
}

export function LiveBackground() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return null;

  return (
    <div className="bg-canvas" aria-hidden="true">
      <Canvas
        camera={{ position: [0, 0, 6], fov: 55 }}
        dpr={[1, 1.5]}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
        frameloop={REDUCED ? "demand" : "always"}
      >
        <Parallax>
          <Starfield />
          <Globe />
        </Parallax>
      </Canvas>
    </div>
  );
}
