import * as THREE from 'three';
import { PorscheSpec, WheelStyle } from '../data/porscheModels';
import {
  CarMaterialSet,
  createCarMaterialSet,
  createContactShadowTexture,
} from './carMaterials';

export interface BuiltPorsche {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  wheels: THREE.Group[];
  wheelRadius: number;
  shadowMesh: THREE.Mesh;
  dispose: () => void;
}

const WHEEL_RADIUS = 0.325;
const FRONT_AXLE_X = 1.15;
const REAR_AXLE_X = -1.13;
const AXLE_Y = WHEEL_RADIUS;

function buildLowerBodyShape(spec: PorscheSpec): THREE.Shape {
  const s = new THREE.Shape();
  const nd = spec.noseDrop;

  // Start just behind front bumper bottom
  s.moveTo(1.94, 0.19 - nd * 0.4);
  // Front chin / valance
  s.quadraticCurveTo(2.08, 0.21 - nd * 0.4, 2.13, 0.33 - nd * 0.3);
  // Front bumper nose up to hood tip
  s.quadraticCurveTo(2.15, 0.47 - nd * 0.3, 2.02, 0.56 - nd * 0.2);
  // Sloping hood contour
  s.bezierCurveTo(1.78, 0.65 - nd * 0.1, 1.38, 0.74, 0.72, 0.82);
  // Beltline across door and rear quarter
  s.lineTo(-0.98, 0.83);
  // Rear engine decklid slope
  s.quadraticCurveTo(-1.55, 0.83, -1.97, 0.78);
  // Rear tail corner down to bumper
  s.quadraticCurveTo(-2.09, 0.71, -2.11, 0.52);
  // Rear lower valance
  s.quadraticCurveTo(-2.10, 0.30, -1.96, 0.22);
  // Underbody to rear wheel arch
  s.lineTo(-1.51, 0.22);

  // Rear wheel arch cutout (clockwise/bottom-up)
  s.absarc(REAR_AXLE_X, AXLE_Y, 0.378, Math.PI + 0.27, -0.27, true);

  // Rocker sill between wheels
  s.lineTo(0.77, 0.17);

  // Front wheel arch cutout
  s.absarc(FRONT_AXLE_X, AXLE_Y, 0.372, Math.PI + 0.29, -0.29, true);

  // Close to front valance
  s.lineTo(1.94, 0.19 - nd * 0.4);

  return s;
}

function buildGreenhouseShape(): THREE.Shape {
  const s = new THREE.Shape();
  // Base of windshield / beltline
  s.moveTo(0.76, 0.78);
  // Windshield rake up to roof header
  s.quadraticCurveTo(0.42, 1.07, 0.16, 1.26);
  // Iconic 911 roof arch
  s.bezierCurveTo(-0.08, 1.33, -0.35, 1.32, -0.62, 1.22);
  // Sweeping fastback down to rear decklid
  s.bezierCurveTo(-0.98, 1.09, -1.36, 0.91, -1.78, 0.79);
  // Base along beltline
  s.lineTo(0.76, 0.78);
  return s;
}

function buildFrontFenderShape(spec: PorscheSpec): THREE.Shape {
  const s = new THREE.Shape();
  const nd = spec.noseDrop;
  const r = 0.372;

  s.moveTo(0.77, 0.19);
  // Front wheel arch
  s.absarc(FRONT_AXLE_X, AXLE_Y, r, Math.PI + 0.27, -0.27, true);
  // Front lower corner
  s.lineTo(1.95, 0.21 - nd * 0.35);
  s.quadraticCurveTo(2.09, 0.27 - nd * 0.35, 2.09, 0.43 - nd * 0.3);
  // Iconic raised Porsche front fender crown & headlight bulge
  if (spec.headlightStyle === 'swept-996') {
    s.quadraticCurveTo(2.04, 0.60 - nd * 0.2, 1.80, 0.67);
  } else if (spec.headlightStyle === 'raked-round') {
    s.quadraticCurveTo(2.03, 0.64 - nd * 0.15, 1.86, 0.71);
  } else {
    s.quadraticCurveTo(2.02, 0.68, 1.88, 0.74);
  }
  s.bezierCurveTo(1.56, 0.80, 1.15, 0.82, 0.68, 0.81);
  s.lineTo(0.68, 0.19);
  s.closePath();
  return s;
}

