// Interactive 3D hero background for the Tensor RE Tool homepage.
// Uses Three.js from a CDN. Skipped for reduced-motion and coarse pointers.
// Renders a rotating wireframe torus knot + floating neon particles behind the hero.

import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const finePointer = window.matchMedia("(pointer: fine)");

function isDark() {
  return document.documentElement.dataset.theme === "dark";
}

function accentColor() {
  return isDark() ? 0x00f0ff : 0x5a63c9;
}

function magentaColor() {
  return isDark() ? 0xff00e5 : 0x9a63c9;
}

function init() {
  const hero = document.querySelector(".hero, .home-hero");
  if (!hero || reduceMotion.matches) return;

  // Container
  const container = document.createElement("div");
  container.className = "hero-3d";
  container.setAttribute("aria-hidden", "true");
  hero.prepend(container);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 100);
  camera.position.z = 6;

  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  container.appendChild(renderer.domElement);
  renderer.domElement.style.width = "100%";
  renderer.domElement.style.height = "100%";
  renderer.domElement.style.display = "block";

  // Torus knot wireframe
  const knotGeo = new THREE.TorusKnotGeometry(1.2, 0.35, 128, 16);
  const knotMat = new THREE.MeshBasicMaterial({
    color: accentColor(),
    wireframe: true,
    transparent: true,
    opacity: 0.3,
  });
  const knot = new THREE.Mesh(knotGeo, knotMat);
  scene.add(knot);

  // Keep the knot clear of the headline: off to the side on wide screens,
  // and out of the way of the text on narrow ones, where only the particle
  // field is left behind the copy.
  const layout = () => {
    const wide = window.innerWidth >= 60 * 16;
    knot.visible = wide;
    knot.scale.setScalar(0.75);
    knot.position.set(3.8, 1.4, 0);
  };
  layout();

  // Particle field
  const particleCount = 400;
  const positions = new Float32Array(particleCount * 3);
  const colors = new Float32Array(particleCount * 3);
  const c1 = new THREE.Color(accentColor());
  const c2 = new THREE.Color(magentaColor());
  for (let i = 0; i < particleCount; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 12;
    positions[i * 3 + 1] = (Math.random() - 0.5) * 8;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 8;
    const t = Math.random();
    const c = c1.clone().lerp(c2, t);
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  pGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  const pMat = new THREE.PointsMaterial({
    size: 0.04,
    vertexColors: true,
    transparent: true,
    opacity: 0.8,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const particles = new THREE.Points(pGeo, pMat);
  scene.add(particles);

  // Resize handling
  const resize = () => {
    const w = container.clientWidth || hero.clientWidth;
    const h = container.clientHeight || hero.clientHeight;
    camera.aspect = w / Math.max(h, 1);
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    layout();
  };
  resize();
  window.addEventListener("resize", resize);

  // Mouse interaction
  let targetRotX = 0;
  let targetRotY = 0;
  let curRotX = 0;
  let curRotY = 0;
  if (finePointer.matches) {
    window.addEventListener(
      "pointermove",
      (e) => {
        targetRotY = (e.clientX / window.innerWidth - 0.5) * 1.2;
        targetRotX = (e.clientY / window.innerHeight - 0.5) * 0.8;
      },
      { passive: true },
    );
  }

  let raf = 0;
  const animate = () => {
    curRotX += (targetRotX - curRotX) * 0.05;
    curRotY += (targetRotY - curRotY) * 0.05;
    knot.rotation.x += 0.003 + curRotX * 0.01;
    knot.rotation.y += 0.005 + curRotY * 0.01;
    particles.rotation.y += 0.001;
    particles.rotation.x += 0.0005;
    renderer.render(scene, camera);
    raf = requestAnimationFrame(animate);
  };
  animate();

  // Theme change: update colors
  window.addEventListener("website-theme-change", () => {
    knotMat.color.set(accentColor());
    // rebuild particle colors
    const c1n = new THREE.Color(accentColor());
    const c2n = new THREE.Color(magentaColor());
    const colArr = particles.geometry.attributes.color.array;
    for (let i = 0; i < particleCount; i++) {
      const c = c1n.clone().lerp(c2n, Math.random());
      colArr[i * 3] = c.r;
      colArr[i * 3 + 1] = c.g;
      colArr[i * 3 + 2] = c.b;
    }
    particles.geometry.attributes.color.needsUpdate = true;
  });

  // Reduced motion cleanup
  reduceMotion.addEventListener("change", (ev) => {
    if (ev.matches) {
      cancelAnimationFrame(raf);
      renderer.dispose();
      container.remove();
    }
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  init();
}
