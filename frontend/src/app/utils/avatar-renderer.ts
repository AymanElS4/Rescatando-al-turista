import * as Phaser from 'phaser';
import { EquippedAttributes, PlayerCustomization, PlayerState } from '../models/player.models';

export const AVATAR_LAYERS_BASE = '/assets/avatar_customizer/layers';

export const TOP_DOWN_LAYER_ASSETS: ReadonlyArray<[string, string]> = [
  ['td_base_skin_light', `${AVATAR_LAYERS_BASE}/td_base_skin_light.png`],
  ['td_base_skin_default', `${AVATAR_LAYERS_BASE}/td_base_skin_default.png`],
  ['td_base_skin_warm', `${AVATAR_LAYERS_BASE}/td_base_skin_warm.png`],
  ['td_base_skin_deep', `${AVATAR_LAYERS_BASE}/td_base_skin_deep.png`],
  ['td_shirt_mask', `${AVATAR_LAYERS_BASE}/td_shirt_mask.png`],
  ['td_pants_mask', `${AVATAR_LAYERS_BASE}/td_pants_mask.png`],
  ['td_head_chullo', `${AVATAR_LAYERS_BASE}/td_head_chullo.png`],
  ['td_head_montera', `${AVATAR_LAYERS_BASE}/td_head_montera.png`],
  ['td_head_chullo_dorado', `${AVATAR_LAYERS_BASE}/td_head_chullo_dorado.png`],
  ['td_head_montera_azul', `${AVATAR_LAYERS_BASE}/td_head_montera_azul.png`],
  ['td_head_gorra', `${AVATAR_LAYERS_BASE}/td_head_gorra.png`],
];

export const FULL_BODY_LAYER_ASSETS: ReadonlyArray<[string, string]> = [
  ['fb_skin_light', `${AVATAR_LAYERS_BASE}/full_body_skin_light.png`],
  ['fb_skin_default', `${AVATAR_LAYERS_BASE}/full_body_skin_default.png`],
  ['fb_skin_warm', `${AVATAR_LAYERS_BASE}/full_body_skin_warm.png`],
  ['fb_skin_deep', `${AVATAR_LAYERS_BASE}/full_body_skin_deep.png`],
  ['fb_shirt_white', `${AVATAR_LAYERS_BASE}/full_shirt_white.png`],
  ['fb_shirt_red', `${AVATAR_LAYERS_BASE}/full_shirt_red.png`],
  ['fb_shirt_blue', `${AVATAR_LAYERS_BASE}/full_shirt_blue.png`],
  ['fb_shirt_green', `${AVATAR_LAYERS_BASE}/full_shirt_green.png`],
  ['fb_shirt_gold', `${AVATAR_LAYERS_BASE}/full_shirt_gold.png`],
  ['fb_pants_blue', `${AVATAR_LAYERS_BASE}/full_pants_blue.png`],
  ['fb_pants_khaki', `${AVATAR_LAYERS_BASE}/full_pants_khaki.png`],
  ['fb_pants_slate', `${AVATAR_LAYERS_BASE}/full_pants_slate.png`],
  ['fb_pants_green', `${AVATAR_LAYERS_BASE}/full_pants_green.png`],
  ['fb_head_chullo', `${AVATAR_LAYERS_BASE}/full_head_chullo.png`],
  ['fb_head_montera', `${AVATAR_LAYERS_BASE}/full_head_montera.png`],
  ['fb_head_chullo_dorado', `${AVATAR_LAYERS_BASE}/full_head_chullo_dorado.png`],
  ['fb_head_montera_azul', `${AVATAR_LAYERS_BASE}/full_head_montera_azul.png`],
  ['fb_head_gorra', `${AVATAR_LAYERS_BASE}/full_head_gorra.png`],
];

const SHIRT_COLOR_BY_ID: Record<string, string> = {
  shirt_white: '#e2e8f0',
  shirt_red: '#dc2626',
  shirt_blue: '#2563eb',
  shirt_green: '#16a34a',
  shirt_gold: '#eab308',
};

