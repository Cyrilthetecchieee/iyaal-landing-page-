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

  // Soft studio environment reflections from RoomEnvironment (disposed after PMREM bake)
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const roomEnv = new RoomEnvironment();
  const envRT = pmrem.fromScene(roomEnv, 0.04);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.52;
  roomEnv.dispose();
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 40);
  camera.position.set(0, 0, 8.2);
  camera.lookAt(0, 0, 0);

  // Soft studio lighting + violet rim lights so front rest pose matches the brand PNG
  const hemiLight = new THREE.HemisphereLight(0xf6f5fb, 0x16141d, 0.65);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfcfbff, 0.72);
  keyLight.position.set(1.1, 2.3, 6.2);
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0xe4dffb, 0.22);
  fillLight.position.set(-2.8, 0.9, 4.6);
  scene.add(fillLight);

  const rimLightPrimary = new THREE.DirectionalLight(0x8a5cf3, 2.4);
  rimLightPrimary.position.set(-3.8, -1.8, -3.2);
  scene.add(rimLightPrimary);

  const rimLightSecondary = new THREE.DirectionalLight(0xb9a0fa, 1.45);
  rimLightSecondary.position.set(3.6, 2.2, -3.4);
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
    bevelSegments: 4,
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

  // Satin physical materials with clearcoat so bevels catch studio sheen while front faces match the logo PNG
  const baseWhiteMat = new THREE.MeshPhysicalMaterial({
    color: 0xf4f3f8,
    roughness: 0.44,
    metalness: 0.02,
    clearcoat: 0.56,
    clearcoatRoughness: 0.28,
    ior: 1.46,
    reflectivity: 0.42,
    envMapIntensity: 0.52,
    emissive: new THREE.Color(0xf4f3f8),
    emissiveIntensity: 0.3,
  });

  const baseVioletMat = new THREE.MeshPhysicalMaterial({
    color: 0x8a5cf3,
    roughness: 0.42,
    metalness: 0.06,
    clearcoat: 0.72,
    clearcoatRoughness: 0.3,
    ior: 1.48,
    reflectivity: 0.45,
    envMapIntensity: 0.58,
    emissive: new THREE.Color(0x6e3ee8),
    emissiveIntensity: 0.08,
  });

  function createContactShadowTexture() {
    const size = 256;
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = size;
    shadowCanvas.height = size;
    const ctx = shadowCanvas.getContext('2d');
    if (ctx) {
      const half = size / 2;
      const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
      grad.addColorStop(0.0, 'rgba(6, 5, 11, 0.64)');
      grad.addColorStop(0.32, 'rgba(11, 8, 22, 0.40)');
      grad.addColorStop(0.62, 'rgba(16, 11, 32, 0.14)');
      grad.addColorStop(1.0, 'rgba(16, 11, 32, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);
    }
    const tex = new THREE.CanvasTexture(shadowCanvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // Scene graph: stage -> (contactShadow + lean -> sway -> chevrons + arms)
  const stageGroup = new THREE.Group();
  const leanGroup = new THREE.Group();
  const swayGroup = new THREE.Group();
  const chevronsGroup = new THREE.Group();
  const armsGroup = new THREE.Group();

  const contactShadowMat = new THREE.MeshBasicMaterial({
    map: createContactShadowTexture(),
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const contactShadowMesh = new THREE.Mesh(new THREE.PlaneGeometry(3.5, 3.5), contactShadowMat);
  contactShadowMesh.rotation.x = -Math.PI / 2;
  contactShadowMesh.position.set(0, -1.42, -0.06);
  contactShadowMesh.renderOrder = -1;

  scene.add(stageGroup);
  stageGroup.add(contactShadowMesh);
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
  const FALLBACK_ASSEMBLY_DELAY = 0.25;
  const FALLBACK_ASSEMBLY_DURATION = 1.15;

  // Assembly state driven by the GSAP hero timeline (with self-contained expo.out fallback if motion.js fails)
  const assemblyState = {
    upper: 0,
    lower: 0,
    chevron: 0,
    shadow: 0,
    settled: 0,
    externalControlled: false,
  };

  // Pointer & damped state
  const pointerTarget = { x: 0, y: 0 };
  const pointerDamped = { x: 0, y: 0 };

  const TAB_INDEX = { chat: 0, agents: 1, research: 2, mcp: 3 };
  let currentPhase = 'hero';
  let activeTabIndex = 0;

  const storyTarget = {
    stageX: 0,
    stageY: -1.52,
    stageScale: 0.76,
    bladeSpread: 0,
    chevronSpread: 0,
    dimFactor: 1,
    tabGlowStrength: 0,
    biasX: 0,
    biasY: 0,
    scrollYaw: 0,
    scrollPitch: 0,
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
  let fallbackElapsed = 0;
  let idleElapsed = 0;
  let revealed = false;

  function easeOutExpo(t) {
    return t >= 1 ? 1 : t <= 0 ? 0 : 1 - Math.pow(2, -10 * t);
  }

  function computeStageMetrics() {
    const w = window.innerWidth || 1;
    const h = window.innerHeight || 1;
    const aspect = w / Math.max(h, 1);

    const heroScale = isPhone ? 0.68 : aspect < 1 ? 0.74 : 0.76;
    const heroY = isPhone ? -1.96 : aspect < 1 ? -1.78 : -1.52;
    const asideX = isPhone ? 0.85 : aspect < 0.9 ? 1.25 : 2.35;

    return {
      heroX: 0,
      heroY,
      heroScale,
      workspaceX: 0,
      workspaceY: isPhone ? 0.1 : 0.14,
      workspaceScale: isPhone ? 0.78 : aspect < 1 ? 0.9 : 1.04,
      asideX,
      featuresY: 0.14,
      featuresScale: heroScale * 0.9,
      hiddenY: 0.1,
      hiddenScale: heroScale * 0.84,
      finalX: 0,
      finalY: 0.0,
      finalScale: isPhone ? 0.74 : aspect < 1 ? 0.84 : 0.96,
    };
  }

  function applyPhaseTarget(phase) {
    const m = computeStageMetrics();
    const bias = ARM_BIAS[activeTabIndex] || ARM_BIAS[0];

    switch (phase) {
      case 'workspace':
        storyTarget.stageX = m.workspaceX;
        storyTarget.stageY = m.workspaceY;
        storyTarget.stageScale = m.workspaceScale;
        storyTarget.bladeSpread = 0.24;
        storyTarget.chevronSpread = 0.34;
        storyTarget.dimFactor = 1.0;
        storyTarget.tabGlowStrength = 1.0;
        storyTarget.biasX = isPhone ? 0 : bias.x;
        storyTarget.biasY = isPhone ? 0 : bias.y;
        storyTarget.scrollYaw = 0;
        storyTarget.scrollPitch = 0;
        break;
      case 'features':
        storyTarget.stageX = m.asideX;
        storyTarget.stageY = m.featuresY;
        storyTarget.stageScale = m.featuresScale;
        storyTarget.bladeSpread = 0.12;
        storyTarget.chevronSpread = 0.16;
        storyTarget.dimFactor = 0.36;
        storyTarget.tabGlowStrength = 0.15;
        storyTarget.biasX = 0;
        storyTarget.biasY = 0;
        storyTarget.scrollYaw = 0;
        storyTarget.scrollPitch = 0;
        break;
      case 'hidden':
        storyTarget.stageX = m.asideX;
        storyTarget.stageY = m.hiddenY;
        storyTarget.stageScale = m.hiddenScale;
        storyTarget.bladeSpread = 0.08;
        storyTarget.chevronSpread = 0.1;
        storyTarget.dimFactor = 0.0;
        storyTarget.tabGlowStrength = 0.0;
        storyTarget.biasX = 0;
        storyTarget.biasY = 0;
        storyTarget.scrollYaw = 0;
        storyTarget.scrollPitch = 0;
        break;
      case 'final':
        storyTarget.stageX = m.finalX;
        storyTarget.stageY = m.finalY;
        storyTarget.stageScale = m.finalScale;
        storyTarget.bladeSpread = 0.0;
        storyTarget.chevronSpread = 0.0;
        storyTarget.dimFactor = 1.0;
        storyTarget.tabGlowStrength = 0.0;
        storyTarget.biasX = 0;
        storyTarget.biasY = 0;
        storyTarget.scrollYaw = 0;
        storyTarget.scrollPitch = 0;
        break;
      case 'hero':
      default:
        storyTarget.stageX = m.heroX;
        storyTarget.stageY = m.heroY;
        storyTarget.stageScale = m.heroScale;
        storyTarget.bladeSpread = 0.0;
        storyTarget.chevronSpread = 0.0;
        storyTarget.dimFactor = 1.0;
        storyTarget.tabGlowStrength = 0.0;
        storyTarget.biasX = 0;
        storyTarget.biasY = 0;
        storyTarget.scrollYaw = 0;
        storyTarget.scrollPitch = 0;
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
    contactShadowMesh.position.set(0, -1.42, -0.06);
    contactShadowMesh.scale.setScalar(1);
    contactShadowMat.opacity = 0.82;
    pieces.forEach((piece) => {
      piece.body.position.set(0, 0, 0);
      piece.whiteMat.opacity = 1;
      piece.whiteMat.transparent = false;
      piece.whiteMat.emissiveIntensity = 0.3;
      if (piece.violetMat) {
        piece.violetMat.opacity = 1;
        piece.violetMat.transparent = false;
        piece.violetMat.emissiveIntensity = 0.08;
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

    if (!assemblyState.externalControlled) {
      fallbackElapsed += dt;
      if (fallbackElapsed > FALLBACK_ASSEMBLY_DELAY) {
        const t = fallbackElapsed - FALLBACK_ASSEMBLY_DELAY;
        assemblyState.upper = easeOutExpo(THREE.MathUtils.clamp(t / 0.70, 0, 1));
        assemblyState.lower = easeOutExpo(THREE.MathUtils.clamp((t - 0.12) / 0.72, 0, 1));
        assemblyState.chevron = easeOutExpo(THREE.MathUtils.clamp((t - 0.24) / 0.72, 0, 1));
        assemblyState.shadow = easeOutExpo(THREE.MathUtils.clamp((t - 0.20) / 0.76, 0, 1));
        assemblyState.settled = THREE.MathUtils.clamp((t - 0.62) / (FALLBACK_ASSEMBLY_DURATION - 0.62), 0, 1);
      }
    }

    if (assemblyState.settled > 0.01) {
      idleElapsed += dt * assemblyState.settled;
    }

    // Frame-rate-independent damping (scrub-1 tracks hand closely while tab glow eases cleanly)
    const pointerLambda = 3.2;
    const storyLambda = scrollDriven ? 14.0 : 3.2;
    const biasLambda = 4.6;
    const glowLambda = 5.0;

    pointerDamped.x = THREE.MathUtils.damp(pointerDamped.x, pointerTarget.x, pointerLambda, dt);
    pointerDamped.y = THREE.MathUtils.damp(pointerDamped.y, pointerTarget.y, pointerLambda, dt);

    storyCurrent.stageX = THREE.MathUtils.damp(storyCurrent.stageX, storyTarget.stageX, storyLambda, dt);
    storyCurrent.stageY = THREE.MathUtils.damp(storyCurrent.stageY, storyTarget.stageY, storyLambda, dt);
    storyCurrent.stageScale = THREE.MathUtils.damp(storyCurrent.stageScale, storyTarget.stageScale, storyLambda, dt);
    storyCurrent.bladeSpread = THREE.MathUtils.damp(storyCurrent.bladeSpread, storyTarget.bladeSpread, storyLambda, dt);
    storyCurrent.chevronSpread = THREE.MathUtils.damp(storyCurrent.chevronSpread, storyTarget.chevronSpread, storyLambda, dt);
    storyCurrent.dimFactor = THREE.MathUtils.damp(storyCurrent.dimFactor, storyTarget.dimFactor, storyLambda, dt);
    storyCurrent.tabGlowStrength = THREE.MathUtils.damp(storyCurrent.tabGlowStrength, storyTarget.tabGlowStrength, storyLambda, dt);
    storyCurrent.scrollYaw = THREE.MathUtils.damp(storyCurrent.scrollYaw, storyTarget.scrollYaw, storyLambda, dt);
    storyCurrent.scrollPitch = THREE.MathUtils.damp(storyCurrent.scrollPitch, storyTarget.scrollPitch, storyLambda, dt);
    storyCurrent.biasX = THREE.MathUtils.damp(storyCurrent.biasX, storyTarget.biasX, biasLambda, dt);
    storyCurrent.biasY = THREE.MathUtils.damp(storyCurrent.biasY, storyTarget.biasY, biasLambda, dt);

    stageGroup.position.set(storyCurrent.stageX, storyCurrent.stageY, 0);
    stageGroup.scale.setScalar(storyCurrent.stageScale);

    // Gentle idle sway within ±15° + pointer lean + active-arm quadrant bias + scrubbed scroll arc
    const idleWeight = assemblyState.settled;
    const swayY = Math.sin(idleElapsed * 0.42) * 0.12 * idleWeight;
    const swayX = Math.cos(idleElapsed * 0.31) * 0.04 * idleWeight;
    const swayZ = Math.sin(idleElapsed * 0.27) * 0.02 * idleWeight;

    swayGroup.rotation.set(swayX, swayY, swayZ);

    const pointerWeight = (currentPhase === 'hero' ? 1.0 : 0.45 * storyCurrent.dimFactor) * idleWeight;
    const leanX = THREE.MathUtils.clamp(
      storyCurrent.biasX + storyCurrent.scrollPitch + pointerDamped.y * 0.09 * pointerWeight,
      -MAX_IDLE_SWAY_RAD,
      MAX_IDLE_SWAY_RAD
    );
    const leanY = THREE.MathUtils.clamp(
      storyCurrent.biasY + storyCurrent.scrollYaw + pointerDamped.x * 0.11 * pointerWeight,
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

    // Soft contact shadow directly beneath the Mark (tightens as pieces lock in, dims with stage)
    const shadowSpreadFactor = THREE.MathUtils.clamp(1 - storyCurrent.bladeSpread * 1.15, 0.48, 1);
    const shadowScale = (1.18 - 0.18 * assemblyState.shadow) * (1 + storyCurrent.chevronSpread * 0.35);
    contactShadowMesh.position.set(leanGroup.position.x * 0.55, -1.42, -0.06);
    contactShadowMesh.scale.set(shadowScale, shadowScale * 0.92, 1);
    contactShadowMat.opacity = 0.82 * assemblyState.shadow * shadowSpreadFactor * d;

    // 12-piece radial assembly driven by hero timeline + open spread + active-arm lighting
    const inactiveFactor = 1 - storyCurrent.tabGlowStrength * 0.42;
    for (let i = 0; i < pieces.length; i += 1) {
      const piece = pieces[i];
      const eased =
        piece.type === 'chevron'
          ? assemblyState.chevron
          : piece.kind === 'upper'
            ? assemblyState.upper
            : assemblyState.lower;
      const pieceAlpha = THREE.MathUtils.clamp(eased * 1.45, 0, 1);

      if (piece.type === 'chevron') {
        const radialOffset = piece.startOffset * (1 - eased) + storyCurrent.chevronSpread;
        piece.body.position.set(piece.axisX * radialOffset, piece.axisY * radialOffset, 0);
        piece.whiteMat.transparent = pieceAlpha < 0.999;
        piece.whiteMat.opacity = pieceAlpha;
        piece.whiteMat.emissiveIntensity = 0.3 * inactiveFactor * d;
      } else {
        const armGlow = armGlowCurrent[piece.armIndex] || 0;
        const radialOffset = piece.startOffset * (1 - eased) + storyCurrent.bladeSpread + armGlow * 0.09;
        const assemblyDepth = -0.24 * (1 - eased);
        const forwardOffset = assemblyDepth + armGlow * 0.12;

        piece.body.position.set(piece.axisX * radialOffset, piece.axisY * radialOffset, forwardOffset);

        piece.whiteMat.transparent = pieceAlpha < 0.999;
        piece.whiteMat.opacity = pieceAlpha;
        piece.whiteMat.emissiveIntensity = (0.3 * inactiveFactor + armGlow * 0.26) * d;

        piece.violetMat.transparent = pieceAlpha < 0.999;
        piece.violetMat.opacity = pieceAlpha;
        piece.violetMat.emissiveIntensity = (0.08 * inactiveFactor + armGlow * 0.95) * d;

        const targetHi = piece.baseHiOpacity * inactiveFactor + (1 - piece.baseHiOpacity * inactiveFactor) * 0.35 * armGlow;
        piece.highlightMat.opacity = THREE.MathUtils.clamp(targetHi, 0, 0.95) * pieceAlpha * d;
      }
    }

    // Light scaling for smooth dimming
    hemiLight.intensity = 0.65 * d;
    keyLight.intensity = 0.72 * d;
    fillLight.intensity = 0.22 * d;
    rimLightPrimary.intensity = 2.4 * d;
    rimLightSecondary.intensity = 1.45 * d;
    scene.environmentIntensity = 0.52 * d;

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
    getStageMetrics: computeStageMetrics,
    setScrollDriven(active) {
      scrollDriven = Boolean(active);
      if (!scrollDriven) {
        currentPhase = 'hero';
        storyPaused = false;
        updateLayout();
      }
      syncRunning();
    },
    setStoryState(state) {
      if (!state) return;
      if (typeof state.phase === 'string') currentPhase = state.phase;
      if (typeof state.stageX === 'number') storyTarget.stageX = state.stageX;
      if (typeof state.stageY === 'number') storyTarget.stageY = state.stageY;
      if (typeof state.stageScale === 'number') storyTarget.stageScale = state.stageScale;
      if (typeof state.bladeSpread === 'number') storyTarget.bladeSpread = state.bladeSpread;
      if (typeof state.chevronSpread === 'number') storyTarget.chevronSpread = state.chevronSpread;
      if (typeof state.dimFactor === 'number') storyTarget.dimFactor = state.dimFactor;
      if (typeof state.tabGlowStrength === 'number') storyTarget.tabGlowStrength = state.tabGlowStrength;
      if (typeof state.scrollYaw === 'number') storyTarget.scrollYaw = state.scrollYaw;
      if (typeof state.scrollPitch === 'number') storyTarget.scrollPitch = state.scrollPitch;

      const bias = ARM_BIAS[activeTabIndex] || ARM_BIAS[0];
      const biasWeight = isPhone ? 0 : THREE.MathUtils.clamp(storyTarget.tabGlowStrength, 0, 1);
      storyTarget.biasX = bias.x * biasWeight;
      storyTarget.biasY = bias.y * biasWeight;

      if (storyTarget.dimFactor > 0.01) {
        storyPaused = false;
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
        const bias = ARM_BIAS[activeTabIndex] || ARM_BIAS[0];
        const biasWeight = isPhone ? 0 : THREE.MathUtils.clamp(storyTarget.tabGlowStrength, 0, 1);
        storyTarget.biasX = bias.x * biasWeight;
        storyTarget.biasY = bias.y * biasWeight;
      }
    },
    getActiveTabIndex() {
      return activeTabIndex;
    },
    setAssemblyState(state) {
      assemblyState.externalControlled = true;
      if (!state) return;
      if (typeof state.upper === 'number') assemblyState.upper = state.upper;
      if (typeof state.lower === 'number') assemblyState.lower = state.lower;
      if (typeof state.chevron === 'number') assemblyState.chevron = state.chevron;
      if (typeof state.shadow === 'number') assemblyState.shadow = state.shadow;
      if (typeof state.settled === 'number') assemblyState.settled = state.settled;
    },
    setPaused(paused) {
      externalPaused = Boolean(paused);
      syncRunning();
    },
  };

  if (window.__iyaalHeroAssembly) {
    window.__iyaalScene.setAssemblyState(window.__iyaalHeroAssembly);
  }

  // Initialize: start pushed outward (t=0) so the hero timeline assembles cleanly, or skip loop under reduced motion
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
    contactShadowMat.opacity = 0;
    canvas.style.setProperty('--core-opacity', '1');
    renderFrame();
    syncRunning();
  }
})();
