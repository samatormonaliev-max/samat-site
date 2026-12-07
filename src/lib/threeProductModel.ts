import * as THREE from 'three';

export function disposeObject3D(root: THREE.Object3D): void {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    if (mesh.material) {
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const mat of mats) {
        const record = mat as unknown as Record<string, unknown>;
        for (const key of Object.keys(record)) {
          const val = record[key];
          if (val && typeof val === 'object' && (val as THREE.Texture).isTexture) {
            (val as THREE.Texture).dispose();
          }
        }
        mat.dispose();
      }
    }
  });
}

export function createRadialContactShadowTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 12, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.45)');
  grad.addColorStop(0.42, 'rgba(0, 0, 0, 0.18)');
  grad.addColorStop(0.78, 'rgba(0, 0, 0, 0.04)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createRoundedAlphaMaskTexture(
  widthRatio: number,
  heightRatio: number,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, size, size);

  const rx = 38 * (1 / Math.max(widthRatio, 0.7));
  const ry = 38 * (1 / Math.max(heightRatio, 0.7));
  const r = Math.min(56, Math.max(22, (rx + ry) * 0.5));

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.roundRect(2, 2, size - 4, size - 4, r);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

function createFallbackTitleTexture(title: string, maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 960;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 1280, 960);
  grad.addColorStop(0, '#101b16');
  grad.addColorStop(1, '#182821');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1280, 960);

  ctx.strokeStyle = 'rgba(16, 185, 129, 0.16)';
  ctx.lineWidth = 2;
  for (let x = 64; x < 1280; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 960);
    ctx.stroke();
  }
  for (let y = 64; y < 960; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(1280, y);
    ctx.stroke();
  }

  ctx.fillStyle = '#10B981';
  ctx.font = '700 28px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('STUDENTMARKET KG', 640, 420);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 46px "Outfit", system-ui, sans-serif';
  ctx.fillText((title || 'Product').slice(0, 32), 640, 500);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(16, maxAnisotropy);
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

function createRoundedCoreGeometry(w: number, h: number, depth: number): THREE.ExtrudeGeometry {
  const r = Math.min(w, h) * 0.036;
  const hw = w / 2;
  const hh = h / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: false,
    curveSegments: 16,
  });
  geom.translate(0, 0, -depth / 2);
  return geom;
}

function applyCoverAspect(
  tex: THREE.Texture,
  imgW: number,
  imgH: number,
  planeW: number,
  planeH: number,
): void {
  const imgAspect = imgW / Math.max(1, imgH);
  const planeAspect = planeW / Math.max(0.01, planeH);
  if (Math.abs(imgAspect - planeAspect) < 0.01) {
    tex.repeat.set(1, 1);
    tex.offset.set(0, 0);
    return;
  }
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  if (imgAspect > planeAspect) {
    const scaleX = planeAspect / imgAspect;
    tex.repeat.set(scaleX, 1);
    tex.offset.set((1 - scaleX) / 2, 0);
  } else {
    const scaleY = imgAspect / planeAspect;
    tex.repeat.set(1, scaleY);
    tex.offset.set(0, (1 - scaleY) / 2);
  }
}

function loadHighQualityImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const isExternalHttp =
      /^https?:\/\//i.test(src) &&
      typeof window !== 'undefined' &&
      !src.startsWith(window.location.origin);
    if (isExternalHttp) {
      img.crossOrigin = 'anonymous';
    }
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Image failed to load'));
    img.src = src;
  });
}

export interface RotatingPhotoHandle {
  group: THREE.Group;
  dispose: () => void;
}

/**
 * Builds a frameless, razor-sharp 3D rotating photo directly from the listing's real uploaded images.
 * Zero monitor bezel, zero clunky pedestal box, 100% crisp Full-HD colors (`toneMapped: false`).
 */
