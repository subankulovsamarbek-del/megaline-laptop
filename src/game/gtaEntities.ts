import * as THREE from 'three';
import { PickupKind } from './gtaCity';

export type VehicleKind =
  | 'sports'
  | 'muscle'
  | 'sedan'
  | 'taxi'
  | 'limo'
  | 'police'
  | 'van'
  | 'truck'
  | 'ambulance'
  | 'bike';
export type PedKind = 'player' | 'civilian' | 'cop' | 'gang' | 'monk';
export type WeaponId = 'fists' | 'pistol' | 'smg' | 'rocket';

export interface VehicleSpec {
  kind: VehicleKind;
  nameRu: string;
  length: number;
  width: number;
  height: number;
  maxSpeed: number;
  accel: number;
  turnRate: number;
  maxHp: number;
  colors: string[];
}

export const VEHICLE_SPECS: Record<VehicleKind, VehicleSpec> = {
  sports: {
    kind: 'sports',
    nameRu: 'Beast GTS',
    length: 4.35,
    width: 1.92,
    height: 1.24,
    maxSpeed: 40,
    accel: 27,
    turnRate: 3.15,
    maxHp: 115,
    colors: ['#DC2626', '#2563EB', '#F59E0B', '#10B981', '#E11D48'],
  },
  muscle: {
    kind: 'muscle',
    nameRu: 'Stallion GT',
    length: 4.5,
    width: 1.94,
    height: 1.32,
    maxSpeed: 36,
    accel: 25,
    turnRate: 2.95,
    maxHp: 135,
    colors: ['#EA580C', '#1D4ED8', '#15803D', '#B91C1C'],
  },
  sedan: {
    kind: 'sedan',
    nameRu: 'Kuruma Седан',
    length: 4.4,
    width: 1.88,
    height: 1.42,
    maxSpeed: 31,
    accel: 20,
    turnRate: 2.8,
    maxHp: 120,
    colors: ['#475569', '#1E3A8A', '#7C2D12', '#065F46', '#94A3B8', '#581C87'],
  },
  taxi: {
    kind: 'taxi',
    nameRu: 'Такси Либерти',
    length: 4.4,
    width: 1.88,
    height: 1.44,
    maxSpeed: 32,
    accel: 21,
    turnRate: 2.9,
    maxHp: 125,
    colors: ['#FACC15'],
  },
  limo: {
    kind: 'limo',
    nameRu: 'Лимузин Stretch',
    length: 6.1,
    width: 1.96,
    height: 1.44,
    maxSpeed: 29,
    accel: 17,
    turnRate: 2.2,
    maxHp: 165,
    colors: ['#0F172A', '#F8FAFC', '#312E81'],
  },
  police: {
    kind: 'police',
    nameRu: 'Полиция LCPD',
    length: 4.5,
    width: 1.92,
    height: 1.46,
    maxSpeed: 37,
    accel: 24,
    turnRate: 3.0,
    maxHp: 150,
    colors: ['#0F172A'],
  },
  van: {
    kind: 'van',
    nameRu: 'Фургон Rumpo',
    length: 4.75,
    width: 2.0,
    height: 1.98,
    maxSpeed: 27,
    accel: 17,
    turnRate: 2.5,
    maxHp: 175,
    colors: ['#334155', '#0F766E', '#9A3412', '#4338CA'],
  },
  truck: {
    kind: 'truck',
    nameRu: 'Грузовик Benson',
    length: 5.3,
    width: 2.15,
    height: 2.35,
    maxSpeed: 24,
    accel: 14,
    turnRate: 2.15,
    maxHp: 215,
    colors: ['#64748B', '#78350F', '#1E40AF', '#991B1B'],
  },
  ambulance: {
    kind: 'ambulance',
    nameRu: 'Скорая помощь',
    length: 4.9,
    width: 2.05,
    height: 2.1,
    maxSpeed: 30,
    accel: 19,
    turnRate: 2.45,
    maxHp: 165,
    colors: ['#F8FAFC'],
  },
  bike: {
    kind: 'bike',
    nameRu: 'Мотоцикл PCJ-600',
    length: 2.15,
    width: 0.72,
    height: 1.12,
    maxSpeed: 43,
    accel: 32,
    turnRate: 3.65,
    maxHp: 75,
    colors: ['#EF4444', '#0EA5E9', '#F59E0B', '#10B981'],
  },
};

