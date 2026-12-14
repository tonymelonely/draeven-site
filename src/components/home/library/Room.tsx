"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { SHELF_X, SHELF_Y, SHELF_Z, WALL_Z } from "./layout";
import { canvas2d, shade, toTexture } from "./textures";
import type { ThemePalette } from "./types";

function makePlaster(theme: ThemePalette) {
  const S = 768;
  const { c, ctx } = canvas2d(S, S);
  const dark = theme.dark;
  ctx.fillStyle = dark ? "#232a34" : "#1c1814";
  ctx.fillRect(0, 0, S, S);

  // soft mottling
  for (let i = 0; i < 70; i++) {
    const x = Math.random() * S;
    const y = Math.random() * S;
    const r = 40 + Math.random() * 180;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(
      0,
      dark ? "rgba(110,125,142,0.16)" : "rgba(100,88,70,0.12)"
    );
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // fine plaster grain
  for (let i = 0; i < 4200; i++) {
    ctx.globalAlpha = 0.035 + Math.random() * 0.04;
    ctx.fillStyle = Math.random() > 0.5 ? "#000000" : "#e8dcc4";
    ctx.fillRect(Math.random() * S, Math.random() * S, 1.2, 1.2);
  }
  ctx.globalAlpha = 1;

  // subtle vertical panel seams
  ctx.strokeStyle = dark ? "rgba(0,0,0,0.18)" : "rgba(0,0,0,0.14)";
  ctx.lineWidth = 2;
  for (let x = S / 4; x < S; x += S / 4) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, S);
    ctx.stroke();
  }

  const t = toTexture(c, 6);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2.2, 1.5);
  return t;
}

function makeFloor(theme: ThemePalette) {
  const S = 768;
  const { c, ctx } = canvas2d(S, S);
  const dark = theme.dark;
  ctx.fillStyle = dark ? "#161218" : "#14100c";
  ctx.fillRect(0, 0, S, S);

  const plank = 48;
  for (let y = 0; y < S; y += plank) {
    const tone = shade(
      dark ? "#3a2c20" : "#3a2e22",
      (Math.random() - 0.5) * 0.12
    );
    ctx.fillStyle = tone;
    ctx.fillRect(0, y, S, plank - 2);

    // grain lines inside plank
    ctx.strokeStyle = "rgba(20,12,6,0.22)";
    ctx.lineWidth = 1;
    for (let i = 0; i < 5; i++) {
      const yy = y + 6 + Math.random() * (plank - 12);
      ctx.beginPath();
      ctx.moveTo(0, yy);
      for (let x = 0; x <= S; x += 24) {
        ctx.lineTo(x, yy + Math.sin(x * 0.02 + i) * 1.4);
      }
      ctx.stroke();
    }

    // plank seams + end joints
    ctx.fillStyle = "rgba(0,0,0,0.5)";
    ctx.fillRect(0, y + plank - 2, S, 2);
    for (let j = 0; j < 4; j++) {
      const jx = ((j + (y / plank) % 2) * S) / 4 + Math.random() * 8;
      ctx.fillStyle = "rgba(0,0,0,0.35)";
      ctx.fillRect(jx, y, 1.5, plank - 2);
    }
  }

  for (let i = 0; i < 2800; i++) {
    ctx.globalAlpha = 0.04;
    ctx.fillStyle = Math.random() > 0.5 ? "#000" : "#d4b890";
    ctx.fillRect(Math.random() * S, Math.random() * S, 1.4, 1.4);
  }
  ctx.globalAlpha = 1;

  const t = toTexture(c, 8);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2.8, 2.8);
  return t;
}

function makeWainscot(theme: ThemePalette) {
  const S = 512;
  const { c, ctx } = canvas2d(S, S);
  const dark = theme.dark;
  ctx.fillStyle = dark ? "#1a1e26" : "#18140e";
  ctx.fillRect(0, 0, S, S);

  const panelW = S / 3;
  for (let i = 0; i < 3; i++) {
    const x = i * panelW + 18;
    const y = 28;
    const w = panelW - 36;
    const h = S - 56;
    ctx.strokeStyle = dark ? "rgba(180,160,130,0.18)" : "rgba(160,140,110,0.16)";
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y, w, h);
    ctx.lineWidth = 1.2;
    ctx.strokeRect(x + 8, y + 8, w - 16, h - 16);
    const inset = ctx.createLinearGradient(x, y, x + w, y + h);
    inset.addColorStop(0, "rgba(255,230,190,0.04)");
    inset.addColorStop(1, "rgba(0,0,0,0.12)");
    ctx.fillStyle = inset;
    ctx.fillRect(x + 10, y + 10, w - 20, h - 20);
  }

  const t = toTexture(c, 4);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 1);
  return t;
}

/**
 * Reading room shell — back wall flush with the case, key light from the right.
 */
