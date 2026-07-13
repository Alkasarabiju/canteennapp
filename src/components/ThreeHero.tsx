import { useEffect, useRef } from "react";
import * as THREE from "three";

export default function ThreeHero() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    const container = containerRef.current;
    const width = container.clientWidth;
    const height = container.clientHeight;

    // Create scene
    const scene = new THREE.Scene();

    // Create camera
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.z = 12;

    // Create renderer with alpha transparency for glass integration
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    // Group to hold all objects for unified parallax tilt
    const mainGroup = new THREE.Group();
    scene.add(mainGroup);

    // 1. Core Plate Model (Torus + Cylinder)
    const plateGeometry = new THREE.TorusGeometry(3.2, 0.15, 16, 100);
    const glassMaterial = new THREE.MeshPhysicalMaterial({
      color: 0x60a5fa, // Tailwind blue-400
      transparent: true,
      opacity: 0.25,
      roughness: 0.1,
      metalness: 0.1,
      transmission: 0.6, // Glass effect
      ior: 1.5,
      thickness: 1.2,
      side: THREE.DoubleSide,
    });
    const plate = new THREE.Mesh(plateGeometry, glassMaterial);
    plate.rotation.x = Math.PI / 2.3;
    mainGroup.add(plate);

    // Plate base disc
    const discGeometry = new THREE.CylinderGeometry(3.0, 3.0, 0.05, 64);
    const discMaterial = new THREE.MeshPhysicalMaterial({
      color: 0xc084fc, // Tailwind purple-400
      transparent: true,
      opacity: 0.15,
      transmission: 0.8,
      roughness: 0.2,
    });
    const plateBase = new THREE.Mesh(discGeometry, discMaterial);
    plateBase.position.y = -0.15;
    plateBase.rotation.x = Math.PI / 2.3;
    mainGroup.add(plateBase);

    // 2. Geometric Holographic Food Elements
    // Orange/Red spicy bowl element (represented by a glowing pyramid/octahedron)
    const food1Geo = new THREE.OctahedronGeometry(0.7, 0);
    const food1Mat = new THREE.MeshStandardMaterial({
      color: 0xf87171, // Tailwind red-400
      roughness: 0.4,
      metalness: 0.8,
      flatShading: true,
    });
    const food1 = new THREE.Mesh(food1Geo, food1Mat);
    food1.position.set(-1.2, 0.4, 0.3);
    mainGroup.add(food1);

    // Sweet/Desert cube element
    const food2Geo = new THREE.BoxGeometry(0.8, 0.8, 0.8);
    const food2Mat = new THREE.MeshPhysicalMaterial({
      color: 0xfbbf24, // Tailwind amber-400
      roughness: 0.1,
      metalness: 0.2,
      transmission: 0.5,
      thickness: 0.5,
    });
    const food2 = new THREE.Mesh(food2Geo, food2Mat);
    food2.position.set(1.1, 0.6, -0.4);
    food2.rotation.set(0.4, 0.8, 0.2);
    mainGroup.add(food2);

    // Refreshing beverage sphere element
    const food3Geo = new THREE.SphereGeometry(0.55, 32, 32);
    const food3Mat = new THREE.MeshPhysicalMaterial({
      color: 0x34d399, // Tailwind emerald-400
      transparent: true,
      opacity: 0.7,
      roughness: 0.05,
      metalness: 0.1,
      transmission: 0.9,
    });
    const food3 = new THREE.Mesh(food3Geo, food3Mat);
    food3.position.set(0.2, -0.3, 1.2);
    mainGroup.add(food3);

    // Floating micro garnishes (sparkles/particles)
    const particlesCount = 24;
    const particleGeo = new THREE.TetrahedronGeometry(0.12, 0);
    const particleMat = new THREE.MeshBasicMaterial({
      color: 0xe0f2fe, // sky-100
      transparent: true,
      opacity: 0.7,
    });

    const particles: THREE.Mesh[] = [];
    for (let i = 0; i < particlesCount; i++) {
      const p = new THREE.Mesh(particleGeo, particleMat);
      // Position around plate
      const angle = (i / particlesCount) * Math.PI * 2;
      const radius = 3.6 + Math.random() * 1.5;
      p.position.x = Math.cos(angle) * radius;
      p.position.z = Math.sin(angle) * radius;
      p.position.y = (Math.random() - 0.5) * 2;
      mainGroup.add(p);
      particles.push(p);
    }

    // 3. Lighting setup
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
    scene.add(ambientLight);

    const blueLight = new THREE.PointLight(0x3b82f6, 4, 30);
    blueLight.position.set(-6, 4, 5);
    scene.add(blueLight);

    const pinkLight = new THREE.PointLight(0xec4899, 5, 30);
    pinkLight.position.set(6, -4, 5);
    scene.add(pinkLight);

    const greenLight = new THREE.PointLight(0x10b981, 3, 20);
    greenLight.position.set(0, 5, -2);
    scene.add(greenLight);

    // Cursor coordinates for Parallax Tilt
    let mouseX = 0;
    let mouseY = 0;
    let targetX = 0;
    let targetY = 0;

    const handleMouseMove = (event: MouseEvent) => {
      // Normalize values between -1 and 1
      mouseX = (event.clientX / window.innerWidth) * 2 - 1;
      mouseY = -(event.clientY / window.innerHeight) * 2 + 1;
    };

    window.addEventListener("mousemove", handleMouseMove);

    // Resize handler
    const handleResize = () => {
      if (!containerRef.current) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const resizeObserver = new ResizeObserver(() => handleResize());
    resizeObserver.observe(container);

    // Animation loop
    let animationFrameId: number;
    let clock = new THREE.Clock();

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);

      const elapsedTime = clock.getElapsedTime();

      // Slow elegant rotations
      mainGroup.rotation.y = elapsedTime * 0.15;

      // Subtly wobble individual elements
      food1.rotation.y += 0.01;
      food1.rotation.x += 0.005;
      food1.position.y = 0.4 + Math.sin(elapsedTime * 1.5) * 0.15;

      food2.rotation.x += 0.008;
      food2.rotation.z += 0.004;
      food2.position.y = 0.6 + Math.cos(elapsedTime * 1.2) * 0.12;

      food3.position.y = -0.3 + Math.sin(elapsedTime * 2.0) * 0.08;

      // Rotate/wobble garnish particles
      particles.forEach((p, idx) => {
        p.rotation.y += 0.02;
        p.position.y += Math.sin(elapsedTime + idx) * 0.003;
      });

      // Lerp mouse target for smooth parallax lag
      targetX += (mouseX - targetX) * 0.05;
      targetY += (mouseY - targetY) * 0.05;

      // Apply subtle camera tilt based on mouse parallax
      mainGroup.rotation.x = (targetY * 0.25);
      mainGroup.rotation.z = -(targetX * 0.15);

      renderer.render(scene, camera);
    };

    animate();

    // Cleanup
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      cancelAnimationFrame(animationFrameId);
      resizeObserver.disconnect();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
      // Dispose resources
      plateGeometry.dispose();
      glassMaterial.dispose();
      discGeometry.dispose();
      discMaterial.dispose();
      food1Geo.dispose();
      food1Mat.dispose();
      food2Geo.dispose();
      food2Mat.dispose();
      food3Geo.dispose();
      food3Mat.dispose();
      particleGeo.dispose();
      particleMat.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div 
      ref={containerRef} 
      className="w-full h-full min-h-[350px] md:min-h-[500px] pointer-events-none relative z-10" 
      id="canvas-container"
    />
  );
}