export interface WeaponSpec {
  id: WeaponId;
  nameRu: string;
  cooldown: number;
  damage: number;
  range: number;
  speed: number;
}

export const WEAPON_SPECS: Record<WeaponId, WeaponSpec> = {
  fists: { id: 'fists', nameRu: 'Кулаки', cooldown: 0.36, damage: 25, range: 2.2, speed: 0 },
  pistol: { id: 'pistol', nameRu: 'Пистолет', cooldown: 0.32, damage: 45, range: 34, speed: 62 },
  smg: { id: 'smg', nameRu: 'Автомат', cooldown: 0.11, damage: 26, range: 36, speed: 70 },
  rocket: { id: 'rocket', nameRu: 'Ракетница', cooldown: 0.85, damage: 130, range: 48, speed: 34 },
};

export interface CarEntity {
  id: number;
  kind: VehicleKind;
  nameRu: string;
  x: number;
  z: number;
  yaw: number;
  vx: number;
  vz: number;
  speed: number;
  steer: number;
  hp: number;
  maxHp: number;
  destroyed: boolean;
  isTraffic: boolean;
  isPoliceActive: boolean;
  isMissionTarget: boolean;
  aiDir: number; // angle for traffic lane driving
  aiTimer: number;
  group: THREE.Group;
  paintMats: THREE.MeshPhysicalMaterial[];
  cabinParts: THREE.Object3D[];
  wheels: THREE.Object3D[];
  lightRed?: THREE.Mesh;
  lightBlue?: THREE.Mesh;
}

export interface FirstPersonRig {
  root: THREE.Group;
  weaponGroup: THREE.Group;
  weaponMeshes: Record<WeaponId, THREE.Group>;
  muzzleFlash: THREE.Mesh;
  cockpitGroup: THREE.Group;
  steeringWheel: THREE.Group;
  speedNeedle: THREE.Mesh;
  hoodMesh: THREE.Mesh;
  hoodMat: THREE.MeshPhysicalMaterial;
}

export interface PedEntity {
  id: number;
  kind: PedKind;
  x: number;
  z: number;
  yaw: number;
  hp: number;
  alive: boolean;
  panicTimer: number;
  walkPhase: number;
  aiTimer: number;
  speed: number;
  isMissionTarget: boolean;
  gourangaGroupId?: number;
  group: THREE.Group;
  armL: THREE.Object3D;
  armR: THREE.Object3D;
  legL: THREE.Object3D;
  legR: THREE.Object3D;
}