export function Room({ theme }: { theme: ThemePalette }) {
  const plaster = useMemo(() => makePlaster(theme), [theme]);
  const floorTex = useMemo(() => makeFloor(theme), [theme]);
  const wainscot = useMemo(() => makeWainscot(theme), [theme]);

  const wallTint = theme.dark ? "#6e7a88" : "#52483c";
  const floorTint = theme.dark ? "#a88864" : "#7a684e";
  const ceilTint = theme.dark ? "#10141a" : "#16120c";
  const trim = theme.dark ? "#3a3024" : "#4a3c2c";
  const wallY = 1.62 + SHELF_Y * 0.2;
  const floorY = -0.02 + SHELF_Y;

  return (
    <group>
      {/* Floor */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[SHELF_X * 0.25, floorY, 0.35]}
        receiveShadow
      >
        <planeGeometry args={[9.5, 7]} />
        <meshLambertMaterial map={floorTex} color={floorTint} />
      </mesh>

      {/* Soft rug under the shelf */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[SHELF_X, floorY + 0.004, SHELF_Z + 0.55]}
      >
        <planeGeometry args={[2.6, 1.5]} />
        <meshLambertMaterial
          color={theme.dark ? "#2a1e18" : "#3a2a20"}
          transparent
          opacity={0.72}
        />
      </mesh>

      {/* Back wall */}
      <mesh position={[SHELF_X * 0.2, wallY, WALL_Z]} receiveShadow>
        <planeGeometry args={[8.5, 3.9]} />
        <meshLambertMaterial map={plaster} color={wallTint} />
      </mesh>

      {/* Wainscot on back wall */}
      <mesh position={[SHELF_X * 0.2, 0.42 + SHELF_Y, WALL_Z + 0.012]}>
        <planeGeometry args={[8.5, 0.9]} />
        <meshLambertMaterial map={wainscot} color={shade(wallTint, -0.08)} />
      </mesh>

      {/* Left wall */}
      <mesh
        position={[-2.55, wallY, 0.2]}
        rotation={[0, Math.PI / 2.2, 0]}
        receiveShadow
      >
        <planeGeometry args={[5.2, 3.9]} />
        <meshLambertMaterial map={plaster} color={shade("#556070", -0.04)} />
      </mesh>

      {/* Right wall */}
      <mesh
        position={[3.6, wallY, 0.25]}
        rotation={[0, -Math.PI / 2.3, 0]}
        receiveShadow
      >
        <planeGeometry args={[5.4, 3.9]} />
        <meshLambertMaterial map={plaster} color={shade("#6e7a88", 0.06)} />
      </mesh>

      {/* Ceiling */}
      <mesh
        rotation={[Math.PI / 2, 0, 0]}
        position={[SHELF_X * 0.2, 3.05, 0.2]}
      >
        <planeGeometry args={[9, 6.5]} />
        <meshLambertMaterial color={ceilTint} />
      </mesh>

      {/* Ceiling beams */}
      {[-1.2, 0.4, 2.0].map((x) => (
        <mesh key={x} position={[SHELF_X * 0.2 + x, 2.98, 0.2]}>
          <boxGeometry args={[0.08, 0.07, 5.8]} />
          <meshLambertMaterial color={theme.dark ? "#2a2218" : "#32281c"} />
        </mesh>
      ))}

      {/* Baseboards */}
      <mesh position={[SHELF_X * 0.2, 0.05 + SHELF_Y, WALL_Z + 0.03]}>
        <boxGeometry args={[8.5, 0.12, 0.05]} />
        <meshLambertMaterial color={trim} />
      </mesh>
      <mesh
        position={[3.55, 0.05 + SHELF_Y, 0.25]}
        rotation={[0, -Math.PI / 2.3, 0]}
      >
        <boxGeometry args={[5.2, 0.12, 0.05]} />
        <meshLambertMaterial color={trim} />
      </mesh>
      <mesh
        position={[-2.5, 0.05 + SHELF_Y, 0.2]}
        rotation={[0, Math.PI / 2.2, 0]}
      >
        <boxGeometry args={[5, 0.12, 0.05]} />
        <meshLambertMaterial color={trim} />
      </mesh>

      {/* Chair rail */}
      <mesh position={[SHELF_X * 0.2, 0.88 + SHELF_Y, WALL_Z + 0.025]}>
        <boxGeometry args={[8.5, 0.04, 0.035]} />
        <meshLambertMaterial color={shade(trim, 0.08)} />
      </mesh>

      {/* Crown molding strip */}
      <mesh position={[SHELF_X * 0.2, 2.55, WALL_Z + 0.04]}>
        <boxGeometry args={[8.5, 0.06, 0.06]} />
        <meshLambertMaterial color={shade(trim, -0.05)} />
      </mesh>

      {/* Right window — the room's light source */}
      <group position={[3.52, 1.85, 0.15]} rotation={[0, -Math.PI / 2.3, 0]}>
        <mesh position={[0, 0, 0.01]}>
          <planeGeometry args={[1.7, 1.35]} />
          <meshBasicMaterial
            color={theme.dark ? "#ffe9c8" : "#fff2dc"}
            transparent
            opacity={0.48}
            depthWrite={false}
          />
        </mesh>
        <mesh position={[0, 0, 0.005]}>
          <planeGeometry args={[1.9, 1.55]} />
          <meshBasicMaterial
            color={theme.dark ? "#c9a878" : "#e8c89a"}
            transparent
            opacity={0.16}
            depthWrite={false}
          />
        </mesh>
        {/* mullions */}
        <mesh position={[0, 0, 0.015]}>
          <boxGeometry args={[0.04, 1.35, 0.02]} />
          <meshLambertMaterial color={trim} />
        </mesh>
        <mesh position={[0, 0, 0.015]}>
          <boxGeometry args={[1.7, 0.04, 0.02]} />
          <meshLambertMaterial color={trim} />
        </mesh>
        {/* frame */}
        <mesh position={[0, 0.7, 0.02]}>
          <boxGeometry args={[1.85, 0.07, 0.04]} />
          <meshLambertMaterial color={trim} />
        </mesh>
        <mesh position={[0, -0.7, 0.02]}>
          <boxGeometry args={[1.85, 0.07, 0.04]} />
          <meshLambertMaterial color={trim} />
        </mesh>
      </group>
    </group>
  );
}