export function buildRotatingPhotoCardModel({
  frontSrc,
  backSrc,
  title,
  darkTheme,
  maxAnisotropy,
  onReady,
}: {
  frontSrc?: string | null;
  backSrc?: string | null;
  title: string;
  darkTheme: boolean;
  maxAnisotropy: number;
  onReady?: () => void;
}): RotatingPhotoHandle {
  const group = new THREE.Group();
  group.position.set(0, 0.72, 0);

  let cancelled = false;

  const populateMeshes = (
    frontTex: THREE.Texture,
    backTex: THREE.Texture,
    planeW: number,
    planeH: number,
  ) => {
    if (cancelled) {
      frontTex.dispose();
      if (backTex !== frontTex) backTex.dispose();
      return;
    }

    while (group.children.length > 0) {
      const child = group.children[0];
      group.remove(child);
      disposeObject3D(child);
    }

    const alphaMask = createRoundedAlphaMaskTexture(planeW / 1.5, planeH / 1.2, maxAnisotropy);
    const backMask = alphaMask.clone();
    backMask.needsUpdate = true;

    const cardThickness = 0.008;
    const planeOffset = cardThickness / 2 + 0.0012;

    // Hairline physical core so 90-degree edge-on spin stays sleek and never flickers
    const coreMat = new THREE.MeshStandardMaterial({
      color: darkTheme ? 0x1e2b25 : 0xcbd5cf,
      roughness: 0.35,
      metalness: 0.45,
    });
    const coreMesh = new THREE.Mesh(
      createRoundedCoreGeometry(planeW * 0.996, planeH * 0.996, cardThickness),
      coreMat,
    );
    coreMesh.castShadow = true;
    group.add(coreMesh);

    const planeGeom = new THREE.PlaneGeometry(planeW, planeH, 1, 1);

    const frontMat = new THREE.MeshBasicMaterial({
      map: frontTex,
      alphaMap: alphaMask,
      transparent: true,
      alphaTest: 0.04,
      toneMapped: false,
      side: THREE.FrontSide,
    });
    const frontPlane = new THREE.Mesh(planeGeom, frontMat);
    frontPlane.position.z = planeOffset;
    frontPlane.castShadow = true;
    group.add(frontPlane);

    const backMat = new THREE.MeshBasicMaterial({
      map: backTex,
      alphaMap: backMask,
      transparent: true,
      alphaTest: 0.04,
      toneMapped: false,
      side: THREE.FrontSide,
    });
    const backPlane = new THREE.Mesh(planeGeom.clone(), backMat);
    backPlane.position.z = -planeOffset;
    backPlane.rotation.y = Math.PI;
    backPlane.castShadow = true;
    group.add(backPlane);

    onReady?.();
  };

  if (!frontSrc) {
    const fallbackTex = createFallbackTitleTexture(title, maxAnisotropy);
    populateMeshes(fallbackTex, fallbackTex, 1.56, 1.17);
    return {
      group,
      dispose: () => {
        cancelled = true;
        disposeObject3D(group);
      },
    };
  }

  const loadFront = loadHighQualityImage(frontSrc);
  const effectiveBackSrc = backSrc && backSrc !== frontSrc ? backSrc : null;
  const loadBack = effectiveBackSrc ? loadHighQualityImage(effectiveBackSrc).catch(() => null) : Promise.resolve(null);

  Promise.all([loadFront, loadBack])
    .then(([frontImg, backImg]) => {
      if (cancelled) return;

      const rawAspect = frontImg.naturalWidth / Math.max(1, frontImg.naturalHeight);
      const clampedAspect = Math.max(0.62, Math.min(1.75, rawAspect));

      const maxW = 1.82;
      const maxH = 1.28;
      let planeW = maxW;
      let planeH = planeW / clampedAspect;
      if (planeH > maxH) {
        planeH = maxH;
        planeW = planeH * clampedAspect;
      }

      const frontTex = new THREE.Texture(frontImg);
      frontTex.colorSpace = THREE.SRGBColorSpace;
      frontTex.anisotropy = Math.min(16, maxAnisotropy);
      frontTex.generateMipmaps = true;
      frontTex.minFilter = THREE.LinearMipmapLinearFilter;
      frontTex.magFilter = THREE.LinearFilter;
      applyCoverAspect(frontTex, frontImg.naturalWidth, frontImg.naturalHeight, planeW, planeH);
      frontTex.needsUpdate = true;

      let backTex: THREE.Texture;
      if (backImg) {
        backTex = new THREE.Texture(backImg);
        backTex.colorSpace = THREE.SRGBColorSpace;
        backTex.anisotropy = Math.min(16, maxAnisotropy);
        backTex.generateMipmaps = true;
        backTex.minFilter = THREE.LinearMipmapLinearFilter;
        backTex.magFilter = THREE.LinearFilter;
        applyCoverAspect(backTex, backImg.naturalWidth, backImg.naturalHeight, planeW, planeH);
        backTex.needsUpdate = true;
      } else {
        backTex = frontTex.clone();
        backTex.needsUpdate = true;
      }

      populateMeshes(frontTex, backTex, planeW, planeH);
    })
    .catch(() => {
      if (!cancelled) {
        const fallbackTex = createFallbackTitleTexture(title, maxAnisotropy);
        populateMeshes(fallbackTex, fallbackTex, 1.56, 1.17);
      }
    });

  return {
    group,
    dispose: () => {
      cancelled = true;
      disposeObject3D(group);
    },
  };
}
