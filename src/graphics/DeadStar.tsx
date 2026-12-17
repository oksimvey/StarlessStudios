import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { STAR_FRAGMENT, STAR_VERTEX } from './shaders';

/** Interactive hero star: 26k shader-driven points, ring, drag and pointer wake. */
export default function DeadStar() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const action = useRef<(kind: 'pulse' | 'reset') => void>(() => {});

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    } catch (error) {
      console.warn('The Dead Star could not initialize WebGL.', error);
      return;
    }

    setReady(true);
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, window.innerWidth < 760 ? 1.25 : 1.75));
    renderer.setClearColor(0x000000, 0);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
    camera.position.set(0, 0, 4.2);

    const group = new THREE.Group();
    scene.add(group);

    const coreGeometry = new THREE.SphereGeometry(0.985, 64, 64);
    const coreMaterial = new THREE.MeshBasicMaterial({ color: 0x050506 });
    group.add(new THREE.Mesh(coreGeometry, coreMaterial));

    const count = window.matchMedia('(pointer: coarse)').matches ? 14000 : 26000;
    const positions = new Float32Array(count * 3);
    const seeds = new Float32Array(count);
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));

    for (let i = 0; i < count; i++) {
      const y = 1 - (i / (count - 1)) * 2;
      const radius = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = goldenAngle * i;

      positions[i * 3] = Math.cos(theta) * radius;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = Math.sin(theta) * radius;
      seeds[i] = Math.random();
    }

    const shellGeometry = new THREE.BufferGeometry();
    shellGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    shellGeometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));

    const uniforms = {
      uTime: { value: 0 },
      uPointer: { value: new THREE.Vector3(0, 0, 1) },
      uPush: { value: 0 },
      uPulse: { value: 0 },
      uPulseDirection: { value: new THREE.Vector3(0, 0, 1) },
      uSize: { value: 2.2 },
      uWhite: { value: new THREE.Color('#fafafa') },
      uGlow: { value: new THREE.Color('#d0d0d0') },
    };

    const shellMaterial = new THREE.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: STAR_VERTEX,
      fragmentShader: STAR_FRAGMENT,
    });
    group.add(new THREE.Points(shellGeometry, shellMaterial));

    const ringGeometry = new THREE.TorusGeometry(1.62, 0.0016, 6, 320);
    const ringMaterial = new THREE.MeshBasicMaterial({
      color: 0xd0d0d0,
      transparent: true,
      opacity: 0.5,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(ringGeometry, ringMaterial);
    ring.rotation.set(Math.PI / 2 - 0.34, 0, 0.12);
    group.add(ring);

    const ndc = new THREE.Vector2();
    const raycaster = new THREE.Raycaster();
    const sphere = new THREE.Sphere(new THREE.Vector3(), 1);
    const hit = new THREE.Vector3();
    const inverseQuaternion = new THREE.Quaternion();

    let push = 0;
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    let travel = 0;
    let targetYaw = 0;
    let targetPitch = 0;
    let velocity = 0;
    let pulse = 0;
    let visible = true;
    let contextLost = false;
    let activePointer: number | null = null;
    let tiltX = 0;
    let tiltY = 0;

    function toObject() {
      camera.updateMatrixWorld();
      raycaster.setFromCamera(ndc, camera);
      sphere.center.copy(group.position);
      if (!raycaster.ray.intersectSphere(sphere, hit)) {
        raycaster.ray.closestPointToPoint(group.position, hit);
      }
      uniforms.uPointer.value
        .copy(hit)
        .sub(group.position)
        .normalize()
        .applyQuaternion(inverseQuaternion.copy(group.quaternion).invert());
    }

    function onPointerMove(event: PointerEvent) {
      const rect = canvas!.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      if (reducedMotion || (dragging && event.pointerId !== activePointer)) return;

      ndc.set(
        ((event.clientX - rect.left) / rect.width) * 2 - 1,
        -((event.clientY - rect.top) / rect.height) * 2 + 1,
      );
      tiltY = THREE.MathUtils.clamp(ndc.x, -1, 1) * 0.32;
      tiltX = THREE.MathUtils.clamp(ndc.y, -1, 1) * 0.24;
      push = Math.min(push + 0.25, 1);
      toObject();

      if (dragging) {
        const dx = event.clientX - lastX;
        const dy = event.clientY - lastY;
        travel += Math.abs(dx) + Math.abs(dy);
        targetYaw += dx * 0.009;
        targetPitch = THREE.MathUtils.clamp(targetPitch + dy * 0.006, -0.9, 0.9);
        velocity = THREE.MathUtils.clamp(dx * 0.045, -2.5, 2.5);
        lastX = event.clientX;
        lastY = event.clientY;
      }
    }

    function onPointerDown(event: PointerEvent) {
      if (reducedMotion || dragging || event.button !== 0) return;
      dragging = true;
      activePointer = event.pointerId;
      lastX = event.clientX;
      lastY = event.clientY;
      travel = 0;
      velocity = 0;
      onPointerMove(event);
      canvas!.style.cursor = 'grabbing';
      canvas!.setPointerCapture(event.pointerId);
    }

    function onPointerUp(event: PointerEvent) {
      if (activePointer !== event.pointerId) return;
      if (event.type === 'pointerup' && travel < 8) {
        uniforms.uPulseDirection.value.copy(uniforms.uPointer.value);
        pulse = 1;
      }
      dragging = false;
      activePointer = null;
      canvas!.style.cursor = 'grab';
      if (canvas!.hasPointerCapture(event.pointerId)) canvas!.releasePointerCapture(event.pointerId);
    }

    function onLeave() { if (!dragging) { tiltX = 0; tiltY = 0; push = 0; } }
    function onContextLost(event: Event) { event.preventDefault(); contextLost = true; setReady(false); }
    function onContextRestored() { contextLost = false; setReady(true); resize(); }
    action.current = (kind) => {
      if (kind === 'reset') { targetYaw = 0; targetPitch = 0; velocity = 0; pulse = 0; push = 0; return; }
      uniforms.uPulseDirection.value.set(0, 0, 1).applyQuaternion(inverseQuaternion.copy(group.quaternion).invert());
      pulse = 1;
    };

    function resize() {
      const rect = canvas!.getBoundingClientRect();
      const width = Math.max(1, rect.width);
      const height = Math.max(1, rect.height);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;

      const wide = rect.width > 880;
      group.position.set(wide ? 1.35 : 0, wide ? 0.1 : -1.0, 0);
      camera.position.z = wide ? 4.2 : Math.max(5.4, 4.2 / camera.aspect);
      uniforms.uSize.value = wide ? 2.2 : 1.9;
      camera.updateProjectionMatrix();
      camera.lookAt(wide ? 0.35 : 0, wide ? 0.1 : -0.15, 0);
      if (!contextLost) renderer.render(scene, camera);
    }

    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    const intersection = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; });
    intersection.observe(canvas);
    canvas.addEventListener('pointerleave', onLeave);
    canvas.addEventListener('webglcontextlost', onContextLost);
    canvas.addEventListener('webglcontextrestored', onContextRestored);
    canvas.style.cursor = 'grab';
    canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    canvas.addEventListener('pointermove', onPointerMove, { passive: true });
    canvas.addEventListener('lostpointercapture', onPointerUp);
    window.addEventListener('resize', resize);
    resize();

    let frame = 0;
    const clock = new THREE.Clock();

    function loop() {
      frame = window.requestAnimationFrame(loop);
      const dt = Math.min(clock.getDelta(), 0.05);
      if (document.hidden || !visible || contextLost || reducedMotion) return;
      if (!reducedMotion) {
        uniforms.uTime.value += dt;
        if (!dragging) { targetYaw += (0.09 + velocity) * dt; velocity *= Math.exp(-3.2 * dt); }
        const ease = 1 - Math.exp(-12 * dt);
        group.rotation.y += (targetYaw - group.rotation.y) * ease;
        group.rotation.x += (targetPitch - group.rotation.x) * ease;
        ring.rotation.z -= 0.04 * dt;
        pulse = Math.max(0, pulse - dt * 0.65);
        uniforms.uPulse.value = pulse;
        ring.scale.setScalar(1 + Math.sin(pulse * Math.PI) * 0.16);
      }

      push *= Math.exp(-3.7 * dt);
      uniforms.uPush.value += (push - uniforms.uPush.value) * (1 - Math.exp(-7.65 * dt));
      const cameraEasing = 1 - Math.exp(-2.76 * dt);
      camera.position.x += (tiltY * 1.1 - camera.position.x) * cameraEasing;
      camera.position.y += (tiltX * 0.9 - camera.position.y) * cameraEasing;
      camera.lookAt(group.position.x * 0.26, group.position.x ? group.position.y : -0.15, 0);
      renderer.render(scene, camera);
    }

    if (!reducedMotion) loop();

    return () => {
      window.cancelAnimationFrame(frame);
      observer.disconnect();
      intersection.disconnect();
      action.current = () => {};
      canvas.removeEventListener('pointerleave', onLeave);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('lostpointercapture', onPointerUp);
      window.removeEventListener('resize', resize);
      scene.remove(group);
      coreGeometry.dispose();
      coreMaterial.dispose();
      shellGeometry.dispose();
      shellMaterial.dispose();
      ringGeometry.dispose();
      ringMaterial.dispose();
      renderer.dispose();
    };
  }, []);

  return <>
    <div className="star-fallback" hidden={ready} aria-hidden="true" />
    <canvas ref={canvasRef} id="star-canvas" aria-hidden="true" />
    {ready && <div className="star-controls">
      <span>Drag to orbit · tap or click to pulse</span>
      <button type="button" onClick={() => action.current('pulse')}>Pulse</button>
      <button type="button" onClick={() => action.current('reset')}>Reset</button>
    </div>}
  </>;
}
