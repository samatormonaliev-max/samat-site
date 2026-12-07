import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  ChevronLeft,
  ChevronRight,
  Image as ImageIcon,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
} from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { ProductVisual } from './ProductVisual.tsx';
import {
  buildRotatingPhotoCardModel,
  createRadialContactShadowTexture,
  disposeObject3D,
  type RotatingPhotoHandle,
} from '../lib/threeProductModel.ts';

interface RotatingProductStageProps {
  images: string[];
  title: string;
  categorySlug: string;
  initialAutoRotate?: boolean;
  activeIndex?: number;
  onActiveIndexChange?: (idx: number) => void;
}

type StageMode = '3d' | 'photo';

const DEFAULT_CAM_POS = new THREE.Vector3(0.32, 0.78, 2.34);
const DEFAULT_TARGET = new THREE.Vector3(0, 0.72, 0);
const _v3 = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export function RotatingProductStage({
  images,
  title,
  categorySlug,
  initialAutoRotate = true,
  activeIndex: controlledIndex,
  onActiveIndexChange,
}: RotatingProductStageProps) {
  const { t, theme } = useApp();
  const [internalIndex, setInternalIndex] = useState(0);
  const activeIndex = controlledIndex !== undefined ? controlledIndex : internalIndex;
  const setActiveIndex = onActiveIndexChange || setInternalIndex;

  const [mode, setMode] = useState<StageMode>('3d');
  const [isPlaying, setIsPlaying] = useState(initialAutoRotate);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const isPlayingRef = useRef(isPlaying);
  const modeRef = useRef(mode);
  const resettingRef = useRef(false);
  const requestRenderRef = useRef<() => void>(() => {});
  const rebuildPhotoRef = useRef<() => void>(() => {});
  const updateThemeRef = useRef<(dark: boolean) => void>(() => {});

  const frontImage = images[activeIndex] || images[0] || null;
  const backImage =
    images.length > 1 ? images[(activeIndex + 1) % images.length] : frontImage;

  const propsRef = useRef({ frontImage, backImage, title, theme });
  propsRef.current = { frontImage, backImage, title, theme };

  useEffect(() => {
    isPlayingRef.current = isPlaying;
    modeRef.current = mode;
    if (isPlaying && mode === '3d') {
      requestRenderRef.current();
    }
  }, [isPlaying, mode]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.matches) setIsPlaying(false);
  }, []);

  useEffect(() => {
    if (!isFullscreen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsFullscreen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isFullscreen]);

  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const initWidth = Math.max(container.clientWidth, 320);
    const initHeight = Math.max(container.clientHeight, 240);
    renderer.setSize(initWidth, initHeight);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const initialDark = propsRef.current.theme === 'dark';
    const bgHex = initialDark ? 0x0b120f : 0xeaf0ec;
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.FogExp2(bgHex, 0.055);

    const camera = new THREE.PerspectiveCamera(34, initWidth / initHeight, 0.1, 40);
    camera.position.copy(DEFAULT_CAM_POS);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(DEFAULT_TARGET);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.enablePan = false;
    controls.minDistance = 1.35;
    controls.maxDistance = 4.5;
    controls.minPolarAngle = 0.25;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.update();

    const hemiLight = new THREE.HemisphereLight(0xf3f7ff, 0x1e2823, 1.1);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.8);
    keyLight.position.set(2.4, 4.8, 3.2);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 14;
    keyLight.shadow.camera.left = -2;
    keyLight.shadow.camera.right = 2;
    keyLight.shadow.camera.top = 2;
    keyLight.shadow.camera.bottom = -2;
    scene.add(keyLight);

    // Subtle seamless studio floor + grounded contact shadow beneath the rotating photo
    const floorMat = new THREE.MeshStandardMaterial({
      color: initialDark ? 0x09100d : 0xdde5e0,
      roughness: 0.94,
      metalness: 0.02,
    });
    const floorMesh = new THREE.Mesh(new THREE.CircleGeometry(12, 64), floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.y = -0.004;
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    const shadowTex = createRadialContactShadowTexture();
    const contactShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.2, 2.2),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
        opacity: initialDark ? 0.56 : 0.3,
      }),
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.002;
    scene.add(contactShadow);

    const modelPivot = new THREE.Group();
    scene.add(modelPivot);
    let currentHandle: RotatingPhotoHandle | null = null;

    let frameId = 0;
    let disposed = false;
    let loopActive = false;
    const clock = new THREE.Clock();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 80);
      }
    }

    const tick = () => {
      if (disposed) return;
      const delta = Math.min(0.05, clock.getDelta());

      if (modeRef.current === '3d' && isPlayingRef.current) {
        modelPivot.rotation.y += delta * 0.46;
      }

      if (resettingRef.current) {
        camera.position.x = THREE.MathUtils.damp(camera.position.x, DEFAULT_CAM_POS.x, 6, delta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, DEFAULT_CAM_POS.y, 6, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, DEFAULT_CAM_POS.z, 6, delta);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, DEFAULT_TARGET.x, 6, delta);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, DEFAULT_TARGET.y, 6, delta);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, DEFAULT_TARGET.z, 6, delta);
        const dist = _v3.copy(camera.position).distanceTo(DEFAULT_CAM_POS);
        if (dist < 0.01) {
          camera.position.copy(DEFAULT_CAM_POS);
          controls.target.copy(DEFAULT_TARGET);
          resettingRef.current = false;
        }
      }

      const movedByControls = controls.update();
      renderer.render(scene, camera);

      const keepRunning =
        modeRef.current === '3d' &&
        (isPlayingRef.current || resettingRef.current || (controls.enableDamping && movedByControls));
      if (keepRunning) {
        if (isSoftwareGl) {
          afterDraw(tick);
        } else {
          frameId = requestAnimationFrame(tick);
        }
      } else {
        loopActive = false;
      }
    };

    function scheduleNextFrame() {
      if (disposed || loopActive) return;
      loopActive = true;
      clock.getDelta();
      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    requestRenderRef.current = scheduleNextFrame;

    const rebuildPhoto = () => {
      if (currentHandle) {
        modelPivot.remove(currentHandle.group);
        currentHandle.dispose();
      }
      currentHandle = buildRotatingPhotoCardModel({
        frontSrc: propsRef.current.frontImage,
        backSrc: propsRef.current.backImage,
        title: propsRef.current.title,
        darkTheme: propsRef.current.theme === 'dark',
        maxAnisotropy: renderer.capabilities.getMaxAnisotropy(),
        onReady: () => {
          if (!disposed) {
            renderer.render(scene, camera);
            scheduleNextFrame();
          }
        },
      });
      modelPivot.add(currentHandle.group);
      scheduleNextFrame();
    };

    rebuildPhotoRef.current = rebuildPhoto;

    updateThemeRef.current = (dark: boolean) => {
      const nextHex = dark ? 0x0b120f : 0xeaf0ec;
      (scene.background as THREE.Color).setHex(nextHex);
      if (scene.fog) scene.fog.color.setHex(nextHex);
      floorMat.color.setHex(dark ? 0x09100d : 0xdde5e0);
      (contactShadow.material as THREE.MeshBasicMaterial).opacity = dark ? 0.56 : 0.3;
      rebuildPhoto();
    };

    controls.addEventListener('start', () => {
      resettingRef.current = false;
      scheduleNextFrame();
    });
    controls.addEventListener('change', () => {
      scheduleNextFrame();
    });

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry || disposed) return;
      const w = Math.max(Math.floor(entry.contentRect.width), 200);
      const h = Math.max(Math.floor(entry.contentRect.height), 180);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      scheduleNextFrame();
    });
    resizeObserver.observe(container);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    rebuildPhoto();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.dispose();
      if (currentHandle) {
        currentHandle.dispose();
      }
      disposeObject3D(scene);
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  useEffect(() => {
    rebuildPhotoRef.current();
  }, [frontImage, backImage, title]);

  useEffect(() => {
    updateThemeRef.current(theme === 'dark');
  }, [theme]);

  const handleResetView = () => {
    resettingRef.current = true;
    requestRenderRef.current();
  };

  return (
    <div
      className={
        isFullscreen
          ? 'fixed inset-0 z-50 bg-[#EAF0EC] dark:bg-[#0B120F] select-none flex items-center justify-center'
          : 'relative aspect-[4/3] w-full rounded-xl overflow-hidden border border-[#DDE5E0] dark:border-white/8 bg-[#EAF0EC] dark:bg-[#0B120F] select-none'
      }
    >
      {/* Dedicated WebGL 360° Rotating Real Photo Stage */}
      <div
        ref={canvasMountRef}
        className={`w-full h-full cursor-grab active:cursor-grabbing ${
          mode === '3d' && !webglUnavailable ? 'block' : 'hidden'
        }`}
      />

      {/* Flat Full-HD Photo Inspection Mode */}
      {(mode === 'photo' || webglUnavailable) && (
        <div className="w-full h-full bg-[#EBF0ED] dark:bg-[#0D1411]">
          <ProductVisual src={frontImage} alt={title} categorySlug={categorySlug} />
        </div>
      )}

      {/* Multi-photo quick switcher arrows */}
      {images.length > 1 && (
        <>
          <button
            type="button"
            onClick={() => setActiveIndex((activeIndex - 1 + images.length) % images.length)}
            aria-label="Previous photo"
            className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg bg-white/95 dark:bg-[#0D1512]/92 border border-[#DDE5E0] dark:border-white/12 flex items-center justify-center text-[#0B1310] dark:text-white hover:border-[#10B981] transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setActiveIndex((activeIndex + 1) % images.length)}
            aria-label="Next photo"
            className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg bg-white/95 dark:bg-[#0D1512]/92 border border-[#DDE5E0] dark:border-white/12 flex items-center justify-center text-[#0B1310] dark:text-white hover:border-[#10B981] transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </>
      )}

      {/* Top-Left Hint + Top-Right Fullscreen Toggle */}
      {mode === '3d' && !webglUnavailable && (
        <div className="absolute top-3 left-3 pointer-events-none">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/95 dark:bg-[#0D1512]/92 border border-[#DDE5E0] dark:border-white/12 text-[11px] font-medium text-[#0B1310] dark:text-white">
            <RotateCw
              className={`w-3 h-3 text-[#059669] dark:text-[#10B981] ${
                isPlaying ? 'animate-spin' : ''
              }`}
              style={{ animationDuration: '4s' }}
            />
            <span>{t.product.dragOrClickAngle}</span>
          </span>
        </div>
      )}

      <button
        type="button"
        onClick={() => setIsFullscreen((v) => !v)}
        aria-label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen 360 showcase'}
        className="absolute top-3 right-3 w-8 h-8 rounded-lg bg-white/95 dark:bg-[#0D1512]/92 border border-[#DDE5E0] dark:border-white/12 flex items-center justify-center text-[#0B1310] dark:text-white hover:border-[#10B981] transition-colors"
      >
        {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
      </button>

      {/* Unified Bottom Control Dock */}
      <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="pointer-events-auto inline-flex p-0.5 rounded-lg bg-white/95 dark:bg-[#0D1512]/92 border border-[#DDE5E0] dark:border-white/12">
          {!webglUnavailable && (
            <button
              type="button"
              onClick={() => setMode('3d')}
              className={`h-7 px-2.5 rounded-md text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                mode === '3d'
                  ? 'bg-[#059669] dark:bg-[#10B981] text-white dark:text-[#080D0B]'
                  : 'text-[#52605A] dark:text-[#9CA3AF]'
              }`}
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span>{t.product.mode3dModel}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setMode('photo');
              if (images.length > 0 && activeIndex >= images.length) {
                setActiveIndex(0);
              }
            }}
            className={`h-7 px-2.5 rounded-md text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
              mode === 'photo' || webglUnavailable
                ? 'bg-[#059669] dark:bg-[#10B981] text-white dark:text-[#080D0B]'
                : 'text-[#52605A] dark:text-[#9CA3AF]'
            }`}
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>{t.product.mode3dPrism}</span>
          </button>
        </div>

        {mode === '3d' && !webglUnavailable && (
          <div className="pointer-events-auto flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleResetView}
              title={t.product.resetView}
              className="h-8 px-2.5 rounded-lg bg-white/95 dark:bg-[#0D1512]/92 border border-[#DDE5E0] dark:border-white/12 text-xs font-medium text-[#0B1310] dark:text-white inline-flex items-center gap-1.5 hover:border-[#10B981] transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t.product.resetView}</span>
            </button>

            <button
              type="button"
              onClick={() => setIsPlaying((p) => !p)}
              aria-label={isPlaying ? t.product.rotatePaused : t.product.rotateOn}
              className="h-8 px-3 rounded-lg bg-white/95 dark:bg-[#0D1512]/92 border border-[#DDE5E0] dark:border-white/12 text-xs font-semibold text-[#0B1310] dark:text-white inline-flex items-center gap-1.5 hover:border-[#10B981] transition-colors"
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{isPlaying ? t.product.rotatePaused : '360°'}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
