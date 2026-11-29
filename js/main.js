import * as THREE from "../vendor/three.module.min.js";

(() => {
  "use strict";

  const scene = document.querySelector(".scene");
  const canvas = document.getElementById("christmasScene");
  const status = document.getElementById("controlStatus");
  const musicButton = document.getElementById("musicToggle");
  const wishModal = document.getElementById("wishModal");
  const wishMessage = document.getElementById("wishMessage");
  const wishClose = document.getElementById("wishClose");
  const wishThanks = document.getElementById("wishThanks");
  const sceneLoader = document.getElementById("sceneLoader");
  const sceneLoaderStatus = document.getElementById("sceneLoaderStatus");
  const decorations = [...document.querySelectorAll(".tree-decoration")];
  if (!scene || !canvas || !status || !musicButton || !wishModal || !wishMessage || !wishClose || !wishThanks) return;

  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const lowQuality = matchMedia("(max-width: 700px), (pointer: coarse)").matches
    || (navigator.deviceMemory && navigator.deviceMemory <= 4)
    || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4);
  const mediumQuality = !lowQuality
    && ((navigator.deviceMemory && navigator.deviceMemory <= 8)
      || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 8));
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lowQuality, alpha: true, powerPreference: "high-performance" });
  renderer.setClearColor(0x07111f, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;

  const updateLoader = (message) => {
    if (sceneLoaderStatus) sceneLoaderStatus.textContent = message;
  };
  const initStartedAt = performance.now();
  window.__christmasPerformance = {
    initStartedAt,
    readyAt: null,
    firstContentAt: null,
    fps: 0,
    quality: lowQuality ? "low" : (mediumQuality ? "medium" : "high")
  };
  const yieldToBrowser = () => new Promise((resolve) => {
    requestAnimationFrame(() => setTimeout(resolve, 0));
  });
  const initialize = async () => {

  const world = new THREE.Scene();
  world.fog = new THREE.FogExp2(0x07111f, 0.018);
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  camera.position.set(0, 5.3, 17);
  camera.lookAt(0, 4.25, 0);

  const announce = (message) => { status.textContent = message; };
  let playing = !reducedMotion.matches;
  const snowEnabled = true;
  const lightsEnabled = true;
  let elapsed = 0;
  let lastTime = performance.now();
  let frame = 0;
  let hidden = document.hidden;
  let disposed = false;
  let dragAngle = 0;
  let targetAngle = 0;
  let dragging = false;
  let dragMoved = false;
  let lastPointerX = 0;
  let lastPointerY = 0;
  let lastPointerTime = 0;
  let pointerVelocity = 0;
  let introProgress = 0;
  let cameraBaseDistance = 17;
  let qualityWindowStart = performance.now();
  let qualityFrameDuration = 0;
  let qualityFrameCount = 0;
  let cameraBaseHeight = 5.3;
  let resizeFrame = 0;
  let shadowUpdateTime = 0;
  const targetFrameInterval = lowQuality ? 1000 / 30 : (mediumQuality ? 1000 / 45 : 1000 / 60);

  const treeDisplay = new THREE.Group();
  world.add(treeDisplay);

  const shadowCanvas = document.createElement("canvas");
  shadowCanvas.width = 128;
  shadowCanvas.height = 128;
  const shadowContext = shadowCanvas.getContext("2d");
  if (!shadowContext) throw new Error("Canvas 2D context is unavailable for the tree shadow.");
  const shadowGradient = shadowContext.createRadialGradient(64, 64, 2, 64, 64, 64);
  shadowGradient.addColorStop(0, "rgba(12, 21, 34, 0.34)");
  shadowGradient.addColorStop(0.48, "rgba(17, 29, 43, 0.18)");
  shadowGradient.addColorStop(1, "rgba(17, 29, 43, 0)");
  shadowContext.fillStyle = shadowGradient;
  shadowContext.fillRect(0, 0, 128, 128);
  const shadowTexture = new THREE.CanvasTexture(shadowCanvas);
  shadowTexture.colorSpace = THREE.SRGBColorSpace;
  const groundShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(7.5, 4.8),
    new THREE.MeshBasicMaterial({ map: shadowTexture, transparent: true, depthWrite: false, toneMapped: false })
  );
  groundShadow.rotation.x = -Math.PI / 2;
  groundShadow.position.set(0, 0.008, 0.18);
  treeDisplay.add(groundShadow);

  const tree = new THREE.Group();
  tree.position.y = 0.15;
  treeDisplay.add(tree);

  const trunkMaterial = new THREE.MeshStandardMaterial({ color: 0x5a351d, roughness: 0.82, metalness: 0.05 });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.66, 7.2, 20), trunkMaterial);
  trunk.position.y = 3.55;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  tree.add(trunk);

  const leafMaterials = [
    new THREE.MeshPhysicalMaterial({ color: 0x1d6046, emissive: 0x07180f, emissiveIntensity: 0.16, roughness: 0.68, metalness: 0.01, clearcoat: 0.18, clearcoatRoughness: 0.62 }),
    new THREE.MeshPhysicalMaterial({ color: 0x2f7653, emissive: 0x0a2115, emissiveIntensity: 0.16, roughness: 0.64, metalness: 0.01, clearcoat: 0.22, clearcoatRoughness: 0.58 }),
    new THREE.MeshPhysicalMaterial({ color: 0x123e32, emissive: 0x06150f, emissiveIntensity: 0.14, roughness: 0.74, metalness: 0.02, clearcoat: 0.14, clearcoatRoughness: 0.68 }),
    new THREE.MeshPhysicalMaterial({ color: 0x397d55, emissive: 0x0c2517, emissiveIntensity: 0.18, roughness: 0.7, metalness: 0.01, clearcoat: 0.16, clearcoatRoughness: 0.64 })
  ];

  // Curved, tapered needle with a fuller profile and raised center rib.
  const needlePositions = [];
  const needleIndices = [];
  const segments = 8;
  const rings = 6;
  for (let s = 0; s <= segments; s += 1) {
    const t = s / segments;
    const x = 0.58 * t;
    const y = 0.045 * Math.sin(Math.PI * t) + 0.036 * t * t;
    const z = 0.022 * Math.sin(Math.PI * t);
    const halfWidth = s === segments ? 0.001 : 0.027 * Math.pow(1 - t, 0.78);
    for (let r = 0; r < rings; r += 1) {
      const a = r / rings * Math.PI * 2;
      needlePositions.push(
        x,
        y + Math.cos(a) * halfWidth * 0.42,
        z + Math.sin(a) * halfWidth
      );
    }
  }
  for (let s = 0; s < segments; s += 1) {
    for (let r = 0; r < rings; r += 1) {
      const next = (r + 1) % rings;
      const a = s * rings + r;
      const b = s * rings + next;
      const c = (s + 1) * rings + r;
      const d = (s + 1) * rings + next;
      needleIndices.push(a, c, b, b, c, d);
    }
  }
  const needleGeometry = new THREE.BufferGeometry();
  needleGeometry.setAttribute("position", new THREE.Float32BufferAttribute(needlePositions, 3));
  needleGeometry.setIndex(needleIndices);
  needleGeometry.computeVertexNormals();
  needleGeometry.userData.isShared = true;

  const branchGeometry = new THREE.CylinderGeometry(0.018, 0.055, 1, 7);
  const twigMaterial = new THREE.MeshStandardMaterial({ color: 0x49321f, roughness: 0.88, metalness: 0.02 });
  const xAxis = new THREE.Vector3(1, 0, 0);
  const yAxis = new THREE.Vector3(0, 1, 0);
  const matrix = new THREE.Matrix4();
  const needleQuaternion = new THREE.Quaternion();
  const branchQuaternion = new THREE.Quaternion();
  const position = new THREE.Vector3();
  const scale = new THREE.Vector3();
  const needleDirection = new THREE.Vector3();
  const xDirection = new THREE.Vector3();

  function branchLayer(level) {
    const y = 0.95 + level * 0.82 + ((level % 3) - 1) * 0.045;
    const radius = Math.max(0.62, 4.18 - level * 0.39);
    const branchCount = lowQuality
      ? 8 + (level < 3 ? 2 : 0)
      : 12 + (level < 3 ? 2 : (level % 3));
    const secondaryCount = lowQuality
      ? 3 + (level >= 3 ? 1 : 0)
      : (level < 3 ? 5 : (level < 7 ? 6 : 5));
    const tierDensity = level < 3
      ? 1.18
      : (level < 7 ? 1.43 : (level < 9 ? 1.34 : 1.02));
    const needleBins = [[], [], [], []];
    const twigTransforms = [];

    const addNeedleClusters = (start, direction, azimuth, length, seed, clusterCount, needlesPerCluster) => {
      const tangent = new THREE.Vector3(-Math.sin(azimuth), 0, Math.cos(azimuth));
      const bitangent = new THREE.Vector3().crossVectors(direction, tangent).normalize();
      const center = new THREE.Vector3();
      const radial = new THREE.Vector3();
      const tierClusterCount = Math.max(1, Math.round(clusterCount * tierDensity));
      for (let c = 0; c < tierClusterCount; c += 1) {
        const innerStart = level < 3 ? 0.04 : 0.13;
        const clusterSpan = level < 3 ? 0.78 : 0.66;
        const along = innerStart + c * (clusterSpan / Math.max(1, tierClusterCount - 1))
          + (((seed * 17 + c * 13) % 7) - 3) * 0.012;
        center.copy(start).addScaledVector(direction, length * along);
        for (let n = 0; n < needlesPerCluster; n += 1) {
          const phase = (n * 137 + seed * 31 + c * 71 + level * 19) * Math.PI / 180;
          radial.copy(tangent).multiplyScalar(Math.cos(phase))
            .addScaledVector(bitangent, Math.sin(phase)).normalize();
          position.copy(center).addScaledVector(radial, 0.045 + (n % 4) * 0.014);
          position.y += ((n + c + seed) % 3 - 1) * 0.018;
          needleDirection.copy(direction).multiplyScalar(0.38)
            .addScaledVector(radial, 0.82);
          needleDirection.y += ((n + c) % 5 - 2) * 0.045;
          needleDirection.normalize();
          needleQuaternion.setFromUnitVectors(xAxis, needleDirection);
          const needleSize = 0.9 + (n % 7) * 0.045 + (seed % 3) * 0.035;
          scale.set(needleSize, needleSize * 0.92, needleSize);
          matrix.compose(position, needleQuaternion, scale);
          const bin = (seed + c + n + level) % needleBins.length;
          needleBins[bin].push(matrix.clone());
        }
      }
    };

    for (let i = 0; i < branchCount; i += 1) {
      const angle = i / branchCount * Math.PI * 2 + level * 2.399
        + ((i * 19 + level * 7) % 13) * 0.009;
      const irregular = 0.82 + ((i * 37 + level * 29) % 23) / 100;
      const length = level < 3
        ? Math.max(0.38, (radius * irregular - 0.32) * 0.86)
        : Math.max(0.4, radius * irregular - 0.32);
      const verticalMode = (i + level) % 3;
      const branchSlope = level < 3
        ? (verticalMode === 0 ? 0.12 : (verticalMode === 1 ? 0.20 : -0.03))
        : (verticalMode === 0 ? 0.16 : (verticalMode === 1 ? -0.2 : 0.035));
      xDirection.set(
        Math.cos(angle) * Math.sqrt(1 - branchSlope * branchSlope),
        branchSlope,
        Math.sin(angle) * Math.sqrt(1 - branchSlope * branchSlope)
      ).normalize();
      const branchStart = new THREE.Vector3(
        Math.cos(angle) * 0.34,
        -0.035 - level * 0.006,
        Math.sin(angle) * 0.34
      );
      position.copy(branchStart).addScaledVector(xDirection, length * 0.5);
      scale.set(1, length, 1);
      branchQuaternion.setFromUnitVectors(yAxis, xDirection);
      matrix.compose(position, branchQuaternion, scale);
      twigTransforms.push(matrix.clone());
      addNeedleClusters(
        branchStart, xDirection, angle, length, i + level * 11,
        lowQuality ? 4 : 6, lowQuality ? 11 : 14
      );

      for (let s = 0; s < secondaryCount; s += 1) {
        const along = 0.2 + s * (0.62 / Math.max(1, secondaryCount - 1))
          + ((i + s + level) % 4) * 0.012;
        const base = branchStart.clone().addScaledVector(xDirection, length * along);
        const sideAngle = angle + (s % 2 ? 1 : -1) * (0.48 + ((i + s * 2 + level) % 4) * 0.2);
        const vertical = (i + s + level) % 3;
        const secondarySlope = level < 3
          ? (vertical === 0 ? 0.24 : (vertical === 1 ? -0.06 : 0.12))
          : (vertical === 0 ? 0.44 : (vertical === 1 ? -0.48 : 0.12));
        const secondaryLength = length * (0.2 + 0.02 * ((i + s) % 4));
        needleDirection.set(
          Math.cos(sideAngle) * Math.sqrt(1 - secondarySlope * secondarySlope),
          secondarySlope,
          Math.sin(sideAngle) * Math.sqrt(1 - secondarySlope * secondarySlope)
        ).normalize();
        position.copy(base).addScaledVector(needleDirection, secondaryLength * 0.5);
        scale.set(1, secondaryLength, 1);
        branchQuaternion.setFromUnitVectors(yAxis, needleDirection);
        matrix.compose(position, branchQuaternion, scale);
        twigTransforms.push(matrix.clone());
        addNeedleClusters(
          base, needleDirection, sideAngle, secondaryLength, i * 7 + s + level * 13,
          lowQuality ? 4 : 6, lowQuality ? 11 : 15
        );
      }
    }

    if (level >= 8) {
      const crownCount = lowQuality ? 78 : 150;
      for (let c = 0; c < crownCount; c += 1) {
        const crownT = (c % 30) / 29;
        const crownAngle = c * 2.399 + level * 0.37;
        const crownRadius = (1 - crownT) * (level === 9 ? 0.46 : 0.7);
        position.set(
          Math.cos(crownAngle) * crownRadius,
          crownT * (level === 9 ? 0.72 : 0.48),
          Math.sin(crownAngle) * crownRadius
        );
        needleDirection.set(
          Math.cos(crownAngle) * 0.28,
          0.92,
          Math.sin(crownAngle) * 0.28
        ).normalize();
        needleQuaternion.setFromUnitVectors(xAxis, needleDirection);
        scale.set(0.88 + (c % 5) * 0.06, 0.9 + (c % 3) * 0.04, 0.9);
        matrix.compose(position, needleQuaternion, scale);
        needleBins[(c + level) % needleBins.length].push(matrix.clone());
      }
    }

    const tierGroup = new THREE.Group();
    tierGroup.position.y = y;
    if (twigTransforms.length) {
      const twigs = new THREE.InstancedMesh(branchGeometry, twigMaterial, twigTransforms.length);
      twigTransforms.forEach((twMatrix, index) => twigs.setMatrixAt(index, twMatrix));
      twigs.instanceMatrix.setUsage(THREE.StaticDrawUsage);
      twigs.castShadow = true;
      twigs.receiveShadow = true;
      tierGroup.add(twigs);
    }
    needleBins.forEach((instances, bin) => {
      if (!instances.length) return;
      const needles = new THREE.InstancedMesh(needleGeometry, leafMaterials[bin], instances.length);
      instances.forEach((needleMatrix, index) => needles.setMatrixAt(index, needleMatrix));
      needles.instanceMatrix.setUsage(THREE.StaticDrawUsage);
      needles.castShadow = true;
      needles.receiveShadow = true;
      tierGroup.add(needles);
    });
    tree.add(tierGroup);
  }
  updateLoader("Dựng cành và lá thông...");
  for (let level = 0; level < 10; level += 1) {
    branchLayer(level);
    await yieldToBrowser();
  }

  function makeStarShape(radius) {
    const shape = new THREE.Shape();
    for (let i = 0; i < 10; i += 1) {
      const a = -Math.PI / 2 + i * Math.PI / 5;
      const r = i % 2 ? radius * 0.43 : radius;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    shape.closePath();
    return shape;
  }
  const star = new THREE.Mesh(
    new THREE.ExtrudeGeometry(makeStarShape(0.72), { depth: 0.18, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.06, bevelSegments: 3 }),
    new THREE.MeshPhysicalMaterial({ color: 0xffdc82, emissive: 0xffbd52, emissiveIntensity: 1.8, roughness: 0.22, metalness: 0.72, clearcoat: 1 })
  );
  star.position.set(0, 9.38, 0);
  star.rotation.x = 0.08;
  star.castShadow = true;
  tree.add(star);
  const starLight = new THREE.PointLight(0xffd98a, 8, 7, 2);
  starLight.position.set(0, 9.5, 0.6);
  tree.add(starLight);

  const ornamentObjects = [];
  const ornamentColors = [0xffd27d, 0x78d7ff, 0xff8296, 0xfff0b8];
  const ornamentGeometry = new THREE.SphereGeometry(
    0.13,
    lowQuality ? 12 : 18,
    lowQuality ? 8 : 12
  );
  const ornamentMaterials = ornamentColors.map((color) => new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.15,
    metalness: 0.62,
    clearcoat: 1,
    clearcoatRoughness: 0.08
  }));
  for (let i = 0; i < 32; i += 1) {
    const y = 1.55 + (i % 8) * 0.82;
    const radius = 3.55 - y * 0.33;
    const a = i * 2.399 + (i % 3) * 0.28;
    const ornament = new THREE.Mesh(ornamentGeometry, ornamentMaterials[i % ornamentMaterials.length]);
    ornament.scale.setScalar(1 + (i % 4) * 0.12);
    ornament.position.set(Math.cos(a) * Math.max(0.7, radius), y, Math.sin(a) * Math.max(0.7, radius));
    ornament.castShadow = true;
    ornament.userData.baseX = ornament.position.x;
    ornament.userData.baseY = y;
    ornament.userData.baseZ = ornament.position.z;
    ornament.userData.phase = i * 1.7;
    ornamentObjects.push(ornament);
    tree.add(ornament);
  }

  const garlandPoints = [];
  for (let i = 0; i <= 180; i += 1) {
    const t = i / 180;
    const y = 1.45 + t * 7.4;
    const radius = 3.72 - t * 3.15;
    const a = t * Math.PI * 8.5;
    garlandPoints.push(new THREE.Vector3(Math.cos(a) * radius, y, Math.sin(a) * radius));
  }
  const garland = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(garlandPoints), 220, 0.022, 6, false),
    new THREE.MeshPhysicalMaterial({ color: 0xffdf91, emissive: 0xc79a48, emissiveIntensity: 0.65, roughness: 0.24, metalness: 0.82 })
  );
  tree.add(garland);

  const bulbColors = [0xfff2b0, 0x8cdcff, 0xff8899, 0xc9fff2];
  const bulbGeometry = new THREE.SphereGeometry(0.055, lowQuality ? 8 : 10, lowQuality ? 6 : 8);
  const bulbMaterials = bulbColors.map((color) => new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: 2.4,
    roughness: 0.25
  }));
  const bulbs = [];
  updateLoader("Thêm dây đèn và quả châu...");
  for (let i = 0; i < 84; i += 1) {
    const t = i / 83;
    const y = 1.25 + t * 7.25;
    const radius = 3.75 - t * 3.16;
    const a = t * Math.PI * 10;
    const bulb = new THREE.Mesh(
      bulbGeometry,
      bulbMaterials[i % bulbMaterials.length]
    );
    bulb.position.set(Math.cos(a) * radius, y, Math.sin(a) * radius);
    bulb.userData.phase = i * 1.93;
    bulbs.push(bulb);
    tree.add(bulb);
  }
  await yieldToBrowser();
  updateLoader("Bày hộp quà và hoàn thiện ánh sáng...");

  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(11, 64),
    new THREE.MeshPhysicalMaterial({ color: 0xbfd5df, roughness: 0.38, metalness: 0.05, clearcoat: 0.2 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.02;
  floor.receiveShadow = true;
  floor.visible = false;
  world.add(floor);

  const giftStyles = [
    { color: 0x9c3547, ribbon: 0xf2cf89, size: [1.12, 0.78, 0.96] },
    { color: 0x245d49, ribbon: 0xd9c38b, size: [0.92, 0.72, 0.68] },
    { color: 0xc28b3c, ribbon: 0x6f2636, size: [1.28, 0.76, 0.84] },
    { color: 0x355d91, ribbon: 0xe9d9bd, size: [1.02, 0.94, 0.72] },
    { color: 0x713b70, ribbon: 0xe4bd77, size: [1.16, 0.68, 0.9] },
    { color: 0xb9a98b, ribbon: 0x8c3640, size: [0.84, 0.86, 0.68] },
    { color: 0x247a78, ribbon: 0xf0d89d, size: [1.24, 0.78, 0.72] },
    { color: 0x913f32, ribbon: 0xead8b8, size: [1.0, 0.82, 1.02] },
    { color: 0x496649, ribbon: 0xd7b56e, size: [0.96, 0.7, 0.66] }
  ];
  const giftMeshes = [];

  function makeBow(group, height, ribbonMaterial) {
    const bowY = height + 0.12;
    for (const side of [-1, 1]) {
      const loop = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.036, 8, 24), ribbonMaterial);
      loop.position.set(side * 0.15, bowY, 0);
      loop.rotation.set(side * 0.12, side * 0.42, side * 0.28);
      loop.scale.set(1.35, 0.8, 0.78);
      loop.castShadow = true;
      group.add(loop);
    }

    const knot = new THREE.Mesh(
      new THREE.SphereGeometry(0.085, 12, 10),
      ribbonMaterial
    );
    knot.position.set(0, bowY, 0.015);
    knot.scale.set(1.15, 0.8, 0.8);
    knot.castShadow = true;
    group.add(knot);

    const tailShape = new THREE.Shape();
    tailShape.moveTo(-0.055, 0.08);
    tailShape.lineTo(0.055, 0.08);
    tailShape.lineTo(0.09, -0.19);
    tailShape.lineTo(0.025, -0.14);
    tailShape.lineTo(-0.04, -0.19);
    tailShape.closePath();
    const tailGeometry = new THREE.ExtrudeGeometry(tailShape, {
      depth: 0.018,
      bevelEnabled: true,
      bevelSize: 0.006,
      bevelThickness: 0.004,
      bevelSegments: 1
    });
    for (const side of [-1, 1]) {
      const tail = new THREE.Mesh(tailGeometry, ribbonMaterial);
      tail.position.set(side * 0.11, height + 0.02, 0.035);
      tail.rotation.z = side * -0.32;
      tail.castShadow = true;
      group.add(tail);
    }
  }

  function makeGift(x, z, style, rotation) {
    const [width, depth, height] = style.size;
    const group = new THREE.Group();
    const boxMaterial = new THREE.MeshPhysicalMaterial({
      color: style.color,
      roughness: 0.5,
      metalness: 0.025,
      clearcoat: 0.22,
      clearcoatRoughness: 0.62
    });
    const ribbonMaterial = new THREE.MeshPhysicalMaterial({
      color: style.ribbon,
      roughness: 0.48,
      metalness: 0.12,
      clearcoat: 0.32,
      clearcoatRoughness: 0.42
    });
    const box = new THREE.Mesh(
      new THREE.BoxGeometry(width, height, depth),
      boxMaterial
    );
    box.position.y = height / 2;
    box.castShadow = true;
    box.receiveShadow = true;
    group.add(box);

    const lidHeight = Math.min(0.1, height * 0.14);
    const lid = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.055, lidHeight, depth + 0.055),
      boxMaterial
    );
    lid.position.y = height - lidHeight / 2 + 0.008;
    lid.castShadow = true;
    lid.receiveShadow = true;
    group.add(lid);

    const band = 0.13;
    const bandThickness = 0.016;
    for (const [bandWidth, bandDepth] of [
      [band, depth + 0.035],
      [width + 0.035, band]
    ]) {
      const wrap = new THREE.Mesh(
        new THREE.BoxGeometry(bandWidth, height, bandDepth),
        ribbonMaterial
      );
      wrap.position.y = height / 2;
      wrap.castShadow = true;
      group.add(wrap);

      const topBand = new THREE.Mesh(
        new THREE.BoxGeometry(bandWidth, bandThickness, bandDepth),
        ribbonMaterial
      );
      topBand.position.y = height + 0.018;
      group.add(topBand);
    }

    makeBow(group, height, ribbonMaterial);
    group.position.set(x, floor.position.y, z);
    group.rotation.y = rotation;
    giftMeshes.push(...group.children);
    treeDisplay.add(group);
  }

  const giftRingRadius = 3.92;
  for (let i = 0; i < 8; i += 1) {
    const angle = (i / 8) * Math.PI * 2 + Math.PI / 8;
    makeGift(
      Math.cos(angle) * giftRingRadius,
      Math.sin(angle) * giftRingRadius,
      giftStyles[i],
      angle + (i % 2 ? 0.18 : -0.12)
    );
  }
  makeGift(0, 2.18, giftStyles[8], -0.16);

  world.add(new THREE.HemisphereLight(0x9edcff, 0x1a1711, 1.15));
  const key = new THREE.DirectionalLight(0xd9efff, 3.4);
  key.position.set(-5, 12, 8);
  key.castShadow = true;
  key.shadow.mapSize.set(
    lowQuality ? 512 : (mediumQuality ? 1024 : 1536),
    lowQuality ? 512 : (mediumQuality ? 1024 : 1536)
  );
  key.shadow.bias = -0.00018;
  key.shadow.normalBias = 0.018;
  key.shadow.camera.left = -8;
  key.shadow.camera.right = 8;
  key.shadow.camera.top = 12;
  key.shadow.camera.bottom = -5;
  world.add(key);
  const warm = new THREE.PointLight(0xffc27a, 18, 13, 2);
  warm.position.set(-3.2, 5, 4.5);
  world.add(warm);

  await yieldToBrowser();
  updateLoader("Khởi động tuyết rơi nhẹ...");
  const snowCount = lowQuality
    ? Math.min(260, Math.max(120, Math.round(innerWidth * innerHeight / 3600)))
    : mediumQuality
      ? Math.min(650, Math.max(220, Math.round(innerWidth * innerHeight / 2200)))
      : Math.min(900, Math.max(320, Math.round(innerWidth * innerHeight / 1500)));
  let activeSnowCount = snowCount;
  const snowPositions = new Float32Array(snowCount * 3);
  const snowSizes = new Float32Array(snowCount);
  const snowAlphas = new Float32Array(snowCount);
  const snowDepths = new Float32Array(snowCount);
  const snowSpeeds = new Float32Array(snowCount);
  const snowDrifts = new Float32Array(snowCount);
  const snowPhases = new Float32Array(snowCount);
  const snowSwayAmplitudes = new Float32Array(snowCount);
  const snowSwaySpeeds = new Float32Array(snowCount);
  const snowHorizontalBounds = new Float32Array(snowCount);
  const snowTopBounds = new Float32Array(snowCount);
  const snowBottomBounds = new Float32Array(snowCount);
  for (let i = 0; i < snowCount; i += 1) {
    const depth = Math.random();
    snowPositions[i * 3] = (Math.random() - 0.5) * 24;
    snowPositions[i * 3 + 1] = Math.random() * 15 - 1;
    snowPositions[i * 3 + 2] = (depth - 0.5) * 14;
    snowDepths[i] = depth;
    snowSizes[i] = 1.1 + depth * 2.7;
    snowAlphas[i] = 0.2 + depth * 0.58;
    snowSpeeds[i] = 0.75 + depth * 1.25;
    snowDrifts[i] = (Math.random() - 0.5) * 0.5;
    snowPhases[i] = Math.random() * Math.PI * 2;
    snowSwayAmplitudes[i] = 0.12 + Math.random() * 0.34;
    snowSwaySpeeds[i] = 0.55 + Math.random() * 0.9;
  }
  const snowGeometry = new THREE.BufferGeometry();
  snowGeometry.setAttribute("position", new THREE.BufferAttribute(snowPositions, 3).setUsage(THREE.DynamicDrawUsage));
  snowGeometry.setAttribute("aSize", new THREE.BufferAttribute(snowSizes, 1));
  snowGeometry.setAttribute("aAlpha", new THREE.BufferAttribute(snowAlphas, 1));
  snowGeometry.setDrawRange(0, activeSnowCount);
  const snowMaterial = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uPixelRatio: { value: 1 }, uColor: { value: new THREE.Color(0xeaf7ff) } },
    vertexShader: `
      attribute float aSize;
      attribute float aAlpha;
      uniform float uPixelRatio;
      varying float vAlpha;
      void main() {
        vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * viewPosition;
        gl_PointSize = aSize * uPixelRatio * (24.0 / -viewPosition.z);
        vAlpha = aAlpha;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      varying float vAlpha;
      void main() {
        float radius = length(gl_PointCoord - vec2(0.5));
        float softness = 1.0 - smoothstep(0.22, 0.5, radius);
        gl_FragColor = vec4(uColor, vAlpha * softness);
      }
    `
  });
  const snow = new THREE.Points(snowGeometry, snowMaterial);
  snow.visible = true;
  world.add(snow);

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();

  function updateSnowBounds(rect) {
    const aspect = Math.max(0.1, rect.width / Math.max(1, rect.height));
    const tanHalfFov = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
    for (let i = 0; i < snowCount; i += 1) {
      const offset = i * 3;
      const distance = Math.max(1, camera.position.z - snowPositions[offset + 2]);
      const halfHeight = tanHalfFov * distance;
      const horizontalBound = halfHeight * aspect + 0.35;
      const topBound = 4.25 + halfHeight + 0.4;
      const bottomBound = 4.25 - halfHeight - 0.4;
      snowHorizontalBounds[i] = horizontalBound;
      snowTopBounds[i] = topBound;
      snowBottomBounds[i] = bottomBound;
      if (snowPositions[offset] < -horizontalBound || snowPositions[offset] > horizontalBound) {
        snowPositions[offset] = (Math.random() * 2 - 1) * horizontalBound;
      }
      if (snowPositions[offset + 1] < bottomBound || snowPositions[offset + 1] > topBound) {
        snowPositions[offset + 1] = bottomBound + Math.random() * (topBound - bottomBound);
      }
    }
    snowGeometry.attributes.position.needsUpdate = true;
  }

  function resize() {
    const rect = scene.getBoundingClientRect();
    const portrait = rect.width / rect.height < 0.75;
    const maxPixelRatio = lowQuality ? 1 : (mediumQuality ? 1.35 : 1.75);
    const deviceRatio = Math.min(devicePixelRatio || 1, maxPixelRatio);
    const renderedPixels = rect.width * rect.height * deviceRatio * deviceRatio;
    const pixelBudget = lowQuality ? 900000 : (mediumQuality ? 1300000 : 2200000);
    const budgetRatio = Math.sqrt(Math.min(1, pixelBudget / Math.max(1, renderedPixels)));
    const pixelRatio = Math.max(0.75, deviceRatio * budgetRatio);
    treeDisplay.position.set(portrait ? 0.3 : 0, portrait ? -1 : -0.3, portrait ? 0.8 : 1.1);
    treeDisplay.scale.setScalar(portrait ? 0.78 : 0.8);
    renderer.setPixelRatio(pixelRatio);
    snowMaterial.uniforms.uPixelRatio.value = pixelRatio;
    renderer.setSize(rect.width, rect.height, false);
    camera.aspect = rect.width / rect.height;
    cameraBaseDistance = rect.width / rect.height < 0.75 ? 23.5 : 18.5;
    cameraBaseHeight = rect.width / rect.height < 0.75 ? 5.35 : 5.3;
    camera.position.z = cameraBaseDistance;
    camera.position.y = cameraBaseHeight;
    camera.updateProjectionMatrix();
    updateSnowBounds(rect);
    updateDecorationPositions(rect);
    renderer.shadowMap.needsUpdate = true;
    renderer.render(world, camera);
  }

  function queueResize() {
    if (resizeFrame) cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(() => {
      resizeFrame = 0;
      resize();
    });
  }

  function updateDecorationPositions(rect) {
    if (!rect) rect = scene.getBoundingClientRect();
    const targets = [star, ornamentObjects[0], ornamentObjects[9], ornamentObjects[18]];
    targets.forEach((target, index) => {
      const worldPosition = new THREE.Vector3();
      target.getWorldPosition(worldPosition);
      const projected = worldPosition.project(camera);
      const left = (projected.x * 0.5 + 0.5) * rect.width;
      const top = (-projected.y * 0.5 + 0.5) * rect.height;
      decorations[index].style.left = `${left}px`;
      decorations[index].style.top = `${top}px`;
    });
  }

  function setDecorationState(object, active, button) {
    object.userData.active = active;
    if (object === star) {
      object.material.emissiveIntensity = active ? 3.2 : 1.8;
      starLight.intensity = active || lightsEnabled ? 9 : 0.15;
    } else {
      object.material.emissive.set(ornamentColors[ornamentObjects.indexOf(object) % ornamentColors.length]);
      object.material.emissiveIntensity = active ? 1.1 : 0;
    }
    if (!button) {
      const targets = [star, ornamentObjects[0], ornamentObjects[9], ornamentObjects[18]];
      const index = targets.indexOf(object);
      if (index >= 0) button = decorations[index];
    }
    let label = object === star ? "ngôi sao trên đỉnh cây" : "quả châu";
    if (button) {
      const item = button.dataset.item;
      label = item === "gold ornament" ? "quả châu vàng" :
        item === "blue ornament" ? "quả châu xanh" :
          item === "red ornament" ? "quả châu đỏ" : label;
      button.setAttribute("aria-pressed", String(active));
      button.setAttribute("aria-label", active ? `Tắt ${label}` : `Thắp sáng ${label}`);
    }
    announce(`${label} ${active ? "đang tỏa sáng." : "đã dịu lại."}`);
    renderer.render(world, camera);
  }

  function easeOutBack(t) {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  }

  function smoothStep(t) {
    const value = Math.max(0, Math.min(1, t));
    return value * value * (3 - 2 * value);
  }

  function startAnimation() {
    if (disposed || hidden || !playing || frame) return;
    lastTime = performance.now();
    frame = requestAnimationFrame(animate);
  }

  function stopAnimation() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
  }

  function adaptQuality(now, frameDuration) {
    qualityFrameDuration += frameDuration;
    qualityFrameCount += 1;
    if (now - qualityWindowStart < 1800) return;
    const average = qualityFrameCount ? qualityFrameDuration / qualityFrameCount : 0;
    window.__christmasPerformance.fps = average > 0 ? Math.round(1000 / average) : 0;
    if (average > 27 && activeSnowCount > 160) {
      activeSnowCount = Math.max(160, Math.floor(activeSnowCount * 0.78));
      snowGeometry.setDrawRange(0, activeSnowCount);
    } else if (average < 17 && activeSnowCount < snowCount) {
      activeSnowCount = Math.min(snowCount, Math.ceil(activeSnowCount * 1.12));
      snowGeometry.setDrawRange(0, activeSnowCount);
    }
    qualityWindowStart = now;
    qualityFrameDuration = 0;
    qualityFrameCount = 0;
  }

  function animate(now) {
    frame = 0;
    if (disposed || hidden || !playing) return;
    const elapsedSinceFrame = now - lastTime;
    if (elapsedSinceFrame < targetFrameInterval) {
      frame = requestAnimationFrame(animate);
      return;
    }
    frame = requestAnimationFrame(animate);
    const frameDuration = elapsedSinceFrame;
    const delta = Math.min(frameDuration / 1000, 0.05);
    lastTime = now;
    if (now - shadowUpdateTime >= (lowQuality ? 160 : 100)
      && (dragging || Math.abs(pointerVelocity) > 0.01 || introProgress < 1)) {
      renderer.shadowMap.needsUpdate = true;
      shadowUpdateTime = now;
    }
    adaptQuality(now, frameDuration);
    elapsed += delta;

    if (!reducedMotion.matches) {
      introProgress = Math.min(1, elapsed / 4.2);
      const anticipation = -0.075 * (1 - smoothStep(introProgress / 0.09));
      const turnProgress = Math.max(0, Math.min(1, (introProgress - 0.09) / 0.91));
      const introTurn = anticipation + easeOutBack(turnProgress) * Math.PI * 2;
      if (!dragging && Math.abs(pointerVelocity) > 0.01) {
        dragAngle += pointerVelocity * delta;
        pointerVelocity *= Math.exp(-4.2 * delta);
      } else if (Math.abs(pointerVelocity) <= 0.01) {
        pointerVelocity = 0;
      }
      const desired = introTurn + dragAngle;
      targetAngle += (desired - targetAngle) * (1 - Math.exp(-delta * (dragging ? 18 : 8)));
    }
    tree.rotation.y = targetAngle;

    const sway = Math.sin(elapsed * 0.55) * 0.008;
    garland.rotation.z = sway;
    star.rotation.y = Math.sin(elapsed * 0.42) * 0.12;
    const starPulse = 1 + (lightsEnabled ? 0.055 : 0.018) * (0.5 + 0.5 * Math.sin(elapsed * 2.15));
    star.scale.setScalar(starPulse * (star.userData.active ? 1.12 : 1));
    star.material.emissiveIntensity = star.userData.active ? 3.2 : (lightsEnabled ? 1.8 : 0.15);
    starLight.intensity = lightsEnabled ? 7.3 + Math.sin(elapsed * 1.83) * 1.25 : (star.userData.active ? 9 : 0.15);

    for (let i = 0; i < ornamentObjects.length; i += 1) {
      const ornament = ornamentObjects[i];
      const secondary = Math.sin(elapsed * 1.1 + ornament.userData.phase) * 0.018;
      ornament.position.y = ornament.userData.baseY + secondary;
      ornament.position.x = ornament.userData.baseX + Math.sin(elapsed * 1.1 + ornament.userData.phase) * 0.018;
      ornament.position.z = ornament.userData.baseZ + Math.sin(elapsed * 1.1 + ornament.userData.phase + 0.8) * 0.012;
      ornament.rotation.z = secondary * 0.7;
      ornament.scale.setScalar(ornament.userData.active ? 1.16 : 1);
    }
    for (let i = 0; i < bulbs.length; i += 1) {
      const bulb = bulbs[i];
      const pulse = lightsEnabled ? 1.8 + Math.sin(elapsed * (1.4 + (i % 5) * 0.08) + bulb.userData.phase) * 1.15 : 0.18;
      bulb.material.emissiveIntensity = pulse;
      bulb.scale.setScalar(pulse > 2.1 ? 1.28 : 1);
      bulb.visible = lightsEnabled || i % 2 === 0;
    }

    if (snowEnabled && !reducedMotion.matches) {
      const ambientWind = Math.sin(elapsed * 0.42) * 0.18;
      for (let i = 0; i < activeSnowCount; i += 1) {
        const offset = i * 3;
        snowPositions[offset + 1] -= snowSpeeds[i] * delta;
        const swayPhase = elapsed * snowSwaySpeeds[i] + snowPhases[i];
        const previousSwayPhase = swayPhase - delta * snowSwaySpeeds[i];
        snowPositions[offset] += snowDrifts[i] * delta
          + (Math.sin(swayPhase) - Math.sin(previousSwayPhase)) * snowSwayAmplitudes[i]
          + ambientWind * (0.25 + snowDepths[i] * 0.75) * delta;
        if (snowPositions[offset + 1] < snowBottomBounds[i]) {
          snowPositions[offset + 1] = snowTopBounds[i];
          snowPositions[offset] = (Math.random() * 2 - 1) * snowHorizontalBounds[i];
        }
        if (snowPositions[offset] < -snowHorizontalBounds[i]) snowPositions[offset] = snowHorizontalBounds[i];
        else if (snowPositions[offset] > snowHorizontalBounds[i]) snowPositions[offset] = -snowHorizontalBounds[i];
      }
      snowGeometry.attributes.position.needsUpdate = true;
    }
    updateDecorationPositions();
    renderer.render(world, camera);
  }

  const music = new Audio("assets/audio/background.mp3");
  music.loop = true;
  music.preload = "metadata";
  music.volume = 0.5;
  let musicEnabled = true;
  try {
    musicEnabled = localStorage.getItem("christmas-music-enabled") !== "false";
  } catch (_) {}
  const updateMusicButton = (enabled) => {
    musicButton.setAttribute("aria-pressed", String(enabled));
    musicButton.setAttribute("aria-label", enabled ? "Tắt nhạc Noel" : "Bật nhạc Noel");
    musicButton.title = enabled ? "Tắt nhạc Noel" : "Bật nhạc Noel";
  };
  const setMusicEnabled = (enabled) => {
    musicEnabled = enabled;
    try {
      localStorage.setItem("christmas-music-enabled", String(enabled));
    } catch (_) {}
    updateMusicButton(enabled);
  };
  const playMusic = () => {
    if (!musicEnabled) return;
    music.play().catch(() => {
      updateMusicButton(true);
      announce("Nhạc sẽ tự bật sau khi bạn chạm hoặc nhấn vào trang.");
    });
  };
  music.addEventListener("play", () => {
    if (musicEnabled) updateMusicButton(true);
  });
  music.addEventListener("pause", () => {
    if (!musicEnabled) updateMusicButton(false);
  });
  musicButton.addEventListener("click", () => {
    if (musicEnabled) {
      setMusicEnabled(false);
      music.pause();
    } else {
      setMusicEnabled(true);
      playMusic();
    }
  });
  const unlockMusic = () => {
    if (!musicEnabled || !music.paused) return;
    playMusic();
  };
  window.addEventListener("keydown", unlockMusic, { once: true });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      music.pause();
    } else {
      playMusic();
    }
  });
  updateMusicButton(musicEnabled);
  if (musicEnabled) playMusic();

  const wishMessages = [
    "Chúc cô gái đáng yêu luôn rạng rỡ, tự tin và gặp thật nhiều điều tốt đẹp trong mùa Giáng Sinh này.",
    "Mong em có một mùa Noel ấm áp, ngập tràn tiếng cười, yêu thương và những món quà bất ngờ.",
    "Chúc cô gái nhỏ luôn xinh tươi, mạnh mẽ và biến những ước mơ đẹp nhất thành hiện thực.",
    "Mong mỗi ngày của em đều lấp lánh niềm vui như ánh đèn trên cây thông đêm nay.",
    "Chúc em luôn được yêu thương, trân trọng và có thật nhiều người tốt đồng hành.",
    "Mong mùa đông này mang đến cho em bình yên, những cái ôm ấm áp và kỷ niệm thật đẹp.",
    "Chúc cô gái tuyệt vời luôn tin vào bản thân và tỏa sáng theo cách riêng của mình.",
    "Mong mọi điều em mong ước sẽ dần thành hiện thực, bắt đầu bằng một mùa Noel thật vui.",
    "Chúc em luôn giữ nụ cười trên môi, trái tim ấm áp và thật nhiều may mắn.",
    "Mong ngày lễ của em ngọt ngào như chocolate nóng và rực rỡ như một trời ánh sao.",
    "Chúc em có thêm nhiều chuyến đi vui, trải nghiệm mới và khoảnh khắc đáng nhớ.",
    "Gửi em một lời chúc thật dịu dàng: luôn hạnh phúc, bình an và được là chính mình."
  ];
  let nextWishIndex = 0;
  const showNextWish = () => {
    wishMessage.textContent = wishMessages[nextWishIndex];
    nextWishIndex = (nextWishIndex + 1) % wishMessages.length;
    wishModal.hidden = false;
    wishClose.focus({ preventScroll: true });
  };
  const closeWish = () => {
    wishModal.hidden = true;
    canvas.focus({ preventScroll: true });
  };
  wishClose.addEventListener("click", closeWish);
  wishThanks.addEventListener("click", closeWish);
  wishModal.addEventListener("click", (event) => {
    if (event.target === wishModal) closeWish();
  });
  wishModal.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closeWish();
      return;
    }
    if (event.key !== "Tab") return;
    const focusables = [wishClose, wishThanks];
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (event.shiftKey && (document.activeElement === first || !wishModal.contains(document.activeElement))) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && (document.activeElement === last || !wishModal.contains(document.activeElement))) {
      event.preventDefault();
      first.focus();
    }
  });

  canvas.addEventListener("pointerdown", (event) => {
    dragging = true;
    dragMoved = false;
    lastPointerX = event.clientX;
    lastPointerY = event.clientY;
    lastPointerTime = event.timeStamp;
    pointerVelocity = 0;
    canvas.setPointerCapture?.(event.pointerId);
  });
  canvas.addEventListener("pointermove", (event) => {
    if (!dragging) return;
    if (Math.hypot(event.clientX - lastPointerX, event.clientY - lastPointerY) > 5) dragMoved = true;
    const delta = event.clientX - lastPointerX;
    dragAngle += delta * 0.012;
    const deltaTime = Math.max(0.016, Math.min(0.08, (event.timeStamp - lastPointerTime) / 1000));
    const velocity = Math.max(-7, Math.min(7, delta * 0.012 / deltaTime));
    pointerVelocity = pointerVelocity * 0.55 + velocity * 0.45;
    lastPointerX = event.clientX;
    lastPointerY = event.clientY;
    lastPointerTime = event.timeStamp;
  });
  canvas.addEventListener("pointerup", (event) => {
    dragging = false;
    if (canvas.hasPointerCapture?.(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
  });
  canvas.addEventListener("pointercancel", () => { dragging = false; });
  canvas.addEventListener("click", (event) => {
    if (dragMoved) {
      dragMoved = false;
      return;
    }
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hit = raycaster.intersectObjects([...ornamentObjects, star, ...bulbs, ...giftMeshes], true)[0];
    if (!hit) return;
    const object = hit.object;
    if (giftMeshes.includes(object)) {
      showNextWish();
      return;
    }
    if (object === star || ornamentObjects.includes(object)) setDecorationState(object, !object.userData.active);
  });
  canvas.addEventListener("keydown", (event) => {
    if ((event.key === "Enter" || event.key === " ") && !event.repeat) {
      event.preventDefault();
      showNextWish();
    }
  });

  decorations.forEach((decoration) => decoration.addEventListener("click", () => {
    const active = decoration.getAttribute("aria-pressed") !== "true";
    const item = decoration.dataset.item.split(" ")[0];
    const target = item === "star" ? star : ornamentObjects[{ gold: 0, blue: 9, red: 18 }[item]];
    if (target) setDecorationState(target, active, decoration);
  }));

  document.addEventListener("visibilitychange", () => {
    hidden = document.hidden;
    lastTime = performance.now();
    if (hidden) stopAnimation();
    else startAnimation();
  });
  window.addEventListener("resize", queueResize, { passive: true });
  window.addEventListener("orientationchange", queueResize, { passive: true });
  reducedMotion.addEventListener?.("change", () => {
    if (reducedMotion.matches) {
      playing = false;
      stopAnimation();
      renderer.render(world, camera);
    } else {
      playing = true;
      startAnimation();
    }
  });
  window.addEventListener("pagehide", (event) => {
    if (event.persisted) return;
    disposed = true;
    cancelAnimationFrame(frame);
    music.pause();
    renderer.dispose();
    shadowTexture.dispose();
    world.traverse((object) => {
      if (object.geometry) object.geometry.dispose();
      if (object.material) {
        if (Array.isArray(object.material)) object.material.forEach((material) => material.dispose());
        else object.material.dispose();
      }
    });
  });

  await yieldToBrowser();
  resize();
  scene.classList.add("scene--ready");
  renderer.render(world, camera);
  window.__christmasPerformance.readyAt = performance.now();
  window.__christmasPerformance.readyMs = Math.round(window.__christmasPerformance.readyAt - window.__christmasPerformance.initStartedAt);
  window.__christmasPerformance.firstContentAt = performance.now();
  updateLoader("Khung cảnh đã sẵn sàng");
  if (sceneLoader) {
    sceneLoader.classList.add("is-ready");
  }
  startAnimation();
  };

  requestAnimationFrame(() => {
    setTimeout(() => {
      initialize();
    }, 0);
  });
})();