function buildRearQuarterShape(): THREE.Shape {
  const s = new THREE.Shape();
  const r = 0.378;

  s.moveTo(-0.62, 0.18);
  s.lineTo(-0.74, 0.18);
  s.absarc(REAR_AXLE_X, AXLE_Y, r, -0.26, Math.PI + 0.26, false);
  s.lineTo(-1.92, 0.24);
  s.quadraticCurveTo(-2.06, 0.32, -2.07, 0.52);
  s.quadraticCurveTo(-2.05, 0.71, -1.91, 0.78);
  // Sculpted muscular rear haunch arch
  s.bezierCurveTo(-1.56, 0.86, -1.16, 0.90, -0.78, 0.84);
  s.lineTo(-0.62, 0.79);
  s.closePath();
  return s;
}

function buildSideWindowShape(): THREE.Shape {
  // Single curved DLO (daylight opening) split visually by B-pillar
  const s = new THREE.Shape();
  s.moveTo(0.56, 0.84);
  s.quadraticCurveTo(0.32, 1.07, 0.14, 1.22);
  s.bezierCurveTo(-0.08, 1.27, -0.34, 1.26, -0.58, 1.17);
  s.bezierCurveTo(-0.88, 1.06, -1.16, 0.94, -1.34, 0.85);
  s.lineTo(0.56, 0.84);
  return s;
}

