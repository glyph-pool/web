/**
 * Glyph Node — the hero sculpture.
 *
 * The GLB is generated from `scene/glyph-node.sculta` with Sculta. This module
 * owns all WebGL work: one perspective camera, a transparent canvas, a custom
 * ink/metal fragment shader, restrained pointer parallax, and a slow orbit of
 * the machined rings. It is loaded only in the browser by HeroScene.svelte.
 */

import * as THREE from 'three';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import fragmentShader from './shaders/glyph.frag.glsl?raw';
import vertexShader from './shaders/glyph.vert.glsl?raw';

export type GlyphSceneOptions = {
  host: HTMLElement;
  canvas: HTMLCanvasElement;
  modelUrl: string;
  mobile?: boolean;
  capture?: boolean;
  /** Force the ink (0) or paper (1) ground instead of reading CSS. */
  ground?: number;
  signal?: AbortSignal;
};

export type GlyphSceneHandle = {
  dispose: () => void;
};

type MaterialPreset = {
  color: string;
  metalness: number;
  roughness: number;
  edge: number;
  transmission: number;
  accentEnvironment: number;
};

const PRESETS: Record<string, MaterialPreset> = {
  titanium: {
    color: '#c7c0b1',
    metalness: 0.7,
    roughness: 0.3,
    edge: 0.045,
    transmission: 0.05,
    accentEnvironment: 0,
  },
  alloy: {
    color: '#d8d0c0',
    metalness: 0.92,
    roughness: 0.2,
    edge: 0.035,
    transmission: 0.04,
    accentEnvironment: 0,
  },
  graphite: {
    color: '#363635',
    metalness: 0.7,
    roughness: 0.35,
    edge: 0.16,
    transmission: 0.02,
    accentEnvironment: 0.1,
  },
  cobalt: {
    color: '#1d3fd8',
    metalness: 0.82,
    roughness: 0.18,
    edge: 0.7,
    transmission: 0.42,
    accentEnvironment: 1,
  },
};

const FALLBACK_ACCENT = '#1d39d6';

// Sculta exports Z-up as glTF Y-up; after the stand rotation these become the
// local spin axes of the three hoops (the mesh vertices are already baked).
const RING_AXES: Record<string, [number, number, number]> = {
  halo: [0, Math.cos(THREE.MathUtils.degToRad(24)), Math.sin(THREE.MathUtils.degToRad(24))],
  halo_inlay: [0, Math.cos(THREE.MathUtils.degToRad(24)), Math.sin(THREE.MathUtils.degToRad(24))],
  orbit_a: [Math.sin(THREE.MathUtils.degToRad(18)), 0, -Math.cos(THREE.MathUtils.degToRad(18))],
  orbit_b: [-Math.sin(THREE.MathUtils.degToRad(38)), 0, -Math.cos(THREE.MathUtils.degToRad(38))],
};

const RING_SPEEDS: Record<string, number> = {
  halo: 0.034,
  halo_inlay: 0.034,
  orbit_a: -0.058,
  orbit_b: 0.044,
};

const START_YAW = -0.22;
const START_PITCH = 0.055;

/** Walks ancestors until an opaque background decides light or ink ground. */
function groundKind(start: HTMLElement): number {
  let node: HTMLElement | null = start;
  while (node) {
    const background = window.getComputedStyle(node).backgroundColor;
    const match = background.match(/rgba?\(([^)]+)\)/);
    if (match) {
      const parts = match[1].split(',').map((part) => Number.parseFloat(part));
      const alpha = parts.length > 3 ? parts[3] : 1;
      if (alpha > 0.5) {
        const [r = 0, g = 0, b = 0] = parts;
        const luminance = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
        return luminance > 0.45 ? 1 : 0;
      }
    }
    node = node.parentElement;
  }
  return 0;
}

