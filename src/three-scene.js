import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

// Helper to create crisp high-DPI canvas texture for 3D billboard labels
function createLabelTexture(title, subtitle = "", color = "#00f59b", bg = "#0d131f") {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext("2d");

  // Border & Glow Background
  ctx.fillStyle = bg;
  ctx.strokeStyle = color;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(8, 8, 496, 144, 28);
  ctx.fill();
  ctx.stroke();

  // Status Indicator Dot
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(46, 80, 16, 0, Math.PI * 2);
  ctx.fill();

  // Title Text
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 36px 'Inter', sans-serif";
  ctx.fillText(title, 82, 74);

  // Subtitle / R:R Tag
  if (subtitle) {
    ctx.fillStyle = color;
    ctx.font = "bold 26px 'JetBrains Mono', monospace";
    ctx.fillText(subtitle, 82, 118);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = THREE.LinearFilter;
  return texture;
}

// Convert Lat/Lng to 3D Cartesian coordinates on sphere
function latLngToVector3(lat, lng, radius) {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lng + 180) * (Math.PI / 180);
  return new THREE.Vector3(
    -(radius * Math.sin(phi) * Math.cos(theta)),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  );
}

/**
 * 3D GLOBAL MARKET LIQUIDITY & 1:7 SIGNAL SPHERE
 * Renders real-time interactive 3D Globe with trading session nodes,
 * liquidity flow curves, and active 1:7 buy/sell signal beacons.
 */
