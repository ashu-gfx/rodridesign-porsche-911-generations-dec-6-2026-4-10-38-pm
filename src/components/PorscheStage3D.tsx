import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import gsap from 'gsap';
import { PorscheSpec } from '../data/porscheModels';
import { buildPorsche911, BuiltPorsche } from '../three/porscheBuilder';

export interface PorscheStageHandle {
  resetCamera: () => void;
}

interface PorscheStage3DProps {
  activeSpec: PorscheSpec;
  onTransitionPhase: (phase: 'idle' | 'exiting' | 'entering') => void;
  onOrbitChange: (isOrbited: boolean) => void;
}

const DEFAULT_CAM_POS = new THREE.Vector3(0, 0.88, 7.9);
const DEFAULT_CAM_TARGET = new THREE.Vector3(0, 0.72, 0);

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export const PorscheStage3D = forwardRef<PorscheStageHandle, PorscheStage3DProps>(
  function PorscheStage3D({ activeSpec, onTransitionPhase, onOrbitChange }, ref) {
    const mountRef = useRef<HTMLDivElement | null>(null);
    const [webglUnavailable, setWebglUnavailable] = useState(false);

    const onTransitionPhaseRef = useRef(onTransitionPhase);
    onTransitionPhaseRef.current = onTransitionPhase;
    const onOrbitChangeRef = useRef(onOrbitChange);
    onOrbitChangeRef.current = onOrbitChange;

    // Mutable engine refs so React re-renders never tear down the WebGL context
    const engineRef = useRef<{
      scene: THREE.Scene;
      camera: THREE.PerspectiveCamera;
      renderer: THREE.WebGLRenderer;
      controls: OrbitControls;
      isSoftwareGl: boolean;
      maxAnisotropy: number;
      currentCar: BuiltPorsche | null;
      currentSpecId: string;
      requestRender: () => void;
      resetCameraSmooth: () => void;
      activeTimeline: gsap.core.Timeline | null;
    } | null>(null);

    useImperativeHandle(ref, () => ({
      resetCamera: () => {
        engineRef.current?.resetCameraSmooth();
      },
    }));

    useEffect(() => {
      const container = mountRef.current;
      if (!container) return;

      const isSoftwareGl = detectSoftwareWebGL();
      let renderer: THREE.WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({
          antialias: !isSoftwareGl,
          alpha: true,
          powerPreference: 'high-performance',
        });
      } catch {
        setWebglUnavailable(true);
        return;
      }

      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.12;
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
      renderer.setClearColor(0x000000, 0);
      renderer.shadowMap.enabled = !isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;

      const width = container.clientWidth || 1000;
      const height = container.clientHeight || 500;
      renderer.setSize(width, height);
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      renderer.domElement.style.display = 'block';
      container.appendChild(renderer.domElement);

      const scene = new THREE.Scene();

      const camera = new THREE.PerspectiveCamera(26, width / height, 0.2, 60);
      camera.position.copy(DEFAULT_CAM_POS);

      // Studio PMREM Environment
      const pmremGenerator = new THREE.PMREMGenerator(renderer);
      const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environment = envTexture;
      pmremGenerator.dispose();

      // Three-Point Studio Lighting Rig
      const hemiLight = new THREE.HemisphereLight(0xeef3f8, 0xd8ccb4, 0.95);
      hemiLight.position.set(0, 10, 0);
      scene.add(hemiLight);

      const keyLight = new THREE.DirectionalLight(0xfff5e4, 2.15);
      keyLight.position.set(4.5, 7.5, 5.5);
      keyLight.castShadow = !isSoftwareGl;
      keyLight.shadow.mapSize.width = 1024;
      keyLight.shadow.mapSize.height = 1024;
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 22;
      keyLight.shadow.camera.left = -4.5;
      keyLight.shadow.camera.right = 4.5;
      keyLight.shadow.camera.top = 3;
      keyLight.shadow.camera.bottom = -3;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
      scene.add(keyLight);

      const fillLight = new THREE.DirectionalLight(0xd9e6f4, 0.72);
      fillLight.position.set(-5.0, 3.0, 4.0);
      scene.add(fillLight);

      const rimLight = new THREE.DirectionalLight(0xffffff, 1.15);
      rimLight.position.set(-1.5, 4.8, -5.5);
      scene.add(rimLight);

      let softboxLight: THREE.RectAreaLight | null = null;
      if (!isSoftwareGl) {
        RectAreaLightUniformsLib.init();
        softboxLight = new THREE.RectAreaLight(0xfffaf0, 3.2, 6.2, 2.2);
        softboxLight.position.set(0, 3.6, 1.2);
        softboxLight.lookAt(0, 0.6, 0);
        scene.add(softboxLight);
      }

      // Transparent shadow-receiving floor plane
      const groundGeo = new THREE.PlaneGeometry(24, 10);
      groundGeo.rotateX(-Math.PI / 2);
      const groundMat = new THREE.ShadowMaterial({ opacity: 0.18 });
      const groundMesh = new THREE.Mesh(groundGeo, groundMat);
      groundMesh.position.y = 0;
      groundMesh.receiveShadow = true;
      scene.add(groundMesh);

      // OrbitControls for optional 360 inspection
      const controls = new OrbitControls(camera, renderer.domElement);
      controls.target.copy(DEFAULT_CAM_TARGET);
      controls.enablePan = false;
      controls.enableZoom = false;
      controls.enableDamping = !isSoftwareGl;
      controls.dampingFactor = 0.07;
      controls.minPolarAngle = Math.PI * 0.24;
      controls.maxPolarAngle = Math.PI * 0.482;
      controls.rotateSpeed = 0.65;
      controls.update();

      // Coalesced on-demand renderer with software-GL pacing
      let frameId = 0;
      let renderBusy = false;
      let renderDirty = false;
      let disposed = false;

      function afterDraw(cb: () => void) {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
        gl.flush();
        if (!sync) {
          frameId = window.setTimeout(cb, 80);
          return;
        }
        const poll = () => {
          if (disposed) {
            gl.deleteSync(sync);
            return;
          }
          const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      }

      function requestRender() {
        if (disposed) return;
        if (renderBusy) {
          renderDirty = true;
          return;
        }
        renderBusy = true;
        frameId = requestAnimationFrame(() => {
          if (disposed) return;
          renderDirty = false;
          const needsMore = controls.update();
          renderer.render(scene, camera);
          const done = () => {
            renderBusy = false;
            if (renderDirty || (controls.enableDamping && needsMore)) {
              requestRender();
            }
          };
          if (isSoftwareGl) afterDraw(done);
          else done();
        });
      }

      const getResponsiveCamMetrics = (w: number, h: number) => {
        const aspect = w / Math.max(h, 1);
        // Horizontal fit: pull back on narrower viewports so the full car width + margins stay visible
        const zForWidth = aspect < 1.65 ? DEFAULT_CAM_POS.z * (1.65 / aspect) : DEFAULT_CAM_POS.z;
        // Vertical fit: pull back gently on shorter windows so the car scales cleanly between header and specs
        const zForHeight =
          h < 640 ? DEFAULT_CAM_POS.z * (640 / Math.max(h, 360)) * 0.88 : DEFAULT_CAM_POS.z;
        const targetZ = Math.max(DEFAULT_CAM_POS.z, zForWidth, zForHeight);

        const isPortraitMobile = w < 768 && aspect < 1;
        const targetY = isPortraitMobile ? 0.35 : DEFAULT_CAM_TARGET.y;
        const camY = isPortraitMobile ? 0.72 : DEFAULT_CAM_POS.y;
        return { targetZ, targetY, camY, aspect };
      };

      const isUserOrbitedRef = { current: false };

      const handleControlChange = () => {
        const w = container.clientWidth || 1000;
        const h = container.clientHeight || 600;
        const { targetZ, camY } = getResponsiveCamMetrics(w, h);
        const dist = camera.position.distanceTo(controls.target);
        const camOffset =
          Math.abs(camera.position.x - DEFAULT_CAM_POS.x) +
          Math.abs(camera.position.y - camY) +
          Math.abs(camera.position.z - targetZ);
        const orbited = camOffset > 0.35 && dist > 1;
        isUserOrbitedRef.current = orbited;
        onOrbitChangeRef.current(orbited);
        requestRender();
      };
      controls.addEventListener('change', handleControlChange);

      const resetCameraSmooth = () => {
        const w = container.clientWidth || 1000;
        const h = container.clientHeight || 600;
        const { targetZ, targetY, camY } = getResponsiveCamMetrics(w, h);
        gsap.to(camera.position, {
          x: DEFAULT_CAM_POS.x,
          y: camY,
          z: targetZ,
          duration: 0.75,
          ease: 'power3.out',
          onUpdate: () => {
            controls.update();
            requestRender();
          },
          onComplete: () => {
            isUserOrbitedRef.current = false;
            onOrbitChangeRef.current(false);
          },
        });
        gsap.to(controls.target, {
          x: DEFAULT_CAM_TARGET.x,
          y: targetY,
          z: DEFAULT_CAM_TARGET.z,
          duration: 0.75,
          ease: 'power3.out',
        });
      };

      const initialMetrics = getResponsiveCamMetrics(width, height);
      camera.position.set(DEFAULT_CAM_POS.x, initialMetrics.camY, initialMetrics.targetZ);
      controls.target.set(DEFAULT_CAM_TARGET.x, initialMetrics.targetY, DEFAULT_CAM_TARGET.z);
      controls.update();

      const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();

      // Build initial car on stage
      const initialCar = buildPorsche911(activeSpec, isSoftwareGl, maxAnisotropy);
      scene.add(initialCar.root);

      if (!isSoftwareGl) {
        renderer.compile(scene, camera);
      }

      engineRef.current = {
        scene,
        camera,
        renderer,
        controls,
        isSoftwareGl,
        maxAnisotropy,
        currentCar: initialCar,
        currentSpecId: activeSpec.id,
        requestRender,
        resetCameraSmooth,
        activeTimeline: null,
      };

      // Subtle initial entrance glide from left just like an interactive showroom
      initialCar.root.position.x = -0.35;
      gsap.to(initialCar.root.position, {
        x: 0,
        duration: 0.9,
        ease: 'power3.out',
        onUpdate: () => {
          const rot = -initialCar.root.position.x / initialCar.wheelRadius;
          for (const w of initialCar.wheels) {
            w.rotation.z = rot;
          }
          requestRender();
        },
      });
      requestRender();

      // Resize observer for crisp responsiveness across viewport & orientation changes
      const resizeObserver = new ResizeObserver(() => {
        if (!container || disposed) return;
        const w = container.clientWidth;
        const h = container.clientHeight;
        if (w <= 0 || h <= 0) return;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        if (!isUserOrbitedRef.current) {
          const m = getResponsiveCamMetrics(w, h);
          camera.position.set(DEFAULT_CAM_POS.x, m.camY, m.targetZ);
          controls.target.set(DEFAULT_CAM_TARGET.x, m.targetY, DEFAULT_CAM_TARGET.z);
          controls.update();
        }
        renderer.setSize(w, h);
        requestRender();
      });
      resizeObserver.observe(container);

      const handleContextLost = (e: Event) => {
        e.preventDefault();
        setWebglUnavailable(true);
      };
      const handleContextRestored = () => {
        setWebglUnavailable(false);
        requestRender();
      };
      renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

      return () => {
        disposed = true;
        cancelAnimationFrame(frameId);
        clearTimeout(frameId);
        resizeObserver.disconnect();
        controls.removeEventListener('change', handleControlChange);
        renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
        renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
        controls.dispose();
        if (engineRef.current?.activeTimeline) {
          engineRef.current.activeTimeline.kill();
        }
        if (engineRef.current?.currentCar) {
          scene.remove(engineRef.current.currentCar.root);
          engineRef.current.currentCar.dispose();
        }
        groundGeo.dispose();
        groundMat.dispose();
        envTexture.dispose();
        renderer.dispose();
        if (renderer.domElement.parentElement === container) {
          container.removeChild(renderer.domElement);
        }
        engineRef.current = null;
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // GSAP Drive-Out / Drive-In Transition when activeSpec changes
    useEffect(() => {
      const eng = engineRef.current;
      if (!eng) return;
      if (eng.currentSpecId === activeSpec.id) return;

      if (eng.activeTimeline) {
        eng.activeTimeline.kill();
        eng.activeTimeline = null;
      }

      // Smoothly return camera to side profile if user had orbited
      eng.resetCameraSmooth();

      const oldCar = eng.currentCar;
      const nextSpec = activeSpec;
      eng.currentSpecId = nextSpec.id;

      // Compute offscreen travel distance based on current frustum width so ultrawides also clear cleanly
      const vHalf = Math.tan(THREE.MathUtils.degToRad(eng.camera.fov / 2)) * eng.camera.position.z;
      const hHalf = vHalf * eng.camera.aspect;
      const offscreenX = Math.max(8.6, hHalf + 3.2);

      const tl = gsap.timeline({
        onComplete: () => {
          eng.activeTimeline = null;
          onTransitionPhaseRef.current('idle');
        },
      });
      eng.activeTimeline = tl;

      onTransitionPhaseRef.current('exiting');

      // Phase 1: Accelerate old car off to the right with wheel spin + rear squat
      if (oldCar) {
        let lastX = oldCar.root.position.x;
        tl.to(
          oldCar.bodyGroup.rotation,
          {
            z: 0.016,
            duration: 0.22,
            ease: 'power2.out',
          },
          0.08
        );
        tl.to(
          oldCar.root.position,
          {
            x: offscreenX,
            duration: 0.68,
            ease: 'power2.in',
            onUpdate: () => {
              const dx = oldCar.root.position.x - lastX;
              lastX = oldCar.root.position.x;
              const dTheta = -dx / oldCar.wheelRadius;
              for (const w of oldCar.wheels) {
                w.rotation.z += dTheta;
              }
              eng.requestRender();
            },
          },
          0.14
        );
      }

      // Phase 2: Swap car model offscreen left and drive in to center
      tl.add(() => {
        if (oldCar) {
          eng.scene.remove(oldCar.root);
          oldCar.dispose();
        }
        const newCar = buildPorsche911(nextSpec, eng.isSoftwareGl, eng.maxAnisotropy);
        newCar.root.position.x = -offscreenX;
        eng.scene.add(newCar.root);
        eng.currentCar = newCar;
        if (!eng.isSoftwareGl) {
          eng.renderer.compile(eng.scene, eng.camera);
        }
        eng.requestRender();

        let prevX = -offscreenX;
        const enterTl = gsap.timeline();
        enterTl.to(
          newCar.root.position,
          {
            x: 0,
            duration: 0.86,
            ease: 'power3.out',
            onUpdate: () => {
              const dx = newCar.root.position.x - prevX;
              prevX = newCar.root.position.x;
              const dTheta = -dx / newCar.wheelRadius;
              for (const w of newCar.wheels) {
                w.rotation.z += dTheta;
              }
              eng.requestRender();
            },
          },
          0
        );
        // Subtle braking nose-dip settle
        enterTl.to(
          newCar.bodyGroup.rotation,
          {
            z: -0.013,
            duration: 0.22,
            ease: 'power2.out',
          },
          0.52
        );
        enterTl.to(
          newCar.bodyGroup.rotation,
          {
            z: 0,
            duration: 0.34,
            ease: 'elastic.out(1, 0.7)',
            onUpdate: () => eng.requestRender(),
          },
          0.74
        );
      }, 0.82);

      // Phase 3: Trigger backdrop & typography reveal as new car enters frame
      tl.add(() => {
        onTransitionPhaseRef.current('entering');
      }, 1.05);

      // Hold timeline duration to match enter animation
      tl.to({}, { duration: 1.0 });
    }, [activeSpec]);

    if (webglUnavailable) {
      return (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="text-center px-6 py-4 rounded-xl bg-[#e9e2ce]/90 border border-[#23201b]/15 text-[#23201b]">
            <p className="text-sm font-semibold">{activeSpec.title}</p>
            <p className="text-xs opacity-75 mt-1">3D WebGL view unavailable in this browser context.</p>
          </div>
        </div>
      );
    }

    return (
      <div
        ref={mountRef}
        className="absolute inset-0 z-10 cursor-grab active:cursor-grabbing"
        aria-label={`${activeSpec.title} interactive 3D showcase`}
      />
    );
  }
);
