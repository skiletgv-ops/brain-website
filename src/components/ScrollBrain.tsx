import { useEffect, useRef } from "react";
import * as THREE from "three";

/**
 * BrainZoom / ScrollBrain
 * ------------------------------------------------------------------
 * Replaces the 56MB mp4 background with a live Three.js particle brain:
 *  - A point cloud shaped like a brain (two wrinkled hemispheres + stem)
 *  - A sparse neural "web" of connecting lines between nearby points
 *  - A handful of pulsing "hotspot" particles (matches the red flares
 *    in the reference video)
 *  - Camera dollies IN and the mesh slowly rotates as the user scrolls,
 *    so at scroll-top you see the whole brain, and by scroll-bottom
 *    you're immersed inside the neural mesh — same beat as the video.
 *
 * Colors are read live from your CSS variables --ember / --ember-hot
 * (falling back to sane defaults), so it stays on-brand automatically.
 *
 * Usage is unchanged: <BrainZoom /> once, near the top of the page,
 * rendered as a fixed full-viewport layer behind your content.
 * ------------------------------------------------------------------
 */

const REDUCE_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

// Fewer particles on small / low-power screens.
function getParticleBudget() {
  const w = typeof window !== "undefined" ? window.innerWidth : 1920;
  if (w < 640) return { points: 900, connectionSources: 220 };
  if (w < 1100) return { points: 1500, connectionSources: 360 };
  return { points: 2200, connectionSources: 520 };
}

function readCssColor(varName: string, fallback: string): THREE.Color {
  if (typeof window === "undefined") return new THREE.Color(fallback);
  const raw = getComputedStyle(document.documentElement)
    .getPropertyValue(varName)
    .trim();
  try {
    return new THREE.Color(raw || fallback);
  } catch {
    return new THREE.Color(fallback);
  }
}

// Deterministic pseudo-random (so the shape doesn't reshuffle on re-render)
function mulberry32(seed: number) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Builds a brain-ish point cloud:
 * two squashed, wrinkled hemisphere lobes side by side with a gap
 * (the longitudinal fissure), plus a short stem beneath.
 */
function buildBrainPoints(count: number, rng: () => number) {
  const positions = new Float32Array(count * 3);
  const seeds = new Float32Array(count);
  const hot = new Float32Array(count);
  const sizes = new Float32Array(count);

  const hotspotIndices = new Set<number>();
  const hotspotCount = Math.round(count * 0.055);
  while (hotspotIndices.size < hotspotCount) {
    hotspotIndices.add(Math.floor(rng() * count));
  }

  for (let i = 0; i < count; i++) {
    // Fibonacci sphere for even distribution
    const k = i + 0.5;
    const phi = Math.acos(1 - (2 * k) / count);
    const theta = Math.PI * (1 + Math.sqrt(5)) * k;

    let x = Math.sin(phi) * Math.cos(theta);
    let y = Math.cos(phi);
    let z = Math.sin(phi) * Math.sin(theta);

    // Squash into a brain-like ovoid (wider than tall, flatter back)
    x *= 1.15;
    y *= 0.92;
    z *= 0.88;

    // Push into two hemisphere lobes with a central gap
    const side = x >= 0 ? 1 : -1;
    x = side * (Math.abs(x) * 0.9 + 0.08);

    // Organic wrinkle noise (cheap 3-octave sine field, deterministic)
    const n =
      Math.sin(x * 5.1 + rng() * 0.001) * 0.05 +
      Math.sin(y * 7.3 + z * 4.2) * 0.045 +
      Math.sin(z * 6.7 + x * 3.1) * 0.04;
    x += n * 0.6;
    y += n * 0.5;
    z += n;

    // Flatten the bottom slightly + add a brain-stem tail for ~4% of points
    if (rng() < 0.04 && y < -0.4) {
      y -= rng() * 0.5;
      x *= 0.25;
      z *= 0.25;
    }

    positions[i * 3] = x * 1.6;
    positions[i * 3 + 1] = y * 1.6 + 0.15;
    positions[i * 3 + 2] = z * 1.6;

    seeds[i] = rng() * Math.PI * 2;
    hot[i] = hotspotIndices.has(i) ? 1 : 0;
    sizes[i] = hot[i] ? 3.2 + rng() * 1.6 : 1.6 + rng() * 1.4;
  }

  return { positions, seeds, hot, sizes };
}

/** Nearest-neighbour line connections among a subset of points (brute force, one-time). */
function buildConnections(
  positions: Float32Array,
  totalPoints: number,
  sourceCount: number,
  neighborsPerPoint: number,
  rng: () => number
) {
  const sourceIdx: number[] = [];
  const used = new Set<number>();
  while (sourceIdx.length < Math.min(sourceCount, totalPoints)) {
    const idx = Math.floor(rng() * totalPoints);
    if (!used.has(idx)) {
      used.add(idx);
      sourceIdx.push(idx);
    }
  }

  const linePositions: number[] = [];

  for (const a of sourceIdx) {
    const ax = positions[a * 3];
    const ay = positions[a * 3 + 1];
    const az = positions[a * 3 + 2];

    // find nearest neighborsPerPoint among sourceIdx
    const dists: Array<[number, number]> = [];
    for (const b of sourceIdx) {
      if (a === b) continue;
      const dx = ax - positions[b * 3];
      const dy = ay - positions[b * 3 + 1];
      const dz = az - positions[b * 3 + 2];
      dists.push([dx * dx + dy * dy + dz * dz, b]);
    }
    dists.sort((p, q) => p[0] - q[0]);

    for (let n = 0; n < Math.min(neighborsPerPoint, dists.length); n++) {
      const [distSq, b] = dists[n];
      if (distSq > 0.35) continue; // skip far pairs, keeps mesh sparse/clean
      linePositions.push(
        ax,
        ay,
        az,
        positions[b * 3],
        positions[b * 3 + 1],
        positions[b * 3 + 2]
      );
    }
  }

  return new Float32Array(linePositions);
}