export function initMarketGlobe(container, signals = []) {
  if (!container) return { dispose: () => {} };

  const width = container.clientWidth || 400;
  const height = container.clientHeight || 340;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
  camera.position.set(0, 1.5, 7.2);

  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  container.innerHTML = "";
  container.appendChild(renderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.05;
  controls.enableZoom = true;
  controls.minDistance = 4.5;
  controls.maxDistance = 14;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 0.8;

  // Globe Root Group
  const globe = new THREE.Group();
  scene.add(globe);

  // Core Dark Sphere (Deep void black with subtle ocean glow)
  const sphereGeo = new THREE.SphereGeometry(2.2, 48, 48);
  const sphereMat = new THREE.MeshPhongMaterial({
    color: 0x090e18,
    emissive: 0x050810,
    specular: 0x00f59b,
    shininess: 30,
    transparent: true,
    opacity: 0.95,
  });
  const coreMesh = new THREE.Mesh(sphereGeo, sphereMat);
  globe.add(coreMesh);

  // Outer Tech Wireframe Grid
  const wireGeo = new THREE.IcosahedronGeometry(2.28, 3);
  const wireMat = new THREE.MeshBasicMaterial({
    color: 0x1f2e4a,
    wireframe: true,
    transparent: true,
    opacity: 0.45,
  });
  const wireMesh = new THREE.Mesh(wireGeo, wireMat);
  globe.add(wireMesh);

  // Surface Dot Matrix Points (simulating landmasses/data nodes)
  const dotCount = 650;
  const dotGeo = new THREE.BufferGeometry();
  const dotPositions = new Float32Array(dotCount * 3);
  for (let i = 0; i < dotCount; i++) {
    const phi = Math.acos(-1 + (2 * i) / dotCount);
    const theta = Math.sqrt(dotCount * Math.PI) * phi;
    const r = 2.22;
    dotPositions[i * 3] = r * Math.cos(theta) * Math.sin(phi);
    dotPositions[i * 3 + 1] = r * Math.sin(theta) * Math.sin(phi);
    dotPositions[i * 3 + 2] = r * Math.cos(phi);
  }
  dotGeo.setAttribute("position", new THREE.BufferAttribute(dotPositions, 3));
  const dotMat = new THREE.PointsMaterial({
    color: 0x3d5a80,
    size: 0.045,
    transparent: true,
    opacity: 0.75,
  });
  const dots = new THREE.Points(dotGeo, dotMat);
  globe.add(dots);

  // Orbiting Liquidity Equator Rings
  const ringGeo1 = new THREE.TorusGeometry(2.85, 0.015, 16, 100);
  const ringMat1 = new THREE.MeshBasicMaterial({ color: 0x00f59b, transparent: true, opacity: 0.45 });
  const ring1 = new THREE.Mesh(ringGeo1, ringMat1);
  ring1.rotation.x = Math.PI / 2.3;
  globe.add(ring1);

  const ringGeo2 = new THREE.TorusGeometry(3.15, 0.012, 16, 100);
  const ringMat2 = new THREE.MeshBasicMaterial({ color: 0x2979ff, transparent: true, opacity: 0.35 });
  const ring2 = new THREE.Mesh(ringGeo2, ringMat2);
  ring2.rotation.x = -Math.PI / 3;
  globe.add(ring2);

  // Major Financial Trading Hubs
  const tradingHubs = [
    { name: "New York (Wall St)", lat: 40.71, lng: -74.0, volume: "High", color: 0x2979ff },
    { name: "London (FX Hub)", lat: 51.5, lng: -0.12, volume: "Highest", color: 0x00f59b },
    { name: "Tokyo (Asian Session)", lat: 35.67, lng: 139.65, volume: "High", color: 0xffd15c },
    { name: "Frankfurt (ECB)", lat: 50.11, lng: 8.68, volume: "Medium", color: 0x9d4edd },
    { name: "Hong Kong (Asia Flow)", lat: 22.31, lng: 114.16, volume: "High", color: 0x00f59b },
    { name: "Mumbai (NSE/BSE)", lat: 19.07, lng: 72.87, volume: "Growing", color: 0xff8c00 },
  ];

  tradingHubs.forEach((hub) => {
    const pos = latLngToVector3(hub.lat, hub.lng, 2.22);

    // Glowing city dot
    const pinGeo = new THREE.SphereGeometry(0.065, 12, 12);
    const pinMat = new THREE.MeshBasicMaterial({ color: hub.color });
    const pin = new THREE.Mesh(pinGeo, pinMat);
    pin.position.copy(pos);
    globe.add(pin);

    // Pulsing aura ring
    const auraGeo = new THREE.RingGeometry(0.06, 0.12, 16);
    const auraMat = new THREE.MeshBasicMaterial({ color: hub.color, side: THREE.DoubleSide, transparent: true, opacity: 0.6 });
    const aura = new THREE.Mesh(auraGeo, auraMat);
    aura.position.copy(pos);
    aura.lookAt(new THREE.Vector3(0, 0, 0));
    globe.add(aura);
  });

  // Active 1:7 Signal Beacons with floating holographic badges
  const sampleSignals = signals.length > 0 ? signals.slice(0, 5) : [
    { asset: "XAU/USD", type: "BUY", rr: "1:7.4 R:R", lat: 30, lng: -40, color: "#00f59b" },
    { asset: "NVDA", type: "BUY", rr: "1:7.2 R:R", lat: 37, lng: -122, color: "#00f59b" },
    { asset: "EUR/USD", type: "SELL", rr: "1:7.8 R:R", lat: 48, lng: 2, color: "#ff3b69" },
    { asset: "GBP/JPY", type: "BUY", rr: "1:7.1 R:R", lat: 35, lng: 135, color: "#00f59b" },
  ];

  sampleSignals.forEach((sig) => {
    const pos = latLngToVector3(sig.lat, sig.lng, 2.25);
    const isBuy = sig.type.toUpperCase().includes("BUY");
    const colorHex = isBuy ? 0x00f59b : 0xff3b69;
    const colorStr = isBuy ? "#00f59b" : "#ff3b69";

    // Beacon tower
    const beamGeo = new THREE.CylinderGeometry(0.02, 0.05, 0.8, 8);
    const beamMat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.8 });
    const beam = new THREE.Mesh(beamGeo, beamMat);
    beam.position.copy(pos.clone().multiplyScalar(1.15));
    beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), pos.clone().normalize());
    globe.add(beam);

    // Floating 3D Badge Sprite
    const labelTex = createLabelTexture(`${sig.asset} ${sig.type}`, `Target: ${sig.rr}`, colorStr);
    const spriteMat = new THREE.SpriteMaterial({ map: labelTex, transparent: true });
    const sprite = new THREE.Sprite(spriteMat);
    sprite.scale.set(1.4, 0.45, 1);
    sprite.position.copy(pos.clone().multiplyScalar(1.35));
    globe.add(sprite);
  });

  // Lighting
  const ambLight = new THREE.AmbientLight(0xffffff, 0.85);
  scene.add(ambLight);

  const dirLight = new THREE.DirectionalLight(0x00f59b, 1.2);
  dirLight.position.set(5, 6, 6);
  scene.add(dirLight);

  const backLight = new THREE.DirectionalLight(0x2979ff, 1.0);
  backLight.position.set(-6, -4, -5);
  scene.add(backLight);

  // Animation Loop
  let animId;
  const clock = new THREE.Clock();

  function animate() {
    animId = requestAnimationFrame(animate);
    const elapsed = clock.getElapsedTime();

    // Rotate wireframe slightly faster for high-tech feeling
    wireMesh.rotation.y = elapsed * 0.04;
    ring1.rotation.z = elapsed * 0.1;
    ring2.rotation.z = -elapsed * 0.08;

    controls.update();
    renderer.render(scene, camera);
  }

  animate();

  const onResize = () => {
    if (!container) return;
    const w = container.clientWidth || 400;
    const h = container.clientHeight || 340;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  };
  window.addEventListener("resize", onResize);

  return {
    dispose: () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", onResize);
      controls.dispose();
      renderer.dispose();
      if (renderer.domElement && renderer.domElement.parentNode) {
        renderer.domElement.parentNode.removeChild(renderer.domElement);
      }
    },
    toggleAutoRotate: (state) => {
      controls.autoRotate = state !== undefined ? state : !controls.autoRotate;
      return controls.autoRotate;
    },
    resetCamera: () => {
      camera.position.set(0, 1.5, 7.2);
      controls.target.set(0, 0, 0);
    },
  };
}
