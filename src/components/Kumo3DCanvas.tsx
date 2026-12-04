import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { Cup3DTheme } from '../data/products';

export interface Kumo3DHandle {
  nudgeSpin: (deltaRadians: number) => void;
  setDragging: (dragging: boolean) => void;
  dragDelta: (dx: number) => void;
}

interface Kumo3DCanvasProps {
  theme: Cup3DTheme;
  sectionIds: [string, string, string, string];
  getScrollY: () => number;
  reducedMotion: boolean;
  onReady?: (thumbnailDataUrl: string) => void;
}

interface Pose {
  x: number;
  y: number;
  h: number;
  roll: number;
  pitch: number;
}

const DESKTOP_POSES: Pose[] = [
  { x: 0.5, y: 0.47, h: 0.5, roll: 7, pitch: 16 },
  { x: 0.73, y: 0.6, h: 0.74, roll: 12, pitch: 10 },
  { x: 0.27, y: 0.5, h: 0.56, roll: -5, pitch: -4 },
  { x: 0.7, y: 0.55, h: 0.66, roll: 20, pitch: -14 },
];

const MOBILE_POSES: Pose[] = [
  { x: 0.6, y: 0.33, h: 0.27, roll: 7, pitch: 16 },
  { x: 0.55, y: 0.74, h: 0.34, roll: 12, pitch: 10 },
  { x: 0.45, y: 0.72, h: 0.31, roll: -5, pitch: -4 },
  { x: 0.55, y: 0.75, h: 0.34, roll: 20, pitch: -14 },
];

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function detectSoftwareGl(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

function createDrinkTexture(theme: Cup3DTheme, maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  // Vertical gradient from puree at bottom to creamy milk at top
  const grad = ctx.createLinearGradient(0, 1024, 0, 0);
  grad.addColorStop(0.0, theme.pureeDark);
  grad.addColorStop(0.16, theme.pureeColor);
  grad.addColorStop(0.32, theme.swirlColor);
  grad.addColorStop(0.46, theme.milkColor);
  grad.addColorStop(0.86, theme.milkColor);
  grad.addColorStop(0.95, theme.cloudBase);
  grad.addColorStop(1.0, theme.cloudBase);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 1024);

  // Organic layered puree waves at the lower 36%
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    const baseY = 740 + i * 36;
    ctx.moveTo(0, 1024);
    for (let x = 0; x <= 1024; x += 16) {
      const wave =
        Math.sin((x / 1024) * Math.PI * 4 + i * 1.4) * 28 +
        Math.cos((x / 1024) * Math.PI * 6 - i * 0.9) * 16;
      ctx.lineTo(x, baseY + wave);
    }
    ctx.lineTo(1024, 1024);
    ctx.closePath();
    ctx.fillStyle = i % 2 === 0 ? theme.pureeColor : theme.pureeDark;
    ctx.globalAlpha = 0.34;
    ctx.fill();
  }

  // Marbled milk & berry swirls rising through the center
  ctx.globalAlpha = 0.28;
  for (let s = 0; s < 18; s++) {
    const cx = ((s * 193) % 1024);
    const cy = 480 + ((s * 87) % 340);
    const rx = 55 + (s % 4) * 32;
    const ry = 22 + (s % 3) * 18;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(((s % 5) - 2) * 0.22);
    const swirlGrad = ctx.createRadialGradient(0, 0, 4, 0, 0, rx);
    swirlGrad.addColorStop(0, s % 2 === 0 ? theme.swirlColor : '#FFFFFF');
    swirlGrad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = swirlGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Gentle top matcha/cloud cream feathering downward
  ctx.globalAlpha = 0.52;
  for (let k = 0; k < 14; k++) {
    const x = (k / 14) * 1024;
    const dropLen = 85 + Math.sin(k * 2.1) * 40;
    const dGrad = ctx.createLinearGradient(x, 0, x, dropLen + 60);
    dGrad.addColorStop(0, theme.cloudBase);
    dGrad.addColorStop(0.65, theme.cloudBase);
    dGrad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = dGrad;
    ctx.beginPath();
    ctx.ellipse(x + 36, dropLen * 0.45, 58, dropLen * 0.65, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle natural fruit seeds / pulp flecks near bottom
  ctx.globalAlpha = 0.4;
  ctx.fillStyle = theme.pureeDark;
  for (let p = 0; p < 180; p++) {
    const px = (p * 73.1) % 1024;
    const py = 720 + ((p * 47.7) % 290);
    ctx.beginPath();
    ctx.ellipse(px, py, 2.6, 1.5, (p % 6) * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

function createCloudTexture(theme: Cup3DTheme, maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = theme.cloudBase;
  ctx.fillRect(0, 0, 512, 512);

  // Soft whipped cream ridges & airy micro-bubbles
  for (let i = 0; i < 420; i++) {
    const x = (i * 137.5) % 512;
    const y = (i * 89.3) % 512;
    const r = 1.2 + (i % 4) * 1.4;
    ctx.fillStyle = i % 3 === 0 ? theme.cloudDust : 'rgba(255,255,255,0.22)';
    ctx.globalAlpha = i % 3 === 0 ? 0.32 : 0.25;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Ceremonial powder dusting concentrated near the upper peak
  const dustGrad = ctx.createLinearGradient(0, 0, 0, 260);
  dustGrad.addColorStop(0, theme.cloudDust);
  dustGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = dustGrad;
  ctx.fillRect(0, 0, 512, 260);

  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

function createStrawTexture(theme: Cup3DTheme, maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = theme.strawSecondary;
  ctx.fillRect(0, 0, 512, 512);

  ctx.fillStyle = theme.strawPrimary;
  for (let i = -512; i < 1024; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 30, 0);
    ctx.lineTo(i + 30 + 512, 512);
    ctx.lineTo(i + 512, 512);
    ctx.closePath();
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 2.2);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

function createLabelTexture(theme: Cup3DTheme, maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, 1024, 1024);

  // Soft circular Kumo sticker badge (#FFF0F3)
  ctx.save();
  ctx.beginPath();
  ctx.arc(512, 512, 445, 0, Math.PI * 2);
  ctx.fillStyle = theme.labelBg;
  ctx.fill();

  // Subtle inner decorative ring
  ctx.beginPath();
  ctx.arc(512, 512, 412, 0, Math.PI * 2);
  ctx.strokeStyle = theme.labelInk;
  ctx.globalAlpha = 0.22;
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Calligraphic Arabic Ruq'ah brand name "كومو" rotated -0.05 rad
  ctx.translate(512, 478);
  ctx.rotate(-0.05);
  ctx.fillStyle = theme.labelInk;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.direction = 'rtl';
  ctx.font = '700 280px "Aref Ruqaa", serif';
  ctx.fillText('كومو', 0, -14);

  // Delicate calligraphic swash below wordmark
  ctx.beginPath();
  ctx.moveTo(-210, 118);
  ctx.quadraticCurveTo(0, 86, 215, 106);
  ctx.quadraticCurveTo(10, 114, -200, 134);
  ctx.closePath();
  ctx.fillStyle = theme.labelInk;
  ctx.globalAlpha = 0.85;
  ctx.fill();

  // Flavor subtitle in clean Arabic
  ctx.globalAlpha = 0.78;
  ctx.font = '700 66px "Cairo", sans-serif';
  ctx.fillText(theme.labelSubtitle, 0, 212);

  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

interface BuiltCupRig {
  root: THREE.Group;
  modelH: number;
  drinkMat: THREE.MeshStandardMaterial;
  cloudMat: THREE.MeshStandardMaterial;
  strawMat: THREE.MeshStandardMaterial;
  labelMat: THREE.MeshStandardMaterial;
  garnishMat: THREE.MeshStandardMaterial;
  dispose: () => void;
}

function buildProceduralKumoCup(
  theme: Cup3DTheme,
  maxAnisotropy: number,
  isSoftwareGl: boolean,
): BuiltCupRig {
  const root = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  // 1. Inner layered iced-latte liquid core (LatheGeometry)
  const liquidPoints = [
    new THREE.Vector2(0.0, 0.05),
    new THREE.Vector2(0.57, 0.05),
    new THREE.Vector2(0.61, 0.14),
    new THREE.Vector2(0.755, 1.88),
    new THREE.Vector2(0.74, 1.92),
    new THREE.Vector2(0.0, 1.92),
  ];
  const liquidGeo = new THREE.LatheGeometry(liquidPoints, 64);
  geometries.push(liquidGeo);

  const drinkTex = createDrinkTexture(theme, maxAnisotropy);
  const drinkMat = new THREE.MeshStandardMaterial({
    map: drinkTex,
    roughness: 0.24,
    metalness: 0.02,
    envMapIntensity: 0.9,
  });
  materials.push(drinkMat);
  const liquidMesh = new THREE.Mesh(liquidGeo, drinkMat);
  root.add(liquidMesh);

  // 2. Outer clear double-walled tapered cup shell with rolled rim & recessed foot
  const cupProfile = [
    new THREE.Vector2(0.0, 0.02),
    new THREE.Vector2(0.55, 0.02),
    new THREE.Vector2(0.60, 0.0),
    new THREE.Vector2(0.635, 0.05),
    new THREE.Vector2(0.79, 1.98),
    new THREE.Vector2(0.835, 2.04),
    new THREE.Vector2(0.835, 2.09),
    new THREE.Vector2(0.785, 2.10),
    new THREE.Vector2(0.76, 2.01),
  ];
  const cupGeo = new THREE.LatheGeometry(cupProfile, 64);
  geometries.push(cupGeo);

  const cupMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: isSoftwareGl ? 0.24 : 0.22,
    roughness: 0.06,
    metalness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    envMapIntensity: 1.45,
    depthWrite: false,
    side: THREE.FrontSide,
  });
  materials.push(cupMat);
  const cupMesh = new THREE.Mesh(cupGeo, cupMat);
  cupMesh.renderOrder = 3;
  root.add(cupMesh);

  // Crisp glossy cup rim ring accent
  const rimGeo = new THREE.TorusGeometry(0.805, 0.032, 16, 64);
  rimGeo.rotateX(Math.PI / 2);
  geometries.push(rimGeo);
  const rimMat = new THREE.MeshPhysicalMaterial({
    color: 0xfff8fa,
    transparent: true,
    opacity: 0.62,
    roughness: 0.08,
    metalness: 0.05,
    clearcoat: 1.0,
    envMapIntensity: 1.5,
  });
  materials.push(rimMat);
  const rimMesh = new THREE.Mesh(rimGeo, rimMat);
  rimMesh.position.y = 2.065;
  rimMesh.renderOrder = 4;
  root.add(rimMesh);

  // 3. Floating translucent ice cubes visible near the top of the milk
  const iceGeo = new THREE.BoxGeometry(0.26, 0.24, 0.26, 2, 2, 2);
  geometries.push(iceGeo);
  const iceMat = new THREE.MeshPhysicalMaterial({
    color: 0xf4fbff,
    transparent: true,
    opacity: 0.44,
    roughness: 0.12,
    metalness: 0.02,
    clearcoat: 1.0,
    envMapIntensity: 1.4,
    depthWrite: false,
  });
  materials.push(iceMat);
  const icePositions: Array<[number, number, number, number, number]> = [
    [0.44, 1.62, 0.22, 0.35, 0.5],
    [-0.42, 1.54, 0.28, -0.4, 0.2],
    [0.12, 1.7, -0.45, 0.22, -0.6],
    [-0.28, 1.35, -0.34, 0.55, 0.4],
    [0.36, 1.24, -0.25, -0.25, 0.8],
  ];
  for (const [ix, iy, iz, rx, ry] of icePositions) {
    const ice = new THREE.Mesh(iceGeo, iceMat);
    ice.position.set(ix, iy, iz);
    ice.rotation.set(rx, ry, rx * 0.6);
    ice.renderOrder = 2;
    root.add(ice);
  }

  // 4. Sculpted Tall Fluffy Matcha Cream Cloud Dome (multi-tiered piped swirl)
  const cloudTex = createCloudTexture(theme, maxAnisotropy);
  const cloudMat = new THREE.MeshStandardMaterial({
    map: cloudTex,
    roughness: 0.78,
    metalness: 0.0,
    envMapIntensity: 0.55,
  });
  materials.push(cloudMat);

  // Main piped cloud mound with scalloped soft-serve tiers
  const domePoints: THREE.Vector2[] = [];
  const steps = 42;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps; // 0 at base, 1 at peak
    const y = 1.93 + t * 0.96;
    const baseRadius = Math.pow(1 - t, 0.78) * 0.82;
    const tierWave = Math.sin(t * Math.PI * 5.5) * 0.075 * (1 - t * 0.65);
    const r = Math.max(0.0, baseRadius + tierWave);
    domePoints.push(new THREE.Vector2(r, y));
  }
  const domeGeo = new THREE.LatheGeometry(domePoints, 56);
  // Subtle organic spiral twist along vertices so it looks hand-piped
  const posAttr = domeGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i);
    const vy = posAttr.getY(i);
    const vz = posAttr.getZ(i);
    const relY = (vy - 1.93) / 0.96;
    const angle = Math.atan2(vz, vx);
    const radius = Math.hypot(vx, vz);
    const puff = 1 + 0.065 * Math.sin(angle * 5 + relY * 9.5) * (1 - relY * 0.5);
    // Gentle peak lean at the very top
    const peakShiftX = Math.pow(relY, 3) * 0.1;
    posAttr.setXYZ(i, vx * puff + peakShiftX, vy, vz * puff);
  }
  domeGeo.computeVertexNormals();
  geometries.push(domeGeo);
  const domeMesh = new THREE.Mesh(domeGeo, cloudMat);
  root.add(domeMesh);

  // Extra fluffy cloud rim puffs hugging the cup lip
  const puffGeo = new THREE.SphereGeometry(0.24, 24, 18);
  geometries.push(puffGeo);
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    const puff = new THREE.Mesh(puffGeo, cloudMat);
    puff.position.set(Math.cos(a) * 0.58, 2.04 + (k % 2) * 0.05, Math.sin(a) * 0.58);
    puff.scale.set(1.2, 0.72, 1.15);
    root.add(puff);
  }

  // 5. Striped Straw angled cleanly out of the cloud dome
  const strawTex = createStrawTexture(theme, maxAnisotropy);
  const strawMat = new THREE.MeshStandardMaterial({
    map: strawTex,
    roughness: 0.32,
    metalness: 0.04,
    envMapIntensity: 0.9,
  });
  materials.push(strawMat);

  const strawGroup = new THREE.Group();
  const strawGeo = new THREE.CylinderGeometry(0.068, 0.068, 1.65, 28, 1, false);
  geometries.push(strawGeo);
  const strawMesh = new THREE.Mesh(strawGeo, strawMat);
  strawGroup.add(strawMesh);

  const strawHoleGeo = new THREE.CircleGeometry(0.052, 20);
  strawHoleGeo.rotateX(-Math.PI / 2);
  geometries.push(strawHoleGeo);
  const strawHoleMat = new THREE.MeshStandardMaterial({ color: 0x2b121c, roughness: 0.9 });
  materials.push(strawHoleMat);
  const strawHole = new THREE.Mesh(strawHoleGeo, strawHoleMat);
  strawHole.position.y = 0.828;
  strawGroup.add(strawHole);

  strawGroup.position.set(0.36, 2.74, -0.06);
  strawGroup.rotation.set(0.08, 0.2, -0.28);
  root.add(strawGroup);

  // 6. Fresh Strawberry / Fruit Garnish nestled on the cloud
  const garnishMat = new THREE.MeshStandardMaterial({
    color: theme.garnishColor,
    roughness: 0.32,
    metalness: 0.02,
    envMapIntensity: 0.85,
  });
  materials.push(garnishMat);

  const berryGeo = new THREE.SphereGeometry(0.16, 20, 16);
  berryGeo.scale(0.95, 1.18, 0.55);
  geometries.push(berryGeo);
  const berryMesh = new THREE.Mesh(berryGeo, garnishMat);
  berryMesh.position.set(-0.26, 2.48, 0.34);
  berryMesh.rotation.set(0.45, -0.35, 0.3);
  root.add(berryMesh);

  // Tiny mint leaf accent next to garnish
  const leafGeo = new THREE.SphereGeometry(0.11, 14, 12);
  leafGeo.scale(1.4, 0.22, 0.7);
  geometries.push(leafGeo);
  const leafMat = new THREE.MeshStandardMaterial({
    color: 0x3f7a38,
    roughness: 0.55,
    metalness: 0.0,
  });
  materials.push(leafMat);
  const leafMesh = new THREE.Mesh(leafGeo, leafMat);
  leafMesh.position.set(-0.37, 2.53, 0.25);
  leafMesh.rotation.set(0.3, 0.6, 0.45);
  root.add(leafMesh);

  // 7. Condensation droplets on the outside of the clear cup (InstancedMesh)
  const dropCount = 96;
  const dropGeo = new THREE.SphereGeometry(0.015, 8, 8);
  geometries.push(dropGeo);
  const dropMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.58,
    roughness: 0.05,
    metalness: 0.05,
    clearcoat: 1.0,
    envMapIntensity: 1.6,
  });
  materials.push(dropMat);
  const drops = new THREE.InstancedMesh(dropGeo, dropMat, dropCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < dropCount; i++) {
    const t = 0.14 + ((i * 0.6180339) % 0.78);
    const y = 0.05 + t * 1.9;
    const radiusAtY = lerp(0.635, 0.79, t) + 0.008;
    const angle = (i * 2.399963) % (Math.PI * 2);
    // Keep front sticker area mostly clear of droplets
    const normA = Math.atan2(Math.sin(angle), Math.cos(angle));
    const inStickerZone = Math.abs(normA) < 0.52 && y > 0.74 && y < 1.52;
    const scale = inStickerZone ? 0.001 : 0.65 + (i % 5) * 0.28;
    dummy.position.set(Math.sin(angle) * radiusAtY, y, Math.cos(angle) * radiusAtY);
    dummy.scale.set(scale, scale * 1.25, scale * 0.6);
    dummy.lookAt(0, y, 0);
    dummy.updateMatrix();
    drops.setMatrixAt(i, dummy.matrix);
  }
  drops.instanceMatrix.needsUpdate = true;
  drops.computeBoundingSphere();
  drops.renderOrder = 5;
  root.add(drops);

  // 8. Curved Printed Sticker Label centered on +Z
  const yL = 1.12;
  const labelH = 0.76;
  const rBottom = lerp(0.635, 0.79, (yL - labelH / 2) / 2.0) * 1.022;
  const rTop = lerp(0.635, 0.79, (yL + labelH / 2) / 2.0) * 1.022;
  const rMid = (rBottom + rTop) * 0.5;
  const arcAngle = labelH / rMid;

  // CylinderGeometry thetaStart=0 sits on +Z in Three.js
  const labelGeo = new THREE.CylinderGeometry(
    rTop,
    rBottom,
    labelH,
    48,
    1,
    true,
    -arcAngle / 2,
    arcAngle,
  );
  geometries.push(labelGeo);

  const labelTex = createLabelTexture(theme, maxAnisotropy);
  const labelMat = new THREE.MeshStandardMaterial({
    map: labelTex,
    transparent: true,
    roughness: 0.45,
    metalness: 0.0,
    envMapIntensity: 1.1,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    alphaTest: 0.02,
  });
  materials.push(labelMat);

  const labelMesh = new THREE.Mesh(labelGeo, labelMat);
  labelMesh.position.y = yL;
  labelMesh.renderOrder = 6;
  root.add(labelMesh);

  // Center entire cup on its bounding box and compute modelH
  root.updateMatrixWorld(true);
  const bbox = new THREE.Box3().setFromObject(root);
  const center = bbox.getCenter(new THREE.Vector3());
  const size = bbox.getSize(new THREE.Vector3());
  root.position.sub(center);

  const wrapper = new THREE.Group();
  wrapper.add(root);

  return {
    root: wrapper,
    modelH: size.y,
    drinkMat,
    cloudMat,
    strawMat,
    labelMat,
    garnishMat,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => {
        const std = m as THREE.MeshStandardMaterial;
        if (std.map) std.map.dispose();
        m.dispose();
      });
    },
  };
}

