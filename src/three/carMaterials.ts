import * as THREE from 'three';
import { PorscheSpec } from '../data/porscheModels';

export interface CarMaterialSet {
  bodyPaint: THREE.MeshPhysicalMaterial;
  glass: THREE.MeshPhysicalMaterial;
  interiorDark: THREE.MeshStandardMaterial;
  trim: THREE.MeshStandardMaterial;
  rubber: THREE.MeshStandardMaterial;
  tireTread: THREE.MeshStandardMaterial;
  alloy: THREE.MeshStandardMaterial;
  alloyDark: THREE.MeshStandardMaterial;
  brakeDisc: THREE.MeshStandardMaterial;
  caliper: THREE.MeshStandardMaterial;
  headlightGlass: THREE.MeshPhysicalMaterial;
  headlightReflector: THREE.MeshStandardMaterial;
  taillightRed: THREE.MeshPhysicalMaterial;
  amberSignal: THREE.MeshPhysicalMaterial;
  chrome: THREE.MeshStandardMaterial;
  exhaustMetal: THREE.MeshStandardMaterial;
  dispose: () => void;
}

export function createTireTreadTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#18181a';
    ctx.fillRect(0, 0, 256, 256);

    ctx.strokeStyle = '#0d0d0f';
    ctx.lineWidth = 4;
    for (let y = 0; y < 256; y += 16) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(128, y + 8);
      ctx.lineTo(256, y);
      ctx.stroke();
    }

    ctx.fillStyle = '#111113';
    ctx.fillRect(72, 0, 8, 256);
    ctx.fillRect(176, 0, 8, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 14);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 512, 256);
    // Outer soft ambient shadow
    const outerGrad = ctx.createRadialGradient(256, 128, 30, 256, 128, 235);
    outerGrad.addColorStop(0, 'rgba(20, 17, 12, 0.56)');
    outerGrad.addColorStop(0.45, 'rgba(22, 19, 14, 0.34)');
    outerGrad.addColorStop(0.75, 'rgba(25, 22, 16, 0.12)');
    outerGrad.addColorStop(1, 'rgba(25, 22, 16, 0.0)');
    ctx.save();
    ctx.scale(1.0, 0.45);
    ctx.fillStyle = outerGrad;
    ctx.beginPath();
    ctx.arc(256, 128 / 0.45, 235, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Tighter underbody core shadow
    const coreGrad = ctx.createRadialGradient(256, 128, 20, 256, 128, 170);
    coreGrad.addColorStop(0, 'rgba(10, 9, 7, 0.68)');
    coreGrad.addColorStop(0.65, 'rgba(15, 13, 10, 0.36)');
    coreGrad.addColorStop(1, 'rgba(15, 13, 10, 0)');
    ctx.save();
    ctx.scale(1.0, 0.28);
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.arc(256, 128 / 0.28, 170, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createCarMaterialSet(
  spec: PorscheSpec,
  isSoftwareGl: boolean,
  maxAnisotropy: number
): CarMaterialSet {
  const treadTex = createTireTreadTexture(maxAnisotropy);

  const bodyPaint = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(spec.paintColor),
    metalness: spec.paintMetalness,
    roughness: spec.paintRoughness,
    clearcoat: spec.clearcoat,
    clearcoatRoughness: 0.06,
    reflectivity: 0.95,
    envMapIntensity: 1.35,
  });

  const glass = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#1a2228'),
    metalness: 0.1,
    roughness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    transparent: true,
    opacity: isSoftwareGl ? 0.58 : 0.65,
    ior: 1.52,
    envMapIntensity: 1.6,
  });

  const interiorDark = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#141416'),
    metalness: 0.05,
    roughness: 0.85,
  });

  const trim =
    spec.trimStyle === 'chrome'
      ? new THREE.MeshStandardMaterial({
          color: new THREE.Color('#e4e7ec'),
          metalness: 0.96,
          roughness: 0.12,
          envMapIntensity: 1.4,
        })
      : new THREE.MeshStandardMaterial({
          color: new THREE.Color('#1a1b1e'),
          metalness: 0.2,
          roughness: 0.52,
        });

  const rubber = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#1b1b1d'),
    metalness: 0.04,
    roughness: 0.88,
  });

  const tireTread = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#1d1d20'),
    map: treadTex,
    metalness: 0.04,
    roughness: 0.9,
  });

  const alloy = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#d8dce2'),
    metalness: 0.9,
    roughness: 0.18,
    envMapIntensity: 1.35,
  });

  const alloyDark = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#1c1d21'),
    metalness: 0.55,
    roughness: 0.36,
    envMapIntensity: 1.1,
  });

  const brakeDisc = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#8e939a'),
    metalness: 0.88,
    roughness: 0.34,
    envMapIntensity: 1.1,
  });

  const caliper = new THREE.MeshStandardMaterial({
    color: new THREE.Color(spec.caliperColor),
    metalness: 0.25,
    roughness: 0.35,
  });

  const headlightGlass = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#f4f7fa'),
    metalness: 0.1,
    roughness: 0.06,
    transparent: true,
    opacity: 0.72,
    clearcoat: 1.0,
    envMapIntensity: 1.5,
  });

  const headlightReflector = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#eef2f6'),
    emissive: new THREE.Color('#fff5dc'),
    emissiveIntensity: 0.25,
    metalness: 0.95,
    roughness: 0.1,
  });

  const taillightRed = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#b81118'),
    emissive: new THREE.Color('#7a070b'),
    emissiveIntensity: 0.45,
    metalness: 0.1,
    roughness: 0.15,
    clearcoat: 1.0,
  });

  const amberSignal = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#e07b16'),
    emissive: new THREE.Color('#7a3b04'),
    emissiveIntensity: 0.2,
    metalness: 0.1,
    roughness: 0.18,
    clearcoat: 1.0,
  });

  const chrome = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#eceff4'),
    metalness: 0.98,
    roughness: 0.09,
    envMapIntensity: 1.45,
  });

  const exhaustMetal = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#9ea4ac'),
    metalness: 0.92,
    roughness: 0.24,
  });

  const allMaterials: THREE.Material[] = [
    bodyPaint,
    glass,
    interiorDark,
    trim,
    rubber,
    tireTread,
    alloy,
    alloyDark,
    brakeDisc,
    caliper,
    headlightGlass,
    headlightReflector,
    taillightRed,
    amberSignal,
    chrome,
    exhaustMetal,
  ];

  return {
    bodyPaint,
    glass,
    interiorDark,
    trim,
    rubber,
    tireTread,
    alloy,
    alloyDark,
    brakeDisc,
    caliper,
    headlightGlass,
    headlightReflector,
    taillightRed,
    amberSignal,
    chrome,
    exhaustMetal,
    dispose: () => {
      treadTex.dispose();
      allMaterials.forEach((m) => m.dispose());
    },
  };
}