function buildWheel(
  style: WheelStyle,
  isRear: boolean,
  isLeftSide: boolean,
  mats: CarMaterialSet,
  disposables: THREE.BufferGeometry[]
): THREE.Group {
  const wheel = new THREE.Group();
  const tireWidth = isRear ? 0.265 : 0.225;
  const halfW = tireWidth / 2;
  const outerR = WHEEL_RADIUS;
  const rimR = style === 'gt3' || style === 'turbo-twist' ? 0.228 : style === 'cup1' ? 0.215 : 0.198;

  // 1. Sculpted Lathe Tire Profile
  const pts = [
    new THREE.Vector2(rimR - 0.004, -halfW * 0.88),
    new THREE.Vector2(rimR + 0.04, -halfW),
    new THREE.Vector2(outerR - 0.015, -halfW * 0.96),
    new THREE.Vector2(outerR, -halfW * 0.72),
    new THREE.Vector2(outerR, halfW * 0.72),
    new THREE.Vector2(outerR - 0.015, halfW * 0.96),
    new THREE.Vector2(rimR + 0.04, halfW),
    new THREE.Vector2(rimR - 0.004, halfW * 0.88),
  ];
  const tireGeo = new THREE.LatheGeometry(pts, 44);
  tireGeo.rotateX(Math.PI / 2); // align axle along Z
  disposables.push(tireGeo);
  const tireMesh = new THREE.Mesh(tireGeo, mats.tireTread);
  tireMesh.castShadow = true;
  tireMesh.receiveShadow = true;
  wheel.add(tireMesh);

  // Outer side direction: +Z for left side (viewer facing +Z sees left? Wait: car faces +X, +Z is right side toward viewer!)
  const sideSign = isLeftSide ? -1 : 1;

  // 2. Rim Barrel & Polished Lip
  const barrelGeo = new THREE.CylinderGeometry(rimR, rimR, tireWidth * 0.84, 36, 1, true);
  barrelGeo.rotateX(Math.PI / 2);
  disposables.push(barrelGeo);
  const barrel = new THREE.Mesh(barrelGeo, mats.alloyDark);
  wheel.add(barrel);

  const lipGeo = new THREE.TorusGeometry(rimR - 0.008, 0.014, 12, 40);
  disposables.push(lipGeo);
  const lip = new THREE.Mesh(lipGeo, style === 'fuchs' || style === 'fuchs-deep' ? mats.chrome : mats.alloy);
  lip.position.z = sideSign * (halfW * 0.85);
  wheel.add(lip);

  // Dish depth offset
  const faceZ = sideSign * (halfW * (style === 'fuchs-deep' ? 0.42 : style === 'fuchs' ? 0.56 : 0.72));

  // Center Hub
  const hubGeo = new THREE.CylinderGeometry(0.044, 0.048, 0.04, 24);
  hubGeo.rotateX(Math.PI / 2);
  disposables.push(hubGeo);
  const hub = new THREE.Mesh(hubGeo, style === 'fuchs' || style === 'fuchs-deep' ? mats.alloyDark : mats.alloy);
  hub.position.z = faceZ;
  wheel.add(hub);

  // Center cap badge ring
  const capGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.044, 20);
  capGeo.rotateX(Math.PI / 2);
  disposables.push(capGeo);
  const cap = new THREE.Mesh(capGeo, mats.chrome);
  cap.position.z = faceZ + sideSign * 0.004;
  wheel.add(cap);

  // 3. Generation-Specific Spokes
  if (style === 'fuchs' || style === 'fuchs-deep') {
    // Classic 5-petal black forged Fuchs center + silver petal edges
    const backingGeo = new THREE.CylinderGeometry(rimR * 0.78, rimR * 0.78, 0.014, 32);
    backingGeo.rotateX(Math.PI / 2);
    disposables.push(backingGeo);
    const backing = new THREE.Mesh(backingGeo, mats.alloyDark);
    backing.position.z = faceZ - sideSign * 0.014;
    wheel.add(backing);

    const petalShape = new THREE.Shape();
    petalShape.moveTo(-0.022, 0.036);
    petalShape.quadraticCurveTo(-0.044, 0.11, -0.028, rimR * 0.84);
    petalShape.quadraticCurveTo(0, rimR * 0.90, 0.028, rimR * 0.84);
    petalShape.quadraticCurveTo(0.044, 0.11, 0.022, 0.036);
    petalShape.closePath();

    const petalGeo = new THREE.ExtrudeGeometry(petalShape, {
      depth: 0.018,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.003,
      bevelSegments: 2,
    });
    petalGeo.translate(0, 0, -0.009);
    disposables.push(petalGeo);

    for (let i = 0; i < 5; i++) {
      const petal = new THREE.Mesh(petalGeo, mats.alloyDark);
      petal.rotation.z = (i * Math.PI * 2) / 5;
      petal.position.z = faceZ;
      wheel.add(petal);

      // Machined silver rib highlight on each Fuchs petal
      const ribGeo = new THREE.BoxGeometry(0.014, rimR * 0.74, 0.021);
      disposables.push(ribGeo);
      const rib = new THREE.Mesh(ribGeo, mats.chrome);
      rib.position.set(
        -Math.sin((i * Math.PI * 2) / 5) * (rimR * 0.44),
        Math.cos((i * Math.PI * 2) / 5) * (rimR * 0.44),
        faceZ + sideSign * 0.002
      );
      rib.rotation.z = (i * Math.PI * 2) / 5;
      wheel.add(rib);
    }
  } else if (style === 'cup1') {
    // 964 Cup 1 wide 5-spoke silver alloys
    const spokeGeo = new THREE.BoxGeometry(0.046, rimR * 0.82, 0.022);
    disposables.push(spokeGeo);
    for (let i = 0; i < 5; i++) {
      const angle = (i * Math.PI * 2) / 5;
      const spoke = new THREE.Mesh(spokeGeo, mats.alloy);
      spoke.position.set(
        -Math.sin(angle) * (rimR * 0.46),
        Math.cos(angle) * (rimR * 0.46),
        faceZ
      );
      spoke.rotation.z = angle;
      wheel.add(spoke);
    }
  } else if (style === 'turbo-twist') {
    // 993 Turbo Twist sculpted swept 5-spokes
    const twistShape = new THREE.Shape();
    twistShape.moveTo(-0.018, 0.036);
    twistShape.quadraticCurveTo(0.012, rimR * 0.45, 0.032, rimR * 0.88);
    twistShape.lineTo(-0.018, rimR * 0.90);
    twistShape.quadraticCurveTo(-0.032, rimR * 0.46, -0.034, 0.036);
    twistShape.closePath();

    const twistGeo = new THREE.ExtrudeGeometry(twistShape, {
      depth: 0.02,
      bevelEnabled: true,
      bevelThickness: 0.005,
      bevelSize: 0.004,
      bevelSegments: 2,
    });
    twistGeo.translate(0, 0, -0.01);
    disposables.push(twistGeo);

    for (let i = 0; i < 5; i++) {
      const spoke = new THREE.Mesh(twistGeo, mats.alloy);
      spoke.rotation.z = (i * Math.PI * 2) / 5;
      spoke.position.z = faceZ;
      wheel.add(spoke);
    }
  } else {
    // 996 GT3 10-spoke twin-mesh alloy wheel
    const spokeGeo = new THREE.BoxGeometry(0.018, rimR * 0.86, 0.018);
    disposables.push(spokeGeo);
    for (let i = 0; i < 10; i++) {
      const pairIndex = Math.floor(i / 2);
      const offset = i % 2 === 0 ? -0.14 : 0.14;
      const angle = (pairIndex * Math.PI * 2) / 5 + offset;
      const spoke = new THREE.Mesh(spokeGeo, mats.alloy);
      spoke.position.set(
        -Math.sin(angle) * (rimR * 0.47),
        Math.cos(angle) * (rimR * 0.47),
        faceZ
      );
      spoke.rotation.z = angle + (i % 2 === 0 ? 0.09 : -0.09);
      wheel.add(spoke);
    }
  }

  return wheel;
}

