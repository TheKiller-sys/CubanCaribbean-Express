"use client";

import { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { useReducedMotion } from "framer-motion";
import * as THREE from "three";

/**
 * Elemento 3D del hero: red de nodos logísticos (esferas + líneas).
 * Uso deliberadamente contenido: comunica red internacional sin ruido visual.
 * Respeta prefers-reduced-motion (render estático si está activo).
 */
function Network({ animate }: { animate: boolean }) {
  const group = useRef<THREE.Group>(null);

  const { positions, lineGeometry } = useMemo(() => {
    const count = 26;
    const points: THREE.Vector3[] = [];
    for (let i = 0; i < count; i++) {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / count);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const r = 2.15;
      points.push(
        new THREE.Vector3(
          r * Math.sin(phi) * Math.cos(theta),
          r * Math.cos(phi) * 0.72,
          r * Math.sin(phi) * Math.sin(theta),
        ),
      );
    }

    const pairs: THREE.Vector3[] = [];
    for (let i = 0; i < points.length; i++) {
      for (let j = i + 1; j < points.length; j++) {
        if (points[i].distanceTo(points[j]) < 1.45) {
          pairs.push(points[i], points[j]);
        }
      }
    }

    const geo = new THREE.BufferGeometry().setFromPoints(pairs);
    return { positions: points, lineGeometry: geo };
  }, []);

  useFrame((state) => {
    if (!animate || !group.current) return;
    const t = state.clock.getElapsedTime();
    group.current.rotation.y = t * 0.11;
    group.current.rotation.x = Math.sin(t * 0.22) * 0.09;
  });

  return (
    <group ref={group}>
      {positions.map((pos, index) => (
        <mesh key={index} position={pos}>
          <sphereGeometry args={[index % 7 === 0 ? 0.055 : 0.032, 16, 16]} />
          <meshBasicMaterial color={index % 7 === 0 ? "#4ce7f5" : "#6fb2ff"} transparent opacity={0.9} />
        </mesh>
      ))}
      <lineSegments geometry={lineGeometry}>
        <lineBasicMaterial color="#3d8dff" transparent opacity={0.18} />
      </lineSegments>
    </group>
  );
}

export default function HeroVisual({ className }: { className?: string }) {
  const reduced = useReducedMotion();

  return (
    <div className={className} aria-hidden>
      <Canvas
        dpr={[1, 1.75]}
        camera={{ position: [0, 0.6, 6.4], fov: 42 }}
        gl={{ antialias: true, alpha: true }}
        frameloop={reduced ? "demand" : "always"}
      >
        <ambientLight intensity={0.7} />
        <pointLight position={[4, 6, 4]} intensity={40} color="#4ce7f5" />
        <Network animate={!reduced} />
      </Canvas>
    </div>
  );
}
