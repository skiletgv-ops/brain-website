import { useEffect, useRef } from "react";
import * as THREE from "three";

export default function BrainZoom() {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setClearColor(0x000000, 0);
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x02040a, 0.05);

    const camera = new THREE.PerspectiveCamera(
      55,
      window.innerWidth / window.innerHeight,
      0.01,
      200
    );
    camera.position.set(0, 0, 7);

    // Procedural brain shape
    const brainRadius = (nx: number, ny: number, nz: number) => {
      const g =
        Math.sin(nx * 6.1 + ny * 3.3) * 0.06 +
        Math.sin(ny * 7.7 + nz * 4.1) * 0.05 +
        Math.sin(nz * 5.3 + nx * 6.7) * 0.05 +
        Math.sin((nx + ny + nz) * 11.0) * 0.03;
      const fissure = -Math.exp(-nx * nx * 40) * 0.12;
      const shape = 1.0 + Math.abs(nz) * 0.05 - Math.abs(ny) * 0.05;
      return 1.6 * shape + g + fissure;
    };

    const toBrain = (v: THREE.Vector3, out: THREE.Vector3) => {
      const r = brainRadius(v.x, v.y, v.z);
      out.set(v.x * r * 1.0, v.y * r * 0.9, v.z * r * 1.15);
      return out;
    };

    // Particle counts
    const surfaceCount = 22000;
    const volumeCount = 6000;
    const totalCount = surfaceCount + volumeCount;
    const positions = new Float32Array(totalCount * 3);
    const colors = new Float32Array(totalCount * 3);
    const sizes = new Float32Array(totalCount);
    const tmpV = new THREE.Vector3();
    const tmpO = new THREE.Vector3();
    const cSurface = new THREE.Color(0x2d6bd6);
    const cDeep = new THREE.Color(0x1a3a8a);
    const cHot = new THREE.Color(0x4fa3ff);

    // Surface layer
    for (let i = 0; i < surfaceCount; i++) {
      const u = Math.random() * 2 - 1;
      const t = Math.random() * Math.PI * 2;
      const s = Math.sqrt(1 - u * u);
      tmpV.set(s * Math.cos(t), s * Math.sin(t), u);
      toBrain(tmpV, tmpO);
      const jitter = (Math.random() - 0.3) * 0.04;
      tmpO.multiplyScalar(1 + jitter);
      positions[i * 3] = tmpO.x;
      positions[i * 3 + 1] = tmpO.y;
      positions[i * 3 + 2] = tmpO.z;
      const mix = Math.random();
      const c = cSurface.clone().lerp(cHot, mix * 0.35);
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
      sizes[i] = 0.014 + Math.random() * 0.02;
    }

    // Volume layer
    for (let i = 0; i < volumeCount; i++) {
      const idx = surfaceCount + i;
      let x = 0,
        y = 0,
        z = 0,
        r2 = 2;
      while (r2 > 1) {
        x = Math.random() * 2 - 1;
        y = Math.random() * 2 - 1;
        z = Math.random() * 2 - 1;
        r2 = x * x + y * y + z * z;
      }
      const len = Math.sqrt(r2) || 1;
      tmpV.set(x / len, y / len, z / len);
      const outerR = brainRadius(tmpV.x, tmpV.y, tmpV.z);
      const innerR = outerR * (0.3 + Math.random() * 0.65);
      positions[idx * 3] = tmpV.x * innerR * 1.0;
      positions[idx * 3 + 1] = tmpV.y * innerR * 0.9;
      positions[idx * 3 + 2] = tmpV.z * innerR * 1.15;
      const c = cDeep.clone().lerp(cSurface, Math.random() * 0.6);
      colors[idx * 3] = c.r;
      colors[idx * 3 + 1] = c.g;
      colors[idx * 3 + 2] = c.b;
      sizes[idx] = 0.02 + Math.random() * 0.03;
    }

    const brainGeo = new THREE.BufferGeometry();
    brainGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    brainGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    brainGeo.setAttribute("size", new THREE.BufferAttribute(sizes, 1));

    const brainMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: renderer.getPixelRatio() },
        uSizeScale: { value: 1 },
      },
      vertexShader: `
        attribute float size;
        varying vec3 vColor;
        uniform float uPixelRatio;
        uniform float uSizeScale;
        void main() {
          vColor = color;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = size * uSizeScale * uPixelRatio * (320.0 / -mv.z);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        void main() {
          vec2 uv = gl_PointCoord - 0.5;
          float d = length(uv);
          if (d > 0.5) discard;
          float a = smoothstep(0.5, 0.0, d);
          gl_FragColor = vec4(vColor, a);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexColors: true,
    });

    const brain = new THREE.Points(brainGeo, brainMat);
    scene.add(brain);

    // Neurons
    const neuronCount = 260;
    const neuronPos: THREE.Vector3[] = [];
    for (let i = 0; i < neuronCount; i++) {
      let x = 0,
        y = 0,
        z = 0,
        r2 = 2;
      while (r2 > 1) {
        x = Math.random() * 2 - 1;
        y = Math.random() * 2 - 1;
        z = Math.random() * 2 - 1;
        r2 = x * x + y * y + z * z;
      }
      const len = Math.sqrt(r2) || 1;
      tmpV.set(x / len, y / len, z / len);
      const outerR = brainRadius(tmpV.x, tmpV.y, tmpV.z);
      const rr = outerR * (0.15 + Math.random() * 0.85);
      neuronPos.push(
        new THREE.Vector3(
          tmpV.x * rr,
          tmpV.y * rr * 0.9,
          tmpV.z * rr * 1.15
        )
      );
    }

    const nGeo = new THREE.BufferGeometry();
    const nPos = new Float32Array(neuronCount * 3);
    for (let i = 0; i < neuronCount; i++) {
      nPos[i * 3] = neuronPos[i].x;
      nPos[i * 3 + 1] = neuronPos[i].y;
      nPos[i * 3 + 2] = neuronPos[i].z;
    }
    nGeo.setAttribute("position", new THREE.BufferAttribute(nPos, 3));

    const nMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: renderer.getPixelRatio() },
      },
      vertexShader: `
        uniform float uTime;
        uniform float uPixelRatio;
        varying float vPulse;
        void main() {
          float seed = position.x * 13.1 + position.y * 7.3 + position.z * 5.7;
          float p = 0.5 + 0.5 * sin(uTime * 2.0 + seed);
          vPulse = p;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = (4.0 + p * 5.0) * uPixelRatio * (30.0 / -mv.z);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        varying float vPulse;
        void main() {
          vec2 uv = gl_PointCoord - 0.5;
          float d = length(uv);
          if (d > 0.5) discard;
          float a = smoothstep(0.5, 0.0, d);
          vec3 col = mix(vec3(1.0, 0.35, 0.05), vec3(1.0, 0.85, 0.4), vPulse);
          gl_FragColor = vec4(col, a * (0.6 + vPulse * 0.6));
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const neurons = new THREE.Points(nGeo, nMat);
    scene.add(neurons);

    // Synapses
    const linkPairs: [number, number][] = [];
    const maxDist = 0.75;
    for (let i = 0; i < neuronCount; i++) {
      const dists: { j: number; d: number }[] = [];
      for (let j = 0; j < neuronCount; j++) {
        if (j === i) continue;
        const d = neuronPos[i].distanceTo(neuronPos[j]);
        if (d < maxDist) dists.push({ j, d });
      }
      dists.sort((a, b) => a.d - b.d);
      for (let k = 0; k < Math.min(3, dists.length); k++) {
        const j = dists[k].j;
        if (j > i) linkPairs.push([i, j]);
      }
    }

    const linkGeo = new THREE.BufferGeometry();
    const linkVerts = new Float32Array(linkPairs.length * 2 * 3);
    const linkSeed = new Float32Array(linkPairs.length * 2);
    for (let i = 0; i < linkPairs.length; i++) {
      const [a, b] = linkPairs[i];
      const A = neuronPos[a];
      const B = neuronPos[b];
      linkVerts[i * 6] = A.x;
      linkVerts[i * 6 + 1] = A.y;
      linkVerts[i * 6 + 2] = A.z;
      linkVerts[i * 6 + 3] = B.x;
      linkVerts[i * 6 + 4] = B.y;
      linkVerts[i * 6 + 5] = B.z;
      const s = Math.random() * 10;
      linkSeed[i * 2] = s;
      linkSeed[i * 2 + 1] = s + 0.5;
    }
    linkGeo.setAttribute("position", new THREE.BufferAttribute(linkVerts, 3));
    linkGeo.setAttribute("aSeed", new THREE.BufferAttribute(linkSeed, 1));

    const linkMat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 } },
      vertexShader: `
        attribute float aSeed;
        varying float vSeed;
        void main() {
          vSeed = aSeed;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        varying float vSeed;
        void main() {
          float pulse = 0.5 + 0.5 * sin(uTime * 1.8 + vSeed);
          vec3 col = mix(vec3(1.0, 0.30, 0.05), vec3(1.0, 0.75, 0.35), pulse);
          gl_FragColor = vec4(col, 0.22 + pulse * 0.45);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const links = new THREE.LineSegments(linkGeo, linkMat);
    scene.add(links);

    // Interaction
    let targetP = 0;
    let scrollP = 0;
    const onScroll = () => {
      const max = Math.max(1, document.body.scrollHeight - window.innerHeight);
      targetP = Math.min(1, Math.max(0, window.scrollY / max));
    };

    let mx = 0,
      my = 0;
    const onMouse = (e: MouseEvent) => {
      mx = (e.clientX / window.innerWidth) * 2 - 1;
      my = (e.clientY / window.innerHeight) * 2 - 1;
    };

    const onResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
      brainMat.uniforms.uPixelRatio.value = renderer.getPixelRatio();
      nMat.uniforms.uPixelRatio.value = renderer.getPixelRatio();
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("mousemove", onMouse);
    window.addEventListener("resize", onResize);
    onScroll();

    const clock = new THREE.Clock();
    let raf = 0;
    const animate = () => {
      const dt = clock.getDelta();
      const t = clock.elapsedTime;
      scrollP += (targetP - scrollP) * Math.min(1, dt * 5);
      const camZ = 7 - scrollP * 7.9;
      camera.position.x = mx * 0.4;
      camera.position.y = -my * 0.3;
      camera.position.z = camZ;
      camera.lookAt(mx * 0.2, -my * 0.15, camZ - 2);
      brain.rotation.y = t * 0.06 + scrollP * 1.6;
      brain.rotation.x = Math.sin(t * 0.15) * 0.15 - scrollP * 0.4;
      neurons.rotation.copy(brain.rotation);
      links.rotation.copy(brain.rotation);
      brainMat.uniforms.uTime.value = t;
      brainMat.uniforms.uSizeScale.value = 1 + scrollP * 1.2;
      nMat.uniforms.uTime.value = t;
      linkMat.uniforms.uTime.value = t;
      renderer.render(scene, camera);
      raf = requestAnimationFrame(animate);
    };
    animate();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("mousemove", onMouse);
      window.removeEventListener("resize", onResize);
      brainGeo.dispose();
      brainMat.dispose();
      nGeo.dispose();
      nMat.dispose();
      linkGeo.dispose();
      linkMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode) {
        renderer.domElement.parentNode.removeChild(renderer.domElement);
      }
    };
  }, []);

  return <div ref={mountRef} id="scene-fixed" aria-hidden="true" />;
}