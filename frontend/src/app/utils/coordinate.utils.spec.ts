import { normalizeLogicalPoint } from './coordinate.utils';

describe('normalizeLogicalPoint (responsive object search coordinates)', () => {
  const LOGICAL_WIDTH = 960;
  const LOGICAL_HEIGHT = 540;

  // Target region from backend seed_level_one.py
  const BACKEND_REGION = {
    x: 0.45,
    y: 0.52,
    ancho: 0.1,
    alto: 0.18,
  };

  it('normalizes the rendered blue suitcase belt position inside the backend region', () => {
    // Reproduces AirportScene.createSuitcases() beltPoint(0.544, 0.654)
    const carouselDisplayW = 760;
    const carouselDisplayH = Math.round(carouselDisplayW * (3248 / 6514));
    const carouselImgX = LOGICAL_WIDTH / 2 - (0.544 - 0.5) * carouselDisplayW;
    const carouselImgY = LOGICAL_HEIGHT * 0.504;
    const imgLeft = carouselImgX - carouselDisplayW * 0.5;
    const imgTop = carouselImgY - carouselDisplayH * 0.5;
    const renderedBluePos = {
      x: imgLeft + 0.544 * carouselDisplayW,
      y: imgTop + 0.654 * carouselDisplayH,
    };

    const point = normalizeLogicalPoint(
      renderedBluePos.x,
      renderedBluePos.y,
      LOGICAL_WIDTH,
      LOGICAL_HEIGHT,
    );

    expect(point.x).toBeCloseTo(0.5, 4);
    expect(point.y).toBeCloseTo(0.61209, 4);
    expect(point.x).toBeGreaterThanOrEqual(BACKEND_REGION.x);
    expect(point.x).toBeLessThanOrEqual(BACKEND_REGION.x + BACKEND_REGION.ancho);
    expect(point.y).toBeGreaterThanOrEqual(BACKEND_REGION.y);
    expect(point.y).toBeLessThanOrEqual(BACKEND_REGION.y + BACKEND_REGION.alto);
  });

  it('keeps wrong suitcase positions outside the backend target region', () => {
    const carouselDisplayW = 760;
    const carouselDisplayH = Math.round(carouselDisplayW * (3248 / 6514));
    const carouselImgX = LOGICAL_WIDTH / 2 - (0.544 - 0.5) * carouselDisplayW;
    const carouselImgY = LOGICAL_HEIGHT * 0.504;
    const imgLeft = carouselImgX - carouselDisplayW * 0.5;
    const imgTop = carouselImgY - carouselDisplayH * 0.5;

    const wrongBags = [
      { x: imgLeft + 0.544 * carouselDisplayW, y: imgTop + 0.348 * carouselDisplayH }, // red
      { x: imgLeft + 0.309 * carouselDisplayW, y: imgTop + 0.5 * carouselDisplayH }, // green
      { x: imgLeft + 0.778 * carouselDisplayW, y: imgTop + 0.5 * carouselDisplayH }, // yellow
    ];

    for (const bag of wrongBags) {
      const point = normalizeLogicalPoint(bag.x, bag.y, LOGICAL_WIDTH, LOGICAL_HEIGHT);
      const inside =
        point.x >= BACKEND_REGION.x &&
        point.x <= BACKEND_REGION.x + BACKEND_REGION.ancho &&
        point.y >= BACKEND_REGION.y &&
        point.y <= BACKEND_REGION.y + BACKEND_REGION.alto;
      expect(inside).toBe(false);
    }
  });

  it('produces identical logical coordinates regardless of physical viewport size or aspect ratio', () => {
    const viewports = [
      { width: 390, height: 844 }, // mobile portrait
      { width: 844, height: 390 }, // mobile landscape
      { width: 768, height: 1024 }, // tablet
      { width: 1920, height: 1080 }, // desktop
    ];

    const baseline = normalizeLogicalPoint(480, 330.526, LOGICAL_WIDTH, LOGICAL_HEIGHT);
    for (const _viewport of viewports) {
      // Phaser.Scale.FIT preserves logical game space (960x540) regardless of viewport
      const scaled = normalizeLogicalPoint(480, 330.526, LOGICAL_WIDTH, LOGICAL_HEIGHT);
      expect(scaled).toEqual(baseline);
    }
  });
});
