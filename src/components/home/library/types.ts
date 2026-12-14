import type { LibraryChapterId } from "../libraryChapters";

/** Cloth-bound book used by atlas / open-book textures. */
export type LibraryBookData = {
  title: string;
  author: string;
  /** Cloth / spine colour on the shelf (muted). */
  color: string;
  /** Richer cover colour when the book is open (defaults to color). */
  coverColor?: string;
  accent: string;
  /** Opening line / left-page body for chapter books. */
  body: string;
  /** Optional code for the right page. */
  code?: string;
  filename?: string;
  chapterId?: LibraryChapterId;
  guideHref?: string;
};

export type ThemePalette = {
  accent: string;
  accentBright: string;
  paper: string;
  ink: string;
  wood: string;
  dark: boolean;
};

export type ShelfItem = {
  data: LibraryBookData;
  w: number;
  h: number;
  t: number;
  index: number;
  position: [number, number, number];
  rotationY: number;
  bounds: { x0: number; x1: number; z0: number; z1: number };
  interactive: boolean;
};

export type AtlasRect = { u0: number; u1: number; v0: number; v1: number };

export type BookAtlas = {
  texture: import("three").Texture;
  cells: AtlasRect[];
  white: AtlasRect;
  cream: AtlasRect;
};