function buildBrakeAssembly(
  isLeftSide: boolean,
  mats: CarMaterialSet,
  disposables: THREE.BufferGeometry[]
): THREE.Group {
  const brake = new THREE.Group();
  const sideSign = isLeftSide ? -1 : 1;

  const discGeo = new THREE.CylinderGeometry(0.155, 0.155, 0.024, 32);
  discGeo.rotateX(Math.PI / 2);
  disposables.push(discGeo);
  const disc = new THREE.Mesh(discGeo, mats.brakeDisc);
  disc.position.z = sideSign * 0.018;
  brake.add(disc);

  const caliperGeo = new THREE.BoxGeometry(0.08, 0.11, 0.044);
  disposables.push(caliperGeo);
  const caliper = new THREE.Mesh(caliperGeo, mats.caliper);
  caliper.position.set(-0.10, 0.05, sideSign * 0.024);
  caliper.rotation.z = 0.35;
  brake.add(caliper);

  return brake;
}

export function buildPorsche911(
  spec: PorscheSpec,
  isSoftwareGl: boolean,
  maxAnisotropy: number
): BuiltPorsche {
  const mats: CarMaterialSet = createCarMaterialSet(spec, isSoftwareGl, maxAnisotropy);
  const disposables: THREE.BufferGeometry[] = [];

  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  // 1. Main Lower Body Tub (Extruded + Beveled)
  const lowerWidth = 1.46;
  const lowerShape = buildLowerBodyShape(spec);
  const lowerGeo = new THREE.ExtrudeGeometry(lowerShape, {
    depth: lowerWidth,
    bevelEnabled: true,
    bevelThickness: 0.10,
    bevelSize: 0.065,
    bevelSegments: 7,
    curveSegments: 32,
  });
  lowerGeo.translate(0, 0, -lowerWidth / 2);
  disposables.push(lowerGeo);
  const lowerMesh = new THREE.Mesh(lowerGeo, mats.bodyPaint);
  lowerMesh.castShadow = true;
  lowerMesh.receiveShadow = true;
  bodyGroup.add(lowerMesh);

  // 2. Sculpted Fastback Greenhouse (Narrower tapered cabin)
  const cabinWidth = 1.04;
  const cabinShape = buildGreenhouseShape();
  const cabinGeo = new THREE.ExtrudeGeometry(cabinShape, {
    depth: cabinWidth,
    bevelEnabled: true,
    bevelThickness: 0.15,
    bevelSize: 0.05,
    bevelSegments: 7,
    curveSegments: 32,
  });
  cabinGeo.translate(0, 0, -cabinWidth / 2);
  disposables.push(cabinGeo);
  const cabinMesh = new THREE.Mesh(cabinGeo, mats.bodyPaint);
  cabinMesh.castShadow = true;
  cabinMesh.receiveShadow = true;
  bodyGroup.add(cabinMesh);

  // 3. Flared Front Fender Pods (Left & Right)
  const fenderShape = buildFrontFenderShape(spec);
  const fenderGeo = new THREE.ExtrudeGeometry(fenderShape, {
    depth: 0.24,
    bevelEnabled: true,
    bevelThickness: 0.07,
    bevelSize: 0.04,
    bevelSegments: 6,
    curveSegments: 28,
  });
  fenderGeo.translate(0, 0, -0.12);
  disposables.push(fenderGeo);

  for (const side of [-1, 1]) {
    const fender = new THREE.Mesh(fenderGeo, mats.bodyPaint);
    fender.position.z = side * 0.68;
    fender.castShadow = true;
    fender.receiveShadow = true;
    bodyGroup.add(fender);
  }

  // 4. Muscular Rear Quarter Haunches (Left & Right)
  const rearShape = buildRearQuarterShape();
  const rearGeo = new THREE.ExtrudeGeometry(rearShape, {
    depth: 0.24 * spec.wideRear,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.045,
    bevelSegments: 6,
    curveSegments: 28,
  });
  rearGeo.translate(0, 0, -(0.24 * spec.wideRear) / 2);
  disposables.push(rearGeo);

  for (const side of [-1, 1]) {
    const haunch = new THREE.Mesh(rearGeo, mats.bodyPaint);
    haunch.position.z = side * (0.67 * spec.wideRear);
    haunch.castShadow = true;
    haunch.receiveShadow = true;
    bodyGroup.add(haunch);
  }

  // 5. Recessed Dark Inner Wheel Wells & Underbody Chassis
  const wellGeo = new THREE.CylinderGeometry(0.365, 0.365, 0.34, 28, 1, false, 0, Math.PI);
  wellGeo.rotateX(Math.PI / 2);
  wellGeo.rotateZ(Math.PI / 2);
  disposables.push(wellGeo);

  for (const side of [-1, 1]) {
    const frontWell = new THREE.Mesh(wellGeo, mats.interiorDark);
    frontWell.position.set(FRONT_AXLE_X, AXLE_Y, side * 0.64);
    bodyGroup.add(frontWell);

    const rearWell = new THREE.Mesh(wellGeo, mats.interiorDark);
    rearWell.position.set(REAR_AXLE_X, AXLE_Y, side * 0.65);
    bodyGroup.add(rearWell);
  }

  const floorGeo = new THREE.BoxGeometry(3.75, 0.08, 1.32);
  disposables.push(floorGeo);
  const floor = new THREE.Mesh(floorGeo, mats.interiorDark);
  floor.position.set(0.0, 0.19, 0);
  bodyGroup.add(floor);

  // 6. Side Windows, Trim, B-Pillars & Interior Seats
  const winShape = buildSideWindowShape();
  const winGeo = new THREE.ExtrudeGeometry(winShape, {
    depth: 1.32,
    bevelEnabled: false,
    curveSegments: 24,
  });
  winGeo.translate(0, 0, -0.66);
  disposables.push(winGeo);
  const sideWin = new THREE.Mesh(winGeo, mats.glass);
  bodyGroup.add(sideWin);

  // Window surround trim outline (slightly wider dark/chrome frame)
  const trimWinGeo = new THREE.ExtrudeGeometry(winShape, {
    depth: 1.29,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.016,
    bevelSegments: 2,
    curveSegments: 24,
  });
  trimWinGeo.translate(0, 0, -0.645);
  disposables.push(trimWinGeo);
  const winTrim = new THREE.Mesh(trimWinGeo, mats.trim);
  bodyGroup.add(winTrim);

  // B-pillar divider bar on both sides
  const bPillarGeo = new THREE.BoxGeometry(0.065, 0.42, 1.33);
  disposables.push(bPillarGeo);
  const bPillar = new THREE.Mesh(bPillarGeo, mats.trim);
  bPillar.position.set(-0.27, 1.03, 0);
  bPillar.rotation.z = 0.09;
  bodyGroup.add(bPillar);

  // A-pillar vent divider on F/G series
  if (spec.id === 'f-series' || spec.id === 'g-series') {
    const ventBarGeo = new THREE.BoxGeometry(0.018, 0.30, 1.33);
    disposables.push(ventBarGeo);
    const ventBar = new THREE.Mesh(ventBarGeo, mats.trim);
    ventBar.position.set(0.28, 1.0, 0);
    ventBar.rotation.z = -0.35;
    bodyGroup.add(ventBar);
  }

  // Windshield & Rear Window glass planes
  const windGeo = new THREE.BoxGeometry(0.68, 0.025, 1.02);
  disposables.push(windGeo);
  const windshield = new THREE.Mesh(windGeo, mats.glass);
  windshield.position.set(0.41, 1.04, 0);
  windshield.rotation.z = -0.71;
  bodyGroup.add(windshield);

  const rearGlassGeo = new THREE.BoxGeometry(0.92, 0.025, 0.94);
  disposables.push(rearGlassGeo);
  const rearGlass = new THREE.Mesh(rearGlassGeo, mats.glass);
  rearGlass.position.set(-1.14, 1.02, 0);
  rearGlass.rotation.z = 0.36;
  bodyGroup.add(rearGlass);

  // Interior Cabin Seats & Steering Wheel Silhouette
  const seatGeo = new THREE.BoxGeometry(0.26, 0.42, 0.32);
  disposables.push(seatGeo);
  for (const side of [-1, 1]) {
    const seat = new THREE.Mesh(seatGeo, mats.interiorDark);
    seat.position.set(-0.14, 0.92, side * 0.28);
    seat.rotation.z = 0.24;
    bodyGroup.add(seat);
  }
  const wheelRimGeo = new THREE.TorusGeometry(0.13, 0.015, 8, 24);
  wheelRimGeo.rotateY(Math.PI / 2);
  disposables.push(wheelRimGeo);
  const steeringWheel = new THREE.Mesh(wheelRimGeo, mats.interiorDark);
  steeringWheel.position.set(0.28, 0.88, 0.28);
  steeringWheel.rotation.z = -0.3;
  bodyGroup.add(steeringWheel);

  // 7. Side Rocker Skirts, Door Seam & Door Handles
  const rockerGeo = new THREE.BoxGeometry(1.52, 0.09, 1.56);
  disposables.push(rockerGeo);
  const rocker = new THREE.Mesh(rockerGeo, spec.id === 'f-series' ? mats.trim : mats.rubber);
  rocker.position.set(0.01, 0.19, 0);
  bodyGroup.add(rocker);

  // Door handles
  const handleGeo = new THREE.BoxGeometry(0.14, 0.025, 1.60);
  disposables.push(handleGeo);
  const handles = new THREE.Mesh(handleGeo, spec.trimStyle === 'chrome' ? mats.chrome : mats.trim);
  handles.position.set(-0.22, 0.72, 0);
  bodyGroup.add(handles);

  // Side Mirrors
  for (const side of [-1, 1]) {
    const mirrorGroup = new THREE.Group();
    const stalkGeo = new THREE.BoxGeometry(0.05, 0.04, 0.06);
    const capGeo =
      spec.id === 'f-series'
        ? new THREE.CylinderGeometry(0.045, 0.045, 0.04, 18)
        : new THREE.BoxGeometry(0.09, 0.055, 0.10);
    if (spec.id === 'f-series') {
      capGeo.rotateZ(Math.PI / 2);
    }
    disposables.push(stalkGeo, capGeo);

    const stalk = new THREE.Mesh(stalkGeo, spec.id === 'f-series' ? mats.chrome : mats.bodyPaint);
    stalk.position.z = side * 0.02;
    const cap = new THREE.Mesh(
      capGeo,
      spec.id === 'f-series' ? mats.chrome : spec.id === 'g-series' ? mats.trim : mats.bodyPaint
    );
    cap.position.set(-0.02, 0.03, side * 0.065);
    mirrorGroup.add(stalk, cap);
    mirrorGroup.position.set(0.42, 0.82, side * 0.67);
    if (side === 1 || spec.id !== 'f-series') {
      bodyGroup.add(mirrorGroup);
    }
  }

  // 8. Front Headlights & Turn Signals
  for (const side of [-1, 1]) {
    const hlGroup = new THREE.Group();
    const nd = spec.noseDrop;
    if (spec.headlightStyle === 'swept-996') {
      // 996 swept teardrop/fried-egg headlamp
      const podGeo = new THREE.SphereGeometry(0.11, 20, 16);
      podGeo.scale(1.6, 0.65, 0.85);
      disposables.push(podGeo);
      const lens = new THREE.Mesh(podGeo, mats.headlightGlass);
      const inner = new THREE.Mesh(podGeo, mats.headlightReflector);
      inner.scale.set(0.84, 0.84, 0.84);
      hlGroup.add(inner, lens);

      const amberGeo = new THREE.BoxGeometry(0.09, 0.03, 0.08);
      disposables.push(amberGeo);
      const amber = new THREE.Mesh(amberGeo, mats.amberSignal);
      amber.position.set(-0.05, -0.02, side * 0.03);
      hlGroup.add(amber);

      hlGroup.position.set(1.94, 0.56 - nd * 0.25, side * 0.67);
      hlGroup.rotation.z = -0.35;
    } else {
      // Classic round 911 frog-eye headlamp
      const bezelGeo = new THREE.TorusGeometry(0.092, 0.016, 12, 28);
      bezelGeo.rotateY(Math.PI / 2);
      const lensGeo = new THREE.SphereGeometry(0.086, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.55);
      lensGeo.rotateZ(-Math.PI / 2);
      const reflGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.03, 24);
      reflGeo.rotateZ(Math.PI / 2);
      disposables.push(bezelGeo, lensGeo, reflGeo);

      const bezel = new THREE.Mesh(
        bezelGeo,
        spec.id === 'f-series' || spec.id === '964' ? mats.chrome : mats.bodyPaint
      );
      const refl = new THREE.Mesh(reflGeo, mats.headlightReflector);
      const lens = new THREE.Mesh(lensGeo, mats.headlightGlass);
      hlGroup.add(refl, lens, bezel);

      hlGroup.position.set(1.96, 0.62 - nd * 0.2, side * 0.68);
      hlGroup.rotation.z = spec.headlightStyle === 'raked-round' ? -0.45 : -0.22;
    }
    bodyGroup.add(hlGroup);

    // Front amber indicator / fog lamp
    const sigGeo = new THREE.BoxGeometry(0.06, 0.042, 0.14);
    disposables.push(sigGeo);
    const sig = new THREE.Mesh(sigGeo, mats.amberSignal);
    sig.position.set(2.07, 0.37 - spec.noseDrop * 0.3, side * 0.64);
    bodyGroup.add(sig);
  }

  // 9. Generation-Specific Bumpers (Front & Rear)
  if (spec.bumperStyle === 'chrome') {
    const fBumpGeo = new THREE.BoxGeometry(0.11, 0.075, 1.56);
    const rBumpGeo = new THREE.BoxGeometry(0.11, 0.075, 1.58);
    const overriderGeo = new THREE.BoxGeometry(0.14, 0.13, 0.055);
    disposables.push(fBumpGeo, rBumpGeo, overriderGeo);

    const fBump = new THREE.Mesh(fBumpGeo, mats.chrome);
    fBump.position.set(2.14, 0.35, 0);
    const rBump = new THREE.Mesh(rBumpGeo, mats.chrome);
    rBump.position.set(-2.12, 0.37, 0);
    bodyGroup.add(fBump, rBump);

    for (const side of [-1, 1]) {
      const fOv = new THREE.Mesh(overriderGeo, mats.rubber);
      fOv.position.set(2.16, 0.36, side * 0.42);
      const rOv = new THREE.Mesh(overriderGeo, mats.rubber);
      rOv.position.set(-2.14, 0.38, side * 0.42);
      bodyGroup.add(fOv, rOv);
    }
  } else if (spec.bumperStyle === 'accordion') {
    const fBumpGeo = new THREE.BoxGeometry(0.14, 0.11, 1.58);
    const rBumpGeo = new THREE.BoxGeometry(0.14, 0.11, 1.60);
    const accGeo = new THREE.BoxGeometry(0.16, 0.095, 0.11);
    disposables.push(fBumpGeo, rBumpGeo, accGeo);

    const fBump = new THREE.Mesh(fBumpGeo, mats.bodyPaint);
    fBump.position.set(2.14, 0.36, 0);
    const rBump = new THREE.Mesh(rBumpGeo, mats.bodyPaint);
    rBump.position.set(-2.12, 0.38, 0);
    bodyGroup.add(fBump, rBump);

    for (const side of [-1, 1]) {
      const fAcc = new THREE.Mesh(accGeo, mats.rubber);
      fAcc.position.set(2.05, 0.36, side * 0.72);
      const rAcc = new THREE.Mesh(accGeo, mats.rubber);
      rAcc.position.set(-2.03, 0.38, side * 0.73);
      bodyGroup.add(fAcc, rAcc);
    }
  } else if (spec.bumperStyle === 'aero-996') {
    // GT3 lower front chin splitter
    const splitterGeo = new THREE.BoxGeometry(0.18, 0.032, 1.58);
    disposables.push(splitterGeo);
    const splitter = new THREE.Mesh(splitterGeo, mats.rubber);
    splitter.position.set(2.11, 0.18, 0);
    bodyGroup.add(splitter);
  }

  // 10. Taillights, Rear Light Bar & Engine Deck Grille
  const grilleGeo = new THREE.BoxGeometry(0.32, 0.025, 0.74);
  disposables.push(grilleGeo);
  const deckGrille = new THREE.Mesh(grilleGeo, mats.trim);
  deckGrille.position.set(-1.62, 0.83, 0);
  deckGrille.rotation.z = 0.12;
  bodyGroup.add(deckGrille);

  for (const side of [-1, 1]) {
    const tailGeo = new THREE.BoxGeometry(0.08, 0.085, 0.30);
    disposables.push(tailGeo);
    const tail = new THREE.Mesh(tailGeo, mats.taillightRed);
    tail.position.set(-2.06, 0.57, side * 0.64);
    bodyGroup.add(tail);
  }

  if (spec.tailBar) {
    const barGeo = new THREE.BoxGeometry(0.06, 0.07, 1.06);
    disposables.push(barGeo);
    const bar = new THREE.Mesh(barGeo, mats.taillightRed);
    bar.position.set(-2.07, 0.57, 0);
    bodyGroup.add(bar);
  }

  // Exhaust tips
  const exGeo = new THREE.CylinderGeometry(0.032, 0.036, 0.14, 16);
  exGeo.rotateZ(Math.PI / 2);
  disposables.push(exGeo);
  if (spec.id === '993' || spec.id === '996') {
    for (const side of [-1, 1]) {
      const ex = new THREE.Mesh(exGeo, mats.exhaustMetal);
      ex.position.set(-2.07, 0.21, side * 0.48);
      bodyGroup.add(ex);
    }
  } else {
    const ex = new THREE.Mesh(exGeo, mats.exhaustMetal);
    ex.position.set(-2.07, 0.21, -0.44);
    bodyGroup.add(ex);
  }

  // 11. Generation-Specific Rear Spoilers & Wings
  if (spec.wingStyle === 'ducktail-lip') {
    const baseGeo = new THREE.BoxGeometry(0.42, 0.055, 1.18);
    const lipGeo = new THREE.BoxGeometry(0.14, 0.06, 1.24);
    disposables.push(baseGeo, lipGeo);
    const base = new THREE.Mesh(baseGeo, mats.bodyPaint);
    base.position.set(-1.82, 0.87, 0);
    base.rotation.z = -0.04;
    const lip = new THREE.Mesh(lipGeo, mats.rubber);
    lip.position.set(-2.01, 0.90, 0);
    lip.rotation.z = -0.18;
    bodyGroup.add(base, lip);
  } else if (spec.wingStyle === 'whale-tail') {
    // 993 Turbo fixed wing
    const sideGeo = new THREE.BoxGeometry(0.44, 0.13, 0.08);
    const deckGeo = new THREE.BoxGeometry(0.46, 0.05, 1.36);
    const ventGeo = new THREE.BoxGeometry(0.28, 0.025, 0.96);
    disposables.push(sideGeo, deckGeo, ventGeo);

    for (const side of [-1, 1]) {
      const up = new THREE.Mesh(sideGeo, mats.bodyPaint);
      up.position.set(-1.82, 0.88, side * 0.56);
      bodyGroup.add(up);
    }
    const wingDeck = new THREE.Mesh(deckGeo, mats.bodyPaint);
    wingDeck.position.set(-1.86, 0.95, 0);
    wingDeck.rotation.z = -0.06;
    const vent = new THREE.Mesh(ventGeo, mats.rubber);
    vent.position.set(-1.82, 0.97, 0);
    bodyGroup.add(wingDeck, vent);
  } else if (spec.wingStyle === 'gt3-wing') {
    // 996 GT3 dual-blade wing on sculpted uprights
    const uprightGeo = new THREE.BoxGeometry(0.22, 0.20, 0.045);
    const bladeGeo = new THREE.BoxGeometry(0.26, 0.036, 1.38);
    const endplateGeo = new THREE.BoxGeometry(0.30, 0.14, 0.025);
    disposables.push(uprightGeo, bladeGeo, endplateGeo);

    for (const side of [-1, 1]) {
      const upright = new THREE.Mesh(uprightGeo, mats.bodyPaint);
      upright.position.set(-1.78, 0.89, side * 0.42);
      upright.rotation.z = 0.18;
      const endplate = new THREE.Mesh(endplateGeo, mats.bodyPaint);
      endplate.position.set(-1.88, 1.00, side * 0.69);
      bodyGroup.add(upright, endplate);
    }
    const blade = new THREE.Mesh(bladeGeo, mats.bodyPaint);
    blade.position.set(-1.88, 1.01, 0);
    blade.rotation.z = -0.08;
    blade.castShadow = true;
    bodyGroup.add(blade);
  }

  // 12. 4 Multi-Part Rotating Wheels + Stationary Brakes
  const wheels: THREE.Group[] = [];
  const wheelCoords: Array<{ x: number; z: number; isRear: boolean; isLeft: boolean }> = [
    { x: FRONT_AXLE_X, z: 0.70, isRear: false, isLeft: false },
    { x: FRONT_AXLE_X, z: -0.70, isRear: false, isLeft: true },
    { x: REAR_AXLE_X, z: 0.71 * spec.wideRear, isRear: true, isLeft: false },
    { x: REAR_AXLE_X, z: -0.71 * spec.wideRear, isRear: true, isLeft: true },
  ];

  for (const wc of wheelCoords) {
    const brake = buildBrakeAssembly(wc.isLeft, mats, disposables);
    brake.position.set(wc.x, AXLE_Y, wc.z);
    bodyGroup.add(brake);

    const w = buildWheel(spec.wheelStyle, wc.isRear, wc.isLeft, mats, disposables);
    w.position.set(wc.x, AXLE_Y, wc.z);
    bodyGroup.add(w);
    wheels.push(w);
  }

  // 13. Soft Radial Ground Contact Shadow directly beneath car
  const shadowTex = createContactShadowTexture();
  const shadowGeo = new THREE.PlaneGeometry(4.85, 2.35);
  shadowGeo.rotateX(-Math.PI / 2);
  disposables.push(shadowGeo);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.92,
  });
  const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
  shadowMesh.position.set(0.0, 0.004, 0);
  root.add(shadowMesh);

  return {
    root,
    bodyGroup,
    wheels,
    wheelRadius: WHEEL_RADIUS,
    shadowMesh,
    dispose: () => {
      disposables.forEach((g) => g.dispose());
      shadowTex.dispose();
      shadowMat.dispose();
      mats.dispose();
    },
  };
}
