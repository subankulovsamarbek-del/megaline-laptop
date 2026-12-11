import * as THREE from 'three';

export const GRID_N = 9;
export const CELL_SIZE = 34; // 12m road + 22m city block
export const ROAD_WIDTH = 12;
export const HALF_ROAD = ROAD_WIDTH / 2;
export const BLOCK_SIZE = CELL_SIZE - ROAD_WIDTH; // 22m
export const SIDEWALK_WIDTH = 2.2;
export const CITY_HALF_SPAN = (GRID_N * CELL_SIZE) / 2; // 153m

export const ROAD_CENTERS: number[] = Array.from(
  { length: GRID_N + 1 },
  (_, i) => i * CELL_SIZE - CITY_HALF_SPAN
);

export type DistrictKind =
  | 'downtown'
  | 'park'
  | 'police'
  | 'hospital'
  | 'paynspray'
  | 'docks'
  | 'commercial'
  | 'residential';

export interface BuildingCollider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  height: number;
}

export interface PayphoneSpot {
  id: number;
  x: number;
  z: number;
  districtRu: string;
}

export interface PayNSpraySpot {
  x: number;
  z: number;
  radius: number;
}

export type PickupKind = 'pistol' | 'smg' | 'rocket' | 'health' | 'armor' | 'bribe';

export interface PickupSpawn {
  id: number;
  kind: PickupKind;
  x: number;
  z: number;
}

export interface SkyUniforms {
  uTopColor: { value: THREE.Color };
  uHorizonColor: { value: THREE.Color };
  uSunColor: { value: THREE.Color };
  uSunDir: { value: THREE.Vector3 };
  uTime: { value: number };
  uNightMix: { value: number };
}

export interface CityBuildResult {
  root: THREE.Group;
  colliders: BuildingCollider[];
  payphones: PayphoneSpot[];
  payNSprays: PayNSpraySpot[];
  pickups: PickupSpawn[];
  docksDropZone: { x: number; z: number; radius: number };
  parkCenter: { x: number; z: number };
  hospitalSpawn: { x: number; z: number };
  policeSpawn: { x: number; z: number };
  lampGlowMats: THREE.MeshStandardMaterial[];
  payphoneRings: THREE.Mesh[];
  skyUniforms: SkyUniforms;
  skyMesh: THREE.Mesh;
  dispose: () => void;
}

function hash2d(x: number, y: number, seed = 1): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function makeCanvasTexture(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  maxAniso: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.min(8, maxAniso);
  tex.needsUpdate = true;
  return tex;
}

function createBumpTexture(maxAniso: number, repeatX: number, repeatY: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 6500; i++) {
    const x = Math.floor(hash2d(i, 5, 41) * 256);
    const y = Math.floor(hash2d(i, 6, 47) * 256);
    const v = 90 + Math.floor(hash2d(x, y, 53) * 80);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(x, y, 2, 2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.min(8, maxAniso);
  tex.needsUpdate = true;
  return tex;
}

function createAsphaltTexture(maxAniso: number): THREE.CanvasTexture {
  return makeCanvasTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#232730';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 5500; i++) {
        const x = Math.floor(hash2d(i, 1, 7) * w);
        const y = Math.floor(hash2d(i, 2, 13) * h);
        const v = 26 + Math.floor(hash2d(x, y, 19) * 28);
        ctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
        ctx.fillRect(x, y, 2, 2);
      }
      // Realistic tire wear tracks & subtle asphalt tar seams
      ctx.fillStyle = 'rgba(12, 14, 20, 0.34)';
      ctx.fillRect(46, 0, 34, h);
      ctx.fillRect(174, 0, 34, h);
      ctx.fillStyle = 'rgba(10, 12, 16, 0.45)';
      ctx.fillRect(0, 118, w, 2);
      ctx.fillRect(126, 0, 2, h);
    },
    maxAniso,
    20,
    20
  );
}

function createSidewalkTexture(maxAniso: number): THREE.CanvasTexture {
  return makeCanvasTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#8F959E';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 1600; i++) {
        const x = Math.floor(hash2d(i, 3, 21) * w);
        const y = Math.floor(hash2d(i, 4, 29) * h);
        const v = 132 + Math.floor(hash2d(x, y, 31) * 26);
        ctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
        ctx.fillRect(x, y, 2, 2);
      }
      ctx.strokeStyle = 'rgba(55, 62, 72, 0.45)';
      ctx.lineWidth = 3;
      for (let g = 0; g <= w; g += 64) {
        ctx.beginPath();
        ctx.moveTo(g, 0);
        ctx.lineTo(g, h);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, g);
        ctx.lineTo(w, g);
        ctx.stroke();
      }
    },
    maxAniso,
    3,
    3
  );
}

