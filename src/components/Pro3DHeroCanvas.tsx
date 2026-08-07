import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface Pro3DHeroCanvasProps {
  theme?: 'light' | 'dark';
}

export const Pro3DHeroCanvas: React.FC<Pro3DHeroCanvasProps> = ({ theme = 'dark' }) => {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 500;
    const height = container.clientHeight || 500;

    // 1. Scene & Camera
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 1000);
    camera.position.set(0, 0, 24);

    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.35;
    container.appendChild(renderer.domElement);

    const isDark = theme === 'dark';

    // 2. Procedural Studio Environment Texture
    const envCanvas = document.createElement('canvas');
    envCanvas.width = 512;
    envCanvas.height = 512;
    const envCtx = envCanvas.getContext('2d')!;
    const envGrad = envCtx.createLinearGradient(0, 0, 512, 512);
    envGrad.addColorStop(0, '#818cf8');
    envGrad.addColorStop(0.5, '#4f46e5');
    envGrad.addColorStop(1, '#f472b6');
    envCtx.fillStyle = envGrad;
    envCtx.fillRect(0, 0, 512, 512);

    const envTexture = new THREE.CanvasTexture(envCanvas);
    envTexture.mapping = THREE.EquirectangularReflectionMapping;
    scene.environment = envTexture;

    // 3. Studio Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.7);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0x818cf8, 4.0);
    keyLight.position.set(15, 15, 15);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xf472b6, 3.0);
    fillLight.position.set(-15, -10, 10);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 3.5);
    rimLight.position.set(0, 20, -15);
    scene.add(rimLight);

    // Dynamic Cursor Spotlight
    const spotLight = new THREE.PointLight(0xf472b6, 5.0, 40);
    spotLight.position.set(0, 0, 12);
    scene.add(spotLight);

    // 4. Hero 3D Polyhedron Artifact
    const heroGroup = new THREE.Group();

    // Outer Glass Polyhedron Core
    const glassGeo = new THREE.IcosahedronGeometry(5.8, 0);
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: isDark ? 0x818cf8 : 0x6366f1,
      metalness: 0.1,
      roughness: 0.05,
      transmission: 0.92,
      ior: 1.6,
      thickness: 3.0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      transparent: true,
      opacity: 0.9,
    });
    const glassCore = new THREE.Mesh(glassGeo, glassMat);
    heroGroup.add(glassCore);

    // Inner Glowing Metallic Core Sphere
    const innerGeo = new THREE.SphereGeometry(2.6, 32, 32);
    const innerMat = new THREE.MeshStandardMaterial({
      color: 0xf472b6,
      roughness: 0.15,
      metalness: 0.85,
      emissive: 0xdb2777,
      emissiveIntensity: 0.8,
    });
    const innerCore = new THREE.Mesh(innerGeo, innerMat);
    heroGroup.add(innerCore);

    // Metallic Wireframe Lattice Cage
    const latticeGeo = new THREE.IcosahedronGeometry(6.1, 1);
    const latticeMat = new THREE.MeshBasicMaterial({
      color: 0xc084fc,
      wireframe: true,
      transparent: true,
      opacity: 0.4,
    });
    const latticeCage = new THREE.Mesh(latticeGeo, latticeMat);
    heroGroup.add(latticeCage);

    // Orbiting Metallic Ring 1
    const ring1Geo = new THREE.TorusGeometry(8.5, 0.2, 16, 100);
    const ring1Mat = new THREE.MeshStandardMaterial({
      color: 0x818cf8,
      metalness: 0.95,
      roughness: 0.08,
      emissive: 0x4f46e5,
      emissiveIntensity: 0.4,
    });
    const ring1 = new THREE.Mesh(ring1Geo, ring1Mat);
    ring1.rotation.x = Math.PI / 3;
    heroGroup.add(ring1);

    // Orbiting Metallic Ring 2
    const ring2Geo = new THREE.TorusGeometry(10.5, 0.12, 16, 100);
    const ring2Mat = new THREE.MeshStandardMaterial({
      color: 0xf472b6,
      metalness: 0.95,
      roughness: 0.05,
      emissive: 0xdb2777,
      emissiveIntensity: 0.5,
    });
    const ring2 = new THREE.Mesh(ring2Geo, ring2Mat);
    ring2.rotation.y = Math.PI / 4;
    heroGroup.add(ring2);

    // Cosmic Particle Cloud surrounding the polyhedron
    const particlesGeo = new THREE.BufferGeometry();
    const particleCount = 200;
    const posArray = new Float32Array(particleCount * 3);
    const colorArray = new Float32Array(particleCount * 3);

    for (let i = 0; i < particleCount * 3; i += 3) {
      const r = 7 + Math.random() * 6;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI;

      posArray[i] = r * Math.sin(phi) * Math.cos(theta);
      posArray[i + 1] = r * Math.sin(phi) * Math.sin(theta);
      posArray[i + 2] = r * Math.cos(phi);

      colorArray[i] = 0.5 + Math.random() * 0.5; // Red
      colorArray[i + 1] = 0.6 + Math.random() * 0.4; // Green
      colorArray[i + 2] = 1.0; // Blue
    }

    particlesGeo.setAttribute('position', new THREE.BufferAttribute(posArray, 3));
    particlesGeo.setAttribute('color', new THREE.BufferAttribute(colorArray, 3));

    const particlesMat = new THREE.PointsMaterial({
      size: 0.25,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
    });

    const particleSystem = new THREE.Points(particlesGeo, particlesMat);
    heroGroup.add(particleSystem);

    scene.add(heroGroup);

    // 5. Mouse Interaction
    const mouse = { x: 0, y: 0, targetX: 0, targetY: 0 };
    const handleMouseMove = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      const clientX = e.clientX - rect.left;
      const clientY = e.clientY - rect.top;

      mouse.targetX = (clientX / rect.width - 0.5) * 2;
      mouse.targetY = (clientY / rect.height - 0.5) * 2;

      spotLight.position.x = mouse.targetX * 15;
      spotLight.position.y = -mouse.targetY * 15;
    };

    window.addEventListener('mousemove', handleMouseMove);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 500;
      const h = container.clientHeight || 500;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    // 6. Animation Loop
    let clock = new THREE.Clock();
    let animId: number;

    const animate = () => {
      const time = clock.getElapsedTime();

      // Damped Spring Rotation Physics
      mouse.x += (mouse.targetX - mouse.x) * 0.06;
      mouse.y += (mouse.targetY - mouse.y) * 0.06;

      heroGroup.rotation.y = mouse.x * 0.8 + time * 0.2;
      heroGroup.rotation.x = mouse.y * 0.6 + Math.sin(time * 1.2) * 0.15;

      glassCore.rotation.x = time * 0.25;
      glassCore.rotation.y = time * 0.35;

      latticeCage.rotation.x = -time * 0.2;
      latticeCage.rotation.y = -time * 0.3;

      ring1.rotation.z = time * 0.5;
      ring1.rotation.y = time * 0.6;

      ring2.rotation.x = time * 0.4;
      ring2.rotation.z = -time * 0.5;

      particleSystem.rotation.y = -time * 0.15;
      particleSystem.rotation.x = time * 0.08;

      // Floating sine wave motion
      heroGroup.position.y = Math.sin(time * 1.5) * 0.5;

      renderer.render(scene, camera);
      animId = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animId);
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
      renderer.dispose();
    };
  }, [theme]);

  return (
    <div
      ref={mountRef}
      style={{
        width: '100%',
        height: '480px',
        position: 'relative',
        cursor: 'grab',
      }}
    />
  );
};
