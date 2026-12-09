export interface NormalizedPoint {
  x: number;
  y: number;
}

/**
 * Converts a position in Phaser's logical scene space (e.g. 960x540 under Phaser.Scale.FIT)
 * into normalized [0, 1] coordinates independent of physical viewport or device pixels.
 */
export function normalizeLogicalPoint(
  logicalX: number,
  logicalY: number,
  logicalWidth: number,
  logicalHeight: number,
): NormalizedPoint {
  if (logicalWidth <= 0 || logicalHeight <= 0) {
    throw new Error('Logical scene dimensions must be positive.');
  }

  return {
    x: Number((logicalX / logicalWidth).toFixed(5)),
    y: Number((logicalY / logicalHeight).toFixed(5)),
  };
}