export const Kumo3DCanvas = forwardRef<Kumo3DHandle, Kumo3DCanvasProps>(
  function Kumo3DCanvas({ theme, sectionIds, getScrollY, reducedMotion, onReady }, ref) {
    const mountRef = useRef<HTMLDivElement | null>(null);
    const themeRef = useRef<Cup3DTheme>(theme);
    const scrollGetterRef = useRef(getScrollY);
    const reducedRef = useRef(reducedMotion);
    const onReadyRef = useRef(onReady);
    const rigRef = useRef<BuiltCupRig | null>(null);
    const maxAnisoRef = useRef<number>(4);

    // Turntable mutable physics state (no React re-renders)
    const spinStateRef = useRef({
      angle: 0,
      speed: (Math.PI * 2) / 4, // 1 turn every 4s
      nudgeRemaining: 0,
      dragging: false,
      lastDragSpeed: 0,
    });

    useEffect(() => {
      scrollGetterRef.current = getScrollY;
    }, [getScrollY]);

    useEffect(() => {
      reducedRef.current = reducedMotion;
    }, [reducedMotion]);

    useEffect(() => {
      onReadyRef.current = onReady;
    }, [onReady]);

    useImperativeHandle(
      ref,
      () => ({
        nudgeSpin(deltaRadians: number) {
          spinStateRef.current.nudgeRemaining += deltaRadians;
        },
        setDragging(dragging: boolean) {
          spinStateRef.current.dragging = dragging;
          if (!dragging) {
            spinStateRef.current.speed = spinStateRef.current.lastDragSpeed;
            spinStateRef.current.lastDragSpeed = 0;
          }
        },
        dragDelta(dx: number) {
          const deltaAngle = dx * 0.012;
          spinStateRef.current.angle += deltaAngle;
          spinStateRef.current.lastDragSpeed = clamp(deltaAngle * 60, -14, 14);
        },
      }),
      [],
    );

    // Dynamically update 3D cup textures when user selects a different Kumo flavor
    useEffect(() => {
      themeRef.current = theme;
      const rig = rigRef.current;
      if (!rig) return;

      let cancelled = false;
      const applyTheme = async () => {
        try {
          await document.fonts.ready;
        } catch {
          // ignore font wait errors
        }
        if (cancelled || !rigRef.current) return;

        const aniso = maxAnisoRef.current;
        const oldDrink = rig.drinkMat.map;
        rig.drinkMat.map = createDrinkTexture(theme, aniso);
        rig.drinkMat.needsUpdate = true;
        oldDrink?.dispose();

        const oldCloud = rig.cloudMat.map;
        rig.cloudMat.map = createCloudTexture(theme, aniso);
        rig.cloudMat.needsUpdate = true;
        oldCloud?.dispose();

        const oldStraw = rig.strawMat.map;
        rig.strawMat.map = createStrawTexture(theme, aniso);
        rig.strawMat.needsUpdate = true;
        oldStraw?.dispose();

        const oldLabel = rig.labelMat.map;
        rig.labelMat.map = createLabelTexture(theme, aniso);
        rig.labelMat.needsUpdate = true;
        oldLabel?.dispose();

        rig.garnishMat.color.set(theme.garnishColor);
      };

      void applyTheme();
      return () => {
        cancelled = true;
      };
    }, [theme]);

    // Main Three.js WebGL initialization & render loop
    useEffect(() => {
      const mount = mountRef.current;
      if (!mount) return;

      const isSoftwareGl = detectSoftwareGl();
      const renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
      renderer.setClearColor(0x000000, 0);
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.15;

      renderer.domElement.id = 'gl';
      renderer.domElement.style.position = 'fixed';
      renderer.domElement.style.inset = '0';
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      renderer.domElement.style.zIndex = '6';
      renderer.domElement.style.pointerEvents = 'none';
      mount.appendChild(renderer.domElement);

      maxAnisoRef.current = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);

      const scene = new THREE.Scene();

      // Studio environment reflections via RoomEnvironment
      const pmremGenerator = new THREE.PMREMGenerator(renderer);
      const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
      scene.environment = envRT.texture;
      pmremGenerator.dispose();

      // Lighting rig matching spec: key light (2,3,4) + cool rim (-3,1.5,-2) + soft hemi fill
      const keyLight = new THREE.DirectionalLight(0xffffff, 1.2);
      keyLight.position.set(2, 3, 4);
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight(0x9ec0ff, 0.9);
      rimLight.position.set(-3, 1.5, -2);
      scene.add(rimLight);

      const hemiLight = new THREE.HemisphereLight(0xfff5f8, 0xd88ca4, 0.45);
      scene.add(hemiLight);

      const camera = new THREE.PerspectiveCamera(
        28,
        window.innerWidth / Math.max(window.innerHeight, 1),
        0.1,
        100,
      );
      camera.position.set(0, 0, 10);

      // Hierarchy: place -> spin -> model
      const placeGroup = new THREE.Group();
      const spinGroup = new THREE.Group();
      placeGroup.add(spinGroup);
      scene.add(placeGroup);

      const rig = buildProceduralKumoCup(themeRef.current, maxAnisoRef.current, isSoftwareGl);
      rigRef.current = rig;
      spinGroup.add(rig.root);

      // Refresh curved Arabic label once Aref Ruqaa finishes loading, and render off-screen thumbnail #1
      let disposed = false;
      const finalizeFontsAndThumb = async () => {
        try {
          await document.fonts.ready;
        } catch {
          // ignore
        }
        if (disposed) return;

        // Redraw crisp Ruqaa label now that fonts are guaranteed loaded
        const oldLabel = rig.labelMat.map;
        rig.labelMat.map = createLabelTexture(themeRef.current, maxAnisoRef.current);
        rig.labelMat.needsUpdate = true;
        oldLabel?.dispose();

        // Generate 160px thumbnail #1 on #EDE6D6 background
        let thumbUrl = '';
        try {
          const thumbRenderer = new THREE.WebGLRenderer({
            antialias: !isSoftwareGl,
            alpha: false,
            preserveDrawingBuffer: true,
          });
          thumbRenderer.setSize(160, 160);
          thumbRenderer.outputColorSpace = THREE.SRGBColorSpace;
          thumbRenderer.toneMapping = THREE.ACESFilmicToneMapping;
          thumbRenderer.toneMappingExposure = 1.15;

          const thumbScene = new THREE.Scene();
          thumbScene.background = new THREE.Color('#EDE6D6');
          const thumbPmrem = new THREE.PMREMGenerator(thumbRenderer);
          const thumbEnv = thumbPmrem.fromScene(new RoomEnvironment(), 0.04);
          thumbScene.environment = thumbEnv.texture;
          thumbPmrem.dispose();

          const tKey = new THREE.DirectionalLight(0xffffff, 1.25);
          tKey.position.set(2, 3, 4);
          thumbScene.add(tKey);
          const tRim = new THREE.DirectionalLight(0x9ec0ff, 0.8);
          tRim.position.set(-3, 1.5, -2);
          thumbScene.add(tRim);

          const thumbCup = buildProceduralKumoCup(themeRef.current, 2, isSoftwareGl);
          const scaleFactor = 1.55 / thumbCup.modelH;
          thumbCup.root.scale.setScalar(scaleFactor);
          thumbCup.root.rotation.set(0.1, 0, 0);
          thumbScene.add(thumbCup.root);

          const thumbCam = new THREE.PerspectiveCamera(28, 1, 0.1, 50);
          thumbCam.position.set(0, 1.1, 4.2);
          thumbCam.lookAt(0, 0, 0);

          thumbRenderer.render(thumbScene, thumbCam);
          thumbUrl = thumbRenderer.domElement.toDataURL('image/png');

          thumbCup.dispose();
          thumbEnv.dispose();
          thumbRenderer.dispose();
        } catch {
          thumbUrl = '';
        }

        if (!disposed) {
          onReadyRef.current?.(thumbUrl);
        }
      };

      void finalizeFontsAndThumb();

      const isSmallScreen = () =>
        window.innerWidth <= 820 || window.innerWidth / Math.max(window.innerHeight, 1) < 0.8;

      const initialPose = isSmallScreen() ? { ...MOBILE_POSES[0] } : { ...DESKTOP_POSES[0] };
      const displayed: Pose = { ...initialPose };
      const target: Pose = { ...initialPose };

      const startTime = performance.now();
      let lastTime = startTime;
      let frameId = 0;

      const computeTargetPose = () => {
        const anchors = isSmallScreen() ? MOBILE_POSES : DESKTOP_POSES;
        const tops = sectionIds.map((id, idx) => {
          const el = document.getElementById(id);
          return el ? el.offsetTop : idx * window.innerHeight;
        });

        const y = scrollGetterRef.current();

        // Find active segment
        let seg = 0;
        for (let i = 0; i < tops.length - 1; i++) {
          if (y >= tops[i]) seg = i;
        }
        seg = Math.min(seg, anchors.length - 2);

        const span = Math.max(1, tops[seg + 1] - tops[seg]);
        const u = clamp((y - tops[seg]) / span, 0, 1);
        const k = easeInOutCubic(clamp((u - 0.04) / 0.68, 0, 1));

        const a = anchors[seg];
        const b = anchors[seg + 1];

        target.x = lerp(a.x, b.x, k);
        target.y = lerp(a.y, b.y, k);
        target.h = lerp(a.h, b.h, k);
        target.roll = lerp(a.roll, b.roll, k);
        target.pitch = lerp(a.pitch, b.pitch, k);

        // Past section 4 top, scroll cup smoothly up & away with the page so storefront is unobstructed
        const s4Top = tops[3];
        if (y > s4Top) {
          target.y -= (y - s4Top) / Math.max(window.innerHeight, 1);
        }
      };

      const afterDraw = (cb: () => void) => {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        if (gl && typeof gl.fenceSync === 'function') {
          const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
          gl.flush();
          const poll = () => {
            if (disposed) return;
            const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
            if (state === gl.UNSIGNALED) {
              frameId = window.setTimeout(poll, 5);
            } else {
              if (sync) gl.deleteSync(sync);
              frameId = window.setTimeout(cb, 80);
            }
          };
          frameId = window.setTimeout(poll, 5);
        } else {
          frameId = window.setTimeout(cb, 80);
        }
      };

      const tick = () => {
        if (disposed) return;

        const now = performance.now();
        const dt = Math.min((now - lastTime) / 1000, 0.05);
        lastTime = now;

        computeTargetPose();

        // Opening rise animation (0.30s -> 1.05s, easeOutCubic from +0.95 viewport below)
        let riseOffsetY = 0;
        if (!reducedRef.current) {
          const elapsed = (now - startTime) / 1000;
          const riseT = clamp((elapsed - 0.3) / 0.75, 0, 1);
          riseOffsetY = (1 - easeOutCubic(riseT)) * 0.95;
        }

        // Exponential pose damping
        const dampFactor = reducedRef.current ? 1 : 1 - Math.exp(-dt * 7.5);
        displayed.x = lerp(displayed.x, target.x, dampFactor);
        displayed.y = lerp(displayed.y, target.y, dampFactor);
        displayed.h = lerp(displayed.h, target.h, dampFactor);
        displayed.roll = lerp(displayed.roll, target.roll, dampFactor);
        displayed.pitch = lerp(displayed.pitch, target.pitch, dampFactor);

        // Turntable spin + arrow nudges + drag coasting
        const spin = spinStateRef.current;
        if (!reducedRef.current) {
          const targetSpeed = (Math.PI * 2) / 4;
          if (!spin.dragging) {
            spin.speed = lerp(spin.speed, targetSpeed, 1 - Math.exp(-dt * 2.2));
            spin.angle += spin.speed * dt;
          }
          if (Math.abs(spin.nudgeRemaining) > 0.0005) {
            const step = spin.nudgeRemaining * (1 - Math.exp(-dt * 6));
            spin.angle += step;
            spin.nudgeRemaining -= step;
          }
        }
        spinGroup.rotation.y = spin.angle;

        // Convert screen-space pose to world space
        const fovRad = THREE.MathUtils.degToRad(camera.fov);
        const visibleH = 2 * Math.tan(fovRad / 2) * camera.position.z;
        const visibleW = visibleH * camera.aspect;

        const effectiveY = displayed.y + riseOffsetY;
        placeGroup.position.set(
          (displayed.x - 0.5) * visibleW,
          -(effectiveY - 0.5) * visibleH,
          0,
        );
        const scale = (displayed.h * visibleH) / rig.modelH;
        placeGroup.scale.setScalar(scale);
        placeGroup.rotation.set(
          THREE.MathUtils.degToRad(displayed.pitch),
          0,
          THREE.MathUtils.degToRad(displayed.roll),
        );

        // Hide cup completely once it has scrolled far above the viewport (in the shop section)
        placeGroup.visible = effectiveY > -0.75 && effectiveY < 2.0;

        renderer.render(scene, camera);

        if (isSoftwareGl) {
          afterDraw(tick);
        } else {
          frameId = window.requestAnimationFrame(tick);
        }
      };

      const onResize = () => {
        const w = window.innerWidth;
        const h = Math.max(window.innerHeight, 1);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
      };

      window.addEventListener('resize', onResize);
      tick();

      return () => {
        disposed = true;
        window.removeEventListener('resize', onResize);
        window.cancelAnimationFrame(frameId);
        window.clearTimeout(frameId);
        rig.dispose();
        rigRef.current = null;
        envRT.dispose();
        renderer.dispose();
        if (renderer.domElement.parentNode === mount) {
          mount.removeChild(renderer.domElement);
        }
      };
    }, [sectionIds]);

    return <div ref={mountRef} aria-hidden="true" />;
  },
);