function createFacadeTexture(
  style: 'glass' | 'brick' | 'concrete' | 'artdeco',
  maxAniso: number,
  tintHex: string
): THREE.CanvasTexture {
  return makeCanvasTexture(
    256,
    512,
    (ctx, w, h) => {
      ctx.fillStyle = tintHex;
      ctx.fillRect(0, 0, w, h);

      if (style === 'brick') {
        for (let y = 0; y < h; y += 8) {
          const offset = (y / 8) % 2 === 0 ? 0 : 8;
          ctx.fillStyle = 'rgba(20, 10, 8, 0.22)';
          ctx.fillRect(0, y, w, 1);
          for (let x = offset; x < w; x += 16) {
            ctx.fillRect(x, y, 1, 8);
          }
        }
      } else {
        // Horizontal architectural floor bands
        for (let y = 0; y < h; y += 32) {
          ctx.fillStyle = 'rgba(15, 20, 30, 0.28)';
          ctx.fillRect(0, y, w, 4);
        }
      }

      const cols = style === 'glass' ? 8 : 6;
      const rows = 14;
      const cellW = w / cols;
      const cellH = h / rows;

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const litRoll = hash2d(c, r, style.length * 19);
          const wx = c * cellW + 5;
          const wy = r * cellH + 6;
          const ww = cellW - 10;
          const wh = cellH - 12;

          // Window frame
          ctx.fillStyle = '#111827';
          ctx.fillRect(wx - 2, wy - 2, ww + 4, wh + 4);

          if (style === 'glass') {
            const grad = ctx.createLinearGradient(wx, wy, wx, wy + wh);
            if (litRoll > 0.72) {
              grad.addColorStop(0, '#FDE68A');
              grad.addColorStop(1, '#D97706');
            } else {
              grad.addColorStop(0, '#38BDF8');
              grad.addColorStop(0.5, '#1E3A5F');
              grad.addColorStop(1, '#0F172A');
            }
            ctx.fillStyle = grad;
          } else if (litRoll > 0.66) {
            ctx.fillStyle = litRoll > 0.85 ? '#FEF08A' : '#FBBF24';
          } else {
            ctx.fillStyle = '#1E293B';
          }
          ctx.fillRect(wx, wy, ww, wh);

          // Window reflection glint
          ctx.fillStyle = 'rgba(255,255,255,0.16)';
          ctx.fillRect(wx + 2, wy + 2, 3, wh - 4);
        }
      }
    },
    maxAniso,
    1,
    1
  );
}

function getDistrictAt(bx: number, bz: number): DistrictKind {
  if ((bx === 4 && bz === 4) || (bx === 4 && bz === 3)) return 'park';
  if (bx === 2 && bz === 5) return 'police';
  if (bx === 6 && bz === 2) return 'hospital';
  if ((bx === 1 && bz === 2) || (bx === 7 && bz === 7)) return 'paynspray';
  if (bx === 8 && bz >= 2 && bz <= 6) return 'docks';
  if (bx >= 3 && bx <= 5 && bz >= 2 && bz <= 6) return 'downtown';
  if (bx <= 2 || bz <= 1) return 'residential';
  return 'commercial';
}

export function getBlockCenter(bx: number, bz: number): { x: number; z: number } {
  return {
    x: ROAD_CENTERS[bx] + CELL_SIZE / 2,
    z: ROAD_CENTERS[bz] + CELL_SIZE / 2,
  };
}

export function isOnRoad(x: number, z: number): boolean {
  for (let i = 0; i < ROAD_CENTERS.length; i++) {
    const rc = ROAD_CENTERS[i];
    if (Math.abs(x - rc) <= HALF_ROAD || Math.abs(z - rc) <= HALF_ROAD) {
      return true;
    }
  }
  return false;
}

