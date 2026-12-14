"use client";

import { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { BOOKS_PER_SHELF } from "./catalog";
import { makeBookAtlas, makeWood } from "./textures";
import { Book } from "./Book";
import type {
  AtlasRect,
  BookAtlas,
  LibraryBookData,
  ShelfItem,
  ThemePalette,
} from "./types";

/** Slightly larger case so the books have room and presence. */
export const CASE_W = 2.52;
export const CASE_H = 1.72;
export const CASE_D = 0.42;
const PANEL = 0.055;
const INNER = CASE_W - PANEL * 2;
const FRONT = CASE_D / 2;

/** Three decks with room for taller books. */
const FLOORS = [0.055, 0.58, 1.12];
const PER_SHELF = BOOKS_PER_SHELF;

function mulberry32(a: number) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildLayout(books: LibraryBookData[]): ShelfItem[] {
  const rnd = mulberry32(20261123);
  const all: ShelfItem[] = [];

  FLOORS.forEach((floorY, shelf) => {
    const items: {
      data: LibraryBookData;
      w: number;
      h: number;
      t: number;
      interactive: boolean;
    }[] = [];
    for (let i = 0; i < PER_SHELF; i++) {
      const data = books[shelf * PER_SHELF + i];
      if (!data) continue;
      const interactive = Boolean(data.chapterId);
      items.push({
        data,
        // Deeper + taller + thicker spines so titles stay readable
        // Page width closer to a real book so the open spread is wider than it is tall
        w: interactive ? 0.26 + rnd() * 0.02 : 0.142 + rnd() * 0.04,
        h: interactive ? 0.34 + rnd() * 0.02 : 0.3 + rnd() * 0.08,
        t: interactive ? 0.056 + rnd() * 0.014 : 0.038 + rnd() * 0.034,
        interactive,
      });
    }

    const gap = 0.004;
    const rawT = items.reduce((sum, it) => sum + it.t, 0);
    const pad = 0.02;
    const usable = INNER - pad;
    const gapTotal = gap * Math.max(0, items.length - 1);
    const scale = (usable - gapTotal) / Math.max(rawT, 0.001);

    let cursor = -usable / 2;
    items.forEach((it) => {
      const tt = it.t * scale;
      const x = cursor + tt / 2;
      cursor += tt + gap;
      const z = 0.16 - it.w / 2 + (rnd() - 0.5) * 0.01;
      const y = floorY + it.h / 2 + 0.002;

      all.push({
        ...it,
        t: tt,
        index: all.length,
        position: [x, y, z],
        rotationY: Math.PI / 2 + (rnd() - 0.5) * 0.014,
        bounds: {
          x0: x - tt / 2 - 0.003,
          x1: x + tt / 2 + 0.003,
          z0: z - it.w / 2 - 0.005,
          z1: z + it.w / 2 + 0.005,
        },
      });
    });
  });

  return all;
}

function bookGeometry(item: ShelfItem, atlas: BookAtlas) {
  const { data, w, h, t, position, rotationY, index } = item;
  const geo = new THREE.BoxGeometry(w, h, t);
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  const colors = new Float32Array(24 * 3);
  const cell = atlas.cells[index]!;

  const setFace = (face: number, rect: AtlasRect) => {
    const pts = [
      [rect.u0, rect.v1],
      [rect.u1, rect.v1],
      [rect.u0, rect.v0],
      [rect.u1, rect.v0],
    ];
    for (let i = 0; i < 4; i++)
      uv.setXY(face * 4 + i, pts[i]![0]!, pts[i]![1]!);
  };

  const cloth = new THREE.Color(data.color);
  const white = new THREE.Color("#ffffff");
  const cream = new THREE.Color("#f0e6d0");

  const paint = (face: number, c: THREE.Color, bottomMul = 1) => {
    for (let i = 0; i < 4; i++) {
      const k = i < 2 ? 1 : bottomMul;
      colors[(face * 4 + i) * 3] = c.r * k;
      colors[(face * 4 + i) * 3 + 1] = c.g * k;
      colors[(face * 4 + i) * 3 + 2] = c.b * k;
    }
  };

  setFace(0, atlas.white);
  paint(0, cloth, 0.7);
  setFace(1, cell);
  paint(1, white, 1);
  setFace(2, atlas.cream);
  paint(2, cream);
  setFace(3, atlas.white);
  paint(3, cloth, 0.52);
  setFace(4, atlas.white);
  paint(4, cloth, 0.84);
  setFace(5, atlas.white);
  paint(5, cloth, 0.76);

  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geo.rotateY(rotationY);
  geo.translate(position[0], position[1], position[2]);
  return geo;
}

function buildMerged(items: ShelfItem[], atlas: BookAtlas, exclude: number[]) {
  const geometries: THREE.BufferGeometry[] = [];
  for (const item of items) {
    if (exclude.includes(item.index)) continue;
    geometries.push(bookGeometry(item, atlas));
  }
  if (geometries.length === 0) return null;
  const merged = mergeGeometries(geometries, false);
  geometries.forEach((g) => g.dispose());
  return merged;
}

export function Shelf({
  books,
  theme,
  openIndex,
  onSelect,
  interactive,
}: {
  books: LibraryBookData[];
  theme: ThemePalette;
  openIndex: number | null;
  onSelect: (index: number) => void;
  interactive: boolean;
}) {
  // Stable atlas — only rebuild if book COUNT / spine labels change, not on open
  const atlasKey = useMemo(
    () =>
      books
        .map((b) => `${b.chapterId ?? ""}:${b.title}:${b.color}`)
        .join("|"),
    [books]
  );

  const atlas = useMemo(() => {
    try {
      return makeBookAtlas(books);
    } catch (err) {
      console.error("[library] atlas failed", err);
      return makeBookAtlas(books.slice(0, 24));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [atlasKey]);

  const woodV = useMemo(() => makeWood(true, theme), [theme.dark]);
  const woodH = useMemo(() => makeWood(false, theme), [theme.dark]);
  const items = useMemo(() => buildLayout(books), [atlasKey]);

  const interactiveIds = useMemo(
    () => items.filter((it) => it.interactive).map((it) => it.index),
    [items]
  );

  const merged = useMemo(
    () => buildMerged(items, atlas, interactiveIds),
    [items, atlas, interactiveIds]
  );

  useEffect(() => {
    return () => {
      if (merged) merged.dispose();
    };
  }, [merged]);

  const [hover, setHover] = useState<number | null>(null);
  const open = openIndex != null;

  const findBook = (point: THREE.Vector3, object: THREE.Object3D) => {
    const local = object.worldToLocal(point.clone());
    const pad = 0.012;
    return items.find(
      (it) =>
        it.interactive &&
        local.x >= it.bounds.x0 - pad &&
        local.x <= it.bounds.x1 + pad &&
        local.z >= it.bounds.z0 - pad &&
        local.z <= it.bounds.z1 + pad
    );
  };

  const handleMove = (event: {
    point: THREE.Vector3;
    object: THREE.Object3D;
  }) => {
    if (open || !interactive) return;
    const hit = findBook(event.point, event.object);
    const next = hit ? hit.index : null;
    if (next !== hover) setHover(next);
    document.body.style.cursor = hit ? "pointer" : "auto";
  };

  const handleOut = () => {
    setHover(null);
    document.body.style.cursor = "auto";
  };

  const handleClick = (event: {
    point: THREE.Vector3;
    object: THREE.Object3D;
    stopPropagation: () => void;
  }) => {
    if (!interactive) return;
    const hit = findBook(event.point, event.object);
    if (!hit) return;
    event.stopPropagation();
    document.body.style.cursor = "auto";
    onSelect(hit.index);
  };

  const hovered = hover == null ? null : items[hover];
  const woodTint = theme.dark ? "#c9a27a" : "#a88868";
  const trimTint = theme.dark ? "#d4b48c" : "#e2d0b4";
  const shelfBoards = FLOORS.slice(1).map((y) => y - 0.018);

  return (
    <group>
      <group>
        <mesh position={[0, CASE_H / 2, -FRONT + 0.01]}>
          <boxGeometry args={[CASE_W - 0.004, CASE_H, 0.034]} />
          <meshLambertMaterial map={woodV} color={woodTint} />
        </mesh>

        {[-1, 1].map((side) => (
          <mesh
            key={side}
            position={[side * (CASE_W / 2 - PANEL / 2), CASE_H / 2, 0]}
          >
            <boxGeometry args={[PANEL, CASE_H, CASE_D]} />
            <meshLambertMaterial map={woodV} color={woodTint} />
          </mesh>
        ))}

        <mesh position={[0, 0.032, 0]}>
          <boxGeometry args={[CASE_W, 0.064, CASE_D]} />
          <meshLambertMaterial map={woodH} color={woodTint} />
        </mesh>

        <mesh position={[0, CASE_H - 0.02, 0]}>
          <boxGeometry args={[CASE_W, 0.04, CASE_D]} />
          <meshLambertMaterial map={woodH} color={woodTint} />
        </mesh>

        {shelfBoards.map((y) => (
          <mesh key={y} position={[0, y, -0.008]}>
            <boxGeometry args={[INNER, 0.036, CASE_D - 0.02]} />
            <meshLambertMaterial map={woodH} color={woodTint} />
          </mesh>
        ))}

        {shelfBoards.map((y) => (
          <mesh key={`lip-${y}`} position={[0, y + 0.014, FRONT - 0.045]}>
            <boxGeometry args={[INNER - 0.01, 0.014, 0.02]} />
            <meshLambertMaterial map={woodH} color={trimTint} />
          </mesh>
        ))}

        <mesh position={[0, 0.01, 0.01]}>
          <boxGeometry args={[CASE_W + 0.07, 0.034, CASE_D + 0.032]} />
          <meshLambertMaterial map={woodH} color={trimTint} />
        </mesh>
        <mesh position={[0, CASE_H + 0.014, 0.01]}>
          <boxGeometry args={[CASE_W + 0.08, 0.032, CASE_D + 0.055]} />
          <meshLambertMaterial map={woodH} color={trimTint} />
        </mesh>

        {merged && (
          <mesh
            geometry={merged}
            onPointerMove={handleMove}
            onPointerOut={handleOut}
            onClick={handleClick}
          >
            <meshLambertMaterial map={atlas.texture} vertexColors />
          </mesh>
        )}
      </group>

      {hovered && !open && (
        <mesh position={hovered.position} rotation={[0, hovered.rotationY, 0]}>
          <boxGeometry
            args={[hovered.w + 0.006, hovered.h + 0.004, hovered.t + 0.008]}
          />
          <meshBasicMaterial
            color={theme.accentBright}
            transparent
            opacity={0.1}
            depthWrite={false}
          />
        </mesh>
      )}

      {interactiveIds.map((i) => (
        <Book
          key={i}
          item={items[i]!}
          active={openIndex === i}
          locked={open || !interactive}
          onSelect={onSelect}
        />
      ))}
    </group>
  );
}
