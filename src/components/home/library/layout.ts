/** Shelf sits against the back wall, right of the intro copy. */
export const SHELF_X = 0.58;
/** Positive = right edge closer. */
export const SHELF_YAW = 0.14;
export const SHELF_Y = 0.0;
export const WALL_Z = -1.35;
export const SHELF_Z = WALL_Z + 0.17;

/**
 * Open book sits in the current shelf view — the camera does not dolly.
 * Lower Y keeps the spread under the nav, not floating high.
 */
export const OPEN_CENTER = { x: SHELF_X, y: 0.70, z: 0.92 } as const;