const PANTS_COLOR_BY_ID: Record<string, string> = {
  pants_blue: '#09528c',
  pants_khaki: '#c2a66e',
  pants_slate: '#334155',
  pants_green: '#166534',
};

const SKIN_TEXTURE_BY_ID: Record<string, string> = {
  skin_light: 'td_base_skin_light',
  skin_default: 'td_base_skin_default',
  skin_warm: 'td_base_skin_warm',
  skin_deep: 'td_base_skin_deep',
};

const HEAD_TEXTURE_BY_ID: Record<string, string> = {
  head_chullo: 'td_head_chullo',
  head_montera: 'td_head_montera',
  head_chullo_dorado: 'td_head_chullo_dorado',
  head_montera_azul: 'td_head_montera_azul',
  head_gorra: 'td_head_gorra',
};

const HEAD_BY_HAT: Record<string, string> = {
  none: 'head_none',
  chullo: 'head_chullo',
  montera: 'head_montera',
  chullo_dorado: 'head_chullo_dorado',
  sombrero: 'head_montera_azul',
  gorra: 'head_gorra',
};

export const CUSTOM_HERO_TEXTURE_KEY = 'custom_hero_guia';

export interface ResolvedAvatarAppearance {
  gender: 'male' | 'female';
  skinId: string;
  shirtId: string;
  pantsId: string;
  headId: string;
  shirtColor: string;
  pantsColor: string;
}

export function resolveAvatarAppearance(
  equipped?: Partial<EquippedAttributes>,
  customization?: Partial<PlayerCustomization>,
): ResolvedAvatarAppearance {
  const gender = equipped?.gender ?? 'male';
  const skinId = equipped?.skinId && SKIN_TEXTURE_BY_ID[equipped.skinId]
    ? equipped.skinId
    : 'skin_default';
  const shirtId = equipped?.shirtId && SHIRT_COLOR_BY_ID[equipped.shirtId]
    ? equipped.shirtId
    : 'shirt_white';
  const pantsId = equipped?.pantsId && PANTS_COLOR_BY_ID[equipped.pantsId]
    ? equipped.pantsId
    : 'pants_blue';
  const headFromHat = customization?.hat ? HEAD_BY_HAT[customization.hat] : undefined;
  const headId = equipped?.headId ?? headFromHat ?? 'head_chullo';

  const shirtColor = SHIRT_COLOR_BY_ID[shirtId] ?? customization?.outfitColor ?? '#e2e8f0';
  const pantsColor = PANTS_COLOR_BY_ID[pantsId] ?? customization?.pantsColor ?? '#09528c';

  return { gender, skinId, shirtId, pantsId, headId, shirtColor, pantsColor };
}

export function getAvatarSignature(player?: Pick<PlayerState, 'equippedAttributes' | 'customization'>): string {
  const resolved = resolveAvatarAppearance(player?.equippedAttributes, player?.customization);
  return `${resolved.gender}|${resolved.skinId}|${resolved.shirtId}|${resolved.pantsId}|${resolved.headId}`;
}

export function queueTopDownAvatarLayers(scene: Phaser.Scene): number {
  let queued = 0;
  for (const [key, url] of TOP_DOWN_LAYER_ASSETS) {
    if (!scene.textures.exists(key)) {
      scene.load.image(key, url);
      queued++;
    }
  }
  return queued;
}

export function queueFullBodyAvatarLayers(scene: Phaser.Scene): number {
  let queued = 0;
  for (const [key, url] of FULL_BODY_LAYER_ASSETS) {
    if (!scene.textures.exists(key)) {
      scene.load.image(key, url);
      queued++;
    }
  }
  return queued;
}