export function buildLibertyCity(renderer: THREE.WebGLRenderer): CityBuildResult {
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const root = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];
  const lampGlowMats: THREE.MeshStandardMaterial[] = [];
  const payphoneRings: THREE.Mesh[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    textures.push(t);
    return t;
  };

  const asphaltTex = trackTex(createAsphaltTexture(maxAniso));
  const asphaltBump = trackTex(createBumpTexture(maxAniso, 20, 20));
  const sidewalkTex = trackTex(createSidewalkTexture(maxAniso));
  const sidewalkBump = trackTex(createBumpTexture(maxAniso, 4, 4));

  const facadeTextures = [
    trackTex(createFacadeTexture('glass', maxAniso, '#1F2A3C')),
    trackTex(createFacadeTexture('brick', maxAniso, '#6D3428')),
    trackTex(createFacadeTexture('concrete', maxAniso, '#525866')),
    trackTex(createFacadeTexture('artdeco', maxAniso, '#7E725E')),
    trackTex(createFacadeTexture('brick', maxAniso, '#5B3A2E')),
    trackTex(createFacadeTexture('glass', maxAniso, '#28364A')),
  ];

  // 0. Atmospheric Procedural Sky Dome (visible when looking up in First-Person!)
  const skyUniforms: SkyUniforms = {
    uTopColor: { value: new THREE.Color('#1E3A5F') },
    uHorizonColor: { value: new THREE.Color('#EA8B5C') },
    uSunColor: { value: new THREE.Color('#FFE4B5') },
    uSunDir: { value: new THREE.Vector3(0.55, 0.32, 0.48).normalize() },
    uTime: { value: 0 },
    uNightMix: { value: 0 },
  };

  const skyGeo = trackGeo(new THREE.SphereGeometry(460, 32, 20));
  const skyMat = trackMat(
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: skyUniforms as unknown as Record<string, THREE.IUniform>,
      vertexShader: `
        varying vec3 vWorldDir;
        void main() {
          vWorldDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uTopColor;
        uniform vec3 uHorizonColor;
        uniform vec3 uSunColor;
        uniform vec3 uSunDir;
        uniform float uTime;
        uniform float uNightMix;
        varying vec3 vWorldDir;

        float hash2(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
        }
        float vnoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash2(i), hash2(i + vec2(1.0, 0.0)), u.x),
            mix(hash2(i + vec2(0.0, 1.0)), hash2(i + vec2(1.0, 1.0)), u.x),
            u.y
          );
        }

        void main() {
          vec3 dir = normalize(vWorldDir);
          float h = clamp(dir.y, 0.0, 1.0);
          vec3 sky = mix(uHorizonColor, uTopColor, pow(h, 0.52));

          // Procedural wispy clouds in upper hemisphere
          if (dir.y > 0.03) {
            vec2 uv = dir.xz / (dir.y + 0.18) * 1.4 + vec2(uTime * 0.012, uTime * 0.005);
            float c = vnoise(uv) * 0.6 + vnoise(uv * 2.3 + 4.1) * 0.4;
            float cloudMask = smoothstep(0.55, 0.85, c) * smoothstep(0.03, 0.25, dir.y);
            vec3 cloudCol = mix(uHorizonColor * 1.15, vec3(0.95, 0.96, 1.0), 1.0 - uNightMix * 0.72);
            sky = mix(sky, cloudCol, cloudMask * (0.45 - uNightMix * 0.25));
          }

          // Sun disc + Mie atmospheric halo
          float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
          sky += uSunColor * pow(sunDot, 10.0) * 0.42;
          sky += uSunColor * smoothstep(0.9975, 0.9994, sunDot) * 1.8;

          // Subtle stars at night
          if (uNightMix > 0.2 && dir.y > 0.12) {
            float s = hash2(floor(dir.xz * 260.0));
            if (s > 0.9965) {
              sky += vec3(0.85, 0.9, 1.0) * uNightMix * smoothstep(0.12, 0.4, dir.y);
            }
          }

          gl_FragColor = vec4(sky, 1.0);
        }
      `,
    })
  );
  const skyMesh = new THREE.Mesh(skyGeo, skyMat);
  skyMesh.frustumCulled = false;
  root.add(skyMesh);

  // 1. Base Asphalt Ground + Outer Harbor Water & Horizon Perimeter
  const cityGroundSize = GRID_N * CELL_SIZE + ROAD_WIDTH + 20;
  const roadGeo = trackGeo(new THREE.PlaneGeometry(cityGroundSize, cityGroundSize));
  roadGeo.rotateX(-Math.PI / 2);
  const roadMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: asphaltTex,
      bumpMap: asphaltBump,
      bumpScale: 0.04,
      roughness: 0.82,
      metalness: 0.06,
    })
  );
  const roadPlane = new THREE.Mesh(roadGeo, roadMat);
  roadPlane.receiveShadow = true;
  root.add(roadPlane);

  // Outer Waterfront Sea & Harbor Perimeter
  const waterGeo = trackGeo(new THREE.PlaneGeometry(1100, 1100));
  waterGeo.rotateX(-Math.PI / 2);
  const waterMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#0E4B6E',
      roughness: 0.12,
      metalness: 0.65,
    })
  );
  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.position.set(0, -0.65, 0);
  root.add(waterMesh);

  // Concrete Seawall Skirt around Liberty Island
  const seawallGeo = trackGeo(new THREE.BoxGeometry(cityGroundSize + 4, 1.2, cityGroundSize + 4));
  const seawallMat = trackMat(new THREE.MeshStandardMaterial({ color: '#474E59', roughness: 0.9 }));
  const seawall = new THREE.Mesh(seawallGeo, seawallMat);
  seawall.position.set(0, -0.61, 0);
  root.add(seawall);

  // 2. Road Markings (Double Yellow Centerlines + White Crosswalk Stripes) via InstancedMesh
  const dashGeo = trackGeo(new THREE.BoxGeometry(0.18, 0.02, 2.2));
  const yellowLineMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#EAB308', roughness: 0.5 })
  );
  const whiteLineMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#E2E8F0', roughness: 0.55 })
  );

  const yellowDashes: THREE.Matrix4[] = [];
  const whiteStripes: THREE.Matrix4[] = [];
  const dummy = new THREE.Object3D();

  for (let ri = 0; ri < ROAD_CENTERS.length; ri++) {
    const rc = ROAD_CENTERS[ri];
    for (let bi = 0; bi < GRID_N; bi++) {
      const segCenter = ROAD_CENTERS[bi] + CELL_SIZE / 2;
      // N-S avenue dashes along Z at x = rc
      for (let d = -9; d <= 9; d += 3.6) {
        for (const offset of [-0.22, 0.22]) {
          dummy.position.set(rc + offset, 0.015, segCenter + d);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          yellowDashes.push(dummy.matrix.clone());
        }
      }
      // E-W street dashes along X at z = rc
      for (let d = -9; d <= 9; d += 3.6) {
        for (const offset of [-0.22, 0.22]) {
          dummy.position.set(segCenter + d, 0.015, rc + offset);
          dummy.rotation.set(0, Math.PI / 2, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          yellowDashes.push(dummy.matrix.clone());
        }
      }
    }

    // Zebra Crosswalks at intersections
    for (let rj = 0; rj < ROAD_CENTERS.length; rj++) {
      const rcz = ROAD_CENTERS[rj];
      for (let s = -4.2; s <= 4.2; s += 1.4) {
        for (const sign of [-1, 1]) {
          dummy.position.set(rc + s, 0.018, rcz + sign * (HALF_ROAD + 1.1));
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(2.4, 1, 0.8);
          dummy.updateMatrix();
          whiteStripes.push(dummy.matrix.clone());

          dummy.position.set(rc + sign * (HALF_ROAD + 1.1), 0.018, rcz + s);
          dummy.rotation.set(0, Math.PI / 2, 0);
          dummy.scale.set(2.4, 1, 0.8);
          dummy.updateMatrix();
          whiteStripes.push(dummy.matrix.clone());
        }
      }
    }
  }

  const yellowInst = new THREE.InstancedMesh(dashGeo, yellowLineMat, yellowDashes.length);
  for (let i = 0; i < yellowDashes.length; i++) yellowInst.setMatrixAt(i, yellowDashes[i]);
  yellowInst.instanceMatrix.needsUpdate = true;
  yellowInst.computeBoundingSphere();
  root.add(yellowInst);

  const whiteInst = new THREE.InstancedMesh(dashGeo, whiteLineMat, whiteStripes.length);
  for (let i = 0; i < whiteStripes.length; i++) whiteInst.setMatrixAt(i, whiteStripes[i]);
  whiteInst.instanceMatrix.needsUpdate = true;
  whiteInst.computeBoundingSphere();
  root.add(whiteInst);

  // 3. Shared materials & geometries for city blocks, buildings, streetlamps & trees
  const sidewalkGeo = trackGeo(new THREE.BoxGeometry(BLOCK_SIZE, 0.22, BLOCK_SIZE));
  const sidewalkMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: sidewalkTex,
      bumpMap: sidewalkBump,
      bumpScale: 0.025,
      roughness: 0.84,
      metalness: 0.04,
    })
  );
  const grassMat = trackMat(new THREE.MeshStandardMaterial({ color: '#3F7A32', roughness: 0.92 }));
  const roofMat = trackMat(new THREE.MeshStandardMaterial({ color: '#333A45', roughness: 0.9 }));
  const trimMat = trackMat(new THREE.MeshStandardMaterial({ color: '#262B34', roughness: 0.72, metalness: 0.15 }));
  const shopGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#FEF3C7',
      emissive: '#F59E0B',
      emissiveIntensity: 0.65,
      roughness: 0.25,
    })
  );
  lampGlowMats.push(shopGlowMat);
  const buildingMats = facadeTextures.map((tex) =>
    trackMat(
      new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.52,
        metalness: 0.2,
      })
    )
  );

  const colliders: BuildingCollider[] = [];
  const payphones: PayphoneSpot[] = [];
  const payNSprays: PayNSpraySpot[] = [];
  const pickups: PickupSpawn[] = [];
  const streetLampPositions: { x: number; z: number }[] = [];
  const treePositions: { x: number; z: number; scale: number }[] = [];
  const hydrantPositions: { x: number; z: number }[] = [];
  const awningSpots: { x: number; y: number; z: number; w: number; color: string }[] = [];

  const addBoxBuilding = (
    cx: number,
    cz: number,
    w: number,
    d: number,
    h: number,
    matIdx: number,
    addRoofProps = true
  ) => {
    const group = new THREE.Group();
    group.position.set(cx, 0.22, cz);

    // Base lobby/storefront plinth
    const plinthH = Math.min(3.5, h * 0.22);
    const plinthGeo = trackGeo(new THREE.BoxGeometry(w + 0.24, plinthH, d + 0.24));
    const plinthMesh = new THREE.Mesh(plinthGeo, trimMat);
    plinthMesh.position.y = plinthH / 2;
    plinthMesh.castShadow = true;
    plinthMesh.receiveShadow = true;
    group.add(plinthMesh);

    // Warm street-level storefront display strip
    const shopStrip = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(w * 0.72, plinthH * 0.52, d + 0.3)),
      shopGlowMat
    );
    shopStrip.position.y = plinthH * 0.45;
    group.add(shopStrip);

    // Main facade tower
    const towerH = Math.max(3, h - plinthH);
    const towerGeo = trackGeo(new THREE.BoxGeometry(w, towerH, d));
    const towerMesh = new THREE.Mesh(towerGeo, buildingMats[matIdx % buildingMats.length]);
    towerMesh.position.y = plinthH + towerH / 2;
    towerMesh.castShadow = true;
    towerMesh.receiveShadow = true;
    group.add(towerMesh);

    // Mid-height architectural ledge cornice
    if (h > 14) {
      const ledge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w + 0.34, 0.35, d + 0.34)), trimMat);
      ledge.position.y = plinthH + towerH * 0.52;
      group.add(ledge);
    }

    // Roof parapet cap
    const capGeo = trackGeo(new THREE.BoxGeometry(w + 0.36, 0.6, d + 0.36));
    const capMesh = new THREE.Mesh(capGeo, roofMat);
    capMesh.position.y = h + 0.28;
    group.add(capMesh);

    if (addRoofProps) {
      const hvacGeo = trackGeo(new THREE.BoxGeometry(Math.min(3.2, w * 0.35), 1.3, Math.min(3.2, d * 0.35)));
      const hvac = new THREE.Mesh(hvacGeo, trimMat);
      hvac.position.set(w * 0.14, h + 1.1, -d * 0.12);
      group.add(hvac);

      if (h > 22) {
        const spireGeo = trackGeo(new THREE.CylinderGeometry(0.12, 0.25, 5.5, 8));
        const spire = new THREE.Mesh(spireGeo, trimMat);
        spire.position.set(-w * 0.18, h + 3.0, d * 0.16);
        group.add(spire);
      }
    }

    const awningPalette = ['#B91C1C', '#1D4ED8', '#047857', '#B45309', '#6D28D9'];
    if (w >= 6.8) {
      awningSpots.push({
        x: cx,
        y: 3.15,
        z: cz + d / 2 + 0.55,
        w: w * 0.62,
        color: awningPalette[(Math.abs(Math.round(cx + cz)) + matIdx) % awningPalette.length],
      });
    }

    root.add(group);
    colliders.push({
      minX: cx - w / 2 - 0.2,
      maxX: cx + w / 2 + 0.2,
      minZ: cz - d / 2 - 0.2,
      maxZ: cz + d / 2 + 0.2,
      height: h,
    });
  };

  let docksDropZone = { x: 0, z: 0, radius: 5.5 };
  let parkCenter = { x: 0, z: 0 };
  let hospitalSpawn = { x: 0, z: 0 };
  let policeSpawn = { x: 0, z: 0 };

  for (let bz = 0; bz < GRID_N; bz++) {
    for (let bx = 0; bx < GRID_N; bx++) {
      const { x: cx, z: cz } = getBlockCenter(bx, bz);
      const distKind = getDistrictAt(bx, bz);

      // Raised concrete sidewalk slab for every block
      const swMesh = new THREE.Mesh(sidewalkGeo, sidewalkMat);
      swMesh.position.set(cx, 0.11, cz);
      swMesh.receiveShadow = true;
      root.add(swMesh);

      // Corner streetlamps & fire hydrants at block corners
      streetLampPositions.push({ x: cx - BLOCK_SIZE / 2 + 0.7, z: cz - BLOCK_SIZE / 2 + 0.7 });
      if ((bx + bz) % 2 === 0) {
        streetLampPositions.push({ x: cx + BLOCK_SIZE / 2 - 0.7, z: cz + BLOCK_SIZE / 2 - 0.7 });
        hydrantPositions.push({ x: cx - BLOCK_SIZE / 2 + 0.9, z: cz + BLOCK_SIZE / 2 - 2.2 });
      }

      if (distKind === 'park') {
        const lawnGeo = trackGeo(new THREE.BoxGeometry(BLOCK_SIZE - 3.6, 0.08, BLOCK_SIZE - 3.6));
        const lawn = new THREE.Mesh(lawnGeo, grassMat);
        lawn.position.set(cx, 0.24, cz);
        lawn.receiveShadow = true;
        root.add(lawn);

        if (bz === 4) {
          parkCenter = { x: cx, z: cz };
          const fountainBaseGeo = trackGeo(new THREE.CylinderGeometry(4.2, 4.5, 0.5, 16));
          const fountainBase = new THREE.Mesh(fountainBaseGeo, seawallMat);
          fountainBase.position.set(cx, 0.45, cz);
          root.add(fountainBase);

          const fountainWaterGeo = trackGeo(new THREE.CylinderGeometry(3.6, 3.6, 0.45, 16));
          const fountainWater = new THREE.Mesh(fountainWaterGeo, waterMat);
          fountainWater.position.set(cx, 0.52, cz);
          root.add(fountainWater);
        }

        treePositions.push(
          { x: cx - 6.5, z: cz - 6.5, scale: 1.0 },
          { x: cx + 6.5, z: cz - 6.5, scale: 1.15 },
          { x: cx - 6.5, z: cz + 6.5, scale: 0.95 },
          { x: cx + 6.5, z: cz + 6.5, scale: 1.1 }
        );
      } else if (distKind === 'police') {
        policeSpawn = { x: cx, z: cz + BLOCK_SIZE / 2 + 3.5 };
        // LCPD Precinct Building
        addBoxBuilding(cx, cz - 1.5, 15.5, 12.5, 13.5, 2, true);
        const signGeo = trackGeo(new THREE.BoxGeometry(8.5, 1.5, 0.4));
        const signMat = trackMat(
          new THREE.MeshStandardMaterial({
            color: '#1D4ED8',
            emissive: '#2563EB',
            emissiveIntensity: 0.85,
          })
        );
        const sign = new THREE.Mesh(signGeo, signMat);
        sign.position.set(cx, 5.0, cz + 4.95);
        root.add(sign);
      } else if (distKind === 'hospital') {
        hospitalSpawn = { x: cx, z: cz + BLOCK_SIZE / 2 + 3.8 };
        addBoxBuilding(cx, cz - 1.2, 16, 13, 15, 0, true);
        const crossMat = trackMat(
          new THREE.MeshStandardMaterial({
            color: '#EF4444',
            emissive: '#DC2626',
            emissiveIntensity: 0.75,
          })
        );
        const crossV = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.4, 4.2, 0.4)), crossMat);
        crossV.position.set(cx, 7.2, cz + 5.5);
        const crossH = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.2, 1.4, 0.4)), crossMat);
        crossH.position.set(cx, 7.2, cz + 5.5);
        root.add(crossV, crossH);
      } else if (distKind === 'paynspray') {
        // Drive-through Pay'n'Spray repair garage!
        payNSprays.push({ x: cx, z: cz, radius: 5.5 });
        const apronMat = trackMat(new THREE.MeshStandardMaterial({ color: '#F59E0B', roughness: 0.6 }));
        const apron = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(14, 0.05, 16)), apronMat);
        apron.position.set(cx, 0.24, cz);
        root.add(apron);

        const wallMat = trackMat(new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.75 }));
        const leftWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.2, 5.2, 14)), wallMat);
        leftWall.position.set(cx - 5.8, 2.8, cz);
        const rightWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.2, 5.2, 14)), wallMat);
        rightWall.position.set(cx + 5.8, 2.8, cz);
        const roofBay = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(14.2, 1.2, 14.4)), roofMat);
        roofBay.position.set(cx, 5.8, cz);
        const neonSign = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(9.6, 1.2, 0.4)),
          trackMat(
            new THREE.MeshStandardMaterial({
              color: '#38BDF8',
              emissive: '#0EA5E9',
              emissiveIntensity: 1.1,
            })
          )
        );
        neonSign.position.set(cx, 5.6, cz + 7.3);
        root.add(leftWall, rightWall, roofBay, neonSign);
        colliders.push(
          { minX: cx - 7, maxX: cx - 4.6, minZ: cz - 7, maxZ: cz + 7, height: 5.2 },
          { minX: cx + 4.6, maxX: cx + 7, minZ: cz - 7, maxZ: cz + 7, height: 5.2 }
        );
      } else if (distKind === 'docks') {
        if (bz === 4) {
          docksDropZone = { x: cx, z: cz, radius: 5.5 };
          const dropPad = new THREE.Mesh(
            trackGeo(new THREE.RingGeometry(3.4, 4.4, 24)),
            trackMat(
              new THREE.MeshBasicMaterial({
                color: '#FACC15',
                side: THREE.DoubleSide,
              })
            )
          );
          dropPad.rotation.x = -Math.PI / 2;
          dropPad.position.set(cx, 0.27, cz);
          root.add(dropPad);
        } else {
          // Shipping containers
          const contColors = ['#B91C1C', '#1D4ED8', '#0F766E', '#D97706'];
          for (let ci = 0; ci < 2; ci++) {
            const ox = cx + (ci === 0 ? -4.2 : 4.2);
            const col = contColors[(bz + ci) % contColors.length];
            const cMat = trackMat(
              new THREE.MeshStandardMaterial({ color: col, roughness: 0.65, metalness: 0.3 })
            );
            const box = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.4, 3.2, 13.5)), cMat);
            box.position.set(ox, 1.82, cz);
            box.castShadow = true;
            box.receiveShadow = true;
            root.add(box);
            colliders.push({
              minX: ox - 3.3,
              maxX: ox + 3.3,
              minZ: cz - 6.8,
              maxZ: cz + 6.8,
              height: 3.2,
            });
          }
        }
      } else {
        // City sky-rise / brownstone block
        const r = hash2d(bx, bz, 99);
        if (distKind === 'downtown' && r > 0.35) {
          const h = 22 + Math.floor(r * 20);
          addBoxBuilding(cx, cz, 15.8, 15.8, h, (bx + bz) % buildingMats.length, true);
        } else {
          // 2 smaller side-by-side buildings per block with alley space between them
          const h1 = 10 + Math.floor(hash2d(bx, bz, 17) * 14);
          const h2 = 11 + Math.floor(hash2d(bx, bz, 33) * 15);
          addBoxBuilding(cx - 4.4, cz, 7.2, 14.8, h1, (bx * 2 + bz) % buildingMats.length, true);
          addBoxBuilding(cx + 4.4, cz, 7.2, 14.8, h2, (bx + bz * 3 + 1) % buildingMats.length, true);
        }

        if (distKind === 'residential' && r < 0.45) {
          treePositions.push({ x: cx, z: cz + 9.2, scale: 0.85 });
        }
      }
    }
  }

  // 4. Instanced Streetlamps (Pole + Arm + Glowing Sodium Bulb)
  const poleGeo = trackGeo(new THREE.CylinderGeometry(0.1, 0.14, 5.4, 8));
  const poleMat = trackMat(new THREE.MeshStandardMaterial({ color: '#1E293B', metalness: 0.7, roughness: 0.35 }));
  const armGeo = trackGeo(new THREE.BoxGeometry(1.1, 0.1, 0.1));
  const bulbGeo = trackGeo(new THREE.BoxGeometry(0.55, 0.22, 0.32));
  const bulbMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#FEF08A',
      emissive: '#FBBF24',
      emissiveIntensity: 1.5,
      roughness: 0.2,
    })
  );
  lampGlowMats.push(bulbMat);

  const poleInst = new THREE.InstancedMesh(poleGeo, poleMat, streetLampPositions.length);
  const armInst = new THREE.InstancedMesh(armGeo, poleMat, streetLampPositions.length);
  const bulbInst = new THREE.InstancedMesh(bulbGeo, bulbMat, streetLampPositions.length);
  for (let i = 0; i < streetLampPositions.length; i++) {
    const lp = streetLampPositions[i];
    dummy.position.set(lp.x, 2.9, lp.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    poleInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(lp.x + 0.45, 5.55, lp.z);
    dummy.updateMatrix();
    armInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(lp.x + 0.75, 5.48, lp.z);
    dummy.updateMatrix();
    bulbInst.setMatrixAt(i, dummy.matrix);
  }
  poleInst.instanceMatrix.needsUpdate = true;
  armInst.instanceMatrix.needsUpdate = true;
  bulbInst.instanceMatrix.needsUpdate = true;
  poleInst.computeBoundingSphere();
  armInst.computeBoundingSphere();
  bulbInst.computeBoundingSphere();
  root.add(poleInst, armInst, bulbInst);

  // Fire Hydrants along sidewalks
  if (hydrantPositions.length > 0) {
    const hydGeo = trackGeo(new THREE.CylinderGeometry(0.16, 0.2, 0.72, 10));
    const hydMat = trackMat(new THREE.MeshStandardMaterial({ color: '#DC2626', roughness: 0.4, metalness: 0.35 }));
    const hydInst = new THREE.InstancedMesh(hydGeo, hydMat, hydrantPositions.length);
    for (let i = 0; i < hydrantPositions.length; i++) {
      dummy.position.set(hydrantPositions[i].x, 0.58, hydrantPositions[i].z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      hydInst.setMatrixAt(i, dummy.matrix);
    }
    hydInst.instanceMatrix.needsUpdate = true;
    hydInst.computeBoundingSphere();
    root.add(hydInst);
  }

  // Storefront Awnings
  if (awningSpots.length > 0) {
    const awnGeo = trackGeo(new THREE.BoxGeometry(1, 0.22, 1.05));
    const awnMat = trackMat(new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.7 }));
    const awnInst = new THREE.InstancedMesh(awnGeo, awnMat, awningSpots.length);
    const tmpCol = new THREE.Color();
    for (let i = 0; i < awningSpots.length; i++) {
      const aw = awningSpots[i];
      dummy.position.set(aw.x, aw.y, aw.z);
      dummy.rotation.set(0.22, 0, 0);
      dummy.scale.set(aw.w, 1, 1);
      dummy.updateMatrix();
      awnInst.setMatrixAt(i, dummy.matrix);
      tmpCol.set(aw.color);
      awnInst.setColorAt(i, tmpCol);
    }
    awnInst.instanceMatrix.needsUpdate = true;
    if (awnInst.instanceColor) awnInst.instanceColor.needsUpdate = true;
    awnInst.computeBoundingSphere();
    root.add(awnInst);
  }

  // 5. Instanced 3D Trees with subtle tint variation
  const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.34, 2.6, 8));
  const trunkMat = trackMat(new THREE.MeshStandardMaterial({ color: '#5C4033', roughness: 0.9 }));
  const foliageGeo = trackGeo(new THREE.DodecahedronGeometry(1.75, 1));
  const foliageMat = trackMat(new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.85 }));

  const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, treePositions.length);
  const foliageInst = new THREE.InstancedMesh(foliageGeo, foliageMat, treePositions.length);
  const treeTints = ['#2E6F29', '#3B7A34', '#266124', '#4B8338'];
  const treeCol = new THREE.Color();
  for (let i = 0; i < treePositions.length; i++) {
    const tp = treePositions[i];
    dummy.position.set(tp.x, 1.5 * tp.scale, tp.z);
    dummy.rotation.set(0, i * 1.1, 0);
    dummy.scale.setScalar(tp.scale);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(tp.x, 3.6 * tp.scale, tp.z);
    dummy.updateMatrix();
    foliageInst.setMatrixAt(i, dummy.matrix);
    treeCol.set(treeTints[i % treeTints.length]);
    foliageInst.setColorAt(i, treeCol);
  }
  trunkInst.instanceMatrix.needsUpdate = true;
  foliageInst.instanceMatrix.needsUpdate = true;
  if (foliageInst.instanceColor) foliageInst.instanceColor.needsUpdate = true;
  trunkInst.computeBoundingSphere();
  foliageInst.computeBoundingSphere();
  root.add(trunkInst, foliageInst);

  // 6. Payphones (6 classic GTA 1 ringing mission booths!)
  const payphoneBlocks: { bx: number; bz: number; nameRu: string }[] = [
    { bx: 3, bz: 4, nameRu: 'Центр Либерти' },
    { bx: 5, bz: 5, nameRu: 'Деловой квартал' },
    { bx: 2, bz: 3, nameRu: 'Станция метро' },
    { bx: 6, bz: 5, nameRu: 'Южный рынок' },
    { bx: 1, bz: 6, nameRu: 'Портовая площадь' },
    { bx: 7, bz: 3, nameRu: 'Бруклин-Хайтс' },
  ];

  const boothBodyMat = trackMat(new THREE.MeshStandardMaterial({ color: '#DC2626', roughness: 0.35, metalness: 0.3 }));
  const boothGlassMat = trackMat(new THREE.MeshStandardMaterial({ color: '#93C5FD', roughness: 0.15, metalness: 0.5 }));
  const ringMat = trackMat(new THREE.MeshBasicMaterial({ color: '#FACC15', side: THREE.DoubleSide }));

  payphoneBlocks.forEach((pb, idx) => {
    const bc = getBlockCenter(pb.bx, pb.bz);
    const px = bc.x + 9.4;
    const pz = bc.z + 9.4;
    payphones.push({ id: idx, x: px, z: pz, districtRu: pb.nameRu });

    const booth = new THREE.Group();
    booth.position.set(px, 0.22, pz);
    const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.1, 2.35, 1.1)), boothBodyMat);
    base.position.y = 1.175;
    const glass = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.92, 1.5, 1.14)), boothGlassMat);
    glass.position.y = 1.45;
    booth.add(base, glass);
    root.add(booth);

    const ring = new THREE.Mesh(trackGeo(new THREE.RingGeometry(1.3, 1.75, 24)), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(px, 0.28, pz);
    root.add(ring);
    payphoneRings.push(ring);
  });

  // 7. Weapon & Powerup Pickup Spawns
  const pickupConfigs: { bx: number; bz: number; dx: number; dz: number; kind: PickupKind }[] = [
    { bx: 4, bz: 4, dx: 0, dz: 6.5, kind: 'bribe' },
    { bx: 3, bz: 3, dx: 0, dz: 9.5, kind: 'smg' },
    { bx: 5, bz: 3, dx: 0, dz: 9.5, kind: 'pistol' },
    { bx: 6, bz: 4, dx: -9.5, dz: 0, kind: 'rocket' },
    { bx: 6, bz: 2, dx: 8.5, dz: 8.5, kind: 'health' },
    { bx: 2, bz: 5, dx: 8.5, dz: 8.5, kind: 'armor' },
    { bx: 1, bz: 4, dx: 0, dz: 9.5, kind: 'bribe' },
    { bx: 7, bz: 5, dx: 0, dz: 9.5, kind: 'rocket' },
    { bx: 3, bz: 6, dx: 9.5, dz: 0, kind: 'armor' },
    { bx: 5, bz: 1, dx: 0, dz: 9.5, kind: 'smg' },
  ];

  pickupConfigs.forEach((pc, idx) => {
    const bc = getBlockCenter(pc.bx, pc.bz);
    pickups.push({
      id: idx,
      kind: pc.kind,
      x: bc.x + pc.dx,
      z: bc.z + pc.dz,
    });
  });

  return {
    root,
    colliders,
    payphones,
    payNSprays,
    pickups,
    docksDropZone,
    parkCenter,
    hospitalSpawn,
    policeSpawn,
    lampGlowMats,
    payphoneRings,
    skyUniforms,
    skyMesh,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
