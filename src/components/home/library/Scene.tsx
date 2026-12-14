"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect } from "react";
import * as THREE from "three";
import { OPEN_CENTER, SHELF_X, SHELF_Y, SHELF_YAW, SHELF_Z } from "./layout";
import { Room } from "./Room";
import { Shelf } from "./Shelf";
import type { LibraryBookData, ThemePalette } from "./types";

function AdaptiveQuality() {
  const setDpr = useThree((state) => state.setDpr);

  useEffect(() => {
    const levels = [1.5, 1.25, 1.1, 1.0, 0.95];
    let index = 0;
    let frames = 0;
    let start = performance.now();
    let raf = 0;

    setDpr(Math.min(window.devicePixelRatio || 1, levels[0]!));

    const tick = () => {
      frames += 1;
      const now = performance.now();
      const span = now - start;
      if (span > 1000) {
        const fps = (frames * 1000) / span;
        let next = index;
        if (fps < 16) next = Math.min(index + 2, levels.length - 1);
        else if (fps < 26) next = Math.min(index + 1, levels.length - 1);
        if (next !== index) {
          index = next;
          setDpr(Math.min(window.devicePixelRatio || 1, levels[index]!));
        }
        frames = 0;
        start = now;
      }
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [setDpr]);

  return null;
}

function Rig({ zoom }: { zoom: number }) {
  const camera = useThree((state) => state.camera);
  const pointer = useThree((state) => state.pointer);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const zIntro = 3.15;
    const zZoom = 2.4;
    const baseZ = THREE.MathUtils.lerp(zIntro, zZoom, zoom);

    // Stay on the shelf. Opening a book must not dolly the camera.
    const lookX = SHELF_X;
    const lookY = 0.62 + SHELF_Y;
    const lookZ = SHELF_Z + 0.05;

    const tx = SHELF_X + 0.08 + pointer.x * 0.02 * (1 - zoom * 0.35);
    const ty = 0.74 + pointer.y * 0.012;
    const tz = baseZ;

    camera.position.x = THREE.MathUtils.damp(camera.position.x, tx, 3.6, dt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, ty, 3.6, dt);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, tz, 3.6, dt);
    camera.lookAt(lookX, lookY, lookZ);
  });

  return null;
}

/** Lights never jump when a book opens — no flash / “reload” feel. */
function Lights({ theme }: { theme: ThemePalette }) {
  const key = theme.dark ? "#f6e4c4" : "#ffe8c4";

  return (
    <>
      <hemisphereLight
        args={[
          theme.dark ? "#4a5564" : "#7a6a56",
          theme.dark ? "#0a0c10" : "#120e0a",
          theme.dark ? 0.3 : 0.4,
        ]}
      />

      <directionalLight
        position={[-2.4, 2.0, 1.4]}
        intensity={theme.dark ? 0.24 : 0.32}
        color={theme.dark ? "#6a7a88" : "#b0a088"}
      />

      <spotLight
        position={[3.6, 3.2, 0.2]}
        angle={0.5}
        penumbra={0.58}
        intensity={theme.dark ? 52 : 44}
        color={key}
        distance={14}
        decay={1.4}
      >
        <object3D
          attach="target"
          position={[SHELF_X, 0.65 + SHELF_Y, SHELF_Z]}
        />
      </spotLight>

      <pointLight
        position={[3.25, 2.45, 0.45]}
        intensity={theme.dark ? 14 : 11}
        color={key}
        distance={7.5}
        decay={2}
      />

      <pointLight
        position={[SHELF_X, 1.7, 1.65]}
        intensity={theme.dark ? 6 : 5}
        color="#e8e0d4"
        distance={6}
        decay={2}
      />

      {/* Soft read light always on — aimed at screen center */}
      <spotLight
        position={[OPEN_CENTER.x, OPEN_CENTER.y + 1.1, OPEN_CENTER.z + 1.2]}
        angle={0.45}
        penumbra={0.75}
        intensity={10}
        color="#fff8ea"
        distance={4.5}
        decay={2}
      >
        <object3D
          attach="target"
          position={[OPEN_CENTER.x, OPEN_CENTER.y, OPEN_CENTER.z]}
        />
      </spotLight>
    </>
  );
}

export function LibraryScene({
  books,
  theme,
  openIndex,
  zoom,
  interactive,
  onSelect,
  onClose,
}: {
  books: LibraryBookData[];
  theme: ThemePalette;
  openIndex: number | null;
  zoom: number;
  interactive: boolean;
  onSelect: (index: number) => void;
  onClose: () => void;
}) {
  const bg = theme.dark ? "#0b0e14" : "#120e0a";

  return (
    <Canvas
      camera={{
        position: [SHELF_X + 0.08, 0.78, 3.15],
        fov: 34,
        near: 0.02,
        far: 28,
      }}
      dpr={[1, 1.75]}
      gl={{
        antialias: true,
        alpha: false,
        powerPreference: "high-performance",
      }}
      onPointerMissed={() => {
        if (openIndex != null) onClose();
      }}
      onCreated={({ gl, camera }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = theme.dark ? 1.12 : 1.15;
        camera.lookAt(SHELF_X, 0.72 + SHELF_Y, SHELF_Z);
      }}
      style={{ width: "100%", height: "100%" }}
    >
      <AdaptiveQuality />
      <Rig zoom={zoom} />
      <Lights theme={theme} />
      <color attach="background" args={[bg]} />
      <fog attach="fog" args={[bg, 8, 18]} />

      <Room theme={theme} />

      <group
        position={[SHELF_X, SHELF_Y, SHELF_Z]}
        rotation={[0, SHELF_YAW, 0]}
      >
        <Shelf
          books={books}
          theme={theme}
          openIndex={openIndex}
          onSelect={onSelect}
          interactive={interactive}
        />
      </group>
    </Canvas>
  );
}