function getSourceImage(scene: Phaser.Scene, key: string): CanvasImageSource | null {
  if (!scene.textures.exists(key)) {
    return null;
  }
  const source = scene.textures.get(key).getSourceImage();
  if (!source) {
    return null;
  }
  return source as CanvasImageSource;
}

function drawTintedMask(
  targetCtx: CanvasRenderingContext2D,
  maskSource: CanvasImageSource,
  colorHex: string,
  width: number,
  height: number,
): void {
  const scratch = document.createElement('canvas');
  scratch.width = width;
  scratch.height = height;
  const sCtx = scratch.getContext('2d');
  if (!sCtx) {
    return;
  }
  sCtx.drawImage(maskSource, 0, 0, width, height);
  sCtx.globalCompositeOperation = 'source-in';
  sCtx.fillStyle = colorHex;
  sCtx.fillRect(0, 0, width, height);
  targetCtx.drawImage(scratch, 0, 0, width, height);
}

function drawFemaleHairTopDown(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  ctx.fillStyle = '#39160e';
  // Left & right subtle longer hair locks framing the cheeks
  ctx.beginPath();
  ctx.ellipse(736, 800, 62, 165, 0.16, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(1228, 800, 62, 165, -0.16, 0, Math.PI * 2);
  ctx.fill();
  // Small hair ribbons/ties
  ctx.fillStyle = '#f43f5e';
  ctx.beginPath();
  ctx.arc(726, 922, 24, 0, Math.PI * 2);
  ctx.arc(1238, 922, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Generates or updates a 1963x1448 Phaser CanvasTexture for the moving in-game character
 * matching the player's equipped skin, shirt, pants, hat, and gender.
 * Falls back to `fallbackTextureKey` if the layer assets are not loaded yet.
 */
export function buildTopDownPlayerTexture(
  scene: Phaser.Scene,
  player?: Pick<PlayerState, 'equippedAttributes' | 'customization'>,
  fallbackTextureKey: string = 'hero_guia',
): string {
  const resolved = resolveAvatarAppearance(player?.equippedAttributes, player?.customization);
  const baseKey = SKIN_TEXTURE_BY_ID[resolved.skinId] ?? 'td_base_skin_default';
  const baseSource = getSourceImage(scene, baseKey);

  if (!baseSource) {
    return fallbackTextureKey;
  }

  const width = 1963;
  const height = 1448;

  let canvasTexture = scene.textures.exists(CUSTOM_HERO_TEXTURE_KEY)
    ? (scene.textures.get(CUSTOM_HERO_TEXTURE_KEY) as Phaser.Textures.CanvasTexture)
    : null;

  if (!canvasTexture) {
    canvasTexture = scene.textures.createCanvas(CUSTOM_HERO_TEXTURE_KEY, width, height);
  }
  if (!canvasTexture) {
    return fallbackTextureKey;
  }

  const ctx = canvasTexture.getContext();
  ctx.clearRect(0, 0, width, height);

  // 1. Female hair locks behind face if selected
  if (resolved.gender === 'female') {
    drawFemaleHairTopDown(ctx);
  }

  // 2. Base skin + head + face
  ctx.drawImage(baseSource, 0, 0, width, height);

  // 3. Shirt overlay
  const shirtMask = getSourceImage(scene, 'td_shirt_mask');
  if (shirtMask) {
    drawTintedMask(ctx, shirtMask, resolved.shirtColor, width, height);
  }

  // 4. Pants overlay
  const pantsMask = getSourceImage(scene, 'td_pants_mask');
  if (pantsMask) {
    drawTintedMask(ctx, pantsMask, resolved.pantsColor, width, height);
  }

  // 5. Hat overlay
  const headTextureKey = HEAD_TEXTURE_BY_ID[resolved.headId];
  if (headTextureKey) {
    const headSource = getSourceImage(scene, headTextureKey);
    if (headSource) {
      ctx.drawImage(headSource, 0, 0, width, height);
    }
  }

  canvasTexture.refresh();
  return CUSTOM_HERO_TEXTURE_KEY;
}
