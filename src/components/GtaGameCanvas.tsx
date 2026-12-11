import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  buildLibertyCity,
  BuildingCollider,
  CITY_HALF_SPAN,
  getBlockCenter,
  ROAD_CENTERS,
} from '../game/gtaCity';
import {
  CarEntity,
  EntityFactory,
  PedEntity,
  PickupEntity,
  VEHICLE_SPECS,
  VehicleKind,
  WEAPON_SPECS,
  WeaponId,
} from '../game/gtaEntities';
import { gtaAudio } from '../game/gtaAudio';

export type CameraMode = 'firstperson' | 'chase' | 'topdown';
export type DayMode = 'sunset' | 'day' | 'night';

export interface GtaBannerEvent {
  id: number;
  title: string;
  subtitle: string;
  tone: 'gold' | 'red' | 'blue' | 'green';
}

export interface TouchInputState {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  action: boolean;
  enterCar: boolean;
}

export interface GtaHudSnapshot {
  cash: number;
  targetCash: number;
  multiplier: number;
  wantedLevel: number;
  hp: number;
  armor: number;
  lives: number;
  weapon: WeaponId;
  unlockedWeapons: WeaponId[];
  ammo: Record<WeaponId, number>;
  inVehicle: boolean;
  vehicleName: string;
  vehicleHp: number;
  vehicleMaxHp: number;
  speedKmh: number;
  districtRu: string;
  missionTitle: string;
  missionDesc: string;
  missionTimeLeft: number | null;
  missionTarget: { x: number; z: number } | null;
  nearestPayphone: { x: number; z: number } | null;
  payNSprays: { x: number; z: number }[];
  playerX: number;
  playerZ: number;
  playerYaw: number;
  policeDots: { x: number; z: number }[];
  pointerLocked: boolean;
  nearbyCarName: string | null;
  phase: 'playing' | 'wasted' | 'busted' | 'chapter_passed';
}

interface GtaGameCanvasProps {
  paused: boolean;
  cameraMode: CameraMode;
  dayMode: DayMode;
  soundEnabled: boolean;
  restartNonce: number;
  selectedWeapon: WeaponId;
  onSelectWeapon: (w: WeaponId) => void;
  touchRef: React.MutableRefObject<TouchInputState>;
  onHudUpdate: (snap: GtaHudSnapshot) => void;
  onBanner: (banner: GtaBannerEvent) => void;
  onCycleCamera: () => void;
  onCycleRadio: () => void;
  onTogglePause: () => void;
}

type MissionKind = 'beast_heist' | 'gang_hit' | 'kill_frenzy' | 'heat_escape';

interface ActiveMission {
  kind: MissionKind;
  title: string;
  desc: string;
  stage: number;
  timeLeft: number;
  targetX: number;
  targetZ: number;
  targetCarId?: number;
  killsDone: number;
  killsRequired: number;
}

interface BulletSlot {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  isRocket: boolean;
  fromPlayer: boolean;
  damage: number;
}

interface ParticleSlot {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  scale: number;
  r: number;
  g: number;
  b: number;
}

// Pre-allocated math helpers for zero GC overhead inside requestAnimationFrame
const _v1 = new THREE.Vector3();
const _camPos = new THREE.Vector3();
const _camLook = new THREE.Vector3();
const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

const TARGET_CHAPTER_CASH = 100000;
const PLAY_BOUND = CITY_HALF_SPAN + 4;
const BULLET_POOL = 28;
const PARTICLE_POOL = 160;

function detectSoftwareWebgl(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    let software = false;
    if (dbg) {
      const rendererName = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '').toLowerCase();
      software = /swiftshader|llvmpipe|mesa|software|virtualbox|microsoft basic/i.test(rendererName);
    }
    const loseExt = gl.getExtension('WEBGL_lose_context');
    if (loseExt) loseExt.loseContext();
    return software;
  } catch {
    return false;
  }
}

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function normalizeAngle(a: number): number {
  let r = a;
  while (r > Math.PI) r -= Math.PI * 2;
  while (r < -Math.PI) r += Math.PI * 2;
  return r;
}

function getDistrictLabel(x: number, z: number): string {
  if (x > 95) return 'Восточные Доки';
  if (Math.abs(x) < 38 && Math.abs(z + 17) < 38) return 'Центральный Парк';
  if (x < -45 && z > 10) return 'Участок LCPD';
  if (x > 25 && z < -30) return 'Госпиталь Либерти';
  if (Math.abs(x) < 60 && Math.abs(z) < 60) return 'Даунтаун';
  if (z < -70) return 'Северный Бруклин';
  if (z > 70) return 'Южный Гарбор';
  return 'Либерти-Сити';
}

function resolveCircleAabb(
  x: number,
  z: number,
  radius: number,
  col: BuildingCollider
): { hit: boolean; nx: number; nz: number; push: number } {
  const closestX = clamp(x, col.minX, col.maxX);
  const closestZ = clamp(z, col.minZ, col.maxZ);
  const dx = x - closestX;
  const dz = z - closestZ;
  const distSq = dx * dx + dz * dz;
  if (distSq >= radius * radius) {
    return { hit: false, nx: 0, nz: 0, push: 0 };
  }
  if (distSq > 1e-6) {
    const dist = Math.sqrt(distSq);
    return { hit: true, nx: dx / dist, nz: dz / dist, push: radius - dist };
  }
  const leftPen = x - col.minX;
  const rightPen = col.maxX - x;
  const topPen = z - col.minZ;
  const botPen = col.maxZ - z;
  const m = Math.min(leftPen, rightPen, topPen, botPen);
  if (m === leftPen) return { hit: true, nx: -1, nz: 0, push: leftPen + radius };
  if (m === rightPen) return { hit: true, nx: 1, nz: 0, push: rightPen + radius };
  if (m === topPen) return { hit: true, nx: 0, nz: -1, push: topPen + radius };
  return { hit: true, nx: 0, nz: 1, push: botPen + radius };
}

