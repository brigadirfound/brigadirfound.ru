import { useEffect, useRef } from "react";
import * as THREE from "three";

const CORE_VERT = /* glsl */ `
  uniform float uTime;
  uniform vec2 uPointer;
  varying vec3 vNormalW;
  varying vec3 vViewDir;
  varying float vDisp;

  float harmonic(vec3 p, float t) {
    float n1 = sin(p.x * 2.6 + t * 0.9) * cos(p.y * 2.4 - t * 0.7) * sin(p.z * 2.5 + t * 0.6);
    float n2 = sin(p.y * 4.8 - t * 1.3 + p.x * 1.9) * cos(p.z * 4.4 + t * 1.1) * 0.42;
    float n3 = cos((p.x + p.y + p.z) * 3.4 - t * 1.6) * 0.25;
    return (n1 + n2 + n3) * 0.14;
  }

  void main() {
    vec3 dir = normalize(position);
    float d = harmonic(dir, uTime);
    vec3 displaced = position + dir * d;

    // Приближённая нормаль по касательным для чистого блика и френеля.
    float eps = 0.04;
    vec3 up = abs(dir.y) < 0.95 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
    vec3 t1 = normalize(cross(up, dir));
    vec3 t2 = cross(dir, t1);
    vec3 p1 = normalize(dir + t1 * eps);
    vec3 p2 = normalize(dir + t2 * eps);
    vec3 dp1 = (p1 * (length(position) + harmonic(p1, uTime))) - displaced;
    vec3 dp2 = (p2 * (length(position) + harmonic(p2, uTime))) - displaced;
    vec3 nLocal = normalize(cross(dp1, dp2));
    if (dot(nLocal, dir) < 0.0) nLocal = -nLocal;

    vec4 worldPos = modelMatrix * vec4(displaced, 1.0);
    vNormalW = normalize(mat3(modelMatrix) * nLocal);
    vViewDir = normalize(cameraPosition - worldPos.xyz);
    vDisp = d;

    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const CORE_FRAG = /* glsl */ `
  uniform float uTime;
  varying vec3 vNormalW;
  varying vec3 vViewDir;
  varying float vDisp;

  void main() {
    vec3 N = normalize(vNormalW);
    vec3 V = normalize(vViewDir);
    float ndotv = clamp(dot(N, V), 0.0, 1.0);
    float fresnel = pow(1.0 - ndotv, 2.75);

    vec3 L1 = normalize(vec3(2.2, 2.6, 2.4));
    vec3 L2 = normalize(vec3(-2.6, -1.2, 1.4));
    float diff1 = max(dot(N, L1), 0.0);
    float diff2 = max(dot(N, L2), 0.0);
    float spec1 = pow(max(dot(reflect(-L1, N), V), 0.0), 36.0);
    float spec2 = pow(max(dot(reflect(-L2, N), V), 0.0), 20.0);

    vec3 obsidian = vec3(0.042, 0.04, 0.072);
    vec3 violet = vec3(0.49, 0.27, 0.96);
    vec3 cyan = vec3(0.22, 0.74, 0.98);
    vec3 lime = vec3(0.83, 1.0, 0.18);

    float ridge = smoothstep(-0.08, 0.16, vDisp);
    vec3 base = obsidian + violet * (diff2 * 0.28 + 0.08) + cyan * (diff1 * 0.18);
    vec3 rimColor = mix(violet, mix(cyan, lime, smoothstep(0.35, 0.9, ridge + 0.25 * sin(uTime * 0.8))), fresnel);

    vec3 color = base;
    color += rimColor * fresnel * 1.45;
    color += lime * spec1 * 0.72 * (0.45 + 0.55 * ridge);
    color += cyan * spec2 * 0.35;
    color += lime * smoothstep(0.11, 0.22, vDisp) * 0.24;

    gl_FragColor = vec4(color, 0.96);
  }
`;

const POINT_VERT = /* glsl */ `
  attribute float aSize;
  attribute vec3 aColor;
  attribute float aPhase;
  uniform float uTime;
  uniform float uPixelRatio;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vColor = aColor;
    vAlpha = 0.45 + 0.55 * sin(uTime * 1.4 + aPhase);
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize * uPixelRatio * (18.0 / max(-mvPos.z, 1.0));
    gl_Position = projectionMatrix * mvPos;
  }