const POINTS_VERTEX_SHADER = /* glsl */ `
  attribute float aSeed;
  attribute float aHot;
  attribute float aSize;
  uniform float uTime;
  varying float vHot;
  varying float vAlpha;

  void main() {
    vHot = aHot;
    vec3 pos = position;
    vec3 dir = normalize(position + 0.0001);
    pos += dir * sin(uTime * 0.35 + aSeed) * 0.035;

    float pulse = mix(1.0, 0.55 + 0.45 * sin(uTime * 2.2 + aSeed * 3.0), aHot);
    vAlpha = pulse;

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_PointSize = aSize * pulse * (260.0 / max(-mvPosition.z, 0.001));
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const POINTS_FRAGMENT_SHADER = /* glsl */ `
  precision mediump float;
  varying float vHot;
  varying float vAlpha;
  uniform vec3 uColorBase;
  uniform vec3 uColorHot;

  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    float d = length(uv);
    float alpha = smoothstep(0.5, 0.0, d) * vAlpha;
    if (alpha < 0.01) discard;
    vec3 color = mix(uColorBase, uColorHot, vHot);
    gl_FragColor = vec4(color, alpha);
  }
`;

export default function BrainZoom() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      // No WebGL available — silently fall back to the CSS background only.
      return;
    }

    const prefersReducedMotion = window.matchMedia(REDUCE_MOTION_QUERY).matches;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      50,
      window.innerWidth / window.innerHeight,
      0.05,
      50
    );
    camera.position.set(0, 0, 6.2);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);

    const { points: pointCount, connectionSources } = getParticleBudget();
    const rng = mulberry32(1337);
    const { positions, seeds, hot, sizes } = buildBrainPoints(pointCount, rng);

    const pointsGeometry = new THREE.BufferGeometry();
    pointsGeometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    pointsGeometry.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 1));
    pointsGeometry.setAttribute("aHot", new THREE.BufferAttribute(hot, 1));
    pointsGeometry.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));

    const colorBase = readCssColor("--brain-particle", "#8fb4ff");
    const colorHot = readCssColor("--ember-hot", "#ff6a3d");

    const pointsMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uColorBase: { value: colorBase },
        uColorHot: { value: colorHot },
      },
      vertexShader: POINTS_VERTEX_SHADER,
      fragmentShader: POINTS_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const brainPoints = new THREE.Points(pointsGeometry, pointsMaterial);
    scene.add(brainPoints);

    const linePositions = buildConnections(positions, pointCount, connectionSources, 3, rng);
    const lineGeometry = new THREE.BufferGeometry();
    lineGeometry.setAttribute("position", new THREE.BufferAttribute(linePositions, 3));
    const lineMaterial = new THREE.LineBasicMaterial({
      color: colorBase,
      transparent: true,
      opacity: 0.12,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const brainLines = new THREE.LineSegments(lineGeometry, lineMaterial);
    scene.add(brainLines);

    const group = new THREE.Group();
    group.add(brainPoints, brainLines);
    scene.add(group);

    // ---- scroll-driven state ----
    let targetProgress = 0;
    let progress = 0;

    const onScroll = () => {
      const max = document.body.scrollHeight - window.innerHeight;
      targetProgress = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    const onResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener("resize", onResize);

    const clock = new THREE.Clock();
    let raf = 0;

    const animate = () => {
      const dt = clock.getDelta();
      const t = clock.elapsedTime;

      progress += (targetProgress - progress) * 0.06;

      // Camera dolly: wide brain view -> immersed inside the mesh
      camera.position.z = THREE.MathUtils.lerp(6.2, 0.65, progress);
      camera.fov = THREE.MathUtils.lerp(50, 68, progress);
      camera.updateProjectionMatrix();

      // Slow ambient rotation, speeding up slightly with scroll
      const baseSpin = prefersReducedMotion ? 0.03 : 0.09;
      group.rotation.y += dt * (baseSpin + progress * 0.12);
      group.rotation.x = THREE.MathUtils.lerp(0, 0.25, progress) + Math.sin(t * 0.15) * 0.03;

      // Lines fade in as we get closer (matches the video's mesh close-up)
      lineMaterial.opacity = THREE.MathUtils.lerp(0.08, 0.32, progress);

      pointsMaterial.uniforms.uTime.value = prefersReducedMotion ? t * 0.2 : t;

      renderer.render(scene, camera);
      raf = requestAnimationFrame(animate);
    };
    animate();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      pointsGeometry.dispose();
      pointsMaterial.dispose();
      lineGeometry.dispose();
      lineMaterial.dispose();
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="fixed inset-0 -z-10 pointer-events-none"
    />
  );
}