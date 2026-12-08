import { useEffect, useRef } from "react";
import * as THREE from "three";

/**
 * Создаёт студийную environment-карту со световыми панелями (softbox)
 * в палитре сайта, чтобы хромированные и стеклянные материалы давали
 * глубокие объёмные отражения вместо плоской заливки.
 */
function buildStudioEnvMap(renderer: THREE.WebGLRenderer): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x282154);

  // Мягкий студийный купол с градиентом (фиолетовый -> индиго -> светлый верх),
  // чтобы металл отражал объёмный свет со всех сторон, а не чёрную пустоту.
  const domeGeo = new THREE.SphereGeometry(18, 32, 24);
  const domeMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    vertexShader: /* glsl */ `
      varying vec3 vPos;
      void main() {
        vPos = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vPos;
      void main() {
        float h = clamp(vPos.y * 0.5 + 0.5, 0.0, 1.0);
        vec3 bottom = vec3(0.14, 0.10, 0.30);
        vec3 mid = vec3(0.36, 0.24, 0.68);
        vec3 top = vec3(0.76, 0.86, 1.0);
        vec3 col = mix(bottom, mid, smoothstep(0.0, 0.55, h));
        col = mix(col, top, smoothstep(0.55, 1.0, h));
        // Лаймовый рефлекс справа-сверху
        float limeSpot = pow(max(dot(normalize(vPos), normalize(vec3(0.75, 0.45, 0.45))), 0.0), 5.0);
        col += vec3(0.83, 1.0, 0.25) * limeSpot * 0.85;
        // Циановый рефлекс снизу-справа
        float cyanSpot = pow(max(dot(normalize(vPos), normalize(vec3(0.4, -0.6, 0.65))), 0.0), 4.0);
        col += vec3(0.25, 0.80, 1.0) * cyanSpot * 0.7;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  envScene.add(new THREE.Mesh(domeGeo, domeMat));

  const panels: { color: number; pos: [number, number, number]; rot: [number, number, number]; size: [number, number] }[] = [
    // Верхний яркий белый софтбокс для чёткого студийного блика
    { color: 0xffffff, pos: [0, 7.5, 3.5], rot: [Math.PI / 2.3, 0, 0], size: [12, 4.2] },
    // Лаймовый акцентный стрип-лайт справа сверху
    { color: 0xd4ff2e, pos: [7, 3.5, 4], rot: [0, -Math.PI / 2.8, 0], size: [7.5, 3.0] },
    // Яркий лавандово-фиолетовый свет слева
    { color: 0xa78bfa, pos: [-7.5, 1.8, 3], rot: [0, Math.PI / 2.2, 0], size: [9, 6] },
    // Холодный циановый заполняющий свет снизу-спереди
    { color: 0x38bdf8, pos: [2, -6.5, 4.5], rot: [-Math.PI / 2.5, 0, 0], size: [8, 3.5] },
    // Фронтальный мягкий свет для высветления передних граней
    { color: 0xe0e7ff, pos: [-1, 1.5, 8], rot: [0, Math.PI, 0], size: [9, 4.5] },
    // Контровой белый сзади-сверху
    { color: 0xf8fafc, pos: [-2, 4, -7], rot: [0, 0, 0], size: [9, 3] },
  ];

  const geos: THREE.BufferGeometry[] = [domeGeo];
  const mats: THREE.Material[] = [domeMat];

  for (const p of panels) {
    const geo = new THREE.PlaneGeometry(p.size[0], p.size[1]);
    const mat = new THREE.MeshBasicMaterial({ color: p.color, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(...p.pos);
    mesh.rotation.set(...p.rot);
    envScene.add(mesh);
    geos.push(geo);
    mats.push(mat);
  }

  const target = pmrem.fromScene(envScene, 0.035);
  geos.forEach((g) => g.dispose());
  mats.forEach((m) => m.dispose());
  pmrem.dispose();
  return target.texture;
}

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
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.28;
    renderer.domElement.className = "block h-full w-full select-none touch-none";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const envMap = buildStudioEnvMap(renderer);
    scene.environment = envMap;

    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 40);
    camera.position.set(0, 0, 9.2);

    // Мягкий полусферный + студийный свет, чтобы тени не проваливались в чёрный
    const hemiLight = new THREE.HemisphereLight(0xe0e7ff, 0x5b21b6, 1.5);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.4);
    keyLight.position.set(4, 6, 5);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xc4b5fd, 1.3);
    fillLight.position.set(-4, 2, 6);
    scene.add(fillLight);

    const limeLight = new THREE.PointLight(0xd4ff2e, 14, 14, 1.6);
    limeLight.position.set(3.2, 2.2, 3.2);
    scene.add(limeLight);

    const violetLight = new THREE.PointLight(0x8b5cf6, 16, 16, 1.5);
    violetLight.position.set(-3.8, -1.6, 2.5);
    scene.add(violetLight);

    const cyanRim = new THREE.PointLight(0x38bdf8, 10, 14, 1.6);
    cyanRim.position.set(0.5, -3.5, -2.5);
    scene.add(cyanRim);

    const root = new THREE.Group();
    scene.add(root);

    const disposables: (THREE.BufferGeometry | THREE.Material | THREE.Texture)[] = [envMap];

    // 1. Главная скульптура: светлый жидкий перламутровый хром + иридесценция (фиолетовый / циан / лайм)
    const knotGeo = new THREE.TorusKnotGeometry(1.08, 0.33, 240, 48, 2, 3);
    const knotMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(0xc7d2fe),
      emissive: new THREE.Color(0x2b1963),
      emissiveIntensity: 0.28,
      metalness: 0.76,
      roughness: 0.16,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      iridescence: 1.0,
      iridescenceIOR: 1.36,
      iridescenceThicknessRange: [220, 620],
      envMapIntensity: 1.75,
    });
    const knotMesh = new THREE.Mesh(knotGeo, knotMat);
    root.add(knotMesh);
    disposables.push(knotGeo, knotMat);

    // 2. Внутренний светящийся кристалл + динамический источник света в центре узла
    const coreGeo = new THREE.OctahedronGeometry(0.42, 1);
    const coreMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(0xd4ff2e),
      emissive: new THREE.Color(0xbef264),
      emissiveIntensity: 1.65,
      metalness: 0.2,
      roughness: 0.15,
      clearcoat: 1,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    root.add(coreMesh);

    const coreLight = new THREE.PointLight(0xd4ff2e, 9, 6.5, 1.8);
    root.add(coreLight);
    disposables.push(coreGeo, coreMat);

    // 3. Два объёмных металлических гироскопических кольца (полированный титан + лаймовые дуги)
    const ringMatDark = new THREE.MeshStandardMaterial({
      color: new THREE.Color(0x94a3b8),
      metalness: 0.86,
      roughness: 0.22,
      envMapIntensity: 1.8,
    });
    const ringAccentMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(0xd4ff2e),
      emissive: new THREE.Color(0xd4ff2e),
      emissiveIntensity: 0.9,
      metalness: 0.6,
      roughness: 0.2,
    });
    const ringCyanMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(0x38bdf8),
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 0.85,
      metalness: 0.6,
      roughness: 0.2,
    });
    disposables.push(ringMatDark, ringAccentMat, ringCyanMat);

    const ring1Group = new THREE.Group();
    ring1Group.rotation.set(1.12, 0.36, 0.15);
    const r1Geo = new THREE.TorusGeometry(2.08, 0.024, 20, 140);
    const r1ArcGeo = new THREE.TorusGeometry(2.08, 0.032, 20, 48, Math.PI * 0.34);
    const r1Mesh = new THREE.Mesh(r1Geo, ringMatDark);
    const r1Arc1 = new THREE.Mesh(r1ArcGeo, ringAccentMat);
    const r1Arc2 = new THREE.Mesh(r1ArcGeo, ringAccentMat);
    r1Arc2.rotation.z = Math.PI;
    ring1Group.add(r1Mesh, r1Arc1, r1Arc2);
    root.add(ring1Group);

    const ring2Group = new THREE.Group();
    ring2Group.rotation.set(-0.88, 0.62, -0.35);
    const r2Geo = new THREE.TorusGeometry(2.44, 0.018, 20, 140);
    const r2ArcGeo = new THREE.TorusGeometry(2.44, 0.026, 20, 40, Math.PI * 0.26);
    const r2Mesh = new THREE.Mesh(r2Geo, ringMatDark);
    const r2Arc = new THREE.Mesh(r2ArcGeo, ringCyanMat);
    ring2Group.add(r2Mesh, r2Arc);
    root.add(ring2Group);
    disposables.push(r1Geo, r1ArcGeo, r2Geo, r2ArcGeo);

    // 4. Орбитальные хрустально-хромированные микро-призмы (настоящие 3D-объекты с бликами)
    const shardGeo = new THREE.OctahedronGeometry(0.085, 0);
    const shardChromeMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(0xdbeafe),
      metalness: 0.96,
      roughness: 0.06,
      clearcoat: 1,
      envMapIntensity: 2.5,
    });
    const shardLimeMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(0xd4ff2e),
      emissive: new THREE.Color(0xd4ff2e),
      emissiveIntensity: 1.1,
      metalness: 0.4,
      roughness: 0.15,
    });
    disposables.push(shardGeo, shardChromeMat, shardLimeMat);

    const shards: { mesh: THREE.Mesh; radius: number; speed: number; yAmp: number; phase: number; tilt: number }[] = [];
    const shardCount = 16;
    for (let i = 0; i < shardCount; i++) {
      const mat = i % 3 === 0 ? shardLimeMat : shardChromeMat;
      const mesh = new THREE.Mesh(shardGeo, mat);
      const scale = 0.5 + ((i * 29) % 10) * 0.085;
      mesh.scale.set(scale * 0.85, scale * 1.35, scale * 0.85);
      root.add(mesh);
      shards.push({
        mesh,
        radius: 2.15 + ((i * 41) % 10) * 0.08,
        speed: (i % 2 === 0 ? 1 : -1) * (0.16 + ((i * 17) % 10) * 0.025),
        yAmp: 0.45 + ((i * 19) % 10) * 0.1,
        phase: (i / shardCount) * Math.PI * 2,
        tilt: ((i * 31) % 10 - 5) * 0.18,
      });
    }

    let baseX = 0;
    let baseY = 0.08;

    const resize = () => {
      const rect = container.getBoundingClientRect();
      const w = Math.max(1, Math.floor(rect.width));
      const h = Math.max(1, Math.floor(rect.height));
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);

      // Вычисляем видимую область в мировых координатах на z = 0,
      // чтобы скульптура всегда была строго по центру правой половины без обрезки краями.
      const vHeight = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
      const vWidth = vHeight * camera.aspect;
      // Макс. радиус колец + призм ~ 2.75 -> подгоняем масштаб с запасом по высоте и ширине правой половины
      const maxHalfW = vWidth * 0.22;
      const maxHalfH = vHeight * 0.4;
      const fitScale = Math.min(1.02, maxHalfW / 2.85, maxHalfH / 2.85);
      root.scale.setScalar(Math.max(0.55, fitScale));
      baseX = vWidth * 0.235;
      baseY = vHeight * 0.015;
      root.position.set(baseX, baseY, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    // Мягкий параллакс + перетаскивание мышкой с инерцией
    let targetX = 0;
    let targetY = 0;
    let dragRotY = 0.25;
    let dragRotX = -0.12;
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
      // Перехватываем вращение только в правой половине экрана, чтобы не мешать тексту и кнопкам слева
      if (e.clientX < window.innerWidth * 0.48) return;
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
      velY = dx * 0.009;
      velX = dy * 0.009;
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

      if (!dragging) {
        velY *= 0.93;
        velX *= 0.93;
        dragRotY += velY;
        dragRotX += velX;
      }

      const desiredY = dragRotY + targetX * 0.42;
      const desiredX = dragRotX + targetY * 0.28;
      root.rotation.y += (desiredY - root.rotation.y) * 0.065;
      root.rotation.x += (desiredX - root.rotation.x) * 0.065;
      root.position.x = baseX;
      root.position.y = baseY + Math.sin(elapsed * 0.9) * 0.09;

      // Плавное кинетическое вращение скульптуры
      knotMesh.rotation.y = elapsed * 0.26;
      knotMesh.rotation.x = elapsed * 0.14;
      knotMesh.rotation.z = Math.sin(elapsed * 0.35) * 0.15;

      // Пульсация внутреннего кристалла
      const pulse = 1 + Math.sin(elapsed * 2.1) * 0.08;
      coreMesh.scale.setScalar(pulse);
      coreMesh.rotation.y = -elapsed * 0.65;
      coreMesh.rotation.x = elapsed * 0.45;
      coreLight.intensity = 8.5 + Math.sin(elapsed * 2.1) * 2.5;

      // Гироскопические кольца
      ring1Group.rotation.z += dt * 0.36;
      ring1Group.rotation.x = 1.12 + Math.sin(elapsed * 0.5) * 0.08;
      ring2Group.rotation.z -= dt * 0.24;
      ring2Group.rotation.y = 0.62 + Math.cos(elapsed * 0.4) * 0.1;

      // Свет плавно скользит по хрому, оживляя отражения
      limeLight.position.x = Math.cos(elapsed * 0.6) * 3.6;
      limeLight.position.y = 2.0 + Math.sin(elapsed * 0.8) * 1.1;

      // Орбитальные призмы
      for (const s of shards) {
        const a = s.phase + elapsed * s.speed;
        s.mesh.position.set(
          Math.cos(a) * s.radius,
          Math.sin(a * 1.3 + s.tilt) * s.yAmp,
          Math.sin(a) * s.radius * 0.88,
        );
        s.mesh.rotation.x = elapsed * 0.9 + s.phase;
        s.mesh.rotation.y = elapsed * 1.1 + s.phase;
      }

      renderer.render(scene, camera);
    };

    if (reduceMotion) {
      renderFrame(0.6);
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
      title="Покрутите 3D-скульптуру мышкой"
    />
  );
}