`;

const POINT_FRAG = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    float dist = length(gl_PointCoord - vec2(0.5));
    if (dist > 0.5) discard;
    float core = smoothstep(0.5, 0.08, dist);
    float glow = pow(core, 1.8);
    gl_FragColor = vec4(vColor, glow * vAlpha);
  }
`;

export default function HeroScene3D() {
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
      return;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.className = "h-full w-full block select-none touch-none";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 40);
    camera.position.set(0, 0, 7.4);

    const root = new THREE.Group();
    scene.add(root);

    // 1. Органическое морфящееся ядро с френелем в палитре сайта.
    const coreGeo = new THREE.SphereGeometry(1.16, 96, 96);
    const coreUniforms = {
      uTime: { value: 0 },
      uPointer: { value: new THREE.Vector2(0, 0) },
    };
    const coreMat = new THREE.ShaderMaterial({
      vertexShader: CORE_VERT,
      fragmentShader: CORE_FRAG,
      uniforms: coreUniforms,
      transparent: true,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    root.add(coreMesh);

    // 2. Геодезическая решётка + светящиеся узлы нейросети.
    const cageSource = new THREE.IcosahedronGeometry(1.56, 2);
    const cageEdges = new THREE.EdgesGeometry(cageSource);
    const cageMat = new THREE.LineBasicMaterial({
      color: 0xd4ff2e,
      transparent: true,
      opacity: 0.22,
    });
    const cageMesh = new THREE.LineSegments(cageEdges, cageMat);
    root.add(cageMesh);

    const posAttr = cageSource.attributes.position;
    const uniqueVerts: number[] = [];
    const seen = new Set<string>();
    for (let i = 0; i < posAttr.count; i++) {
      const x = posAttr.getX(i);
      const y = posAttr.getY(i);
      const z = posAttr.getZ(i);
      const key = `${x.toFixed(2)},${y.toFixed(2)},${z.toFixed(2)}`;
      if (!seen.has(key)) {
        seen.add(key);
        uniqueVerts.push(x, y, z);
      }
    }
    const nodeCount = uniqueVerts.length / 3;
    const nodeGeo = new THREE.BufferGeometry();
    nodeGeo.setAttribute("position", new THREE.Float32BufferAttribute(uniqueVerts, 3));
    const nodeSizes = new Float32Array(nodeCount);
    const nodeColors = new Float32Array(nodeCount * 3);
    const nodePhases = new Float32Array(nodeCount);
    const limeCol = new THREE.Color(0xd4ff2e);
    const violetCol = new THREE.Color(0x9b6bff);
    const cyanCol = new THREE.Color(0x38bdf8);
    for (let i = 0; i < nodeCount; i++) {
      nodeSizes[i] = i % 4 === 0 ? 4.4 : 2.8;
      const c = i % 3 === 0 ? limeCol : i % 3 === 1 ? cyanCol : violetCol;
      nodeColors[i * 3] = c.r;
      nodeColors[i * 3 + 1] = c.g;
      nodeColors[i * 3 + 2] = c.b;
      nodePhases[i] = i * 0.7;
    }
    nodeGeo.setAttribute("aSize", new THREE.BufferAttribute(nodeSizes, 1));
    nodeGeo.setAttribute("aColor", new THREE.BufferAttribute(nodeColors, 3));
    nodeGeo.setAttribute("aPhase", new THREE.BufferAttribute(nodePhases, 1));
    const pointUniforms = {
      uTime: { value: 0 },
      uPixelRatio: { value: dpr },
    };
    const nodeMat = new THREE.ShaderMaterial({
      vertexShader: POINT_VERT,
      fragmentShader: POINT_FRAG,
      uniforms: pointUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const nodePoints = new THREE.Points(nodeGeo, nodeMat);
    cageMesh.add(nodePoints);

    // 3. Три гироскопических орбитальных кольца со спутниками.
    const ringConfigs = [
      { radius: 1.98, tube: 0.0085, color: 0xd4ff2e, opacity: 0.45, tilt: [1.18, 0.35, 0.2], speed: 0.32, satColor: 0xd4ff2e },
      { radius: 2.34, tube: 0.0065, color: 0x8b5cf6, opacity: 0.42, tilt: [-0.92, 0.7, -0.3], speed: -0.24, satColor: 0x38bdf8 },
      { radius: 2.68, tube: 0.0045, color: 0xe2e8f0, opacity: 0.18, tilt: [0.32, -1.12, 0.45], speed: 0.16, satColor: 0xd4ff2e },
    ];
    const rings: { group: THREE.Group; speed: number; sat: THREE.Mesh; radius: number }[] = [];
    const satGeo = new THREE.SphereGeometry(0.055, 16, 16);
    const disposables: (THREE.BufferGeometry | THREE.Material)[] = [
      coreGeo,
      coreMat,
      cageSource,
      cageEdges,
      cageMat,
      nodeGeo,
      nodeMat,
      satGeo,
    ];

    ringConfigs.forEach((cfg, idx) => {
      const group = new THREE.Group();
      group.rotation.set(cfg.tilt[0], cfg.tilt[1], cfg.tilt[2]);
      const rGeo = new THREE.TorusGeometry(cfg.radius, cfg.tube, 12, 128);
      const rMat = new THREE.MeshBasicMaterial({
        color: cfg.color,
        transparent: true,
        opacity: cfg.opacity,
      });
      const rMesh = new THREE.Mesh(rGeo, rMat);
      group.add(rMesh);

      const sMat = new THREE.MeshBasicMaterial({ color: cfg.satColor });
      const sat = new THREE.Mesh(satGeo, sMat);
      sat.position.set(cfg.radius, 0, 0);
      group.add(sat);

      // Второй встречный мини-спутник для баланса орбиты.
      const sat2 = new THREE.Mesh(satGeo, sMat);
      sat2.scale.setScalar(0.65);
      sat2.position.set(-cfg.radius * Math.cos(idx), -cfg.radius * Math.sin(idx), 0);
      group.add(sat2);

      root.add(group);
      rings.push({ group, speed: cfg.speed, sat, radius: cfg.radius });
      disposables.push(rGeo, rMat, sMat);
    });

    // 4. Глубокое поле орбитальных частиц вокруг скульптуры.
    const dustCount = 240;
    const dustGeo = new THREE.BufferGeometry();
    const dustPos = new Float32Array(dustCount * 3);
    const dustSizes = new Float32Array(dustCount);
    const dustColors = new Float32Array(dustCount * 3);
    const dustPhases = new Float32Array(dustCount);
    const whiteCol = new THREE.Color(0xf8fafc);

    for (let i = 0; i < dustCount; i++) {
      const u = (i + 0.5) / dustCount;
      const theta = Math.acos(1 - 2 * u);
      const phi = Math.PI * (1 + Math.sqrt(5)) * i;
      const r = 1.9 + ((i * 73) % 100) / 100 * 1.55;
      dustPos[i * 3] = r * Math.sin(theta) * Math.cos(phi);
      dustPos[i * 3 + 1] = r * Math.sin(theta) * Math.sin(phi);
      dustPos[i * 3 + 2] = r * Math.cos(theta);
      dustSizes[i] = 1.4 + ((i * 37) % 10) * 0.26;
      const c = i % 5 === 0 ? limeCol : i % 3 === 0 ? violetCol : i % 4 === 0 ? cyanCol : whiteCol;
      dustColors[i * 3] = c.r;
      dustColors[i * 3 + 1] = c.g;
      dustColors[i * 3 + 2] = c.b;
      dustPhases[i] = i * 0.53;
    }
    dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
    dustGeo.setAttribute("aSize", new THREE.BufferAttribute(dustSizes, 1));
    dustGeo.setAttribute("aColor", new THREE.BufferAttribute(dustColors, 3));
    dustGeo.setAttribute("aPhase", new THREE.BufferAttribute(dustPhases, 1));
    const dustMat = new THREE.ShaderMaterial({
      vertexShader: POINT_VERT,
      fragmentShader: POINT_FRAG,
      uniforms: pointUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const dustPoints = new THREE.Points(dustGeo, dustMat);
    root.add(dustPoints);
    disposables.push(dustGeo, dustMat);

    const resize = () => {
      const rect = container.getBoundingClientRect();
      const w = Math.max(1, Math.floor(rect.width));
      const h = Math.max(1, Math.floor(rect.height));
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    // Мягкий параллакс от мыши + возможность вращать скульптуру перетаскиванием.
    let targetX = 0;
    let targetY = 0;
    let dragRotY = 0;
    let dragRotX = 0;
    let velY = 0;
    let velX = 0;
    let dragging = false;
    let lastPx = 0;
    let lastPy = 0;

    const onWindowMove = (e: PointerEvent) => {
      targetX = (e.clientX / window.innerWidth - 0.5) * 2;
      targetY = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    const onDown = (e: PointerEvent) => {
      dragging = true;
      lastPx = e.clientX;
      lastPy = e.clientY;
      renderer.domElement.setPointerCapture(e.pointerId);
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastPx;
      const dy = e.clientY - lastPy;
      lastPx = e.clientX;
      lastPy = e.clientY;
      velY = dx * 0.008;
      velX = dy * 0.008;
      dragRotY += velY;
      dragRotX += velX;
    };
    const onUp = (e: PointerEvent) => {
      dragging = false;
      if (renderer.domElement.hasPointerCapture(e.pointerId)) {
        renderer.domElement.releasePointerCapture(e.pointerId);
      }
    };

    window.addEventListener("pointermove", onWindowMove, { passive: true });
    renderer.domElement.addEventListener("pointerdown", onDown);
    renderer.domElement.addEventListener("pointermove", onMove);
    renderer.domElement.addEventListener("pointerup", onUp);
    renderer.domElement.addEventListener("pointercancel", onUp);

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let visible = true;
    const io = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 },
    );
    io.observe(container);

    let rafId = 0;
    const clock = new THREE.Clock();
    let elapsed = 0;

    const renderFrame = (dt: number) => {
      elapsed += dt;
      coreUniforms.uTime.value = elapsed;
      pointUniforms.uTime.value = elapsed;

      if (!dragging) {
        velY *= 0.94;
        velX *= 0.94;
        dragRotY += velY;
        dragRotX += velX;
      }

      const desiredY = dragRotY + targetX * 0.35;
      const desiredX = dragRotX + targetY * 0.25;
      root.rotation.y += (desiredY - root.rotation.y) * 0.06;
      root.rotation.x += (desiredX - root.rotation.x) * 0.06;

      coreMesh.rotation.y = elapsed * 0.22;
      coreMesh.rotation.x = Math.sin(elapsed * 0.3) * 0.18;

      cageMesh.rotation.y = -elapsed * 0.14;
      cageMesh.rotation.z = elapsed * 0.09;

      dustPoints.rotation.y = elapsed * 0.05;
      dustPoints.rotation.x = Math.sin(elapsed * 0.15) * 0.08;

      rings.forEach((ring, i) => {
        ring.group.rotation.z += dt * ring.speed;
        const angle = elapsed * (0.75 + i * 0.25) * (i % 2 === 0 ? 1 : -1);
        ring.sat.position.set(Math.cos(angle) * ring.radius, Math.sin(angle) * ring.radius, 0);
      });

      renderer.render(scene, camera);
    };

    if (reduceMotion) {
      renderFrame(0.8);
    } else {
      const loop = () => {
        rafId = window.requestAnimationFrame(loop);
        if (!visible || document.hidden) {
          clock.getDelta();
          return;
        }
        const dt = Math.min(clock.getDelta(), 0.05);
        renderFrame(dt);
      };
      rafId = window.requestAnimationFrame(loop);
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("pointermove", onWindowMove);
      renderer.domElement.removeEventListener("pointerdown", onDown);
      renderer.domElement.removeEventListener("pointermove", onMove);
      renderer.domElement.removeEventListener("pointerup", onUp);
      renderer.domElement.removeEventListener("pointercancel", onUp);
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="relative h-full w-full cursor-grab active:cursor-grabbing"
      aria-hidden="true"
      title="Покрутите 3D-сцену мышкой"
    />
  );
}
