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
  const BEVEL_THICKNESS = 1.15 * SVG_UNIT;
  const BEVEL_SIZE = 0.65 * SVG_UNIT;
  const FRONT_Z = EXTRUDE_DEPTH / 2 + BEVEL_THICKNESS;

  const EXTRUDE_OPTS = {
    depth: EXTRUDE_DEPTH,
    bevelEnabled: true,
    bevelThickness: BEVEL_THICKNESS,
    bevelSize: BEVEL_SIZE,
    bevelSegments: 2,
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

  // Crisp bevel edge geometries & soft inner-layer shading gradient between upper/lower blades
  const chevronEdgeGeo = new THREE.EdgesGeometry(chevronGeo, 26);
  const upperWhiteEdgeGeo = new THREE.EdgesGeometry(upperWhiteGeo, 26);
  const upperVioletEdgeGeo = new THREE.EdgesGeometry(upperVioletGeo, 26);
  const lowerWhiteEdgeGeo = new THREE.EdgesGeometry(lowerWhiteGeo, 26);
  const lowerVioletEdgeGeo = new THREE.EdgesGeometry(lowerVioletGeo, 26);

  function makeInnerLayerShadeGeo() {
    // Soft gradient shadow along the recessed lower blade edge facing the upper blade layer
    const innerColor = [0.035, 0.02, 0.09];
    const outerColor = [0.035, 0.02, 0.09];
    const positions = [];
    const colors = [];
    const indices = [];

    function pushGradientQuad(a, b, c, d, alphaInner) {
      const base = positions.length / 3;
      const pts = [a, b, c, d];
      const alphas = [alphaInner, alphaInner, 0, 0];
      for (let i = 0; i < 4; i += 1) {
        positions.push(pts[i][0] * SVG_UNIT, pts[i][1] * SVG_UNIT, FRONT_Z + 0.0008);
        const col = alphas[i] > 0 ? innerColor : outerColor;
        colors.push(col[0], col[1], col[2], alphas[i]);
      }
      indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }

    // Violet lower segment inner edge -> mid fade
    pushGradientQuad(
      [17, 3],
      [40.35, 26.35],
      [59.55, 26.35],
      [36.2, 3],
      0.95
    );
    // White lower segment inner edge -> mid fade (subtler so white tip stays crisp)
    pushGradientQuad(
      [41.65, 27.65],
      [65, 51],
      [82.6, 51],
      [59.25, 27.65],
      0.55
    );

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 4));
    geo.setIndex(indices);
    return geo;
  }

  const innerLayerShadeGeo = makeInnerLayerShadeGeo();

  // Slow radial violet pulse uniform (travels centre -> arm tips every 5s)
  const pulseUniforms = {
    uPulseRadius: { value: -1.0 },
    uPulseIntensity: { value: 0.0 },
  };

  function attachArmPulseShader(mat, cacheKey, strength) {
    mat.customProgramCacheKey = () => cacheKey;
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uPulseRadius = pulseUniforms.uPulseRadius;
      shader.uniforms.uPulseIntensity = pulseUniforms.uPulseIntensity;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying float vArmRadius;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvArmRadius = length(position.xy);');
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          '#include <common>\nuniform float uPulseRadius;\nuniform float uPulseIntensity;\nvarying float vArmRadius;'
        )
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>\nfloat pulseDist = abs(vArmRadius - uPulseRadius);\nfloat pulseBand = exp(-pow(pulseDist / 0.14, 2.0)) * uPulseIntensity * ${strength.toFixed(2)};\ntotalEmissiveRadiance += vec3(0.54, 0.34, 0.98) * pulseBand;`
        );
    };
  }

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
  const connectionsGroup = new THREE.Group();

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
  swayGroup.add(connectionsGroup);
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
    const edgeMat = new THREE.LineBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(chevronGeo, whiteMat);
    const edgeLines = new THREE.LineSegments(chevronEdgeGeo, edgeMat);
    body.add(mesh, edgeLines);
    slot.add(body);
    chevronsGroup.add(slot);

    const piece = {
      type: 'chevron',
      index,
      slot,
      body,
      baseZ: 0.01,
      axisX: 0,
      axisY: 1,
      startOffset: 1.15,
      delay: 0.48,
      duration: 0.92,
      whiteMat,
      violetMat: null,
      highlightMat: null,
      whiteEdgeMat: edgeMat,
      violetEdgeMat: null,
      shadeMat: null,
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

    function createBlade(kind, whiteGeo, violetGeo, hiGeo, whiteEdgeGeo, violetEdgeGeo, hiOpacity, startOffset, delay, duration) {
      const body = new THREE.Group();
      const whiteMat = baseWhiteMat.clone();
      const violetMat = baseVioletMat.clone();
      attachArmPulseShader(whiteMat, 'arm-pulse-white', 0.4);
      attachArmPulseShader(violetMat, 'arm-pulse-violet', 1.15);

      const whiteEdgeMat = new THREE.LineBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.32,
        depthWrite: false,
      });
      const violetEdgeMat = new THREE.LineBasicMaterial({
        color: 0xd6c7ff,
        transparent: true,
        opacity: 0.44,
        depthWrite: false,
      });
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
      const whiteEdge = new THREE.LineSegments(whiteEdgeGeo, whiteEdgeMat);
      const violetEdge = new THREE.LineSegments(violetEdgeGeo, violetEdgeMat);
      const hiMesh = new THREE.Mesh(hiGeo, highlightMat);
      hiMesh.renderOrder = 2;

      let shadeMat = null;
      if (kind === 'lower') {
        shadeMat = new THREE.MeshBasicMaterial({
          color: 0xffffff,
          vertexColors: true,
          transparent: true,
          opacity: 0.34,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -0.5,
          polygonOffsetUnits: -0.5,
        });
        const shadeMesh = new THREE.Mesh(innerLayerShadeGeo, shadeMat);
        shadeMesh.renderOrder = 1;
        body.add(shadeMesh);
      }

      body.add(whiteMesh, violetMesh, whiteEdge, violetEdge, hiMesh);
      armSlot.add(body);

      const piece = {
        type: 'blade',
        kind,
        armKey: armKeys[index],
        armIndex: index,
        slot: armSlot,
        body,
        baseZ: kind === 'lower' ? -0.024 : 0,
        axisX: DIAG,
        axisY: DIAG,
        startOffset,
        delay,
        duration,
        whiteMat,
        violetMat,
        highlightMat,
        whiteEdgeMat,
        violetEdgeMat,
        shadeMat,
        baseHiOpacity: hiOpacity,
      };
      pieces.push(piece);
      return piece;
    }

    // Inner/first blades land first (0.00s -> 0.82s), second blades next (0.22s -> 1.06s), chevrons last (0.48s -> 1.40s)
    const upper = createBlade('upper', upperWhiteGeo, upperVioletGeo, upperHighlightGeo, upperWhiteEdgeGeo, upperVioletEdgeGeo, 0.65, 1.05, 0.0, 0.82);
    const lower = createBlade('lower', lowerWhiteGeo, lowerVioletGeo, lowerHighlightGeo, lowerWhiteEdgeGeo, lowerVioletEdgeGeo, 0.45, 1.2, 0.22, 0.84);

    arms.push({ key: armKeys[index], index, slot: armSlot, upper, lower });
  });

  // Four thin connection lines to service nodes (shown in hosting sections) + active traveling dot
  const CONNECTION_SIGNS = [
    [1, 1],   // 0: NE
    [1, -1],  // 1: SE
    [-1, -1], // 2: SW
    [-1, 1],  // 3: NW
  ];
  const nodeRingGeo = new THREE.RingGeometry(0.044, 0.068, 20);
  const nodeCoreGeo = new THREE.CircleGeometry(0.025, 16);
  const travelDotGeo = new THREE.CircleGeometry(0.042, 16);

  const connectionNodes = CONNECTION_SIGNS.map(([sx, sy]) => {
    const positions = new Float32Array([
      sx * 0.84, sy * 0.84, -0.01,
      sx * 1.18, sy * 1.18, -0.01,
      sx * 1.72, sy * 1.18, -0.01,
    ]);
    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const lineMat = new THREE.LineBasicMaterial({
      color: 0x8a5cf3,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const line = new THREE.Line(lineGeo, lineMat);

    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xb9a0fa,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const coreMat = new THREE.MeshBasicMaterial({
      color: 0x8a5cf3,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(nodeRingGeo, ringMat);
    const core = new THREE.Mesh(nodeCoreGeo, coreMat);
    ring.position.set(sx * 1.72, sy * 1.18, -0.008);
    core.position.set(sx * 1.72, sy * 1.18, -0.006);

    connectionsGroup.add(line, ring, core);
    return { sx, sy, positions, lineGeo, lineMat, ringMat, coreMat };
  });

  const travelDotMat = new THREE.MeshBasicMaterial({
    color: 0xf4f3f8,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const travelDotMesh = new THREE.Mesh(travelDotGeo, travelDotMat);
  travelDotMesh.renderOrder = 3;
  connectionsGroup.add(travelDotMesh);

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
    connectionStrength: 0,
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
  let pulseElapsed = 1.8; // Wait ~3s after hero assembly before first 5s pulse sweep
  let dotElapsed = 0;
  let revealed = false;

  const PULSE_PERIOD = 5.0;
  const DOT_PERIOD = 2.2;

  function easeOutExpo(t) {
    return t >= 1 ? 1 : t <= 0 ? 0 : 1 - Math.pow(2, -10 * t);
  }

  function computeStageMetrics() {
    const w = window.innerWidth || 1;
    const h = window.innerHeight || 1;
    const aspect = w / Math.max(h, 1);
    const isShortLandscape = h <= 520 && aspect > 1.2;

    const heroScale = isShortLandscape
      ? 0.56
      : isPhone
        ? aspect < 0.62
          ? 0.42
          : 0.56
        : aspect < 1
          ? 0.7
          : 0.76;
    const heroX = isShortLandscape ? 1.95 : 0;
    const heroY = isShortLandscape
      ? -0.12
      : isPhone
        ? aspect < 0.62
          ? -2.2
          : -2.06
        : aspect < 1
          ? -1.68
          : -1.52;
    const asideX = isPhone ? 0.85 : aspect < 0.9 ? 1.25 : 2.35;

    return {
      heroX,
      heroY,
      heroScale,
      workspaceX: 0,
      workspaceY: isPhone ? 0.1 : 0.14,
      workspaceScale: isPhone ? 0.64 : aspect < 1 ? 0.84 : 1.04,
      asideX,
      featuresY: 0.14,
      featuresScale: heroScale * 0.9,
      hiddenY: 0.1,
      hiddenScale: heroScale * 0.84,
      finalX: 0,
      finalY: 0.0,
      finalScale: isPhone ? 0.62 : aspect < 1 ? 0.8 : 0.96,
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
        storyTarget.connectionStrength = 1.0;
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
        storyTarget.connectionStrength = 0.9;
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
        storyTarget.connectionStrength = 0.0;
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
        storyTarget.connectionStrength = 0.0;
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
        storyTarget.connectionStrength = 0.0;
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
    pulseUniforms.uPulseIntensity.value = 0;
    travelDotMat.opacity = 0;
    connectionNodes.forEach((node) => {
      node.lineMat.opacity = 0;
      node.ringMat.opacity = 0;
      node.coreMat.opacity = 0;
    });
    pieces.forEach((piece) => {
      piece.body.position.set(0, 0, piece.baseZ || 0);
      piece.whiteMat.opacity = 1;
      piece.whiteMat.transparent = false;
      piece.whiteMat.emissiveIntensity = 0.3;
      if (piece.whiteEdgeMat) piece.whiteEdgeMat.opacity = 0.32;
      if (piece.violetMat) {
        piece.violetMat.opacity = 1;
        piece.violetMat.transparent = false;
        piece.violetMat.emissiveIntensity = 0.08;
      }
      if (piece.violetEdgeMat) piece.violetEdgeMat.opacity = 0.44;
      if (piece.shadeMat) piece.shadeMat.opacity = 0.34;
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
      pulseElapsed += dt;
      dotElapsed += dt;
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
    storyCurrent.connectionStrength = THREE.MathUtils.damp(storyCurrent.connectionStrength, storyTarget.connectionStrength, storyLambda, dt);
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
    const phoneScrollCap = isPhone && currentPhase !== 'hero' && currentPhase !== 'final' ? 0.32 : 1;
    const d = Math.min(storyCurrent.dimFactor, phoneScrollCap);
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

    // Slow violet light pulse traveling centre -> arms every 5s (disabled in reducedMotion)
    const pulseCycle = (pulseElapsed % PULSE_PERIOD) / PULSE_PERIOD;
    if (!reducedMotion && pulseCycle < 0.44 && assemblyState.settled > 0.2) {
      const sweep = pulseCycle / 0.44;
      pulseUniforms.uPulseRadius.value = 0.14 + sweep * 1.24;
      pulseUniforms.uPulseIntensity.value = Math.sin(sweep * Math.PI) * 0.85 * assemblyState.settled * d;
    } else {
      pulseUniforms.uPulseIntensity.value = 0;
    }

    // Hosting connection lines & active moving dot
    const conn = storyCurrent.connectionStrength * assemblyState.settled * Math.min(1, d * 1.65);
    for (let c = 0; c < connectionNodes.length; c += 1) {
      const node = connectionNodes[c];
      const isActive = c === activeTabIndex;
      const armGlow = armGlowCurrent[c] || 0;
      const tipR = 0.84 + (storyCurrent.bladeSpread + armGlow * 0.09) * DIAG;
      node.positions[0] = node.sx * tipR;
      node.positions[1] = node.sy * tipR;
      node.positions[2] = -0.01 + armGlow * 0.06;
      node.lineGeo.attributes.position.needsUpdate = true;

      node.lineMat.color.setHex(isActive ? 0xb9a0fa : 0x8a5cf3);
      node.lineMat.opacity = conn * (isActive ? 0.72 : 0.24);
      node.ringMat.opacity = conn * (isActive ? 0.9 : 0.36);
      node.coreMat.opacity = conn * (isActive ? 0.96 : 0.44);
    }

    if (!reducedMotion && conn > 0.04) {
      const activeNode = connectionNodes[activeTabIndex] || connectionNodes[0];
      const t = (dotElapsed % DOT_PERIOD) / DOT_PERIOD;
      const easedT = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      const p0x = activeNode.positions[0];
      const p0y = activeNode.positions[1];
      const p0z = activeNode.positions[2];
      const p1x = activeNode.positions[3];
      const p1y = activeNode.positions[4];
      const p1z = activeNode.positions[5];
      const p2x = activeNode.positions[6];
      const p2y = activeNode.positions[7];
      const p2z = activeNode.positions[8];

      if (easedT < 0.48) {
        const s = easedT / 0.48;
        travelDotMesh.position.set(p0x + (p1x - p0x) * s, p0y + (p1y - p0y) * s, p0z + (p1z - p0z) * s + 0.005);
      } else {
        const s = (easedT - 0.48) / 0.52;
        travelDotMesh.position.set(p1x + (p2x - p1x) * s, p1y + (p2y - p1y) * s, p1z + (p2z - p1z) * s + 0.005);
      }
      travelDotMat.opacity = conn * Math.sin(t * Math.PI);
    } else {
      travelDotMat.opacity = 0;
    }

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
        piece.body.position.set(piece.axisX * radialOffset, piece.axisY * radialOffset, piece.baseZ);
        piece.whiteMat.transparent = pieceAlpha < 0.999;
        piece.whiteMat.opacity = pieceAlpha;
        piece.whiteMat.emissiveIntensity = 0.3 * inactiveFactor * d;
        if (piece.whiteEdgeMat) piece.whiteEdgeMat.opacity = 0.32 * pieceAlpha * d;
      } else {
        const armGlow = armGlowCurrent[piece.armIndex] || 0;
        const radialOffset = piece.startOffset * (1 - eased) + storyCurrent.bladeSpread + armGlow * 0.09;
        const assemblyDepth = -0.24 * (1 - eased);
        const forwardOffset = piece.baseZ + assemblyDepth + armGlow * 0.12;

        piece.body.position.set(piece.axisX * radialOffset, piece.axisY * radialOffset, forwardOffset);

        piece.whiteMat.transparent = pieceAlpha < 0.999;
        piece.whiteMat.opacity = pieceAlpha;
        piece.whiteMat.emissiveIntensity = (0.3 * inactiveFactor + armGlow * 0.26) * d;

        piece.violetMat.transparent = pieceAlpha < 0.999;
        piece.violetMat.opacity = pieceAlpha;
        piece.violetMat.emissiveIntensity = (0.08 * inactiveFactor + armGlow * 0.95) * d;

        if (piece.whiteEdgeMat) piece.whiteEdgeMat.opacity = 0.32 * pieceAlpha * d;
        if (piece.violetEdgeMat) piece.violetEdgeMat.opacity = (0.44 + armGlow * 0.24) * pieceAlpha * d;
        if (piece.shadeMat) piece.shadeMat.opacity = 0.34 * pieceAlpha * d;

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
    if (reducedMotion) applyAssembledRestPose();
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
      if (typeof state.connectionStrength === 'number') storyTarget.connectionStrength = state.connectionStrength;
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
    setActiveNode(index) {
      const next = ((Number(index) % 4) + 4) % 4;
      activeTabIndex = next;
      const bias = ARM_BIAS[activeTabIndex] || ARM_BIAS[0];
      const biasWeight = isPhone ? 0 : THREE.MathUtils.clamp(storyTarget.tabGlowStrength, 0, 1);
      storyTarget.biasX = bias.x * biasWeight;
      storyTarget.biasY = bias.y * biasWeight;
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
