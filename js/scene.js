import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

(function initCoreScene() {
  const canvas = document.getElementById('core-canvas');
  if (!canvas) return;

  const root = document.documentElement;
  const heroEl = document.querySelector('.hero');

  function markNoWebGL() {
    root.classList.add('no-webgl');
    canvas.classList.remove('is-ready');
  }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    });
  } catch {
    markNoWebGL();
    return;
  }

  if (!renderer || !renderer.getContext()) {
    markNoWebGL();
    return;
  }

  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    stopLoop();
    markNoWebGL();
  });

  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();

  // Studio environment reflections from RoomEnvironment (disposed after PMREM bake)
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const roomEnv = new RoomEnvironment();
  const envRT = pmrem.fromScene(roomEnv, 0.04);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.55;
  roomEnv.dispose();
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 40);
  camera.position.set(0, 0, 8.2);
  camera.lookAt(0, 0, 0);

  // Balanced architectural lighting so front-facing matte #F4F3F8 & #8A5CF3 match the brand PNG
  const hemiLight = new THREE.HemisphereLight(0xf4f3f8, 0x141417, 0.95);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xffffff, 1.05);
  keyLight.position.set(1.2, 2.2, 5.5);
  scene.add(keyLight);

  const rimLightPrimary = new THREE.DirectionalLight(0x8a5cf3, 1.8);
  rimLightPrimary.position.set(-3.5, -2.2, -3.0);
  scene.add(rimLightPrimary);

  const rimLightSecondary = new THREE.DirectionalLight(0xb9a0fa, 1.1);
  rimLightSecondary.position.set(3.5, 2.0, -3.2);
  scene.add(rimLightSecondary);

  // Build exact polygons from assets/svg/iyaal-icon-dark-theme.svg:
  // x = (svgX - 115) * SVG_UNIT, y = (115 - svgY) * SVG_UNIT
  const SVG_UNIT = 0.0115;
  const EXTRUDE_DEPTH = 9 * SVG_UNIT;
  const BEVEL_THICKNESS = 1.4 * SVG_UNIT;
  const BEVEL_SIZE = 0.65 * SVG_UNIT;
  const FRONT_Z = EXTRUDE_DEPTH / 2 + BEVEL_THICKNESS;

  const EXTRUDE_OPTS = {
    depth: EXTRUDE_DEPTH,
    bevelEnabled: true,
    bevelThickness: BEVEL_THICKNESS,
    bevelSize: BEVEL_SIZE,
    bevelSegments: 3,
    curveSegments: 1,
  };

  function makePolygonShape(pts) {
    const shape = new THREE.Shape();
    shape.moveTo(pts[0][0] * SVG_UNIT, pts[0][1] * SVG_UNIT);
    for (let i = 1; i < pts.length; i += 1) {
      shape.lineTo(pts[i][0] * SVG_UNIT, pts[i][1] * SVG_UNIT);
    }
    shape.closePath();
    return shape;
  }

  function makeExtrudedPiece(pts) {
    const geo = new THREE.ExtrudeGeometry(makePolygonShape(pts), EXTRUDE_OPTS);
    geo.translate(0, 0, -EXTRUDE_DEPTH / 2);
    return geo;
  }

  function makeFlatTriangle(pts) {
    const geo = new THREE.ShapeGeometry(makePolygonShape(pts));
    geo.translate(0, 0, FRONT_Z + 0.0018);
    return geo;
  }

  // Cardinal chevron: svg points="115,2 88,29 100,41 115,26 130,41 142,29"
  const chevronGeo = makeExtrudedPiece([
    [0, 113],
    [-27, 86],
    [-15, 74],
    [0, 89],
    [15, 74],
    [27, 86],
  ]);

  // NE Arm Upper Blade (seam at x = 27 inset by 0.65 so bevels meet flush with zero overlap)
  const upperWhiteGeo = makeExtrudedPiece([
    [27.65, 41.65],
    [27.65, 73.65],
    [51, 97],
    [51, 65],
  ]);
  const upperVioletGeo = makeExtrudedPiece([
    [3, 17],
    [3, 49],
    [26.35, 72.35],
    [26.35, 40.35],
  ]);
  const upperHighlightGeo = makeFlatTriangle([
    [3, 17],
    [3, 49],
    [26.35, 40.35],
  ]);

  // NE Arm Lower Blade (seam at y = 27 inset by 0.65 so bevels meet flush with zero overlap)
  const lowerWhiteGeo = makeExtrudedPiece([
    [41.65, 27.65],
    [73.65, 27.65],
    [97, 51],
    [65, 51],
  ]);
  const lowerVioletGeo = makeExtrudedPiece([
    [17, 3],
    [49, 3],
    [72.35, 26.35],
    [40.35, 26.35],
  ]);
  const lowerHighlightGeo = makeFlatTriangle([
    [17, 3],
    [40.35, 26.35],
    [49, 3],
  ]);

  const baseWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xf4f3f8,
    roughness: 0.78,
    metalness: 0.04,
    envMapIntensity: 0.4,
    emissive: new THREE.Color(0xf4f3f8),
    emissiveIntensity: 0.24,
  });

  const baseVioletMat = new THREE.MeshStandardMaterial({
    color: 0x8a5cf3,
    roughness: 0.44,
    metalness: 0.12,
    envMapIntensity: 0.72,
    emissive: new THREE.Color(0x8a5cf3),
    emissiveIntensity: 0.22,
  });

  // Scene graph: stage -> lean -> sway -> mark (4 chevrons + 4 arms × 2 blades = 12 moving pieces)
  const stageGroup = new THREE.Group();
  const leanGroup = new THREE.Group();
  const swayGroup = new THREE.Group();
  const chevronsGroup = new THREE.Group();
  const armsGroup = new THREE.Group();

  scene.add(stageGroup);
  stageGroup.add(leanGroup);
  leanGroup.add(swayGroup);
  swayGroup.add(chevronsGroup);
  swayGroup.add(armsGroup);

  const pieces = [];
  const chevrons = [];
  const arms = [];

  // 4 cardinal chevrons: N (0°), E (-90°), S (-180°), W (-270°)
  const slotAngles = [0, -Math.PI / 2, -Math.PI, (-3 * Math.PI) / 2];
  const armKeys = ['ne', 'se', 'sw', 'nw'];

  slotAngles.forEach((angle, index) => {
    const slot = new THREE.Group();
    slot.rotation.z = angle;

    const body = new THREE.Group();
    const whiteMat = baseWhiteMat.clone();
    const mesh = new THREE.Mesh(chevronGeo, whiteMat);
    body.add(mesh);
    slot.add(body);
    chevronsGroup.add(slot);

    const piece = {
      type: 'chevron',
      index,
      slot,
      body,
      axisX: 0,
      axisY: 1,
      startOffset: 1.15,
      delay: 0.48,
      duration: 0.92,
      whiteMat,
      violetMat: null,
      highlightMat: null,
    };
    chevrons.push(piece);
    pieces.push(piece);
  });

  // 4 diagonal arms (NE as authored, SE/SW/NW at -90°, -180°, -270° around z)
  const DIAG = Math.SQRT1_2;
  slotAngles.forEach((angle, index) => {
    const armSlot = new THREE.Group();
    armSlot.rotation.z = angle;
    armsGroup.add(armSlot);

    function createBlade(kind, whiteGeo, violetGeo, hiGeo, hiOpacity, startOffset, delay, duration) {
      const body = new THREE.Group();
      const whiteMat = baseWhiteMat.clone();
      const violetMat = baseVioletMat.clone();
      const highlightMat = new THREE.MeshBasicMaterial({
        color: 0xb9a0fa,
        transparent: true,
        opacity: hiOpacity,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      });

      const whiteMesh = new THREE.Mesh(whiteGeo, whiteMat);
      const violetMesh = new THREE.Mesh(violetGeo, violetMat);
      const hiMesh = new THREE.Mesh(hiGeo, highlightMat);
      hiMesh.renderOrder = 2;

      body.add(whiteMesh, violetMesh, hiMesh);
      armSlot.add(body);

      const piece = {
        type: 'blade',
        kind,
        armKey: armKeys[index],
        armIndex: index,
        slot: armSlot,
        body,
        axisX: DIAG,
        axisY: DIAG,
        startOffset,
        delay,
        duration,
        whiteMat,
        violetMat,
        highlightMat,
        baseHiOpacity: hiOpacity,
      };
      pieces.push(piece);
      return piece;
    }

    // Inner/first blades land first (0.00s -> 0.82s), second blades next (0.22s -> 1.06s), chevrons last (0.48s -> 1.40s)
    const upper = createBlade('upper', upperWhiteGeo, upperVioletGeo, upperHighlightGeo, 0.65, 1.05, 0.0, 0.82);
    const lower = createBlade('lower', lowerWhiteGeo, lowerVioletGeo, lowerHighlightGeo, 0.45, 1.2, 0.22, 0.84);

    arms.push({ key: armKeys[index], index, slot: armSlot, upper, lower });
  });

  // Responsive layout & media queries
  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const phoneQuery = window.matchMedia('(max-width: 640px)');
  const coarsePointerQuery = window.matchMedia('(pointer: coarse)');

  let reducedMotion = reducedMotionQuery.matches;
  let isPhone = phoneQuery.matches;
  let pointerAllowed = !reducedMotion && !isPhone && !coarsePointerQuery.matches;

  const MAX_IDLE_SWAY_RAD = (15 * Math.PI) / 180; // ±15°
  const ASSEMBLY_DURATION = 1.4;

  // Pointer & damped state
  const pointerTarget = { x: 0, y: 0 };
  const pointerDamped = { x: 0, y: 0 };

  const TAB_INDEX = { chat: 0, agents: 1, research: 2, mcp: 3 };
  let currentPhase = 'hero';
  let activeTabIndex = 0;

  const storyTarget = {
    stageX: 0,
    stageY: -1.58,
    stageScale: 0.82,
    bladeSpread: 0,
    chevronSpread: 0,
    dimFactor: 1,
    tabGlowStrength: 0,
    biasX: 0,
    biasY: 0,
  };

  const storyCurrent = { ...storyTarget };
  const armGlowCurrent = [0, 0, 0, 0];

  // Quadrant tilt bias per arm: NE (+x,-xRot), SE (+x,+xRot), SW (-x,+xRot), NW (-x,-xRot)
  const ARM_BIAS = [
    { x: -0.055, y: 0.065 }, // 0: chat -> NE
    { x: 0.055, y: 0.065 },  // 1: agents -> SE
    { x: 0.055, y: -0.065 }, // 2: research -> SW
    { x: -0.055, y: -0.065 },// 3: mcp -> NW
  ];

  let heroVisible = true;
  let scrollDriven = false;
  let storyPaused = false;
  let externalPaused = false;
  let rafId = 0;
  let lastTime = 0;
  let assemblyElapsed = 0;
  let idleElapsed = 0;
  let revealed = false;

  function easeOutQuart(t) {
    return 1 - Math.pow(1 - t, 4);
  }

  function applyPhaseTarget(phase) {
    const w = window.innerWidth || 1;
    const h = window.innerHeight || 1;
    const aspect = w / Math.max(h, 1);

    const heroScale = isPhone ? 0.72 : aspect < 1 ? 0.78 : 0.84;
    const heroY = isPhone ? -2.05 : aspect < 1 ? -1.85 : -1.58;
    const asideX = isPhone ? 0.85 : aspect < 0.9 ? 1.25 : 2.35;
    const bias = ARM_BIAS[activeTabIndex] || ARM_BIAS[0];

    switch (phase) {
      case 'workspace':
        storyTarget.stageX = 0;
        storyTarget.stageY = isPhone ? 0.1 : 0.12;
        storyTarget.stageScale = isPhone ? 0.78 : aspect < 1 ? 0.9 : 1.05;
        storyTarget.bladeSpread = 0.24;
        storyTarget.chevronSpread = 0.34;
        storyTarget.dimFactor = 1.0;
        storyTarget.tabGlowStrength = 1.0;
        storyTarget.biasX = isPhone ? 0 : bias.x;
        storyTarget.biasY = isPhone ? 0 : bias.y;
        break;
      case 'features':
        storyTarget.stageX = asideX;
        storyTarget.stageY = 0.14;
        storyTarget.stageScale = heroScale * 0.9;
        storyTarget.bladeSpread = 0.12;
        storyTarget.chevronSpread = 0.16;
        storyTarget.dimFactor = 0.36;
        storyTarget.tabGlowStrength = 0.15;
        storyTarget.biasX = 0;
        storyTarget.biasY = 0;
        break;
      case 'hidden':
        storyTarget.stageX = asideX;
        storyTarget.stageY = 0.1;
        storyTarget.stageScale = heroScale * 0.84;
        storyTarget.bladeSpread = 0.08;
        storyTarget.chevronSpread = 0.1;
        storyTarget.dimFactor = 0.0;
        storyTarget.tabGlowStrength = 0.0;
        storyTarget.biasX = 0;
        storyTarget.biasY = 0;
        break;
      case 'final':
        storyTarget.stageX = 0;
        storyTarget.stageY = 0.0;
        storyTarget.stageScale = isPhone ? 0.74 : aspect < 1 ? 0.84 : 0.96;
        storyTarget.bladeSpread = 0.0;
        storyTarget.chevronSpread = 0.0;
        storyTarget.dimFactor = 1.0;
        storyTarget.tabGlowStrength = 0.0;
        storyTarget.biasX = 0;
        storyTarget.biasY = 0;
        break;
      case 'hero':
      default:
        storyTarget.stageX = 0;
        storyTarget.stageY = heroY;
        storyTarget.stageScale = heroScale;
        storyTarget.bladeSpread = 0.0;
        storyTarget.chevronSpread = 0.0;
        storyTarget.dimFactor = 1.0;
        storyTarget.tabGlowStrength = 0.0;
        storyTarget.biasX = 0;
        storyTarget.biasY = 0;
        break;
    }
  }

  function updateLayout() {
    const w = window.innerWidth || 1;
    const h = window.innerHeight || 1;
    const aspect = w / Math.max(h, 1);

    isPhone = phoneQuery.matches;
    pointerAllowed = !reducedMotion && !isPhone && !coarsePointerQuery.matches;
    if (!pointerAllowed) {
      pointerTarget.x = 0;
      pointerTarget.y = 0;
    }

    const maxDpr = isPhone ? 1.25 : 1.75;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    renderer.setSize(w, h, false);

    camera.aspect = aspect;
    camera.position.z = aspect < 1 ? Math.max(8.2, 5.4 / Math.max(aspect, 0.45)) : 8.2;
    camera.updateProjectionMatrix();

    applyPhaseTarget(currentPhase);
    if (!scrollDriven || reducedMotion) {
      Object.assign(storyCurrent, storyTarget);
      stageGroup.scale.setScalar(storyCurrent.stageScale);
      stageGroup.position.set(storyCurrent.stageX, storyCurrent.stageY, 0);
    }
  }

  function renderFrame() {
    renderer.render(scene, camera);
    if (!revealed) {
      revealed = true;
      requestAnimationFrame(() => canvas.classList.add('is-ready'));
    }
  }

  function applyAssembledRestPose() {
    applyPhaseTarget('hero');
    Object.assign(storyCurrent, storyTarget);
    stageGroup.scale.setScalar(storyCurrent.stageScale);
    stageGroup.position.set(storyCurrent.stageX, storyCurrent.stageY, 0);
    leanGroup.rotation.set(0, 0, 0);
    leanGroup.position.set(0, 0, 0);
    swayGroup.rotation.set(0, 0, 0);
    pieces.forEach((piece) => {
      piece.body.position.set(0, 0, 0);
      piece.whiteMat.opacity = 1;
      piece.whiteMat.transparent = false;
      piece.whiteMat.emissiveIntensity = 0.24;
      if (piece.violetMat) {
        piece.violetMat.opacity = 1;
        piece.violetMat.transparent = false;
        piece.violetMat.emissiveIntensity = 0.22;
      }
      if (piece.highlightMat) {
        piece.highlightMat.opacity = piece.baseHiOpacity;
      }
    });
    canvas.style.setProperty('--core-opacity', '1');
    renderFrame();
  }

  function tick(now) {
    rafId = 0;
    if (!shouldRun()) return;

    const dt = lastTime ? Math.min((now - lastTime) * 0.001, 0.05) : 0.016;
    lastTime = now;

    if (assemblyElapsed < ASSEMBLY_DURATION) {
      assemblyElapsed = Math.min(ASSEMBLY_DURATION, assemblyElapsed + dt);
    } else {
      idleElapsed += dt;
    }

    // Frame-rate-independent damping (0.6-1.2s ease-out)
    const pointerLambda = 3.2;
    const storyLambda = 3.2;
    const glowLambda = 4.2;

    pointerDamped.x = THREE.MathUtils.damp(pointerDamped.x, pointerTarget.x, pointerLambda, dt);
    pointerDamped.y = THREE.MathUtils.damp(pointerDamped.y, pointerTarget.y, pointerLambda, dt);

    storyCurrent.stageX = THREE.MathUtils.damp(storyCurrent.stageX, storyTarget.stageX, storyLambda, dt);
    storyCurrent.stageY = THREE.MathUtils.damp(storyCurrent.stageY, storyTarget.stageY, storyLambda, dt);
    storyCurrent.stageScale = THREE.MathUtils.damp(storyCurrent.stageScale, storyTarget.stageScale, storyLambda, dt);
    storyCurrent.bladeSpread = THREE.MathUtils.damp(storyCurrent.bladeSpread, storyTarget.bladeSpread, storyLambda, dt);
    storyCurrent.chevronSpread = THREE.MathUtils.damp(storyCurrent.chevronSpread, storyTarget.chevronSpread, storyLambda, dt);
    storyCurrent.dimFactor = THREE.MathUtils.damp(storyCurrent.dimFactor, storyTarget.dimFactor, storyLambda, dt);
    storyCurrent.tabGlowStrength = THREE.MathUtils.damp(storyCurrent.tabGlowStrength, storyTarget.tabGlowStrength, storyLambda, dt);
    storyCurrent.biasX = THREE.MathUtils.damp(storyCurrent.biasX, storyTarget.biasX, storyLambda, dt);
    storyCurrent.biasY = THREE.MathUtils.damp(storyCurrent.biasY, storyTarget.biasY, storyLambda, dt);

    stageGroup.position.set(storyCurrent.stageX, storyCurrent.stageY, 0);
    stageGroup.scale.setScalar(storyCurrent.stageScale);

    // Gentle idle sway within ±15° + pointer lean + active-arm quadrant bias (no full spins)
    const assemblySettled = Math.min(1, assemblyElapsed / ASSEMBLY_DURATION);
    const idleWeight = easeOutQuart(assemblySettled);
    const swayY = Math.sin(idleElapsed * 0.42) * 0.12 * idleWeight;
    const swayX = Math.cos(idleElapsed * 0.31) * 0.04 * idleWeight;
    const swayZ = Math.sin(idleElapsed * 0.27) * 0.02 * idleWeight;

    swayGroup.rotation.set(swayX, swayY, swayZ);

    const pointerWeight = (currentPhase === 'hero' ? 1.0 : 0.45 * storyCurrent.dimFactor) * idleWeight;
    const leanX = THREE.MathUtils.clamp(
      storyCurrent.biasX + pointerDamped.y * 0.09 * pointerWeight,
      -MAX_IDLE_SWAY_RAD,
      MAX_IDLE_SWAY_RAD
    );
    const leanY = THREE.MathUtils.clamp(
      storyCurrent.biasY + pointerDamped.x * 0.11 * pointerWeight,
      -MAX_IDLE_SWAY_RAD,
      MAX_IDLE_SWAY_RAD
    );
    leanGroup.rotation.set(leanX, leanY, 0);
    leanGroup.position.set(pointerDamped.x * 0.09 * pointerWeight, -pointerDamped.y * 0.06 * pointerWeight, 0);

    // Smoothly damp per-arm highlight intensity for active Workspace tab
    const d = storyCurrent.dimFactor;
    for (let a = 0; a < arms.length; a += 1) {
      const targetGlow = (a === activeTabIndex ? 1 : 0) * storyCurrent.tabGlowStrength;
      armGlowCurrent[a] = THREE.MathUtils.damp(armGlowCurrent[a], targetGlow, glowLambda, dt);
    }

    // 12-piece radial assembly (1.4s) + open spread + active-arm lighting
    const inactiveFactor = 1 - storyCurrent.tabGlowStrength * 0.42;
    for (let i = 0; i < pieces.length; i += 1) {
      const piece = pieces[i];
      const localT = THREE.MathUtils.clamp((assemblyElapsed - piece.delay) / piece.duration, 0, 1);
      const eased = easeOutQuart(localT);
      const pieceAlpha = THREE.MathUtils.clamp(localT * 1.6, 0, 1);

      if (piece.type === 'chevron') {
        const radialOffset = piece.startOffset * (1 - eased) + storyCurrent.chevronSpread;
        piece.body.position.set(piece.axisX * radialOffset, piece.axisY * radialOffset, 0);
        piece.whiteMat.transparent = pieceAlpha < 0.999;
        piece.whiteMat.opacity = pieceAlpha;
        piece.whiteMat.emissiveIntensity = 0.24 * inactiveFactor * d;
      } else {
        const armGlow = armGlowCurrent[piece.armIndex] || 0;
        const radialOffset = piece.startOffset * (1 - eased) + storyCurrent.bladeSpread + armGlow * 0.09;
        const forwardOffset = armGlow * 0.12;

        piece.body.position.set(piece.axisX * radialOffset, piece.axisY * radialOffset, forwardOffset);

        piece.whiteMat.transparent = pieceAlpha < 0.999;
        piece.whiteMat.opacity = pieceAlpha;
        piece.whiteMat.emissiveIntensity = (0.24 * inactiveFactor + armGlow * 0.26) * d;

        piece.violetMat.transparent = pieceAlpha < 0.999;
        piece.violetMat.opacity = pieceAlpha;
        piece.violetMat.emissiveIntensity = (0.22 * inactiveFactor + armGlow * 0.95) * d;

        const targetHi = piece.baseHiOpacity * inactiveFactor + (1 - piece.baseHiOpacity * inactiveFactor) * 0.35 * armGlow;
        piece.highlightMat.opacity = THREE.MathUtils.clamp(targetHi, 0, 0.95) * pieceAlpha * d;
      }
    }

    // Light scaling for smooth dimming
    hemiLight.intensity = 0.95 * d;
    keyLight.intensity = 1.05 * d;
    rimLightPrimary.intensity = 1.8 * d;
    rimLightSecondary.intensity = 1.1 * d;
    scene.environmentIntensity = 0.55 * d;

    const canvasOpacity = THREE.MathUtils.clamp(Math.min(1, d * 1.25), 0, 1);
    canvas.style.setProperty('--core-opacity', canvasOpacity.toFixed(4));

    renderFrame();

    // Pause WebGL rendering completely once faded out inside Pricing / FAQ
    if (storyTarget.dimFactor === 0 && storyCurrent.dimFactor < 0.012) {
      storyCurrent.dimFactor = 0;
      canvas.style.setProperty('--core-opacity', '0');
      storyPaused = true;
      return;
    }

    rafId = requestAnimationFrame(tick);
  }

  function shouldRun() {
    return (
      !reducedMotion &&
      !document.hidden &&
      !externalPaused &&
      !storyPaused &&
      (scrollDriven || heroVisible)
    );
  }

  function startLoop() {
    if (rafId || !shouldRun()) return;
    lastTime = 0;
    rafId = requestAnimationFrame(tick);
  }

  function stopLoop() {
    if (!rafId) return;
    cancelAnimationFrame(rafId);
    rafId = 0;
  }

  function syncRunning() {
    if (reducedMotion) {
      stopLoop();
      return;
    }
    if (shouldRun()) {
      startLoop();
    } else {
      stopLoop();
    }
  }

  // Pointer tracking (desktop only)
  window.addEventListener(
    'pointermove',
    (event) => {
      if (!pointerAllowed) return;
      const w = window.innerWidth || 1;
      const h = window.innerHeight || 1;
      pointerTarget.x = (event.clientX / w) * 2 - 1;
      pointerTarget.y = (event.clientY / h) * 2 - 1;
    },
    { passive: true }
  );

  document.documentElement.addEventListener('pointerleave', () => {
    pointerTarget.x = 0;
    pointerTarget.y = 0;
  });

  // Visibility & off-screen pause
  document.addEventListener('visibilitychange', syncRunning);

  if (heroEl && 'IntersectionObserver' in window) {
    const heroObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        heroVisible = Boolean(entry && entry.isIntersecting);
        syncRunning();
      },
      { rootMargin: '80px 0px', threshold: 0.01 }
    );
    heroObserver.observe(heroEl);
  }

  // Media query listeners
  const onMotionChange = (event) => {
    reducedMotion = event.matches;
    updateLayout();
    syncRunning();
  };
  const onLayoutChange = () => {
    updateLayout();
    if (reducedMotion) applyAssembledRestPose();
  };

  if (typeof reducedMotionQuery.addEventListener === 'function') {
    reducedMotionQuery.addEventListener('change', onMotionChange);
    phoneQuery.addEventListener('change', onLayoutChange);
    coarsePointerQuery.addEventListener('change', onLayoutChange);
  }

  window.addEventListener('resize', onLayoutChange, { passive: true });

  // Clean hook for R3 scroll story & workspace tab reactions
  window.__iyaalScene = {
    scene,
    camera,
    renderer,
    stageGroup,
    leanGroup,
    swayGroup,
    chevronsGroup,
    armsGroup,
    pieces,
    chevrons,
    arms,
    setScrollDriven(active) {
      scrollDriven = Boolean(active);
      if (!scrollDriven) {
        currentPhase = 'hero';
        storyPaused = false;
        updateLayout();
      }
      syncRunning();
    },
    setPhase(phase) {
      const next = phase || 'hero';
      currentPhase = next;
      applyPhaseTarget(next);
      if (storyTarget.dimFactor > 0) {
        storyPaused = false;
      }
      syncRunning();
    },
    setActiveTab(tabKey) {
      if (Object.prototype.hasOwnProperty.call(TAB_INDEX, tabKey)) {
        activeTabIndex = TAB_INDEX[tabKey];
        applyPhaseTarget(currentPhase);
      }
    },
    getActiveTabIndex() {
      return activeTabIndex;
    },
    setPaused(paused) {
      externalPaused = Boolean(paused);
      syncRunning();
    },
  };

  // Initialize: start pushed outward (t=0) and assemble in over 1.4s, or skip loop under reduced motion
  updateLayout();
  if (!reducedMotion) {
    // Render frame 0 at initial outward positions so assembly is immediate and flash-free
    for (let i = 0; i < pieces.length; i += 1) {
      const piece = pieces[i];
      piece.body.position.set(piece.axisX * piece.startOffset, piece.axisY * piece.startOffset, 0);
      piece.whiteMat.transparent = true;
      piece.whiteMat.opacity = 0;
      if (piece.violetMat) {
        piece.violetMat.transparent = true;
        piece.violetMat.opacity = 0;
      }
      if (piece.highlightMat) {
        piece.highlightMat.opacity = 0;
      }
    }
    canvas.style.setProperty('--core-opacity', '1');
    renderFrame();
    syncRunning();
  }
})();
