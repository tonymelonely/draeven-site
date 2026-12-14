"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { OPEN_CENTER, SHELF_YAW } from "./layout";
import { makeBoard, makeCover, makeSpine } from "./textures";
import { PAGE_REV, makeEndpaper, makePage, makePageEdges } from "./paper";
import type { ShelfItem } from "./types";

const COVER_T = 0.008;
const PAGE_GAP = 0.004;
const _world = new THREE.Vector3();
const _local = new THREE.Vector3();

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smooth = (x: number) => x * x * (3 - 2 * x);

const GUTTER = 0.19;

function curveZ(u: number, dip: number) {
  const g = Math.max(0, 1 - u / GUTTER);
  const sink = g * g * (3 - 2 * g) * dip;
  const f = Math.max(0, (u - 0.66) / 0.34);
  return -sink + f * f * 0.0014;
}

function pageGrid({
  x0,
  x1,
  h,
  z,
  dip,
  nx = 46,
  ny = 4,
}: {
  x0: number;
  x1: number;
  h: number;
  z: number;
  dip: number;
  nx?: number;
  ny?: number;
}) {
  const geo = new THREE.BufferGeometry();
  const positions = new Float32Array((nx + 1) * (ny + 1) * 3);
  const uvs = new Float32Array((nx + 1) * (ny + 1) * 2);
  const index: number[] = [];
  let p = 0;
  let q = 0;

  for (let j = 0; j <= ny; j++) {
    for (let i = 0; i <= nx; i++) {
      const u = i / nx;
      const v = j / ny;
      const bow = 0.0014 * Math.pow(2 * v - 1, 4);
      positions[p++] = x0 + (x1 - x0) * u;
      positions[p++] = (v - 0.5) * h;
      positions[p++] = z + curveZ(u, dip) + bow;
      uvs[q++] = u;
      uvs[q++] = v;
    }
  }
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const a = j * (nx + 1) + i;
      index.push(a, a + 1, a + nx + 1, a + 1, a + nx + 2, a + nx + 1);
    }
  }

  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return geo;
}