export interface PickupEntity {
  id: number;
  kind: PickupKind;
  x: number;
  z: number;
  respawnTimer: number;
  group: THREE.Group;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
  grad.addColorStop(0, 'rgba(0,0,0,0.65)');
  grad.addColorStop(0.65, 'rgba(0,0,0,0.28)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class EntityFactory {
  private geometries: THREE.BufferGeometry[] = [];
  private materials: THREE.Material[] = [];
  private textures: THREE.Texture[] = [];

  private shadowTex: THREE.CanvasTexture;
  private wheelGeo: THREE.CylinderGeometry;
  private rimGeo: THREE.CylinderGeometry;
  private tireMat: THREE.MeshStandardMaterial;
  private rimMat: THREE.MeshStandardMaterial;
  private glassMat: THREE.MeshPhysicalMaterial;
  private bumperMat: THREE.MeshStandardMaterial;
  private headlightMat: THREE.MeshStandardMaterial;
  private taillightMat: THREE.MeshStandardMaterial;
  private shadowMat: THREE.MeshBasicMaterial;
  private copWhiteMat: THREE.MeshPhysicalMaterial;
  private redSirenMat: THREE.MeshStandardMaterial;
  private blueSirenMat: THREE.MeshStandardMaterial;

  constructor() {
    this.shadowTex = this.trackTex(createContactShadowTexture());
    this.wheelGeo = this.trackGeo(new THREE.CylinderGeometry(0.36, 0.36, 0.24, 14));
    this.wheelGeo.rotateZ(Math.PI / 2);
    this.rimGeo = this.trackGeo(new THREE.CylinderGeometry(0.21, 0.21, 0.26, 10));
    this.rimGeo.rotateZ(Math.PI / 2);

    this.tireMat = this.trackMat(new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.88 }));
    this.rimMat = this.trackMat(new THREE.MeshStandardMaterial({ color: '#CBD5E1', metalness: 0.85, roughness: 0.22 }));
    this.glassMat = this.trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#0F172A',
        roughness: 0.06,
        metalness: 0.85,
        clearcoat: 1.0,
        transparent: true,
        opacity: 0.56,
      })
    );
    this.bumperMat = this.trackMat(new THREE.MeshStandardMaterial({ color: '#1E293B', metalness: 0.55, roughness: 0.45 }));
    this.headlightMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: '#FEF9C3',
        emissive: '#FEF08A',
        emissiveIntensity: 1.4,
      })
    );
    this.taillightMat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: '#FCA5A5',
        emissive: '#EF4444',
        emissiveIntensity: 1.2,
      })
    );
    this.shadowMat = this.trackMat(
      new THREE.MeshBasicMaterial({
        map: this.shadowTex,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
      })
    );
    this.copWhiteMat = this.trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#F8FAFC',
        roughness: 0.25,
        metalness: 0.2,
        clearcoat: 0.9,
      })
    );
    this.redSirenMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: '#EF4444', emissive: '#EF4444', emissiveIntensity: 0.3 })
    );
    this.blueSirenMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: '#3B82F6', emissive: '#3B82F6', emissiveIntensity: 0.3 })
    );
  }

  private trackGeo<T extends THREE.BufferGeometry>(g: T): T {
    this.geometries.push(g);
    return g;
  }
  private trackMat<T extends THREE.Material>(m: T): T {
    this.materials.push(m);
    return m;
  }
  private trackTex<T extends THREE.Texture>(t: T): T {
    this.textures.push(t);
    return t;
  }

  createCar(
    id: number,
    kind: VehicleKind,
    x: number,
    z: number,
    yaw: number,
    isTraffic = true
  ): CarEntity {
    const spec = VEHICLE_SPECS[kind];
    const color = spec.colors[id % spec.colors.length];
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = yaw;

    const paintMat = this.trackMat(
      new THREE.MeshPhysicalMaterial({
        color,
        roughness: 0.22,
        metalness: 0.55,
        clearcoat: 1.0,
        clearcoatRoughness: 0.08,
      })
    );
    const paintMats = [paintMat];

    // Contact shadow plane
    const shadowPlane = new THREE.Mesh(
      this.trackGeo(new THREE.PlaneGeometry(spec.width * 1.45, spec.length * 1.25)),
      this.shadowMat
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = 0.03;
    g.add(shadowPlane);

    const cabinParts: THREE.Object3D[] = [];
    const wheels: THREE.Object3D[] = [];
    let lightRed: THREE.Mesh | undefined;
    let lightBlue: THREE.Mesh | undefined;

    if (kind === 'bike') {
      // Sculpted sport motorcycle
      const frame = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(0.32, 0.36, 1.38)),
        this.bumperMat
      );
      frame.position.set(0, 0.56, 0);
      frame.castShadow = true;
      g.add(frame);

      const tank = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(0.38, 0.28, 0.56)),
        paintMat
      );
      tank.position.set(0, 0.82, 0.22);
      tank.castShadow = true;
      g.add(tank);

      const seat = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(0.32, 0.14, 0.62)),
        this.tireMat
      );
      seat.position.set(0, 0.78, -0.34);
      g.add(seat);

      const handlebar = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(0.72, 0.06, 0.08)),
        this.rimMat
      );
      handlebar.position.set(0, 0.96, 0.48);
      g.add(handlebar);

      const hl = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.22, 0.18, 0.1)), this.headlightMat);
      hl.position.set(0, 0.84, 0.72);
      const tl = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.18, 0.12, 0.08)), this.taillightMat);
      tl.position.set(0, 0.78, -0.82);
      g.add(hl, tl);

      for (const pz of [0.68, -0.68]) {
        const wg = new THREE.Group();
        wg.position.set(0, 0.36, pz);
        const tire = new THREE.Mesh(this.wheelGeo, this.tireMat);
        const rim = new THREE.Mesh(this.rimGeo, this.rimMat);
        wg.add(tire, rim);
        g.add(wg);
        wheels.push(wg);
      }
    } else {
      // 1. Lower Chassis / Hull
      const chassisH = kind === 'truck' ? 0.7 : kind === 'sports' || kind === 'muscle' ? 0.52 : 0.62;
      const chassis = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(spec.width, chassisH, spec.length)),
        paintMat
      );
      chassis.position.y = 0.36 + chassisH / 2;
      chassis.castShadow = true;
      chassis.receiveShadow = true;
      g.add(chassis);

      // Muscle racing stripes + hood scoop
      if (kind === 'muscle') {
        for (const sx of [-0.22, 0.22]) {
          const stripe = new THREE.Mesh(
            this.trackGeo(new THREE.BoxGeometry(0.18, 0.02, spec.length * 0.96)),
            this.copWhiteMat
          );
          stripe.position.set(sx, 0.36 + chassisH + 0.01, 0);
          g.add(stripe);
        }
        const scoop = new THREE.Mesh(
          this.trackGeo(new THREE.BoxGeometry(0.5, 0.14, 0.58)),
          this.bumperMat
        );
        scoop.position.set(0, 0.36 + chassisH + 0.06, spec.length * 0.24);
        g.add(scoop);
      }

      // Police two-tone white doors
      if (kind === 'police') {
        const doors = new THREE.Mesh(
          this.trackGeo(new THREE.BoxGeometry(spec.width + 0.03, chassisH * 0.9, spec.length * 0.44)),
          this.copWhiteMat
        );
        doors.position.y = 0.36 + chassisH / 2;
        g.add(doors);
      }

      // 2. Cabin / Cargo Box / Van / Ambulance Box
      if (kind === 'truck' || kind === 'ambulance') {
        const cab = new THREE.Mesh(
          this.trackGeo(new THREE.BoxGeometry(spec.width * 0.92, 0.9, 1.35)),
          paintMat
        );
        cab.position.set(0, 1.32, spec.length * 0.3);
        cab.castShadow = true;
        g.add(cab);
        cabinParts.push(cab);

        const cargoColor = kind === 'ambulance' ? '#F8FAFC' : '#CBD5E1';
        const cargoMat = this.trackMat(
          new THREE.MeshStandardMaterial({ color: cargoColor, roughness: 0.55, metalness: 0.15 })
        );
        const cargo = new THREE.Mesh(
          this.trackGeo(new THREE.BoxGeometry(spec.width * 0.98, 1.35, spec.length * 0.64)),
          cargoMat
        );
        cargo.position.set(0, 1.52, -spec.length * 0.16);
        cargo.castShadow = true;
        g.add(cargo);

        if (kind === 'ambulance') {
          const stripe = new THREE.Mesh(
            this.trackGeo(new THREE.BoxGeometry(spec.width * 1.0, 0.25, spec.length * 0.65)),
            this.redSirenMat
          );
          stripe.position.set(0, 1.55, -spec.length * 0.16);
          g.add(stripe);
        }

        const wind = new THREE.Mesh(
          this.trackGeo(new THREE.BoxGeometry(spec.width * 0.82, 0.48, 1.38)),
          this.glassMat
        );
        wind.position.set(0, 1.44, spec.length * 0.31);
        g.add(wind);
        cabinParts.push(wind);
      } else if (kind === 'van') {
        const vanBody = new THREE.Mesh(
          this.trackGeo(new THREE.BoxGeometry(spec.width * 0.94, 0.95, spec.length * 0.78)),
          paintMat
        );
        vanBody.position.set(0, 0.36 + chassisH + 0.46, -0.28);
        vanBody.castShadow = true;
        g.add(vanBody);
        cabinParts.push(vanBody);

        const wind = new THREE.Mesh(
          this.trackGeo(new THREE.BoxGeometry(spec.width * 0.86, 0.45, 0.85)),
          this.glassMat
        );
        wind.position.set(0, 0.36 + chassisH + 0.42, spec.length * 0.16);
        g.add(wind);
        cabinParts.push(wind);
      } else {
        const cabH = kind === 'sports' || kind === 'muscle' ? 0.44 : 0.55;
        const cabLen =
          kind === 'limo'
            ? spec.length * 0.64
            : kind === 'sports' || kind === 'muscle'
              ? spec.length * 0.44
              : spec.length * 0.52;
        const cabin = new THREE.Mesh(
          this.trackGeo(new THREE.BoxGeometry(spec.width * 0.84, cabH, cabLen)),
          kind === 'police' ? this.copWhiteMat : paintMat
        );
        cabin.position.set(0, 0.36 + chassisH + cabH / 2 - 0.03, -0.15);
        cabin.castShadow = true;
        g.add(cabin);
        cabinParts.push(cabin);

        const windows = new THREE.Mesh(
          this.trackGeo(new THREE.BoxGeometry(spec.width * 0.86, cabH * 0.72, cabLen * 0.88)),
          this.glassMat
        );
        windows.position.set(0, 0.36 + chassisH + cabH * 0.42, -0.15);
        g.add(windows);
        cabinParts.push(windows);

        if (kind === 'sports') {
          const spoiler = new THREE.Mesh(
            this.trackGeo(new THREE.BoxGeometry(spec.width * 0.92, 0.08, 0.34)),
            this.bumperMat
          );
          spoiler.position.set(0, 0.36 + chassisH + 0.18, -spec.length * 0.44);
          g.add(spoiler);
        }
      }

      // 3. Bumpers, Grille, Side Mirrors, Exhausts, Headlights & Taillights
      const fBumper = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(spec.width * 0.96, 0.2, 0.16)),
        this.bumperMat
      );
      fBumper.position.set(0, 0.42, spec.length / 2 + 0.02);
      const grille = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(spec.width * 0.46, 0.22, 0.06)),
        this.bumperMat
      );
      grille.position.set(0, 0.62, spec.length / 2 + 0.01);
      const rBumper = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(spec.width * 0.96, 0.2, 0.16)),
        this.bumperMat
      );
      rBumper.position.set(0, 0.42, -spec.length / 2 - 0.02);
      g.add(fBumper, grille, rBumper);

      for (const sx of [-1, 1]) {
        const hl = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.32, 0.14, 0.06)), this.headlightMat);
        hl.position.set(sx * (spec.width * 0.32), 0.64, spec.length / 2 + 0.02);
        const tl = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.32, 0.14, 0.06)), this.taillightMat);
        tl.position.set(sx * (spec.width * 0.32), 0.66, -spec.length / 2 - 0.02);
        const mirror = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.18, 0.1, 0.12)), this.bumperMat);
        mirror.position.set(sx * (spec.width * 0.51), 0.36 + chassisH + 0.12, 0.36);
        const exhaust = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.05, 0.05, 0.22, 8)), this.rimMat);
        exhaust.rotation.x = Math.PI / 2;
        exhaust.position.set(sx * (spec.width * 0.26), 0.32, -spec.length / 2 - 0.08);
        g.add(hl, tl, mirror, exhaust);
      }

      if (kind === 'taxi') {
        const sign = new THREE.Mesh(
          this.trackGeo(new THREE.BoxGeometry(0.75, 0.24, 0.32)),
          this.headlightMat
        );
        sign.position.set(0, 1.62, -0.1);
        g.add(sign);
        cabinParts.push(sign);
      } else if (kind === 'police' || kind === 'ambulance') {
        const barY = kind === 'ambulance' ? 2.26 : 1.56;
        const barZ = kind === 'ambulance' ? spec.length * 0.25 : -0.1;
        lightRed = new THREE.Mesh(
          this.trackGeo(new THREE.BoxGeometry(0.45, 0.18, 0.24)),
          this.redSirenMat.clone()
        );
        this.materials.push(lightRed.material as THREE.Material);
        lightRed.position.set(-0.26, barY, barZ);

        lightBlue = new THREE.Mesh(
          this.trackGeo(new THREE.BoxGeometry(0.45, 0.18, 0.24)),
          this.blueSirenMat.clone()
        );
        this.materials.push(lightBlue.material as THREE.Material);
        lightBlue.position.set(0.26, barY, barZ);
        g.add(lightRed, lightBlue);
        cabinParts.push(lightRed, lightBlue);
      }

      // 4. Four Articulated Wheels with Metallic Rims
      const wx = spec.width * 0.47;
      const wz = spec.length * 0.31;
      for (const [px, pz] of [
        [-wx, wz],
        [wx, wz],
        [-wx, -wz],
        [wx, -wz],
      ]) {
        const wg = new THREE.Group();
        wg.position.set(px, 0.36, pz);
        const tire = new THREE.Mesh(this.wheelGeo, this.tireMat);
        const rim = new THREE.Mesh(this.rimGeo, this.rimMat);
        wg.add(tire, rim);
        g.add(wg);
        wheels.push(wg);
      }
    }

    return {
      id,
      kind,
      nameRu: spec.nameRu,
      x,
      z,
      yaw,
      vx: 0,
      vz: 0,
      speed: 0,
      steer: 0,
      hp: spec.maxHp,
      maxHp: spec.maxHp,
      destroyed: false,
      isTraffic,
      isPoliceActive: false,
      isMissionTarget: false,
      aiDir: yaw,
      aiTimer: 1.5 + Math.random() * 2.5,
      group: g,
      paintMats,
      cabinParts,
      wheels,
      lightRed,
      lightBlue,
    };
  }

  repaintCar(car: CarEntity, newHex: string): void {
    for (const mat of car.paintMats) {
      mat.color.set(newHex);
    }
  }

  createPed(
    id: number,
    kind: PedKind,
    x: number,
    z: number,
    gourangaGroupId?: number
  ): PedEntity {
    const g = new THREE.Group();
    g.position.set(x, 0.22, z);

    const shadowPlane = new THREE.Mesh(this.trackGeo(new THREE.PlaneGeometry(0.85, 0.85)), this.shadowMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = 0.02;
    g.add(shadowPlane);

    const shirtColors: Record<PedKind, string[]> = {
      player: ['#EA580C'],
      civilian: ['#3B82F6', '#10B981', '#EAB308', '#EC4899', '#8B5CF6', '#F8FAFC'],
      cop: ['#1D4ED8'],
      gang: ['#EF4444', '#7C3AED'],
      monk: ['#F97316'],
    };
    const shirtHex = shirtColors[kind][id % shirtColors[kind].length];
    const pantsHex = kind === 'cop' ? '#0F172A' : kind === 'monk' ? '#EA580C' : '#1E293B';

    const skinMat = this.trackMat(new THREE.MeshStandardMaterial({ color: '#E0AC8B', roughness: 0.7 }));
    const shirtMat = this.trackMat(new THREE.MeshStandardMaterial({ color: shirtHex, roughness: 0.75 }));
    const pantsMat = this.trackMat(new THREE.MeshStandardMaterial({ color: pantsHex, roughness: 0.85 }));

    const head = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.34, 0.34, 0.34)), skinMat);
    head.position.y = 1.48;
    head.castShadow = true;
    g.add(head);

    if (kind === 'cop' || kind === 'player') {
      const capMat = this.trackMat(
        new THREE.MeshStandardMaterial({ color: kind === 'cop' ? '#1E3A8A' : '#111827', roughness: 0.6 })
      );
      const cap = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.36, 0.14, 0.38)), capMat);
      cap.position.y = 1.68;
      g.add(cap);
    }

    const torso = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.46, 0.62, 0.24)), shirtMat);
    torso.position.y = 1.02;
    torso.castShadow = true;
    g.add(torso);

    const limbGeo = this.trackGeo(new THREE.BoxGeometry(0.15, 0.56, 0.15));
    const armL = new THREE.Mesh(limbGeo, shirtMat);
    armL.position.set(-0.32, 1.02, 0);
    const armR = new THREE.Mesh(limbGeo, shirtMat);
    armR.position.set(0.32, 1.02, 0);

    const legL = new THREE.Mesh(limbGeo, pantsMat);
    legL.position.set(-0.12, 0.42, 0);
    const legR = new THREE.Mesh(limbGeo, pantsMat);
    legR.position.set(0.12, 0.42, 0);

    g.add(armL, armR, legL, legR);

    return {
      id,
      kind,
      x,
      z,
      yaw: Math.random() * Math.PI * 2,
      hp: kind === 'player' ? 100 : kind === 'cop' ? 75 : 40,
      alive: true,
      panicTimer: 0,
      walkPhase: Math.random() * 6,
      aiTimer: 1.5 + Math.random() * 2.5,
      speed: kind === 'cop' ? 4.8 : kind === 'monk' ? 2.4 : 2.2,
      isMissionTarget: false,
      gourangaGroupId,
      group: g,
      armL,
      armR,
      legL,
      legR,
    };
  }

  createPickup(id: number, kind: PickupKind, x: number, z: number): PickupEntity {
    const g = new THREE.Group();
    g.position.set(x, 0.9, z);

    const colors: Record<PickupKind, string> = {
      pistol: '#94A3B8',
      smg: '#38BDF8',
      rocket: '#F97316',
      health: '#EF4444',
      armor: '#2563EB',
      bribe: '#FACC15',
    };

    const mat = this.trackMat(
      new THREE.MeshStandardMaterial({
        color: colors[kind],
        emissive: colors[kind],
        emissiveIntensity: 0.55,
        roughness: 0.25,
        metalness: 0.65,
      })
    );

    const shape =
      kind === 'bribe'
        ? this.trackGeo(new THREE.OctahedronGeometry(0.45, 0))
        : kind === 'health' || kind === 'armor'
          ? this.trackGeo(new THREE.DodecahedronGeometry(0.4, 0))
          : this.trackGeo(new THREE.BoxGeometry(0.65, 0.42, 0.42));

    const mesh = new THREE.Mesh(shape, mat);
    g.add(mesh);

    const ring = new THREE.Mesh(
      this.trackGeo(new THREE.RingGeometry(0.55, 0.72, 16)),
      this.trackMat(new THREE.MeshBasicMaterial({ color: colors[kind], side: THREE.DoubleSide }))
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = -0.64;
    g.add(ring);

    return {
      id,
      kind,
      x,
      z,
      respawnTimer: 0,
      group: g,
    };
  }

  createFirstPersonRig(): FirstPersonRig {
    const root = new THREE.Group();

    // A. On-Foot Viewmodel Arms & Weapons (attached in camera local space, -Z is forward!)
    const weaponGroup = new THREE.Group();
    root.add(weaponGroup);

    const sleeveMat = this.trackMat(new THREE.MeshStandardMaterial({ color: '#C2410C', roughness: 0.78 }));
    const skinMat = this.trackMat(new THREE.MeshStandardMaterial({ color: '#DDA786', roughness: 0.68 }));
    const gunMetalMat = this.trackMat(new THREE.MeshStandardMaterial({ color: '#1E293B', metalness: 0.82, roughness: 0.26 }));
    const gunSteelMat = this.trackMat(new THREE.MeshStandardMaterial({ color: '#64748B', metalness: 0.88, roughness: 0.2 }));
    const rpgMat = this.trackMat(new THREE.MeshStandardMaterial({ color: '#3F6212', roughness: 0.6, metalness: 0.25 }));

    const makeArm = (x: number, y: number, z: number, rotX = -0.35) => {
      const g = new THREE.Group();
      g.position.set(x, y, z);
      g.rotation.x = rotX;
      const sleeve = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.085, 0.085, 0.32)), sleeveMat);
      sleeve.position.z = 0.08;
      const hand = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.078, 0.078, 0.1)), skinMat);
      hand.position.z = -0.12;
      g.add(sleeve, hand);
      return g;
    };

    // 1. Fists
    const fistsGroup = new THREE.Group();
    const fistL = makeArm(-0.22, -0.22, -0.34, -0.25);
    const fistR = makeArm(0.22, -0.21, -0.32, -0.3);
    fistsGroup.add(fistL, fistR);

    // 2. Pistol
    const pistolGroup = new THREE.Group();
    const pArm = makeArm(0.23, -0.22, -0.34, -0.15);
    const pGrip = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.04, 0.11, 0.06)), gunMetalMat);
    pGrip.position.set(0.23, -0.2, -0.45);
    pGrip.rotation.x = 0.2;
    const pSlide = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.045, 0.05, 0.22)), gunSteelMat);
    pSlide.position.set(0.23, -0.145, -0.52);
    pistolGroup.add(pArm, pGrip, pSlide);

    // 3. SMG
    const smgGroup = new THREE.Group();
    const sArmR = makeArm(0.22, -0.24, -0.3, -0.15);
    const sArmL = makeArm(-0.14, -0.24, -0.42, -0.25);
    const sBody = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.065, 0.08, 0.34)), gunMetalMat);
    sBody.position.set(0.18, -0.17, -0.52);
    const sBarrel = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.015, 0.015, 0.18, 8)), gunSteelMat);
    sBarrel.rotation.x = Math.PI / 2;
    sBarrel.position.set(0.18, -0.16, -0.74);
    const sMag = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.036, 0.14, 0.048)), gunMetalMat);
    sMag.position.set(0.18, -0.26, -0.52);
    sMag.rotation.x = -0.15;
    smgGroup.add(sArmR, sArmL, sBody, sBarrel, sMag);

    // 4. Rocket Launcher
    const rocketGroup = new THREE.Group();
    const rArm = makeArm(0.24, -0.24, -0.34, -0.2);
    const rTube = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.065, 0.065, 0.72, 12)), rpgMat);
    rTube.rotation.x = Math.PI / 2;
    rTube.position.set(0.25, -0.14, -0.5);
    const rBell = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.08, 0.065, 0.1, 12)), gunMetalMat);
    rBell.rotation.x = Math.PI / 2;
    rBell.position.set(0.25, -0.14, -0.88);
    rocketGroup.add(rArm, rTube, rBell);

    weaponGroup.add(fistsGroup, pistolGroup, smgGroup, rocketGroup);

    const flashMat = this.trackMat(
      new THREE.MeshBasicMaterial({ color: '#FEF08A', transparent: true, opacity: 0.92 })
    );
    const muzzleFlash = new THREE.Mesh(this.trackGeo(new THREE.OctahedronGeometry(0.09, 0)), flashMat);
    muzzleFlash.position.set(0.21, -0.15, -0.78);
    muzzleFlash.visible = false;
    weaponGroup.add(muzzleFlash);

    // B. Vehicle Interior Cockpit (Dashboard, Gauges, Animated Steering Wheel & Hood)
    const cockpitGroup = new THREE.Group();
    cockpitGroup.visible = false;
    root.add(cockpitGroup);

    const dashMat = this.trackMat(new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.78, metalness: 0.12 }));
    const dialMat = this.trackMat(new THREE.MeshStandardMaterial({ color: '#0F172A', emissive: '#1E293B', emissiveIntensity: 0.8 }));
    const needleMat = this.trackMat(new THREE.MeshBasicMaterial({ color: '#F97316' }));

    // Dashboard cowling
    const dashBase = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.5, 0.26, 0.42)), dashMat);
    dashBase.position.set(0.18, -0.46, -0.62);
    cockpitGroup.add(dashBase);

    // Windshield A-pillars
    for (const px of [-0.62, 0.86]) {
      const pillar = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.07, 0.85, 0.08)), dashMat);
      pillar.position.set(px, 0.04, -0.58);
      pillar.rotation.x = -0.38;
      cockpitGroup.add(pillar);
    }

    // Analog speedometer gauge behind steering wheel
    const gauge = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.085, 0.085, 0.02, 16)), dialMat);
    gauge.rotation.x = Math.PI / 2;
    gauge.position.set(0, -0.31, -0.45);
    cockpitGroup.add(gauge);

    const speedNeedle = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.01, 0.065, 0.01)), needleMat);
    speedNeedle.position.set(0, -0.31, -0.435);
    cockpitGroup.add(speedNeedle);

    // Animated Steering Wheel
    const steeringWheel = new THREE.Group();
    steeringWheel.position.set(0, -0.36, -0.38);
    steeringWheel.rotation.x = -0.25;
    const rim = new THREE.Mesh(this.trackGeo(new THREE.TorusGeometry(0.16, 0.022, 8, 20)), dashMat);
    const hub = new THREE.Mesh(this.trackGeo(new THREE.CylinderGeometry(0.045, 0.045, 0.03, 12)), gunMetalMat);
    hub.rotation.x = Math.PI / 2;
    const spokeH = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.28, 0.025, 0.02)), gunMetalMat);
    const spokeV = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.028, 0.14, 0.02)), gunMetalMat);
    spokeV.position.y = -0.07;
    steeringWheel.add(rim, hub, spokeH, spokeV);
    cockpitGroup.add(steeringWheel);

    // Painted Car Hood extending forward below the windshield
    const hoodMat = this.trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#DC2626',
        roughness: 0.22,
        metalness: 0.55,
        clearcoat: 1.0,
      })
    );
    const hoodMesh = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(1.56, 0.1, 1.35)), hoodMat);
    hoodMesh.position.set(0.18, -0.45, -1.42);
    hoodMesh.rotation.x = 0.04;
    cockpitGroup.add(hoodMesh);

    return {
      root,
      weaponGroup,
      weaponMeshes: {
        fists: fistsGroup,
        pistol: pistolGroup,
        smg: smgGroup,
        rocket: rocketGroup,
      },
      muzzleFlash,
      cockpitGroup,
      steeringWheel,
      speedNeedle,
      hoodMesh,
      hoodMat,
    };
  }

  dispose(): void {
    this.geometries.forEach((g) => g.dispose());
    this.materials.forEach((m) => m.dispose());
    this.textures.forEach((t) => t.dispose());
  }
}