function accentColor(start: HTMLElement): THREE.Color {
  const declared = window.getComputedStyle(start).getPropertyValue('--hero-scene-accent').trim();
  const color = new THREE.Color();
  try {
    color.setStyle(declared || FALLBACK_ACCENT, THREE.SRGBColorSpace);
  } catch {
    color.setStyle(FALLBACK_ACCENT, THREE.SRGBColorSpace);
  }
  return color;
}

export async function createGlyphScene(options: GlyphSceneOptions): Promise<GlyphSceneHandle> {
  const { host, canvas, modelUrl, mobile = false, capture = false, signal } = options;

  if (signal?.aborted) throw new DOMException('Scene aborted', 'AbortError');

  const ground = options.ground ?? groundKind(host);
  const accent = accentColor(host);

  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: !mobile && !capture,
    premultipliedAlpha: true,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: capture,
  });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.01, 20);
  const loader = new GLTFLoader();

  const shared = {
    uTime: { value: capture ? 6 : 0 },
    uAccent: { value: accent },
    uGround: { value: ground },
    uGrain: { value: capture ? 0.008 : 0.012 },
    uDither: { value: 1.0 },
  };

  const materials: THREE.ShaderMaterial[] = [];

  function makeMaterial(preset: MaterialPreset): THREE.ShaderMaterial {
    const material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: {
        ...shared,
        uBaseColor: { value: new THREE.Color().setStyle(preset.color, THREE.SRGBColorSpace) },
        uMetalness: { value: preset.metalness },
        uRoughness: { value: preset.roughness },
        uAccentStrength: { value: preset.edge },
        uTransmission: { value: preset.transmission },
        uAccentEnv: { value: preset.accentEnvironment },
      },
      toneMapped: true,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    });
    materials.push(material);
    return material;
  }

  let gltf: GLTF;
  try {
    gltf = await loader.loadAsync(modelUrl);
  } catch (error) {
    renderer.dispose();
    throw error;
  }

  if (signal?.aborted) {
    renderer.dispose();
    throw new DOMException('Scene aborted', 'AbortError');
  }

  const model = gltf.scene;
  model.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return;
    const original = Array.isArray(child.material) ? child.material[0] : child.material;
    const key = (original?.name ?? '').toLowerCase();
    const preset = PRESETS[key] ?? PRESETS.titanium;
    child.material = makeMaterial(preset);
    child.geometry.computeBoundingSphere();
    child.frustumCulled = true;
    original?.dispose();
  });

  // Ink linework: hard machined edges become thin dark contours on paper.
  const lineMaterial = new THREE.LineBasicMaterial({
    color: ground ? 0x181818 : 0xd6d1c5,
    transparent: true,
    opacity: ground ? 0.42 : 0.24,
    depthWrite: false,
    toneMapped: false,
  });
  const lineGeometries: THREE.BufferGeometry[] = [];
  model.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return;
    const edges = new THREE.EdgesGeometry(child.geometry, 18);
    lineGeometries.push(edges);
    const lines = new THREE.LineSegments(edges, lineMaterial);
    lines.renderOrder = 2;
    child.add(lines);
  });

  // Centre the exported assembly on its own bounds before posing it.
  model.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(model);
  const centre = bounds.getCenter(new THREE.Vector3());
  model.position.sub(centre);

  const stand = new THREE.Group();
  stand.rotation.x = Math.PI / 2; // Sculta Z-up -> face the camera.
  stand.add(model);

  const root = new THREE.Group();
  root.add(stand);
  scene.add(root);

  root.rotation.x = START_PITCH;
  root.rotation.y = START_YAW;
  root.updateMatrixWorld(true);

  // Collect world-space vertices once so the camera can fit the actual
  // projected silhouette (the wide orbit has a large depth; a bounding
  // sphere would make the sculpture read much too small).
  const fitPoints: THREE.Vector3[] = [];
  const vertex = new THREE.Vector3();
  model.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return;
    const positions = child.geometry.getAttribute('position');
    for (let index = 0; index < positions.count; index += 1) {
      vertex.fromBufferAttribute(positions, index).applyMatrix4(child.matrixWorld);
      fitPoints.push(vertex.clone());
    }
  });

  const ringNodes: { node: THREE.Object3D; axis: THREE.Vector3; speed: number }[] = [];
  for (const [name, presetAxis] of Object.entries(RING_AXES)) {
    const node = model.getObjectByName(name);
    if (!node) continue;
    ringNodes.push({
      node,
      axis: new THREE.Vector3(...presetAxis).normalize(),
      speed: RING_SPEEDS[name] ?? 0,
    });
  }

  let disposed = false;
  let running = false;
  let raf = 0;
  let lastFrame = 0;
  let lastUpdate = 0;
  let introElapsed = capture ? 10_000 : 0;
  let revealed = false;
  let intersecting = false;
  let resizeObserver: ResizeObserver | null = null;

  const pointer = { x: 0, y: 0 };
  const pointerTarget = { x: 0, y: 0 };

  function frameCamera(): void {
    const width = Math.max(1, host.clientWidth);
    const height = Math.max(1, host.clientHeight);
    camera.aspect = width / height;

    let distance = 0.7;
    const projected = new THREE.Vector3();
    for (let pass = 0; pass < 3; pass += 1) {
      camera.position.set(0, distance * 0.06, distance);
      camera.lookAt(0, 0.004, 0);
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();

      let extent = 0;
      for (const point of fitPoints) {
        projected.copy(point).project(camera);
        extent = Math.max(extent, Math.abs(projected.x), Math.abs(projected.y));
      }
      distance *= extent / 0.92;
    }

    camera.position.set(0, distance * 0.06, distance);
    camera.lookAt(0, 0.004, 0);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }

  function resize(): void {
    if (disposed) return;
    const width = Math.max(1, host.clientWidth);
    const height = Math.max(1, host.clientHeight);
    const maxDpr = mobile ? 1.35 : 1.75;
    const maxPixels = mobile ? 900_000 : 1_650_000;
    const pixelBudget = Math.sqrt(maxPixels / Math.max(1, width * height));
    const dpr = Math.max(0.75, Math.min(window.devicePixelRatio || 1, maxDpr, pixelBudget));

    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height, false);
    frameCamera();
    if (host.clientWidth > 2 && host.clientHeight > 2) {
      renderer.render(scene, camera);
      reveal();
    }
  }

  function reveal(): void {
    if (revealed || disposed) return;
    revealed = true;
    if (!capture) host.dataset.ready = 'true';
  }

  function tick(now: number): void {
    if (!running || disposed) return;
    raf = window.requestAnimationFrame(tick);

    if (mobile && !capture && now - lastFrame < 30) return;
    lastFrame = now;

    const delta = Math.min(0.05, Math.max(0, (now - lastUpdate) / 1000));
    lastUpdate = now;
    introElapsed += delta * 1000;
    const introProgress = Math.min(introElapsed / 1800, 1);
    const intro = capture ? 1 : 1 - (1 - introProgress) ** 5;
    const time = capture ? 6 : now / 1000;

    pointer.x += (pointerTarget.x - pointer.x) * Math.min(1, delta * 4.5);
    pointer.y += (pointerTarget.y - pointer.y) * Math.min(1, delta * 4.5);

    const idleYaw = Math.sin(time * ((Math.PI * 2) / 26)) * 0.028;
    const idlePitch = Math.sin(time * ((Math.PI * 2) / 37) + 1.1) * 0.014;
    const idleRoll = Math.sin(time * ((Math.PI * 2) / 31) + 2.2) * 0.01;

    root.rotation.y = START_YAW + (1 - intro) * 0.17 + pointer.x * 0.085 + idleYaw;
    root.rotation.x = START_PITCH + (1 - intro) * 0.12 - pointer.y * 0.045 + idlePitch;
    root.rotation.z = idleRoll * intro;
    const scale = 0.955 + 0.045 * intro;
    root.scale.setScalar(scale);
    root.position.y = Math.sin(time * 0.23) * 0.004 * intro;

    if (!capture) {
      for (const ring of ringNodes) {
        ring.node.rotateOnAxis(ring.axis, ring.speed * delta);
      }
      shared.uTime.value = time;
    }

    renderer.render(scene, camera);
    reveal();
  }

  function start(): void {
    if (running || disposed || host.clientWidth <= 2 || host.clientHeight <= 2) return;
    running = true;
    lastUpdate = performance.now();
    lastFrame = 0;
    raf = window.requestAnimationFrame(tick);
  }

  function stop(): void {
    running = false;
    if (raf) window.cancelAnimationFrame(raf);
    raf = 0;
  }

  function onIntersection(entries: IntersectionObserverEntry[]): void {
    const entry = entries[0];
    if (!entry) return;
    intersecting = entry.isIntersecting;
    if (intersecting && !document.hidden) start();
    else stop();
  }

  function onVisibility(): void {
    if (document.hidden) stop();
    else if (intersecting) start();
  }

  function onPointerMove(event: PointerEvent): void {
    if (mobile || event.pointerType === 'touch' || capture) return;
    const rect = host.getBoundingClientRect();
    const inside =
      event.clientX >= rect.left &&
      event.clientX <= rect.right &&
      event.clientY >= rect.top &&
      event.clientY <= rect.bottom;
    if (!inside || rect.width === 0 || rect.height === 0) {
      pointerTarget.x = 0;
      pointerTarget.y = 0;
      return;
    }
    pointerTarget.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointerTarget.y = ((event.clientY - rect.top) / rect.height) * 2 - 1;
  }

  function onPointerLeave(): void {
    pointerTarget.x = 0;
    pointerTarget.y = 0;
  }

  let failed = false;

  function onContextLost(event: Event): void {
    event.preventDefault();
    failed = true;
    stop();
    host.dataset.ready = 'false';
    host.dataset.failed = 'true';
  }

  function dispose(): void {
    if (disposed) return;
    disposed = true;
    stop();
    resizeObserver?.disconnect();
    observer.disconnect();
    window.removeEventListener('visibilitychange', onVisibility);
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerleave', onPointerLeave);
    document.removeEventListener('pointerleave', onPointerLeave);
    signal?.removeEventListener('abort', abort);
    canvas.removeEventListener('webglcontextlost', onContextLost);
    host.removeAttribute('data-ready');
    model.traverse((child) => {
      if (child instanceof THREE.Mesh) child.geometry.dispose();
      if (child instanceof THREE.LineSegments) child.geometry.dispose();
    });
    for (const geometry of lineGeometries) geometry.dispose();
    lineMaterial.dispose();
    for (const material of materials) material.dispose();
    renderer.dispose();
    if (!failed) renderer.forceContextLoss();
  }

  // Attach lifecycle before the first frame so a fast unmount is safe.
  const observer = new IntersectionObserver(onIntersection, { rootMargin: '140px 0px' });
  observer.observe(host);
  resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(host);
  window.addEventListener('visibilitychange', onVisibility);
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('pointerleave', onPointerLeave, { passive: true });
  document.addEventListener('pointerleave', onPointerLeave, { passive: true });
  canvas.addEventListener('webglcontextlost', onContextLost, false);

  const abort = () => dispose();
  if (signal) {
    if (signal.aborted) abort();
    else signal.addEventListener('abort', abort, { once: true });
  }

  resize();

  const rect = host.getBoundingClientRect();
  const onScreen =
    rect.bottom > -140 &&
    rect.top < window.innerHeight + 140 &&
    rect.right > 0 &&
    rect.left < window.innerWidth;
  if (onScreen && !document.hidden) {
    intersecting = true;
    start();
  } else {
    // Draw the rest frame so the canvas is not blank if it enters view paused.
    renderer.render(scene, camera);
    reveal();
  }

  if (!capture && window.matchMedia('(prefers-reduced-motion: reduce)').matches) stop();

  return { dispose };
}