function blockGeometry({
  x0,
  w,
  h,
  t,
  dip,
  nx = 28,
  rows = 6,
}: {
  x0: number;
  w: number;
  h: number;
  t: number;
  dip: number;
  nx?: number;
  rows?: number;
}) {
  const halfH = h / 2;
  const zb = -t / 2;
  const topAt = (u: number) => t / 2 + curveZ(u, dip);
  const bulge = Math.min(0.0045, t * 0.1);

  type Pt = { x: number; y: number; z: number; s: number };
  type Rail = { pts: Pt[]; out: [number, number]; repU: number; repV: number };

  const build = (rails: Rail[]) => {
    const pos: number[] = [];
    const uv: number[] = [];
    const idx: number[] = [];

    for (const rail of rails) {
      const base = pos.length / 3;
      const n = rail.pts.length;

      for (let i = 0; i < n; i++) {
        const pt = rail.pts[i]!;
        for (let k = 0; k <= rows; k++) {
          const v = k / rows;
          pos.push(
            pt.x + rail.out[0] * Math.sin(Math.PI * v),
            pt.y + rail.out[1] * Math.sin(Math.PI * v),
            pt.z + (zb - pt.z) * v
          );
          uv.push(pt.s * rail.repU, v * rail.repV);
        }
      }

      for (let i = 0; i < n - 1; i++) {
        for (let k = 0; k < rows; k++) {
          const a = base + i * (rows + 1) + k;
          const b = a + 1;
          const c = a + rows + 1;
          const d = c + 1;
          idx.push(a, b, c, c, b, d);
        }
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return geo;
  };

  const headOrTail = (y: number) => {
    const pts: Pt[] = [];
    for (let i = 0; i <= nx; i++) {
      const s = i / nx;
      pts.push({ x: x0 + w * s, y, z: topAt(s), s });
    }
    return pts;
  };

  const fore: Pt[] = [];
  for (let i = 0; i <= 6; i++) {
    const s = i / 6;
    fore.push({ x: x0 + w, y: -halfH + h * s, z: topAt(1), s });
  }

  const spine: Pt[] = [];
  for (let i = 0; i <= 6; i++) {
    const s = i / 6;
    spine.push({ x: x0, y: -halfH + h * s, z: topAt(0), s });
  }

  const edges = build([
    { pts: headOrTail(-halfH), out: [0, -bulge], repU: w / 0.05, repV: 18 },
    { pts: headOrTail(halfH), out: [0, bulge], repU: w / 0.05, repV: 18 },
    { pts: fore, out: [bulge, 0], repU: h / 0.05, repV: 18 },
  ]);
  const wall = build([{ pts: spine, out: [0, 0], repU: h / 0.05, repV: 8 }]);

  return { edges, wall };
}

export function Book({
  item,
  active,
  locked,
  onSelect,
  readOffset = [0, 0] as [number, number],
}: {
  item: ShelfItem;
  active: boolean;
  locked: boolean;
  onSelect: (index: number) => void;
  /** World XY bias so open books face the camera when the shelf is offset. */
  readOffset?: [number, number];
}) {
  const { data, index, w, h, t, position, rotationY } = item;
  const group = useRef<THREE.Group>(null);
  const coverRef = useRef<THREE.Group>(null);
  const prog = useRef(0);
  const hoverAmt = useRef(0);
  const [hovered, setHovered] = useState(false);
  const [pages, setPages] = useState<{
    right: THREE.Texture;
    left: THREE.Texture;
  } | null>(null);

  const clothTex = useMemo(() => makeBoard(data), [data])
  const coverTex = useMemo(() => makeCover(data), [data])
  const spineTex = useMemo(() => makeSpine(data), [data])
  const endpaperTex = useMemo(() => makeEndpaper(data), [data])
  const edgeTex = useMemo(() => makePageEdges(), [])

  // Thin board lip only — the leaf covers the inside cover, like a real spread
  const pageW = w - 0.008
  const pageH = h - 0.012
  const pagesHalf = t / 2
  const dip = Math.min(0.013, Math.max(0.007, t * 0.2))

  const topGeo = useMemo(
    () =>
      pageGrid({
        x0: -w / 2,
        x1: -w / 2 + pageW,
        h: pageH,
        z: pagesHalf,
        dip,
      }),
    [pageW, pageH, pagesHalf, dip, w],
  )
  const block = useMemo(
    () => blockGeometry({ x0: -w / 2, w: pageW, h: pageH, t, dip }),
    [pageW, pageH, t, dip, w],
  )
  // the leaf on the board has nowhere to dip to, so it only lifts a hair
  const leftPageGeo = useMemo(
    () => pageGrid({ x0: 0, x1: pageW, h: pageH, z: -PAGE_GAP, dip: 0.0015 }),
    [pageW, pageH],
  )

  useEffect(() => () => {
    topGeo.dispose()
    block.edges.dispose()
    block.wall.dispose()
    leftPageGeo.dispose()
  }, [topGeo, block, leftPageGeo])

  useEffect(() => {
    if (!active) {
      setPages(null);
      return;
    }
    setPages({
      right: makePage(data, "code", "right"),
      left: makePage(data, "title", "left"),
    });
  }, [active, data, PAGE_REV]);

  useEffect(
    () => () => {
      document.body.style.cursor = "auto";
    },
    []
  );

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.06);
    const g = group.current;
    if (!g) return;

    const rate = active ? 1 / 0.85 : 1 / 0.7;
    prog.current = clamp01(prog.current + (active ? rate : -rate) * dt);
    const p = prog.current;

    const travelP = smooth(clamp01(p / 0.62));
    const coverP = smooth(clamp01((p - 0.38) / 0.62));

    hoverAmt.current = THREE.MathUtils.damp(
      hoverAmt.current,
      hovered && !locked && !active ? 1 : 0,
      8,
      dt
    );

    const aspect = state.size.width / state.size.height;
    const cam = state.camera as THREE.PerspectiveCamera;
    const dist = Math.max(0.4, cam.position.z - OPEN_CENTER.z);
    const visH = 2 * dist * Math.tan((cam.fov * Math.PI) / 360);
    const visW = visH * aspect;
    const openScale = Math.min(
      (0.5 * visH) / h,
      (0.84 * visW) / (w * 1.95),
      2.4
    );

    /*
      Open-book visual center is the gutter (spine), at local x = -w/2.
      With faceYaw cancelling the shelf, book local X ≈ world X.
      So group world.x = OPEN_CENTER.x + openScale*(w/2) puts the gutter at center.
      Slight left bias (-0.04) so the two pages read balanced mid-frame.
    */
    _world.set(
      OPEN_CENTER.x + openScale * (w * 0.5) - 0.04 + readOffset[0],
      OPEN_CENTER.y + readOffset[1],
      OPEN_CENTER.z
    );
    if (g.parent) g.parent.worldToLocal(_local.copy(_world));
    else _local.copy(_world);

    const lift = 0.012 * hoverAmt.current * (1 - travelP);

    g.position.x = position[0] + (_local.x - position[0]) * travelP;
    g.position.y =
      position[1] + lift + (_local.y - position[1]) * travelP;
    g.position.z = position[2] + (_local.z - position[2]) * travelP;

    // Cancel parent shelf yaw so the open book faces the camera square-on
    const faceY = -SHELF_YAW;
    g.rotation.x = 0.008 * travelP;
    g.rotation.y = rotationY + (faceY - rotationY) * travelP;
    g.rotation.z = 0;
    g.scale.setScalar(1 + (openScale - 1) * travelP);

    if (coverRef.current) {
      coverRef.current.rotation.y = -Math.PI * 0.998 * coverP;
      coverRef.current.rotation.x = 0.016 * coverP;
    }
  });

  const handleOver = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    setHovered(true);
    if (!locked) document.body.style.cursor = "pointer";
  };

  const handleOut = () => {
    setHovered(false);
    document.body.style.cursor = "auto";
  };

  const handleClick = (e: { stopPropagation: () => void }) => {
    e.stopPropagation();
    if (locked && !active) return;
    document.body.style.cursor = "auto";
    onSelect(index);
  };

  return (
    <group
      ref={group}
      position={position}
      rotation={[0, rotationY, 0]}
      onPointerOver={handleOver}
      onPointerOut={handleOut}
      onClick={handleClick}
    >
      {/* back board, under the page block */}
      <mesh position={[0, 0, -(pagesHalf + COVER_T / 2 + PAGE_GAP)]}>
        <boxGeometry args={[w, h, COVER_T]} />
        <meshLambertMaterial map={clothTex} color="#f0e4d2" />
      </mesh>

      {/* the page block that lies open on the right */}
      <mesh geometry={topGeo}>
        <meshBasicMaterial
          key={pages ? "right" : "blank"}
          map={pages ? pages.right : undefined}
          color={pages ? "#ffffff" : "#e7dcc8"}
        />
      </mesh>
      <mesh geometry={block.edges}>
        <meshPhongMaterial
          map={edgeTex}
          color="#f0e2c8"
          emissive="#2a2016"
          side={THREE.DoubleSide}
          shininess={5}
          specular="#1c150e"
        />
      </mesh>
      <mesh geometry={block.wall}>
        <meshLambertMaterial map={clothTex} color="#f0e4d2" />
      </mesh>

      {/* spine sits behind the leaves so it does not split the open spread */}
      <mesh position={[-w / 2 + 0.002, 0, -(pagesHalf + COVER_T)]}>
        <boxGeometry args={[0.006, h, t]} />
        <meshLambertMaterial map={clothTex} color="#f0e4d2" />
      </mesh>
      <mesh
        position={[-w / 2 - 0.0012, 0, -(pagesHalf + COVER_T)]}
        rotation={[0, -Math.PI / 2, 0]}
      >
        <planeGeometry args={[t * 0.92, h * 0.94]} />
        <meshLambertMaterial map={spineTex} />
      </mesh>

      {/* the front board, hinged on the page plane */}
      <group ref={coverRef} position={[-w / 2, 0, pagesHalf]}>
        <mesh position={[w / 2, 0, COVER_T / 2]}>
          <boxGeometry args={[w, h, COVER_T]} />
          <meshLambertMaterial attach="material-0" map={clothTex} color="#f0e4d2" />
          <meshLambertMaterial attach="material-1" map={clothTex} color="#cbb89a" />
          <meshLambertMaterial attach="material-2" map={clothTex} color="#f0e4d2" />
          <meshLambertMaterial attach="material-3" map={clothTex} color="#e6d4bc" />
          <meshLambertMaterial attach="material-4" map={clothTex} color="#f0e4d2" />
          <meshLambertMaterial attach="material-5" map={endpaperTex} />
        </mesh>

        {/* the cover art on the outside */}
        <mesh position={[w / 2, 0, COVER_T + 0.0008]}>
          <planeGeometry args={[w, h]} />
          <meshBasicMaterial map={coverTex} />
        </mesh>

        {/* the leaf that flies over with the board and lies open on the left */}
        <mesh geometry={leftPageGeo} position={[0, 0, 0]}>
          <meshBasicMaterial
            key={pages ? "left" : "blank"}
            map={pages ? pages.left : undefined}
            color={pages ? "#ffffff" : "#e7dcc8"}
            side={THREE.DoubleSide}
          />
        </mesh>
      </group>
    </group>
  )
}