export const GtaGameCanvas: React.FC<GtaGameCanvasProps> = ({
  paused,
  cameraMode,
  dayMode,
  soundEnabled,
  restartNonce,
  selectedWeapon,
  onSelectWeapon,
  touchRef,
  onHudUpdate,
  onBanner,
  onCycleCamera,
  onCycleRadio,
  onTogglePause,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);

  const pausedRef = useRef(paused);
  pausedRef.current = paused;

  const camModeRef = useRef(cameraMode);
  camModeRef.current = cameraMode;

  const dayModeRef = useRef(dayMode);
  dayModeRef.current = dayMode;

  const selectedWeaponRef = useRef(selectedWeapon);
  selectedWeaponRef.current = selectedWeapon;

  const callbacksRef = useRef({
    onHudUpdate,
    onBanner,
    onSelectWeapon,
    onCycleCamera,
    onCycleRadio,
    onTogglePause,
  });
  callbacksRef.current = {
    onHudUpdate,
    onBanner,
    onSelectWeapon,
    onCycleCamera,
    onCycleRadio,
    onTogglePause,
  };

  useEffect(() => {
    gtaAudio.setEnabled(soundEnabled);
  }, [soundEnabled]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebgl();
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth || 1280, container.clientHeight || 720);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const fog = new THREE.FogExp2('#D98762', 0.0038);
    scene.fog = fog;
    scene.background = new THREE.Color('#EA8B5C');

    // IBL reflections for metallic vehicles & windows
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(
      64,
      (container.clientWidth || 1280) / (container.clientHeight || 720),
      0.08,
      540
    );
    scene.add(camera);

    const hemiLight = new THREE.HemisphereLight('#93C5FD', '#47362B', 0.95);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight('#FFE2BA', 2.65);
    sunLight.position.set(45, 72, 38);
    sunLight.castShadow = !isSoftwareGl;
    if (!isSoftwareGl) {
      sunLight.shadow.mapSize.set(2048, 2048);
      sunLight.shadow.camera.near = 10;
      sunLight.shadow.camera.far = 210;
      const d = 44;
      sunLight.shadow.camera.left = -d;
      sunLight.shadow.camera.right = d;
      sunLight.shadow.camera.top = d;
      sunLight.shadow.camera.bottom = -d;
      sunLight.shadow.bias = -0.0005;
    }
    scene.add(sunLight);
    scene.add(sunLight.target);

    // Pooled dynamic lights for vehicle headlights & gunfire/explosion flashes
    const headlightSpot = new THREE.SpotLight('#FFF7D6', 0, 52, Math.PI / 5, 0.48, 1.4);
    scene.add(headlightSpot);
    scene.add(headlightSpot.target);

    const flashLight = new THREE.PointLight('#FDBA74', 0, 24, 1.6);
    scene.add(flashLight);

    const city = buildLibertyCity(renderer);
    scene.add(city.root);

    const factory = new EntityFactory();

    // First-Person Viewmodel & Car Cockpit attached directly to camera
    const fpRig = factory.createFirstPersonRig();
    camera.add(fpRig.root);

    // 3D Yellow Guidance Arrow (visible in 3rd-person / top-down)
    const arrowGroup = new THREE.Group();
    const arrowMat = new THREE.MeshStandardMaterial({
      color: '#FACC15',
      emissive: '#F59E0B',
      emissiveIntensity: 0.9,
      roughness: 0.25,
      metalness: 0.3,
    });
    const arrowConeGeo = new THREE.ConeGeometry(0.45, 1.15, 8);
    arrowConeGeo.rotateX(Math.PI / 2);
    const arrowTailGeo = new THREE.BoxGeometry(0.26, 0.16, 0.75);
    const arrowCone = new THREE.Mesh(arrowConeGeo, arrowMat);
    arrowCone.position.z = 0.52;
    const arrowTail = new THREE.Mesh(arrowTailGeo, arrowMat);
    arrowTail.position.z = -0.22;
    arrowGroup.add(arrowCone, arrowTail);
    scene.add(arrowGroup);

    // 3D Mission Target Pillar Ring + Vertical Beacon (great for First-Person visibility!)
    const missionRingGeo = new THREE.RingGeometry(2.4, 3.2, 28);
    const missionRingMat = new THREE.MeshBasicMaterial({
      color: '#F97316',
      side: THREE.DoubleSide,
    });
    const missionRing = new THREE.Mesh(missionRingGeo, missionRingMat);
    missionRing.rotation.x = -Math.PI / 2;
    missionRing.visible = false;
    scene.add(missionRing);

    const beaconGeo = new THREE.CylinderGeometry(0.32, 0.32, 34, 12, 1, true);
    const beaconMat = new THREE.MeshBasicMaterial({
      color: '#F59E0B',
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const missionBeacon = new THREE.Mesh(beaconGeo, beaconMat);
    missionBeacon.visible = false;
    scene.add(missionBeacon);

    // Instanced Projectiles Pool
    const bulletGeo = new THREE.BoxGeometry(0.22, 0.22, 0.85);
    const bulletMat = new THREE.MeshBasicMaterial({ color: '#FEF08A' });
    const bulletInst = new THREE.InstancedMesh(bulletGeo, bulletMat, BULLET_POOL);
    bulletInst.frustumCulled = false;
    scene.add(bulletInst);
    const bullets: BulletSlot[] = Array.from({ length: BULLET_POOL }, () => ({
      active: false,
      x: 0,
      y: 0,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      life: 0,
      isRocket: false,
      fromPlayer: true,
      damage: 30,
    }));

    // Instanced Sparks / Smoke / Explosion Pool
    const partGeo = new THREE.DodecahedronGeometry(0.42, 0);
    const partMat = new THREE.MeshBasicMaterial({ color: '#FFFFFF' });
    const partInst = new THREE.InstancedMesh(partGeo, partMat, PARTICLE_POOL);
    partInst.frustumCulled = false;
    scene.add(partInst);
    const particles: ParticleSlot[] = Array.from({ length: PARTICLE_POOL }, () => ({
      active: false,
      x: 0,
      y: 0,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      life: 0,
      maxLife: 1,
      scale: 1,
      r: 1,
      g: 1,
      b: 1,
    }));

    // Game Simulation State
    let nextEntityId = 1;
    let bannerSeq = 1;
    let cash = 0;
    let multiplier = 1;
    let wantedLevel = 0;
    let wantedDecayTimer = 0;
    let playerHp = 100;
    let playerArmor = 50;
    let lives = 3;
    let phase: 'playing' | 'wasted' | 'busted' | 'chapter_passed' = 'playing';
    let phaseTimer = 0;
    let chapterPassedShown = false;
    let bustedHoldTimer = 0;

    // First-person look & feel state
    let fpPitch = 0;
    let carLookYaw = 0;
    let recoilOffset = 0;
    let muzzleFlashTimer = 0;
    let damageShake = 0;
    let smokeEmitTimer = 0;
    let pointerLocked = false;

    let unlockedWeapons: WeaponId[] = ['fists', 'pistol'];
    const ammo: Record<WeaponId, number> = {
      fists: -1,
      pistol: 48,
      smg: 0,
      rocket: 0,
    };
    let fireCooldown = 0;
    let enterCooldown = 0;
    let sprayCooldown = 0;
    let phoneCooldown = 0;

    let activeMission: ActiveMission | null = null;
    let lastMissionKind: MissionKind | null = null;

    // Player starts facing north down the avenue with parked Beast GTS & Taxi right ahead!
    const startRoadX = ROAD_CENTERS[4]; // -17
    const startRoadZ = ROAD_CENTERS[5]; // +17
    const playerPed = factory.createPed(nextEntityId++, 'player', startRoadX - 3.6, startRoadZ + 4);
    playerPed.yaw = Math.PI;
    scene.add(playerPed.group);

    let currentCar: CarEntity | null = null;
    const cars: CarEntity[] = [];
    const peds: PedEntity[] = [];
    const pickups: PickupEntity[] = [];

    const pushBanner = (title: string, subtitle: string, tone: GtaBannerEvent['tone']) => {
      callbacksRef.current.onBanner({
        id: bannerSeq++,
        title,
        subtitle,
        tone,
      });
    };

    const spawnCar = (
      kind: VehicleKind,
      x: number,
      z: number,
      yaw: number,
      isTraffic: boolean
    ): CarEntity => {
      const c = factory.createCar(nextEntityId++, kind, x, z, yaw, isTraffic);
      scene.add(c.group);
      cars.push(c);
      return c;
    };

    // Starter parked vehicles right near player spawn for instant driving!
    spawnCar('sports', startRoadX - 3.6, startRoadZ - 1.2, Math.PI, false);
    spawnCar('muscle', startRoadX + 3.2, startRoadZ - 2.0, Math.PI, false);
    spawnCar('bike', startRoadX - 6.8, startRoadZ + 2.5, Math.PI / 2, false);
    spawnCar('taxi', startRoadX + 3.0, startRoadZ + 11.0, 0, false);

    // Specialty parked vehicles around Liberty City
    spawnCar('limo', city.parkCenter.x + 12.5, city.parkCenter.z, 0, false);
    spawnCar('van', city.docksDropZone.x - 10, city.docksDropZone.z + 6, Math.PI, false);
    spawnCar('police', city.policeSpawn.x + 2.5, city.policeSpawn.z, Math.PI / 2, false);
    spawnCar('ambulance', city.hospitalSpawn.x, city.hospitalSpawn.z, 0, false);

    // Spawn 24 lively Traffic Vehicles across all 10 classes
    const trafficKinds: VehicleKind[] = [
      'sedan',
      'taxi',
      'muscle',
      'sports',
      'van',
      'bike',
      'sedan',
      'taxi',
      'truck',
      'limo',
      'police',
    ];
    for (let i = 0; i < 24; i++) {
      const roadIdx = (i * 3 + 1) % ROAD_CENTERS.length;
      const along = ((i / 24) - 0.5) * (CITY_HALF_SPAN * 1.65);
      const horizontal = i % 2 === 0;
      const forwardDir = i % 4 < 2 ? 1 : -1;
      let cx = 0;
      let cz = 0;
      let cyaw = 0;
      if (horizontal) {
        cz = ROAD_CENTERS[roadIdx] + (forwardDir > 0 ? 3.1 : -3.1);
        cx = along;
        cyaw = forwardDir > 0 ? Math.PI / 2 : -Math.PI / 2;
      } else {
        cx = ROAD_CENTERS[roadIdx] + (forwardDir > 0 ? -3.1 : 3.1);
        cz = along;
        cyaw = forwardDir > 0 ? 0 : Math.PI;
      }
      spawnCar(trafficKinds[i % trafficKinds.length], cx, cz, cyaw, true);
    }

    // Spawn 20 Pedestrian Civilians
    for (let i = 0; i < 20; i++) {
      const bx = i % 9;
      const bz = (i * 3 + 2) % 9;
      const bc = getBlockCenter(bx, bz);
      const side = i % 2 === 0 ? 9.6 : -9.6;
      const p = factory.createPed(nextEntityId++, 'civilian', bc.x + side, bc.z + ((i % 5) - 2) * 3.5);
      p.yaw = (i % 4) * (Math.PI / 2);
      scene.add(p.group);
      peds.push(p);
    }

    // Spawn Classic GTA 1 "GOURANGA!" 6-Monk Line
    let gourangaGroupCounter = 1;
    const spawnMonkLine = () => {
      const gid = gourangaGroupCounter++;
      const roadX = ROAD_CENTERS[5] + 4.2;
      const startZ = -34;
      for (let m = 0; m < 6; m++) {
        const monk = factory.createPed(nextEntityId++, 'monk', roadX, startZ + m * 1.55, gid);
        monk.yaw = Math.PI;
        scene.add(monk.group);
        peds.push(monk);
      }
    };
    spawnMonkLine();

    for (const sp of city.pickups) {
      const pu = factory.createPickup(sp.id, sp.kind, sp.x, sp.z);
      scene.add(pu.group);
      pickups.push(pu);
    }

    const spawnParticles = (
      x: number,
      y: number,
      z: number,
      count: number,
      speed: number,
      r: number,
      g: number,
      b: number,
      scale = 1
    ) => {
      let spawned = 0;
      for (let i = 0; i < PARTICLE_POOL && spawned < count; i++) {
        const p = particles[i];
        if (p.active) continue;
        p.active = true;
        p.x = x;
        p.y = y;
        p.z = z;
        const ang = Math.random() * Math.PI * 2;
        const spd = (0.35 + Math.random() * 0.85) * speed;
        p.vx = Math.cos(ang) * spd;
        p.vy = 1.6 + Math.random() * speed * 0.65;
        p.vz = Math.sin(ang) * spd;
        p.maxLife = 0.35 + Math.random() * 0.55;
        p.life = p.maxLife;
        p.scale = scale * (0.6 + Math.random() * 0.8);
        p.r = r;
        p.g = g;
        p.b = b;
        spawned++;
      }
    };

    const spawnBullet = (
      x: number,
      y: number,
      z: number,
      yaw: number,
      pitch: number,
      speed: number,
      isRocket: boolean,
      fromPlayer: boolean,
      damage: number
    ) => {
      const cosP = Math.cos(pitch);
      for (let i = 0; i < BULLET_POOL; i++) {
        const b = bullets[i];
        if (b.active) continue;
        b.active = true;
        b.x = x;
        b.y = y;
        b.z = z;
        b.vx = Math.sin(yaw) * cosP * speed;
        b.vy = Math.sin(pitch) * speed;
        b.vz = Math.cos(yaw) * cosP * speed;
        b.life = isRocket ? 1.45 : 0.75;
        b.isRocket = isRocket;
        b.fromPlayer = fromPlayer;
        b.damage = damage;
        break;
      }
    };

    const addCash = (baseAmount: number) => {
      const gained = baseAmount * multiplier;
      cash += gained;
      if (cash >= TARGET_CHAPTER_CASH && !chapterPassedShown) {
        chapterPassedShown = true;
        gtaAudio.missionPassed();
        pushBanner(
          'ГЛАВА ПРОЙДЕНА!',
          `Цель $${TARGET_CHAPTER_CASH.toLocaleString()} достигнута — свободная игра продолжается!`,
          'gold'
        );
      }
      return gained;
    };

    const raiseWanted = (stars: number) => {
      if (wantedLevel < stars) {
        wantedLevel = clamp(stars, 0, 6);
      }
      wantedDecayTimer = Math.max(wantedDecayTimer, 22);
    };

    const triggerExplosion = (ex: number, ez: number, radius = 8.5, fromPlayer = true) => {
      gtaAudio.explosion();
      damageShake = Math.max(damageShake, 0.45);
      flashLight.position.set(ex, 2.2, ez);
      flashLight.color.set('#FB923C');
      flashLight.intensity = 18;

      spawnParticles(ex, 1.0, ez, 24, 14, 1.0, 0.52, 0.1, 2.2);
      spawnParticles(ex, 1.4, ez, 14, 7, 0.25, 0.25, 0.28, 2.6);

      for (const c of cars) {
        if (c.destroyed) continue;
        const dx = c.x - ex;
        const dz = c.z - ez;
        const dist = Math.hypot(dx, dz);
        if (dist < radius) {
          const dmg = (1 - dist / radius) * 165;
          c.hp -= dmg;
          if (dist > 0.1) {
            c.vx += (dx / dist) * 12;
            c.vz += (dz / dist) * 12;
          }
          if (c.hp <= 0) {
            destroyCar(c, fromPlayer);
          }
        }
      }

      for (const p of peds) {
        if (!p.alive) continue;
        const dist = Math.hypot(p.x - ex, p.z - ez);
        if (dist < radius) {
          killPed(p, fromPlayer);
        }
      }

      const pDist = Math.hypot(playerPed.x - ex, playerPed.z - ez);
      if (pDist < radius) {
        const selfDmg = (1 - pDist / radius) * 70;
        applyPlayerDamage(selfDmg);
      }
    };

    const setCarCabinVisible = (car: CarEntity, vis: boolean) => {
      for (const part of car.cabinParts) {
        part.visible = vis;
      }
    };

    const destroyCar = (car: CarEntity, byPlayer: boolean) => {
      if (car.destroyed) return;
      car.destroyed = true;
      car.hp = 0;
      car.speed = 0;
      car.isPoliceActive = false;
      setCarCabinVisible(car, true);
      for (const mat of car.paintMats) {
        mat.color.set('#1C1917');
        mat.roughness = 0.95;
        mat.metalness = 0.1;
        mat.clearcoat = 0;
      }

      if (currentCar === car) {
        currentCar = null;
        gtaAudio.setInVehicle(false);
        playerPed.x = car.x + 2.1;
        playerPed.z = car.z;
        applyPlayerDamage(75);
      }

      if (byPlayer) {
        addCash(2500);
        raiseWanted(Math.max(wantedLevel, 2));
        if (activeMission?.kind === 'kill_frenzy') {
          activeMission.killsDone++;
          if (activeMission.killsDone >= activeMission.killsRequired) {
            completeMission();
          }
        }
      }

      triggerExplosion(car.x, car.z, 7.5, byPlayer);
    };

    const killPed = (ped: PedEntity, byPlayer: boolean) => {
      if (!ped.alive) return;
      ped.alive = false;
      ped.hp = 0;
      ped.group.rotation.x = Math.PI / 2;
      ped.group.position.y = 0.36;
      spawnParticles(ped.x, 0.8, ped.z, 6, 4.5, 0.85, 0.12, 0.12, 0.7);

      if (byPlayer) {
        if (ped.kind === 'cop') {
          addCash(600);
          raiseWanted(Math.max(wantedLevel + 1, 2));
        } else if (ped.kind === 'gang') {
          addCash(850);
          raiseWanted(Math.max(wantedLevel, 1));
        } else {
          addCash(250);
          raiseWanted(Math.max(wantedLevel, 1));
        }

        if (ped.kind === 'monk' && ped.gourangaGroupId !== undefined) {
          const remaining = peds.some(
            (other) => other.alive && other.gourangaGroupId === ped.gourangaGroupId
          );
          if (!remaining) {
            const reward = addCash(10000);
            gtaAudio.gouranga();
            pushBanner('GOURANGA!', `Бонус за всю колонну монахов! +$${reward.toLocaleString()}`, 'gold');
            window.setTimeout(() => spawnMonkLine(), 8000);
          }
        }

        if (activeMission?.kind === 'gang_hit' && ped.isMissionTarget) {
          activeMission.killsDone++;
          if (activeMission.killsDone >= activeMission.killsRequired) {
            completeMission();
          }
        }
      }
    };

    const applyPlayerDamage = (amount: number) => {
      if (phase !== 'playing') return;
      damageShake = Math.max(damageShake, 0.28);
      let rem = amount;
      if (playerArmor > 0) {
        const absorb = Math.min(playerArmor, rem * 0.7);
        playerArmor -= absorb;
        rem -= absorb;
      }
      playerHp = Math.max(0, playerHp - rem);
      if (playerHp <= 0) {
        triggerDowned('wasted');
      }
    };

    const triggerDowned = (kind: 'wasted' | 'busted') => {
      if (phase !== 'playing') return;
      phase = kind;
      phaseTimer = 3.0;
      lives = Math.max(0, lives - 1);
      multiplier = 1;
      wantedLevel = 0;
      gtaAudio.setPoliceSiren(false);
      gtaAudio.setInVehicle(false);
      gtaAudio.wasted();

      if (currentCar) {
        setCarCabinVisible(currentCar, true);
        currentCar = null;
      }
      if (activeMission) {
        activeMission = null;
        missionRing.visible = false;
        missionBeacon.visible = false;
      }

      if (kind === 'wasted') {
        pushBanner('ПОТРАЧЕНО! (WASTED)', 'Вы доставлены в госпиталь Либерти-Сити', 'red');
      } else {
        pushBanner('АРЕСТОВАН! (BUSTED)', 'Полиция LCPD задержала вас — штраф уплачен', 'blue');
      }
    };

    const completeMission = () => {
      if (!activeMission) return;
      const payouts: Record<MissionKind, number> = {
        beast_heist: 15000,
        gang_hit: 12000,
        kill_frenzy: 18000,
        heat_escape: 11000,
      };
      const gained = addCash(payouts[activeMission.kind]);
      multiplier = Math.min(8, multiplier + 1);
      gtaAudio.missionPassed();
      pushBanner(
        'МИССИЯ ВЫПОЛНЕНА!',
        `${activeMission.title}: +$${gained.toLocaleString()} (Множитель ×${multiplier})`,
        'green'
      );
      activeMission = null;
      missionRing.visible = false;
      missionBeacon.visible = false;
    };

    const startPayphoneMission = () => {
      if (activeMission) return;
      gtaAudio.payphoneRing();
      const kinds: MissionKind[] = ['beast_heist', 'gang_hit', 'kill_frenzy', 'heat_escape'];
      const available = kinds.filter((k) => k !== lastMissionKind);
      const chosen = available[Math.floor(Math.random() * available.length)];
      lastMissionKind = chosen;

      if (chosen === 'beast_heist') {
        const bc = getBlockCenter(2, 2);
        const car = spawnCar('sports', bc.x, bc.z + 15.5, Math.PI / 2, false);
        factory.repaintCar(car, '#F59E0B');
        car.isMissionTarget = true;
        activeMission = {
          kind: 'beast_heist',
          title: 'Угон Beast GTS в Доки',
          desc: 'Заберите золотой спорткар Beast GTS и доставьте в Восточные Доки',
          stage: 0,
          timeLeft: 95,
          targetX: car.x,
          targetZ: car.z,
          targetCarId: car.id,
          killsDone: 0,
          killsRequired: 1,
        };
      } else if (chosen === 'gang_hit') {
        const bc = getBlockCenter(6, 5);
        for (let i = 0; i < 3; i++) {
          const gp = factory.createPed(nextEntityId++, 'gang', bc.x + (i - 1) * 3.5, bc.z + 13.5);
          gp.isMissionTarget = true;
          gp.hp = 65;
          scene.add(gp.group);
          peds.push(gp);
        }
        activeMission = {
          kind: 'gang_hit',
          title: 'Разборка с бандой',
          desc: 'Устраните 3 членов вражеской группировки у Южного рынка',
          stage: 0,
          timeLeft: 80,
          targetX: bc.x,
          targetZ: bc.z + 13.5,
          killsDone: 0,
          killsRequired: 3,
        };
      } else if (chosen === 'kill_frenzy') {
        if (!unlockedWeapons.includes('rocket')) {
          unlockedWeapons = [...unlockedWeapons, 'rocket'];
        }
        ammo.rocket += 6;
        callbacksRef.current.onSelectWeapon('rocket');
        activeMission = {
          kind: 'kill_frenzy',
          title: 'БЕЗУМИЕ! (Kill Frenzy)',
          desc: 'Взорвите 3 автомобиля за 55 секунд! Выдана ракетница (+6 ракет)',
          stage: 0,
          timeLeft: 55,
          targetX: city.parkCenter.x,
          targetZ: city.parkCenter.z,
          killsDone: 0,
          killsRequired: 3,
        };
      } else {
        const nearestSpray = city.payNSprays[0];
        raiseWanted(3);
        activeMission = {
          kind: 'heat_escape',
          title: 'Уход от погони LCPD',
          desc: 'Скройтесь от полиции (3★) и перекрасьте машину в Pay’n’Spray',
          stage: 0,
          timeLeft: 75,
          targetX: nearestSpray.x,
          targetZ: nearestSpray.z,
          killsDone: 0,
          killsRequired: 1,
        };
      }

      pushBanner('ЗАДАНИЕ ПО ТАКСОФОНУ', activeMission.desc, 'gold');
    };

    const respawnPlayerAfterDowned = () => {
      if (lives <= 0) {
        lives = 3;
        cash = 0;
        multiplier = 1;
        chapterPassedShown = false;
        pushBanner('НОВАЯ ПОПЫТКА', 'Либерти-Сити ждёт нового короля улиц', 'gold');
      }
      const spot = phase === 'busted' ? city.policeSpawn : city.hospitalSpawn;
      playerPed.x = spot.x;
      playerPed.z = spot.z;
      playerPed.yaw = 0;
      fpPitch = 0;
      carLookYaw = 0;
      playerHp = 100;
      playerArmor = 25;
      phase = 'playing';
      const hasNearby = cars.some(
        (c) => !c.destroyed && Math.hypot(c.x - spot.x, c.z - spot.z) < 16
      );
      if (!hasNearby) {
        spawnCar('sedan', spot.x + 4.5, spot.z + 2.5, Math.PI / 2, false);
      }
    };

    // Keyboard & Mouse Look Input State
    const keys: Record<string, boolean> = {};
    let mouseFireHeld = false;
    let mouseLookDragging = false;
    let lastMouseX = 0;
    let lastMouseY = 0;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) {
        keys[e.code] = true;
        return;
      }
      keys[e.code] = true;

      if (e.code === 'KeyP') {
        callbacksRef.current.onTogglePause();
        return;
      }
      if (pausedRef.current) return;

      if (e.code === 'KeyV') callbacksRef.current.onCycleCamera();
      if (e.code === 'KeyR') callbacksRef.current.onCycleRadio();
      if (e.code === 'KeyB' && currentCar) gtaAudio.horn(currentCar.kind === 'police');
      if (e.code === 'Digit1') callbacksRef.current.onSelectWeapon('fists');
      if (e.code === 'Digit2' && unlockedWeapons.includes('pistol')) callbacksRef.current.onSelectWeapon('pistol');
      if (e.code === 'Digit3' && unlockedWeapons.includes('smg')) callbacksRef.current.onSelectWeapon('smg');
      if (e.code === 'Digit4' && unlockedWeapons.includes('rocket')) callbacksRef.current.onSelectWeapon('rocket');
      if (e.code === 'KeyF' || e.code === 'KeyE' || e.code === 'Enter') {
        tryToggleVehicle();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keys[e.code] = false;
    };

    const handleMouseDown = (e: MouseEvent) => {
      if (pausedRef.current) return;
      if (e.button === 0) {
        mouseFireHeld = true;
        if (camModeRef.current === 'firstperson' && document.pointerLockElement !== renderer.domElement) {
          try {
            const p = renderer.domElement.requestPointerLock?.() as unknown as Promise<void> | undefined;
            if (p && typeof p.catch === 'function') p.catch(() => {});
          } catch {
            // Pointer lock may be blocked in some embeds; drag look still works
          }
        }
      }
      if (e.button === 2) {
        mouseLookDragging = true;
      }
      lastMouseX = e.clientX;
      lastMouseY = e.clientY;
    };

    const handleMouseUp = (e: MouseEvent) => {
      if (e.button === 0) mouseFireHeld = false;
      if (e.button === 2) mouseLookDragging = false;
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (pausedRef.current || camModeRef.current !== 'firstperson') return;
      const locked = document.pointerLockElement === renderer.domElement;
      if (!locked && !mouseLookDragging && !mouseFireHeld) return;

      const dx = locked ? e.movementX : e.clientX - lastMouseX;
      const dy = locked ? e.movementY : e.clientY - lastMouseY;
      lastMouseX = e.clientX;
      lastMouseY = e.clientY;

      const sens = 0.0024;
      if (currentCar) {
        carLookYaw = clamp(carLookYaw - dx * sens, -1.25, 1.25);
        fpPitch = clamp(fpPitch - dy * sens, -0.35, 0.55);
      } else {
        playerPed.yaw = normalizeAngle(playerPed.yaw - dx * sens);
        fpPitch = clamp(fpPitch - dy * sens, -1.05, 1.05);
      }
    };

    const handlePointerLockChange = () => {
      pointerLocked = document.pointerLockElement === renderer.domElement;
    };

    const handleContextMenu = (e: MouseEvent) => e.preventDefault();

    const tryToggleVehicle = () => {
      if (phase !== 'playing' || enterCooldown > 0) return;
      enterCooldown = 0.3;

      if (currentCar) {
        setCarCabinVisible(currentCar, true);
        const exitX = currentCar.x - Math.cos(currentCar.yaw) * 2.1;
        const exitZ = currentCar.z + Math.sin(currentCar.yaw) * 2.1;
        playerPed.x = clamp(exitX, -PLAY_BOUND, PLAY_BOUND);
        playerPed.z = clamp(exitZ, -PLAY_BOUND, PLAY_BOUND);
        playerPed.yaw = currentCar.yaw;
        carLookYaw = 0;
        fpPitch = 0;
        currentCar = null;
        gtaAudio.carDoor();
        gtaAudio.setInVehicle(false);
        return;
      }

      let bestCar: CarEntity | null = null;
      let bestDist = 5.5;
      for (const c of cars) {
        if (c.destroyed) continue;
        const d = Math.hypot(c.x - playerPed.x, c.z - playerPed.z);
        if (d < bestDist) {
          bestDist = d;
          bestCar = c;
        }
      }

      if (bestCar) {
        currentCar = bestCar;
        bestCar.isTraffic = false;
        carLookYaw = 0;
        fpPitch = 0;
        gtaAudio.carDoor();
        gtaAudio.setInVehicle(true);

        if (bestCar.kind === 'police') {
          raiseWanted(Math.max(wantedLevel, 2));
        } else if (bestCar.kind === 'sports') {
          raiseWanted(Math.max(wantedLevel, 1));
        }
        if (bestCar.kind === 'ambulance') {
          playerHp = Math.min(100, playerHp + 20);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    renderer.domElement.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mouseup', handleMouseUp);
    window.addEventListener('mousemove', handleMouseMove);
    renderer.domElement.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('pointerlockchange', handlePointerLockChange);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    // Initial first-person eye placement facing north
    camera.position.set(playerPed.x, 1.72, playerPed.z);
    camera.lookAt(playerPed.x, 1.72, playerPed.z - 10);

    let lastAppliedDayMode: DayMode | null = null;
    const applyAtmosphere = (mode: DayMode) => {
      if (mode === lastAppliedDayMode) return;
      lastAppliedDayMode = mode;
      if (mode === 'day') {
        scene.background = _color.set('#7CB8E8').clone();
        fog.color.set('#A5CFE8');
        fog.density = 0.0028;
        sunLight.color.set('#FFF9EE');
        sunLight.intensity = 2.9;
        hemiLight.color.set('#BAE6FD');
        hemiLight.groundColor.set('#4B5563');
        hemiLight.intensity = 1.05;
        city.lampGlowMats.forEach((m) => (m.emissiveIntensity = 0.35));
        city.skyUniforms.uTopColor.value.set('#2563EB');
        city.skyUniforms.uHorizonColor.value.set('#BFDBFE');
        city.skyUniforms.uSunColor.value.set('#FFFBEB');
        city.skyUniforms.uSunDir.value.set(0.45, 0.72, 0.35).normalize();
        city.skyUniforms.uNightMix.value = 0.0;
      } else if (mode === 'night') {
        scene.background = _color.set('#0B1325').clone();
        fog.color.set('#0E182E');
        fog.density = 0.0048;
        sunLight.color.set('#93C5FD');
        sunLight.intensity = 1.25;
        hemiLight.color.set('#3B82F6');
        hemiLight.groundColor.set('#1E293B');
        hemiLight.intensity = 0.85;
        city.lampGlowMats.forEach((m) => (m.emissiveIntensity = 2.5));
        city.skyUniforms.uTopColor.value.set('#020617');
        city.skyUniforms.uHorizonColor.value.set('#0F172A');
        city.skyUniforms.uSunColor.value.set('#CBD5E1');
        city.skyUniforms.uSunDir.value.set(-0.4, 0.55, 0.4).normalize();
        city.skyUniforms.uNightMix.value = 1.0;
      } else {
        scene.background = _color.set('#EA8B5C').clone();
        fog.color.set('#D98762');
        fog.density = 0.0036;
        sunLight.color.set('#FFE2BA');
        sunLight.intensity = 2.75;
        hemiLight.color.set('#93C5FD');
        hemiLight.groundColor.set('#47362B');
        hemiLight.intensity = 0.98;
        city.lampGlowMats.forEach((m) => (m.emissiveIntensity = 1.65));
        city.skyUniforms.uTopColor.value.set('#1E3A5F');
        city.skyUniforms.uHorizonColor.value.set('#EA8B5C');
        city.skyUniforms.uSunColor.value.set('#FFE4B5');
        city.skyUniforms.uSunDir.value.set(0.55, 0.28, 0.48).normalize();
        city.skyUniforms.uNightMix.value = 0.0;
      }
    };

    const resolveCarWalls = (car: CarEntity): boolean => {
      const spec = VEHICLE_SPECS[car.kind];
      const r = spec.width * 0.48;
      const offset = spec.length * 0.28;
      let hitAny = false;
      const sx = Math.sin(car.yaw) * offset;
      const sz = Math.cos(car.yaw) * offset;

      for (const sign of [1, -1]) {
        const cx = car.x + sx * sign;
        const cz = car.z + sz * sign;
        for (let i = 0; i < city.colliders.length; i++) {
          const col = city.colliders[i];
          if (
            cx + r < col.minX ||
            cx - r > col.maxX ||
            cz + r < col.minZ ||
            cz - r > col.maxZ
          ) {
            continue;
          }
          const res = resolveCircleAabb(cx, cz, r, col);
          if (res.hit) {
            car.x += res.nx * res.push;
            car.z += res.nz * res.push;
            const vn = car.vx * res.nx + car.vz * res.nz;
            if (vn < 0) {
              car.vx -= 1.25 * vn * res.nx;
              car.vz -= 1.25 * vn * res.nz;
            }
            hitAny = true;
          }
        }
      }

      if (car.x < -PLAY_BOUND) {
        car.x = -PLAY_BOUND;
        car.vx = Math.abs(car.vx) * 0.3;
        hitAny = true;
      } else if (car.x > PLAY_BOUND) {
        car.x = PLAY_BOUND;
        car.vx = -Math.abs(car.vx) * 0.3;
        hitAny = true;
      }
      if (car.z < -PLAY_BOUND) {
        car.z = -PLAY_BOUND;
        car.vz = Math.abs(car.vz) * 0.3;
        hitAny = true;
      } else if (car.z > PLAY_BOUND) {
        car.z = PLAY_BOUND;
        car.vz = -Math.abs(car.vz) * 0.3;
        hitAny = true;
      }
      return hitAny;
    };

    const resolvePedWalls = (ped: PedEntity) => {
      const r = 0.42;
      for (let i = 0; i < city.colliders.length; i++) {
        const col = city.colliders[i];
        if (
          ped.x + r < col.minX ||
          ped.x - r > col.maxX ||
          ped.z + r < col.minZ ||
          ped.z - r > col.maxZ
        ) {
          continue;
        }
        const res = resolveCircleAabb(ped.x, ped.z, r, col);
        if (res.hit) {
          ped.x += res.nx * res.push;
          ped.z += res.nz * res.push;
        }
      }
      ped.x = clamp(ped.x, -PLAY_BOUND, PLAY_BOUND);
      ped.z = clamp(ped.z, -PLAY_BOUND, PLAY_BOUND);
    };

    let rafId = 0;
    let timerId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let elapsed = 0;
    let hudEmitTimer = 0;
    let policeSpawnTimer = 2.0;

    const afterDraw = (nextTick: () => void) => {
      if (disposed) return;
      if (isSoftwareGl) {
        const gl2 = renderer.getContext() as WebGL2RenderingContext;
        const fence = gl2.fenceSync ? gl2.fenceSync(gl2.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
        if (fence) {
          gl2.flush();
          const poll = () => {
            if (disposed) {
              gl2.deleteSync(fence);
              return;
            }
            const status = gl2.clientWaitSync(fence, 0, 0);
            if (status === gl2.TIMEOUT_EXPIRED) {
              timerId = window.setTimeout(poll, 12);
            } else {
              gl2.deleteSync(fence);
              timerId = window.setTimeout(nextTick, 80);
            }
          };
          timerId = window.setTimeout(poll, 8);
        } else {
          timerId = window.setTimeout(nextTick, 80);
        }
      } else {
        rafId = requestAnimationFrame(nextTick);
      }
    };

    const tick = () => {
      if (disposed) return;

      const now = performance.now();
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(0.05, Math.max(0.001, rawDt));

      applyAtmosphere(dayModeRef.current);

      if (pausedRef.current && document.pointerLockElement === renderer.domElement) {
        document.exitPointerLock?.();
      }

      if (!pausedRef.current) {
        elapsed += dt;
        city.skyUniforms.uTime.value = elapsed;

        fireCooldown = Math.max(0, fireCooldown - dt);
        enterCooldown = Math.max(0, enterCooldown - dt);
        sprayCooldown = Math.max(0, sprayCooldown - dt);
        phoneCooldown = Math.max(0, phoneCooldown - dt);
        recoilOffset = Math.max(0, recoilOffset - dt * 4.5);
        muzzleFlashTimer = Math.max(0, muzzleFlashTimer - dt);
        damageShake = Math.max(0, damageShake - dt * 1.8);
        flashLight.intensity *= Math.exp(-14 * dt);

        if (touchRef.current.enterCar) {
          touchRef.current.enterCar = false;
          tryToggleVehicle();
        }

        const inForward = Boolean(keys['KeyW'] || keys['ArrowUp'] || touchRef.current.forward);
        const inBackward = Boolean(keys['KeyS'] || keys['ArrowDown'] || touchRef.current.backward);
        const inLeft = Boolean(keys['KeyA'] || keys['ArrowLeft'] || touchRef.current.left);
        const inRight = Boolean(keys['KeyD'] || keys['ArrowRight'] || touchRef.current.right);
        const inAction = Boolean(keys['Space'] || touchRef.current.action || mouseFireHeld);

        if (phase === 'wasted' || phase === 'busted') {
          phaseTimer -= dt;
          if (phaseTimer <= 0) {
            respawnPlayerAfterDowned();
          }
        }

        // 1. Player Simulation (Driving vs On Foot)
        if (phase === 'playing') {
          if (currentCar) {
            const spec = VEHICLE_SPECS[currentCar.kind];
            const throttle = (inForward ? 1 : 0) - (inBackward ? 0.65 : 0);
            const handbrake = Boolean(keys['Space'] || touchRef.current.action);
            const turbo = Boolean(keys['ShiftLeft'] || keys['ShiftRight']) && throttle > 0;
            const steerInput = (inLeft ? 1 : 0) - (inRight ? 1 : 0);

            const fx = Math.sin(currentCar.yaw);
            const fz = Math.cos(currentCar.yaw);

            if (throttle !== 0 && !handbrake) {
              const accelMult = turbo ? 1.32 : 1.0;
              currentCar.vx += fx * throttle * spec.accel * accelMult * dt;
              currentCar.vz += fz * throttle * spec.accel * accelMult * dt;
            }

            const forwardSpeed = currentCar.vx * fx + currentCar.vz * fz;
            const lx = fz;
            const lz = -fx;
            const lateralSpeed = currentCar.vx * lx + currentCar.vz * lz;

            const grip = handbrake ? 2.4 : 8.5;
            const newLateral = lateralSpeed * Math.exp(-grip * dt);
            const drag = handbrake ? 2.6 : throttle === 0 ? 1.55 : 0.45;
            const maxSpd = turbo ? spec.maxSpeed * 1.18 : spec.maxSpeed;
            const newForward = clamp(forwardSpeed * Math.exp(-drag * dt), -spec.maxSpeed * 0.42, maxSpd);

            currentCar.vx = fx * newForward + lx * newLateral;
            currentCar.vz = fz * newForward + lz * newLateral;
            currentCar.speed = Math.hypot(currentCar.vx, currentCar.vz);

            if (Math.abs(newForward) > 0.65) {
              const turnDir = newForward >= 0 ? 1 : -1;
              const speedFactor = clamp(Math.abs(newForward) / 8, 0.35, 1.0);
              currentCar.yaw = normalizeAngle(
                currentCar.yaw + steerInput * spec.turnRate * speedFactor * turnDir * dt
              );
            }
            currentCar.steer = steerInput * 0.38;

            // Drift tire smoke & turbo exhaust sparks
            if (handbrake && currentCar.speed > 7 && Math.random() < 0.45) {
              spawnParticles(
                currentCar.x - fx * (spec.length * 0.35),
                0.22,
                currentCar.z - fz * (spec.length * 0.35),
                1,
                2.2,
                0.78,
                0.78,
                0.8,
                0.95
              );
            } else if (turbo && Math.random() < 0.35) {
              spawnParticles(
                currentCar.x - fx * (spec.length * 0.48),
                0.35,
                currentCar.z - fz * (spec.length * 0.48),
                1,
                3.5,
                1.0,
                0.62,
                0.15,
                0.55
              );
            }

            // Gently auto-center interior head glance when driving fast
            if (Math.abs(carLookYaw) > 0.01 && !mouseLookDragging) {
              carLookYaw *= Math.exp(-1.8 * dt);
            }

            currentCar.x += currentCar.vx * dt;
            currentCar.z += currentCar.vz * dt;

            const hitWall = resolveCarWalls(currentCar);
            if (hitWall && currentCar.speed > 10) {
              gtaAudio.crash(currentCar.speed / 35);
              damageShake = Math.max(damageShake, 0.25);
              currentCar.hp -= currentCar.speed * 0.42;
              spawnParticles(currentCar.x, 0.7, currentCar.z, 5, 6, 1, 0.8, 0.25, 0.7);
              if (currentCar.hp <= 0) {
                destroyCar(currentCar, true);
              }
            }

            if (currentCar) {
              playerPed.x = currentCar.x;
              playerPed.z = currentCar.z;
              playerPed.yaw = currentCar.yaw;
              gtaAudio.updateEngine(currentCar.speed / spec.maxSpeed);
            }
          } else {
            // On Foot movement: First-Person supports strafe (A/D) + mouse/Q turn, 3rd-person uses A/D turn
            const walkSpeed = 7.6;
            const forwardMove = (inForward ? 1 : 0) - (inBackward ? 0.78 : 0);
            let strafeMove = 0;

            if (camModeRef.current === 'firstperson') {
              if (keys['KeyQ']) playerPed.yaw = normalizeAngle(playerPed.yaw + 2.6 * dt);
              if (pointerLocked) {
                strafeMove = (inLeft ? 1 : 0) - (inRight ? 1 : 0);
              } else {
                const turnInput = (inLeft ? 1 : 0) - (inRight ? 1 : 0);
                playerPed.yaw = normalizeAngle(playerPed.yaw + turnInput * 2.8 * dt);
              }
            } else {
              const turnInput = (inLeft ? 1 : 0) - (inRight ? 1 : 0);
              playerPed.yaw = normalizeAngle(playerPed.yaw + turnInput * 3.4 * dt);
            }

            const fx = Math.sin(playerPed.yaw);
            const fz = Math.cos(playerPed.yaw);
            const lx = fz;
            const lz = -fx;

            if (forwardMove !== 0 || strafeMove !== 0) {
              playerPed.x += (fx * forwardMove + lx * strafeMove) * walkSpeed * dt;
              playerPed.z += (fz * forwardMove + lz * strafeMove) * walkSpeed * dt;
              playerPed.walkPhase += dt * 11;
              const swing = Math.sin(playerPed.walkPhase) * 0.65;
              playerPed.legL.rotation.x = swing;
              playerPed.legR.rotation.x = -swing;
              playerPed.armL.rotation.x = -swing * 0.7;
              playerPed.armR.rotation.x = swing * 0.7;
            } else {
              playerPed.legL.rotation.x *= 0.8;
              playerPed.legR.rotation.x *= 0.8;
              playerPed.armL.rotation.x *= 0.8;
              playerPed.armR.rotation.x *= 0.8;
            }
            resolvePedWalls(playerPed);

            // Weapon Fire
            if (inAction && fireCooldown <= 0) {
              let wId = selectedWeaponRef.current;
              if (wId !== 'fists' && ammo[wId] <= 0) {
                wId = 'fists';
                callbacksRef.current.onSelectWeapon('fists');
              }
              const wSpec = WEAPON_SPECS[wId];
              fireCooldown = wSpec.cooldown;
              gtaAudio.gunshot(wId);
              recoilOffset = wId === 'rocket' ? 1.0 : wId === 'fists' ? 0.8 : 0.45;

              if (wId === 'fists') {
                playerPed.armR.rotation.x = -1.35;
                for (const p of peds) {
                  if (!p.alive) continue;
                  const dist = Math.hypot(p.x - playerPed.x, p.z - playerPed.z);
                  if (dist < wSpec.range) {
                    killPed(p, true);
                  }
                }
              } else {
                ammo[wId]--;
                muzzleFlashTimer = 0.06;
                const shootPitch = camModeRef.current === 'firstperson' ? fpPitch : 0;
                const muzX = playerPed.x + Math.sin(playerPed.yaw) * 0.85;
                const muzZ = playerPed.z + Math.cos(playerPed.yaw) * 0.85;
                const muzY = camModeRef.current === 'firstperson' ? 1.52 : 1.15;
                flashLight.position.set(muzX, muzY, muzZ);
                flashLight.color.set('#FEF08A');
                flashLight.intensity = 9;

                spawnBullet(
                  muzX,
                  muzY,
                  muzZ,
                  playerPed.yaw,
                  shootPitch,
                  wSpec.speed,
                  wId === 'rocket',
                  true,
                  wSpec.damage
                );
                spawnParticles(muzX, muzY, muzZ, 3, 4, 1, 0.85, 0.3, 0.45);
                if (wId === 'rocket') raiseWanted(Math.max(wantedLevel, 2));
              }
            }
          }
        }

        // 2. Pay'n'Spray Check
        if (currentCar && !currentCar.destroyed && sprayCooldown <= 0) {
          for (const spray of city.payNSprays) {
            if (Math.hypot(currentCar.x - spray.x, currentCar.z - spray.z) < spray.radius) {
              const wasWanted = wantedLevel > 0;
              const wasDamaged = currentCar.hp < currentCar.maxHp * 0.95;
              if (wasWanted || wasDamaged) {
                sprayCooldown = 4.0;
                const palette = VEHICLE_SPECS[currentCar.kind].colors;
                const nextColor = palette[Math.floor(Math.random() * palette.length)];
                factory.repaintCar(currentCar, nextColor);
                currentCar.hp = currentCar.maxHp;
                wantedLevel = 0;
                wantedDecayTimer = 0;
                gtaAudio.payNSpray();
                spawnParticles(currentCar.x, 1.2, currentCar.z, 18, 5, 0.9, 0.95, 1.0, 1.2);
                pushBanner(
                  'PAY’N’SPRAY',
                  wasWanted ? 'Машина перекрашена! Полиция потеряла след' : 'Кузов полностью восстановлен!',
                  'blue'
                );
                if (activeMission?.kind === 'heat_escape') {
                  completeMission();
                }
              }
            }
          }
        }

        // 3. Payphone Activation & Mission Progression
        if (!activeMission && phase === 'playing' && phoneCooldown <= 0) {
          for (const ph of city.payphones) {
            if (Math.hypot(playerPed.x - ph.x, playerPed.z - ph.z) < 3.5) {
              phoneCooldown = 2.0;
              startPayphoneMission();
              break;
            }
          }
        }

        if (activeMission && phase === 'playing') {
          activeMission.timeLeft -= dt;
          if (activeMission.timeLeft <= 0) {
            pushBanner('ВРЕМЯ ВЫШЛО', `Миссия «${activeMission.title}» провалена`, 'red');
            activeMission = null;
            missionRing.visible = false;
            missionBeacon.visible = false;
          } else if (activeMission.kind === 'beast_heist') {
            const targetCar = cars.find((c) => c.id === activeMission?.targetCarId);
            if (!targetCar || targetCar.destroyed) {
              pushBanner('МАШИНА УНИЧТОЖЕНА', 'Заказ сорван — спорткар взорван', 'red');
              activeMission = null;
              missionRing.visible = false;
              missionBeacon.visible = false;
            } else if (currentCar === targetCar) {
              activeMission.stage = 1;
              activeMission.targetX = city.docksDropZone.x;
              activeMission.targetZ = city.docksDropZone.z;
              if (
                Math.hypot(
                  targetCar.x - city.docksDropZone.x,
                  targetCar.z - city.docksDropZone.z
                ) < city.docksDropZone.radius
              ) {
                completeMission();
              }
            } else {
              activeMission.targetX = targetCar.x;
              activeMission.targetZ = targetCar.z;
            }
          } else if (activeMission.kind === 'gang_hit') {
            const aliveTarget = peds.find((p) => p.alive && p.isMissionTarget);
            if (aliveTarget) {
              activeMission.targetX = aliveTarget.x;
              activeMission.targetZ = aliveTarget.z;
            }
          }
        }

        // 4. Wanted Level & Police Spawning
        if (wantedLevel > 0) {
          wantedDecayTimer -= dt;
          if (wantedDecayTimer <= 0 && wantedLevel === 1) {
            wantedLevel = 0;
          }
        }

        const activePoliceCount = cars.filter((c) => !c.destroyed && c.isPoliceActive).length;
        const desiredPolice = wantedLevel > 0 ? Math.min(4, wantedLevel) : 0;

        policeSpawnTimer -= dt;
        if (wantedLevel > 0 && activePoliceCount < desiredPolice && policeSpawnTimer <= 0) {
          policeSpawnTimer = 3.2;
          const angle = Math.random() * Math.PI * 2;
          const approxX = clamp(playerPed.x + Math.cos(angle) * 72, -CITY_HALF_SPAN + 12, CITY_HALF_SPAN - 12);
          const approxZ = clamp(playerPed.z + Math.sin(angle) * 72, -CITY_HALF_SPAN + 12, CITY_HALF_SPAN - 12);
          let nearestRoad = ROAD_CENTERS[0];
          let minD = Infinity;
          for (const rc of ROAD_CENTERS) {
            const d = Math.abs(approxX - rc);
            if (d < minD) {
              minD = d;
              nearestRoad = rc;
            }
          }
          const copCar = spawnCar('police', nearestRoad, approxZ, 0, false);
          copCar.isPoliceActive = true;
        }

        if (wantedLevel === 0) {
          for (const c of cars) {
            if (c.isPoliceActive) {
              c.isPoliceActive = false;
              c.isTraffic = true;
            }
          }
        }

        const sirenNearby = cars.some(
          (c) =>
            !c.destroyed &&
            c.isPoliceActive &&
            Math.hypot(c.x - playerPed.x, c.z - playerPed.z) < 80
        );
        gtaAudio.setPoliceSiren(sirenNearby && phase === 'playing');

        // 5. Update All Vehicles & Damaged Engine Smoke
        let copNearForBust = false;
        smokeEmitTimer += dt;
        const emitSmokeNow = smokeEmitTimer >= 0.14;
        if (emitSmokeNow) smokeEmitTimer = 0;

        for (let i = 0; i < cars.length; i++) {
          const car = cars[i];
          const spec = VEHICLE_SPECS[car.kind];

          // Toggle cabin visibility if player sits inside in first-person cockpit!
          const hideCabin =
            camModeRef.current === 'firstperson' && car === currentCar && !car.destroyed;
          setCarCabinVisible(car, !hideCabin);

          if (car.destroyed) continue;

          if (emitSmokeNow && car.hp < car.maxHp * 0.45) {
            const hoodX = car.x + Math.sin(car.yaw) * (spec.length * 0.34);
            const hoodZ = car.z + Math.cos(car.yaw) * (spec.length * 0.34);
            const dark = car.hp < car.maxHp * 0.2 ? 0.18 : 0.45;
            spawnParticles(hoodX, 1.05, hoodZ, 1, 1.8, dark, dark, dark, 1.25);
          }

          if (car !== currentCar) {
            if (car.isPoliceActive) {
              const dx = playerPed.x - car.x;
              const dz = playerPed.z - car.z;
              const dist = Math.hypot(dx, dz);
              const desiredYaw = Math.atan2(dx, dz);
              const diff = normalizeAngle(desiredYaw - car.yaw);
              car.yaw = normalizeAngle(car.yaw + clamp(diff, -2.5 * dt, 2.5 * dt));

              const chaseSpd = dist > 10 ? 22 + wantedLevel * 2.2 : 13;
              car.vx = Math.sin(car.yaw) * chaseSpd;
              car.vz = Math.cos(car.yaw) * chaseSpd;
              car.x += car.vx * dt;
              car.z += car.vz * dt;
              car.speed = chaseSpd;
              if (resolveCarWalls(car)) {
                car.yaw = normalizeAngle(car.yaw + Math.PI * 0.45);
              }

              if (dist < 4.5 && phase === 'playing') {
                if (!currentCar || Math.abs(currentCar.speed) < 3.2) {
                  copNearForBust = true;
                }
              }
            } else if (car.isTraffic) {
              car.aiTimer -= dt;
              const desiredSpd = 11.5;
              const fx = Math.sin(car.yaw);
              const fz = Math.cos(car.yaw);

              let blocked = false;
              for (let j = 0; j < cars.length; j++) {
                if (i === j) continue;
                const other = cars[j];
                const dx = other.x - car.x;
                const dz = other.z - car.z;
                const d = Math.hypot(dx, dz);
                if (d < 8.5 && dx * fx + dz * fz > 2.5) {
                  blocked = true;
                  break;
                }
              }
              // Brake smoothly if player is on foot ahead so cars can be hijacked easily
              if (!blocked && !currentCar) {
                const pdx = playerPed.x - car.x;
                const pdz = playerPed.z - car.z;
                const pd = Math.hypot(pdx, pdz);
                if (pd < 9.5 && pdx * fx + pdz * fz > 1.2) {
                  blocked = true;
                }
              }

              const targetSpd = blocked ? 0 : desiredSpd;
              car.speed += (targetSpd - car.speed) * Math.min(1, dt * 4);
              car.vx = fx * car.speed;
              car.vz = fz * car.speed;
              car.x += car.vx * dt;
              car.z += car.vz * dt;

              if (car.aiTimer <= 0) {
                car.aiTimer = 2.5 + Math.random() * 3.0;
                const nearInterX = ROAD_CENTERS.some((rc) => Math.abs(car.x - rc) < 3.5);
                const nearInterZ = ROAD_CENTERS.some((rc) => Math.abs(car.z - rc) < 3.5);
                if (nearInterX && nearInterZ && Math.random() < 0.45) {
                  const turn = Math.random() < 0.5 ? Math.PI / 2 : -Math.PI / 2;
                  car.yaw = normalizeAngle(car.yaw + turn);
                }
              }

              if (resolveCarWalls(car)) {
                car.yaw = normalizeAngle(car.yaw + Math.PI / 2);
              }
            } else {
              car.vx *= Math.exp(-4.5 * dt);
              car.vz *= Math.exp(-4.5 * dt);
              car.x += car.vx * dt;
              car.z += car.vz * dt;
              car.speed = Math.hypot(car.vx, car.vz);
              resolveCarWalls(car);
            }
          }

          const rollDelta = (car.speed * dt) / 0.36;
          for (let w = 0; w < car.wheels.length; w++) {
            const wg = car.wheels[w];
            wg.rotation.order = 'YXZ';
            wg.rotation.y = w < 2 ? car.steer : 0;
            wg.rotation.x += rollDelta;
          }

          if (car.lightRed && car.lightBlue) {
            const active = car.isPoliceActive || car === currentCar;
            const blink = Math.floor(elapsed * 8) % 2 === 0;
            const rMat = car.lightRed.material as THREE.MeshStandardMaterial;
            const bMat = car.lightBlue.material as THREE.MeshStandardMaterial;
            rMat.emissiveIntensity = active ? (blink ? 2.8 : 0.2) : 0.25;
            bMat.emissiveIntensity = active ? (blink ? 0.2 : 2.8) : 0.25;
          }

          car.group.position.set(car.x, 0, car.z);
          car.group.rotation.y = car.yaw;
        }

        if (copNearForBust && phase === 'playing') {
          bustedHoldTimer += dt;
          if (bustedHoldTimer >= 1.25) {
            bustedHoldTimer = 0;
            triggerDowned('busted');
          }
        } else {
          bustedHoldTimer = Math.max(0, bustedHoldTimer - dt * 2);
        }

        // 6. Car-vs-Car Collisions
        for (let i = 0; i < cars.length; i++) {
          const a = cars[i];
          if (a.destroyed) continue;
          const rA = VEHICLE_SPECS[a.kind].width * 0.85;
          for (let j = i + 1; j < cars.length; j++) {
            const b = cars[j];
            if (b.destroyed) continue;
            const rB = VEHICLE_SPECS[b.kind].width * 0.85;
            const minD = rA + rB;
            const dx = b.x - a.x;
            const dz = b.z - a.z;
            const distSq = dx * dx + dz * dz;
            if (distSq < minD * minD && distSq > 1e-5) {
              const dist = Math.sqrt(distSq);
              const nx = dx / dist;
              const nz = dz / dist;
              const overlap = (minD - dist) * 0.5;
              a.x -= nx * overlap;
              a.z -= nz * overlap;
              b.x += nx * overlap;
              b.z += nz * overlap;

              const rvx = b.vx - a.vx;
              const rvz = b.vz - a.vz;
              const relNorm = rvx * nx + rvz * nz;
              if (relNorm < 0) {
                const impulse = -0.78 * relNorm;
                a.vx -= nx * impulse;
                a.vz -= nz * impulse;
                b.vx += nx * impulse;
                b.vz += nz * impulse;

                const impact = Math.abs(relNorm);
                if (impact > 7) {
                  if (a === currentCar || b === currentCar) {
                    gtaAudio.crash(impact / 30);
                    damageShake = Math.max(damageShake, Math.min(0.4, impact / 45));
                  }
                  const dmg = impact * 0.95;
                  a.hp -= dmg;
                  b.hp -= dmg;
                  spawnParticles((a.x + b.x) * 0.5, 0.8, (a.z + b.z) * 0.5, 4, 5, 1, 0.85, 0.3, 0.65);
                  if (b.isPoliceActive && a === currentCar) {
                    applyPlayerDamage(impact * 0.35);
                  }
                  if (a.hp <= 0) destroyCar(a, b === currentCar || a === currentCar);
                  if (b.hp <= 0) destroyCar(b, a === currentCar || b === currentCar);
                }
              }
            }
          }
        }

        // 7. Update Pedestrians
        for (const ped of peds) {
          if (!ped.alive) continue;

          ped.aiTimer -= dt;
          if (ped.kind === 'gang' && ped.isMissionTarget) {
            const dx = playerPed.x - ped.x;
            const dz = playerPed.z - ped.z;
            const dist = Math.hypot(dx, dz);
            if (dist < 28) {
              ped.yaw = Math.atan2(dx, dz);
              if (dist > 11) {
                ped.x += Math.sin(ped.yaw) * 3.1 * dt;
                ped.z += Math.cos(ped.yaw) * 3.1 * dt;
              }
              if (ped.aiTimer <= 0) {
                ped.aiTimer = 1.35 + Math.random() * 0.8;
                spawnBullet(ped.x, 1.35, ped.z, ped.yaw, 0, 34, false, false, 10);
              }
            }
          } else {
            if (ped.aiTimer <= 0 && ped.gourangaGroupId === undefined) {
              ped.aiTimer = 2.0 + Math.random() * 3.5;
              ped.yaw = normalizeAngle(ped.yaw + (Math.random() - 0.5) * 1.8);
            }
            const spd = ped.panicTimer > 0 ? ped.speed * 2.1 : ped.speed;
            ped.panicTimer = Math.max(0, ped.panicTimer - dt);
            ped.x += Math.sin(ped.yaw) * spd * dt;
            ped.z += Math.cos(ped.yaw) * spd * dt;

            if (ped.x < -PLAY_BOUND + 2 || ped.x > PLAY_BOUND - 2 || ped.z < -PLAY_BOUND + 2 || ped.z > PLAY_BOUND - 2) {
              ped.yaw = normalizeAngle(ped.yaw + Math.PI);
            }
            resolvePedWalls(ped);
          }

          ped.walkPhase += dt * 7;
          const sw = Math.sin(ped.walkPhase) * 0.55;
          ped.legL.rotation.x = sw;
          ped.legR.rotation.x = -sw;
          ped.armL.rotation.x = -sw * 0.6;
          ped.armR.rotation.x = sw * 0.6;
          ped.group.position.set(ped.x, 0.22, ped.z);
          ped.group.rotation.y = ped.yaw;

          for (const car of cars) {
            if (car.destroyed || car.speed < 5.5) continue;
            const d = Math.hypot(ped.x - car.x, ped.z - car.z);
            if (d < 1.9) {
              killPed(ped, car === currentCar);
              break;
            }
          }
        }

        // 8. Pickups Rotation & Collection
        for (const pu of pickups) {
          if (pu.respawnTimer > 0) {
            pu.respawnTimer -= dt;
            pu.group.visible = pu.respawnTimer <= 0;
            continue;
          }
          pu.group.rotation.y += dt * 2.2;
          pu.group.position.y = 0.85 + Math.sin(elapsed * 3.4 + pu.id) * 0.16;

          if (Math.hypot(playerPed.x - pu.x, playerPed.z - pu.z) < 2.2) {
            pu.respawnTimer = 25;
            pu.group.visible = false;
            gtaAudio.pickup();

            if (pu.kind === 'health') {
              playerHp = 100;
              pushBanner('АПТЕЧКА', 'Здоровье восстановлено до 100%', 'green');
            } else if (pu.kind === 'armor') {
              playerArmor = 100;
              pushBanner('БРОНЕЖИЛЕТ', 'Броня 100% — выдержит больше пуль', 'blue');
            } else if (pu.kind === 'bribe') {
              wantedLevel = Math.max(0, wantedLevel - 2);
              pushBanner('ВЗЯТКА ПОЛИЦИИ', 'Уровень розыска снижен!', 'gold');
            } else {
              const w = pu.kind as WeaponId;
              if (!unlockedWeapons.includes(w)) {
                unlockedWeapons = [...unlockedWeapons, w];
              }
              ammo[w] += w === 'rocket' ? 5 : w === 'smg' ? 60 : 24;
              callbacksRef.current.onSelectWeapon(w);
              pushBanner(`ОРУЖИЕ: ${WEAPON_SPECS[w].nameRu.toUpperCase()}`, 'Боезапас пополнен', 'gold');
            }
          }
        }

        // 9. Update Bullets & 3D Collisions
        for (let i = 0; i < BULLET_POOL; i++) {
          const b = bullets[i];
          if (!b.active) {
            _dummy.position.set(0, -100, 0);
            _dummy.scale.set(0, 0, 0);
            _dummy.updateMatrix();
            bulletInst.setMatrixAt(i, _dummy.matrix);
            continue;
          }

          b.life -= dt;
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          b.z += b.vz * dt;

          let hit = b.life <= 0 || b.y <= 0.12;

          if (!hit) {
            for (let ci = 0; ci < city.colliders.length; ci++) {
              const col = city.colliders[ci];
              if (
                b.y <= col.height + 0.5 &&
                b.x >= col.minX &&
                b.x <= col.maxX &&
                b.z >= col.minZ &&
                b.z <= col.maxZ
              ) {
                hit = true;
                break;
              }
            }
          }

          if (!hit && b.y <= 2.5) {
            for (const c of cars) {
              if (c.destroyed) continue;
              if (b.fromPlayer && c === currentCar) continue;
              if (Math.hypot(b.x - c.x, b.z - c.z) < VEHICLE_SPECS[c.kind].width * 0.9) {
                c.hp -= b.damage;
                spawnParticles(b.x, b.y, b.z, 4, 5, 1, 0.85, 0.2, 0.6);
                if (c.hp <= 0) destroyCar(c, b.fromPlayer);
                hit = true;
                break;
              }
            }
          }

          if (!hit && b.fromPlayer && b.y <= 2.1) {
            for (const p of peds) {
              if (!p.alive) continue;
              if (Math.hypot(b.x - p.x, b.z - p.z) < 0.9) {
                p.hp -= b.damage;
                if (p.hp <= 0) killPed(p, true);
                hit = true;
                break;
              }
            }
          } else if (!hit && !b.fromPlayer && b.y <= 2.1) {
            if (Math.hypot(b.x - playerPed.x, b.z - playerPed.z) < (currentCar ? 1.8 : 0.75)) {
              if (currentCar) {
                currentCar.hp -= b.damage * 0.5;
              } else {
                applyPlayerDamage(b.damage);
              }
              hit = true;
            }
          }

          if (hit) {
            if (b.isRocket) {
              triggerExplosion(b.x, b.z, 9.0, b.fromPlayer);
            }
            b.active = false;
            _dummy.position.set(0, -100, 0);
            _dummy.scale.set(0, 0, 0);
            _dummy.updateMatrix();
            bulletInst.setMatrixAt(i, _dummy.matrix);
          } else {
            _dummy.position.set(b.x, b.y, b.z);
            _dummy.rotation.set(0, Math.atan2(b.vx, b.vz), 0);
            _dummy.scale.set(b.isRocket ? 1.6 : 0.7, b.isRocket ? 1.6 : 0.7, b.isRocket ? 1.5 : 1.0);
            _dummy.updateMatrix();
            bulletInst.setMatrixAt(i, _dummy.matrix);
          }
        }
        bulletInst.instanceMatrix.needsUpdate = true;

        // 10. Update Particles
        for (let i = 0; i < PARTICLE_POOL; i++) {
          const p = particles[i];
          if (!p.active) {
            _dummy.position.set(0, -100, 0);
            _dummy.scale.set(0, 0, 0);
            _dummy.updateMatrix();
            partInst.setMatrixAt(i, _dummy.matrix);
            continue;
          }
          p.life -= dt;
          if (p.life <= 0) {
            p.active = false;
            _dummy.position.set(0, -100, 0);
            _dummy.scale.set(0, 0, 0);
            _dummy.updateMatrix();
            partInst.setMatrixAt(i, _dummy.matrix);
            continue;
          }
          p.vy -= 10 * dt;
          p.x += p.vx * dt;
          p.y = Math.max(0.2, p.y + p.vy * dt);
          p.z += p.vz * dt;

          const s = p.scale * (p.life / p.maxLife);
          _dummy.position.set(p.x, p.y, p.z);
          _dummy.rotation.set(elapsed * 2, elapsed * 3, 0);
          _dummy.scale.setScalar(s);
          _dummy.updateMatrix();
          partInst.setMatrixAt(i, _dummy.matrix);
          _color.setRGB(p.r, p.g, p.b);
          partInst.setColorAt(i, _color);
        }
        partInst.instanceMatrix.needsUpdate = true;
        if (partInst.instanceColor) partInst.instanceColor.needsUpdate = true;

        // Sync player mesh visibility (hidden in First-Person, visible in 3rd-Person)
        playerPed.group.visible = !currentCar && camModeRef.current !== 'firstperson';
        playerPed.group.position.set(playerPed.x, 0.22, playerPed.z);
        playerPed.group.rotation.y = playerPed.yaw;

        // Pulse payphone rings when idle
        const showRings = !activeMission;
        for (let i = 0; i < city.payphoneRings.length; i++) {
          const ring = city.payphoneRings[i];
          ring.visible = showRings;
          if (showRings) {
            const pulse = 1 + Math.sin(elapsed * 5 + i) * 0.16;
            ring.scale.setScalar(pulse);
          }
        }
      } // End simulation step

      // Find nearest payphone & guidance target
      let nearestPhone: { x: number; z: number } | null = null;
      let nearestPhoneDist = Infinity;
      for (const ph of city.payphones) {
        const d = Math.hypot(ph.x - playerPed.x, ph.z - playerPed.z);
        if (d < nearestPhoneDist) {
          nearestPhoneDist = d;
          nearestPhone = { x: ph.x, z: ph.z };
        }
      }

      const guideTarget = activeMission
        ? { x: activeMission.targetX, z: activeMission.targetZ }
        : nearestPhone;

      const isFirstPerson = camModeRef.current === 'firstperson';

      if (guideTarget && phase === 'playing' && !isFirstPerson) {
        arrowGroup.visible = true;
        arrowGroup.position.set(
          playerPed.x,
          (currentCar ? 2.8 : 2.55) + Math.sin(elapsed * 4.5) * 0.16,
          playerPed.z
        );
        arrowGroup.rotation.y = Math.atan2(
          guideTarget.x - playerPed.x,
          guideTarget.z - playerPed.z
        );
      } else {
        arrowGroup.visible = false;
      }

      if (activeMission) {
        missionRing.visible = true;
        missionRing.position.set(activeMission.targetX, 0.28, activeMission.targetZ);
        missionRing.scale.setScalar(1 + Math.sin(elapsed * 6) * 0.14);

        missionBeacon.visible = true;
        missionBeacon.position.set(activeMission.targetX, 17, activeMission.targetZ);
      } else {
        missionRing.visible = false;
        missionBeacon.visible = false;
      }

      // Keep sun shadow frustum & sky dome centered on player
      sunLight.position.set(playerPed.x + 42, 68, playerPed.z + 36);
      sunLight.target.position.set(playerPed.x, 0, playerPed.z);
      city.skyMesh.position.set(playerPed.x, 0, playerPed.z);

      // Update Vehicle Headlight SpotLight
      if (currentCar && (dayModeRef.current === 'night' || dayModeRef.current === 'sunset')) {
        const fx = Math.sin(currentCar.yaw);
        const fz = Math.cos(currentCar.yaw);
        headlightSpot.intensity = dayModeRef.current === 'night' ? 45 : 18;
        headlightSpot.position.set(currentCar.x + fx * 1.9, 0.85, currentCar.z + fz * 1.9);
        headlightSpot.target.position.set(currentCar.x + fx * 26, 0.1, currentCar.z + fz * 26);
      } else {
        headlightSpot.intensity = 0;
      }

      // Update First-Person Viewmodel / Cockpit & Camera Rig
      const activeSpeed = currentCar ? currentCar.speed : 0;
      const shakeX = damageShake > 0 ? (Math.random() - 0.5) * damageShake * 0.25 : 0;
      const shakeY = damageShake > 0 ? (Math.random() - 0.5) * damageShake * 0.25 : 0;

      if (isFirstPerson) {
        fpRig.root.visible = true;
        if (currentCar) {
          fpRig.weaponGroup.visible = false;
          const isBike = currentCar.kind === 'bike';
          fpRig.cockpitGroup.visible = !isBike;

          fpRig.hoodMat.color.copy(currentCar.paintMats[0].color);
          const spec = VEHICLE_SPECS[currentCar.kind];
          fpRig.steeringWheel.rotation.z = currentCar.steer * 2.1;
          const speedRatio = clamp(currentCar.speed / spec.maxSpeed, 0, 1);
          fpRig.speedNeedle.rotation.z = 1.9 - speedRatio * 3.8;

          const fx = Math.sin(currentCar.yaw);
          const fz = Math.cos(currentCar.yaw);
          const rx = fz;
          const rz = -fx;

          // Driver seat eye offset inside car or motorcycle
          const seatSideOffset = isBike ? 0 : 0.3;
          const eyeY = isBike
            ? 1.32
            : spec.kind === 'truck' || spec.kind === 'ambulance'
              ? 1.62
              : 1.18;
          const bob = Math.sin(elapsed * 22) * Math.min(0.012, currentCar.speed * 0.0004);
          camera.position.set(
            currentCar.x + rx * seatSideOffset + shakeX,
            eyeY + bob + shakeY,
            currentCar.z + rz * seatSideOffset
          );

          const totalYaw = currentCar.yaw + carLookYaw;
          const cosP = Math.cos(fpPitch);
          _camLook.set(
            camera.position.x + Math.sin(totalYaw) * cosP * 14,
            camera.position.y + Math.sin(fpPitch) * 14,
            camera.position.z + Math.cos(totalYaw) * cosP * 14
          );
          camera.lookAt(_camLook);

          const targetFov = 68 + speedRatio * 10;
          if (Math.abs(camera.fov - targetFov) > 0.1) {
            camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 6);
            camera.updateProjectionMatrix();
          }
        } else {
          // On Foot First-Person Viewmodel
          fpRig.cockpitGroup.visible = false;
          fpRig.weaponGroup.visible = phase === 'playing';
          const wId = selectedWeaponRef.current;
          (Object.keys(fpRig.weaponMeshes) as WeaponId[]).forEach((k) => {
            fpRig.weaponMeshes[k].visible = k === wId;
          });
          fpRig.muzzleFlash.visible = muzzleFlashTimer > 0;
          fpRig.muzzleFlash.rotation.z = elapsed * 25;

          const swayBob = Math.sin(playerPed.walkPhase) * 0.014;
          const eyeBob = Math.sin(playerPed.walkPhase) * 0.038;
          fpRig.weaponGroup.position.set(
            Math.cos(playerPed.walkPhase * 0.5) * 0.01,
            swayBob - recoilOffset * 0.03,
            recoilOffset * 0.09
          );
          fpRig.weaponGroup.rotation.x = recoilOffset * 0.18;

          camera.position.set(playerPed.x + shakeX, 1.72 + eyeBob + shakeY, playerPed.z);
          const cosP = Math.cos(fpPitch);
          _camLook.set(
            camera.position.x + Math.sin(playerPed.yaw) * cosP * 12,
            camera.position.y + Math.sin(fpPitch) * 12,
            camera.position.z + Math.cos(playerPed.yaw) * cosP * 12
          );
          camera.lookAt(_camLook);

          if (Math.abs(camera.fov - 66) > 0.1) {
            camera.fov += (66 - camera.fov) * Math.min(1, dt * 6);
            camera.updateProjectionMatrix();
          }
        }
      } else {
        fpRig.root.visible = false;
        if (Math.abs(camera.fov - 52) > 0.1) {
          camera.fov += (52 - camera.fov) * Math.min(1, dt * 6);
          camera.updateProjectionMatrix();
        }
        const camLerp = 1 - Math.exp(-8.5 * dt);
        if (camModeRef.current === 'chase') {
          const distBack = currentCar ? 9.2 : 5.4;
          const heightUp = currentCar ? 4.0 : 2.75;
          const fx = Math.sin(playerPed.yaw);
          const fz = Math.cos(playerPed.yaw);
          _camPos.set(playerPed.x - fx * distBack, heightUp, playerPed.z - fz * distBack);
          _camLook.set(playerPed.x + fx * 6.5, currentCar ? 1.1 : 1.35, playerPed.z + fz * 6.5);
          camera.position.lerp(_camPos, camLerp);
          _v1.copy(_camLook);
          camera.lookAt(_v1);
        } else {
          const zoomHeight = 28 + clamp(activeSpeed / 39, 0, 1) * 16;
          const lookAheadX = currentCar ? currentCar.vx * 0.24 : 0;
          const lookAheadZ = currentCar ? currentCar.vz * 0.24 : 0;
          _camPos.set(
            playerPed.x + lookAheadX,
            zoomHeight,
            playerPed.z + lookAheadZ + zoomHeight * 0.26
          );
          _camLook.set(playerPed.x + lookAheadX, 0, playerPed.z + lookAheadZ);
          camera.position.lerp(_camPos, camLerp);
          camera.lookAt(_camLook);
        }
      }

      renderer.render(scene, camera);

      // Emit lightweight HUD / Minimap Radar snapshot (~10 Hz)
      hudEmitTimer += dt;
      if (hudEmitTimer >= 0.1) {
        hudEmitTimer = 0;
        const policeDots: { x: number; z: number }[] = [];
        for (const c of cars) {
          if (!c.destroyed && c.isPoliceActive) {
            policeDots.push({ x: c.x, z: c.z });
          }
        }
        let nearbyCarName: string | null = null;
        if (!currentCar && phase === 'playing') {
          let bestDist = 5.5;
          for (const c of cars) {
            if (c.destroyed) continue;
            const d = Math.hypot(c.x - playerPed.x, c.z - playerPed.z);
            if (d < bestDist) {
              bestDist = d;
              nearbyCarName = c.nameRu;
            }
          }
        }
        callbacksRef.current.onHudUpdate({
          cash,
          targetCash: TARGET_CHAPTER_CASH,
          multiplier,
          wantedLevel,
          hp: Math.ceil(playerHp),
          armor: Math.ceil(playerArmor),
          lives,
          weapon: selectedWeaponRef.current,
          unlockedWeapons: [...unlockedWeapons],
          ammo: { ...ammo },
          inVehicle: Boolean(currentCar),
          vehicleName: currentCar ? currentCar.nameRu : 'Пешком',
          vehicleHp: currentCar ? Math.max(0, Math.ceil(currentCar.hp)) : 0,
          vehicleMaxHp: currentCar ? currentCar.maxHp : 100,
          speedKmh: currentCar ? Math.round(currentCar.speed * 4.2) : 0,
          districtRu: getDistrictLabel(playerPed.x, playerPed.z),
          missionTitle: activeMission ? activeMission.title : 'Свободная езда',
          missionDesc: activeMission
            ? activeMission.desc
            : 'Ищите звенящий таксофон (жёлтый значок на радаре) или угоняйте авто [F / E]',
          missionTimeLeft: activeMission ? Math.max(0, Math.ceil(activeMission.timeLeft)) : null,
          missionTarget: activeMission ? { x: activeMission.targetX, z: activeMission.targetZ } : null,
          nearestPayphone: !activeMission ? nearestPhone : null,
          payNSprays: city.payNSprays.map((s) => ({ x: s.x, z: s.z })),
          playerX: playerPed.x,
          playerZ: playerPed.z,
          playerYaw: playerPed.yaw,
          policeDots,
          pointerLocked,
          nearbyCarName,
          phase,
        });
      }

      afterDraw(tick);
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
      gtaAudio.setInVehicle(false);
      gtaAudio.setPoliceSiren(false);
      if (document.pointerLockElement === renderer.domElement) {
        document.exitPointerLock?.();
      }

      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      renderer.domElement.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('mousemove', handleMouseMove);
      renderer.domElement.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('pointerlockchange', handlePointerLockChange);
      window.removeEventListener('resize', handleResize);

      arrowConeGeo.dispose();
      arrowTailGeo.dispose();
      arrowMat.dispose();
      missionRingGeo.dispose();
      missionRingMat.dispose();
      beaconGeo.dispose();
      beaconMat.dispose();
      bulletGeo.dispose();
      bulletMat.dispose();
      partGeo.dispose();
      partMat.dispose();
      envTarget.dispose();
      city.dispose();
      factory.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [restartNonce]);

  return <div ref={mountRef} className="w-full h-full relative select-none cursor-crosshair" />;
};
