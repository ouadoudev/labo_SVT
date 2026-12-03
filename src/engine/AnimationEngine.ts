import type { CameraPreset } from "../data/pedagogicalData";
import type { ScientificEngine } from "./ScientificEngine";

export interface GasBubble {
  x: number;
  y: number;
  baseR: number;
  r: number;
  wobble: number;
  trapped: boolean;
}

export interface PlumeParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  growth: number;
  age: number;
  maxAge: number;
  isAsh: boolean;
  opacity: number;
  seed: number;
  hot: number;
}

export interface BallisticBomb {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vrot: number;
  temp: number;
  trail: Array<{ x: number; y: number }>;
}

export interface PyroclasticFlow {
  nx: number;
  dir: number;
  speed: number;
  radius: number;
  life: number;
  heat: number;
}

export interface FountainDrop {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  size: number;
}

export interface CameraState {
  zoom: number;
  x: number;
  y: number;
}

/**
 * MOTEUR D'ANIMATION (AnimationEngine)
 * Gère les entités physiques pilotées par le ScientificEngine :
 * bulles de gaz (Stokes), particules de panache, cendres, projections balistiques,
 * nuées ardentes, fumerolles, et interpolation de caméra.
 */
export class AnimationEngine {
  readonly engine: ScientificEngine;
  bubbles: GasBubble[] = [];
  particles: PlumeParticle[] = [];
  bombs: BallisticBomb[] = [];
  pyroclastics: PyroclasticFlow[] = [];
  fountainDrops: FountainDrop[] = [];
  seismicHistory: number[] = new Array(80).fill(0);

  cameraPreset: CameraPreset = "global";
  cam: CameraState = { zoom: 1.0, x: 0.0, y: 0.0 };
  targetCam: CameraState = { zoom: 1.0, x: 0.0, y: 0.0 };
  manualPan: { x: number; y: number } = { x: 0, y: 0 };

  _shake = 0;

  constructor(engine: ScientificEngine) {
    this.engine = engine;
    this._initBubbles();
  }

  reset(): void {
    this.bubbles = [];
    this.particles = [];
    this.bombs = [];
    this.pyroclastics = [];
    this.fountainDrops = [];
    this.seismicHistory.fill(0);
    this._initBubbles();
  }

  setCameraPreset(name: CameraPreset): void {
    this.cameraPreset = name;
    this.manualPan = { x: 0, y: 0 };
    if (name === "global") this.targetCam = { zoom: 1.0, x: 0, y: 0 };
    else if (name === "cutaway") this.targetCam = { zoom: 1.24, x: 0, y: 0.14 };
    else if (name === "chamber") this.targetCam = { zoom: 2.15, x: 0, y: 0.36 };
    else if (name === "crater") this.targetCam = { zoom: 2.2, x: 0, y: -0.22 };
  }

  private _initBubbles(): void {
    for (let i = 0; i < 32; i++) {
      this._spawnBubble(true);
    }
  }

  private _spawnBubble(randomY = false): void {
    const eng = this.engine;
    const inChamber = randomY ? Math.random() < 0.72 : true;
    const centerIdx = Math.floor(eng.TERRAIN_N / 2);
    const craterY = 0.72 - eng.baseTerrain[centerIdx] * 0.9;
    const minY = Math.max(craterY + 0.04, 0.45);
    const y = randomY
      ? minY + Math.random() * Math.max(0.08, 0.87 - minY)
      : 0.81 + Math.random() * 0.06;
    const spread =
      y > 0.75 ? (Math.random() - 0.5) * 0.21 : (Math.random() - 0.5) * 0.028;
    this.bubbles.push({
      x: 0.5 + spread,
      y,
      baseR: 1.8 + Math.random() * 3.8 * (0.5 + eng.gas / 6),
      r: 2,
      wobble: Math.random() * Math.PI * 2,
      trapped: !inChamber && eng.plugStrength > 0.4,
    });
  }

  step(dt: number): void {
    const eng = this.engine;

    const k = Math.min(1, dt * 5.5);
    this.cam.zoom += (this.targetCam.zoom - this.cam.zoom) * k;
    this.cam.x += (this.targetCam.x + this.manualPan.x - this.cam.x) * k;
    this.cam.y += (this.targetCam.y + this.manualPan.y - this.cam.y) * k;

    this._shake = eng.seismicLevel * (eng.eruptionType === "Explosive" ? 6.5 : 2.2);

    const phase = eng.timeElapsed * eng.seismicFreq * Math.PI * 2;
    const sVal =
      (Math.sin(phase) * 0.65 + (Math.random() - 0.5) * 0.85) * eng.seismicLevel;
    this.seismicHistory.push(sVal);
    if (this.seismicHistory.length > 80) this.seismicHistory.shift();

    const desiredCount = Math.floor(18 + eng.gas * 15 + eng.trappedGas * 20);
    while (this.bubbles.length < desiredCount) this._spawnBubble(false);

    const centerIdx = Math.floor(eng.TERRAIN_N / 2);
    const craterY = 0.72 - eng.baseTerrain[centerIdx] * 0.9 - eng.groundInflation * 0.02;
    const surfaceY = 0.85 - eng.magmaLevel * (0.85 - craterY);
    const viscSlow = 0.08 + 0.92 * (1 - eng.viscosityNorm);

    for (let i = this.bubbles.length - 1; i >= 0; i--) {
      const b = this.bubbles[i];
      const decompression =
        1 + Math.max(0, 0.85 - b.y) * (1.2 + eng.gas * 0.3);
      b.r = b.baseR * decompression;
      b.wobble += dt * 4;

      if (b.y < 0.76) {
        b.x += (0.5 - b.x) * Math.min(1, dt * 3.2);
      }

      const plugY = craterY + 0.065;
      if (eng.plugStrength > 0.35 && b.y <= plugY + 0.05 && b.y >= plugY - 0.02) {
        b.y += Math.sin(b.wobble) * 0.0005;
        b.r *= 1.002;
      } else {
        const stokesV =
          (0.015 + b.baseR * 0.006) *
          viscSlow *
          (1 + eng.eruptionIntensity * 1.4);
        b.y -= stokesV * dt;
        b.x += Math.sin(b.wobble) * 0.003 * dt * viscSlow;
      }

      if (b.y <= Math.max(craterY + 0.005, surfaceY)) {
        this.bubbles.splice(i, 1);
        if (eng.plugStrength < 0.5 && Math.random() < 0.45) {
          this._spawnGasPuff(0.5 + (Math.random() - 0.5) * 0.03, craterY, 0.4);
        }
      }
    }

    if (
      eng.state === "Activité pré-éruptive" &&
      Math.random() < dt * (3 + eng.gas * 2)
    ) {
      this._spawnGasPuff(0.5 + (Math.random() - 0.5) * 0.04, craterY, 0.65);
      if (eng.pressure > 70 && Math.random() < 0.4) {
        const flankIdx = Math.floor(eng.TERRAIN_N * 0.38);
        const flankY = 0.72 - eng.getTotalHeight(flankIdx) * 0.9;
        this._spawnGasPuff(0.38, flankY, 0.4);
      }
    }

    if (eng.state === "Éruption") {
      const intens = eng.eruptionIntensity;
      const exp = eng.explosivityPotential;

      if (exp < 0.6 && Math.random() < dt * 28 * intens * (1 - exp * 0.7)) {
        this.fountainDrops.push({
          x: 0.5 + (Math.random() - 0.5) * 0.022,
          y: craterY,
          vx: (Math.random() - 0.5) * 0.09,
          vy: -(0.12 + Math.random() * 0.14) * intens * (0.4 + eng.gas * 0.15),
          life: 1.0,
          size: 2.5 + Math.random() * 3.5,
        });
      }

      const ashRate =
        exp > 0.25 ? dt * (14 + 42 * exp) * intens : dt * 5 * intens;
      if (Math.random() < ashRate) {
        this._spawnPlumeParticle(exp, intens, craterY);
      }

      if (exp > 0.34 && Math.random() < dt * (8 + 20 * exp) * intens) {
        const side = Math.random() < 0.5 ? -1 : 1;
        const speed = (0.22 + Math.random() * 0.28) * (0.5 + 0.7 * exp);
        const angle = -Math.PI / 2 + side * (0.14 + Math.random() * 0.48);
        this.bombs.push({
          x: 0.5 + (Math.random() - 0.5) * 0.02,
          y: craterY - 0.01,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: 2.5 + Math.random() * 5,
          rot: Math.random() * 6,
          vrot: (Math.random() - 0.5) * 10,
          temp: eng.temp,
          trail: [],
        });
      }

      if (exp > 0.56 && Math.random() < dt * 6.5 * intens) {
        const dir = Math.random() < 0.5 ? -1 : 1;
        this.pyroclastics.push({
          nx: 0.5 + dir * 0.02,
          dir,
          speed: (0.12 + Math.random() * 0.1) * (0.7 + 0.5 * exp),
          radius: 16 + Math.random() * 18,
          life: 1.0,
          heat: 0.9,
        });
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.age += dt;
      if (p.age >= p.maxAge) {
        this.particles.splice(i, 1);
        continue;
      }
      const progress = p.age / p.maxAge;
      p.vy += (p.isAsh ? 0.022 : -0.01) * dt;
      p.vx +=
        (0.026 * (0.4 + progress) + Math.sin(p.age * 3 + p.seed) * 0.012) * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.size += p.growth * dt;
    }

    for (let i = this.fountainDrops.length - 1; i >= 0; i--) {
      const f = this.fountainDrops[i];
      f.vy += 0.38 * dt;
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.life -= dt * 0.9;
      if (f.y > craterY + 0.12 || f.life <= 0) {
        this.fountainDrops.splice(i, 1);
      }
    }

    for (let i = this.bombs.length - 1; i >= 0; i--) {
      const b = this.bombs[i];
      b.trail.push({ x: b.x, y: b.y });
      if (b.trail.length > 7) b.trail.shift();

      b.vy += 0.46 * dt;
      b.vx *= 1 - 0.12 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.rot += b.vrot * dt;

      const idx = Math.floor(b.x * (eng.TERRAIN_N - 1));
      if (idx >= 0 && idx < eng.TERRAIN_N) {
        const surfY = 0.72 - eng.getTotalHeight(idx) * 0.9;
        if (b.y >= surfY) {
          eng.ashDeposit[idx] = Math.min(0.09, eng.ashDeposit[idx] + 0.0018);
          this._spawnGasPuff(b.x, surfY, 0.3);
          this.bombs.splice(i, 1);
          continue;
        }
      }
      if (b.x < -0.1 || b.x > 1.1 || b.y > 0.9) {
        this.bombs.splice(i, 1);
      }
    }

    for (let i = this.pyroclastics.length - 1; i >= 0; i--) {
      const pc = this.pyroclastics[i];
      pc.nx += pc.dir * pc.speed * dt;
      pc.life -= dt * 0.32;
      pc.radius += dt * 16;
      pc.heat = Math.max(0, pc.heat - dt * 0.25);

      const idx = Math.floor(pc.nx * (eng.TERRAIN_N - 1));
      if (idx >= 0 && idx < eng.TERRAIN_N) {
        eng.treeHealth[idx] = Math.max(0, eng.treeHealth[idx] - dt * 1.8);
        eng.ashDeposit[idx] = Math.min(0.09, eng.ashDeposit[idx] + dt * 0.004);
      }

      if (pc.life <= 0 || pc.nx < 0.04 || pc.nx > 0.96) {
        this.pyroclastics.splice(i, 1);
      }
    }
  }

  private _spawnGasPuff(x: number, y: number, opacity = 0.5): void {
    this.particles.push({
      x,
      y,
      vx: (Math.random() - 0.35) * 0.025,
      vy: -(0.045 + Math.random() * 0.035),
      size: 8 + Math.random() * 10,
      growth: 16,
      age: 0,
      maxAge: 2.8 + Math.random() * 1.8,
      isAsh: false,
      opacity,
      seed: Math.random() * 10,
      hot: 0,
    });
  }

  private _spawnPlumeParticle(exp: number, intens: number, craterY = 0.265): void {
    const isAsh = exp > 0.3;
    const speedUp = (0.06 + 0.19 * exp) * (0.6 + 0.6 * intens);
    this.particles.push({
      x: 0.5 + (Math.random() - 0.5) * 0.032,
      y: craterY,
      vx: (Math.random() - 0.45) * (0.03 + 0.06 * exp),
      vy: -speedUp,
      size: 11 + Math.random() * 16 * (0.5 + exp),
      growth: 18 + 28 * exp,
      age: 0,
      maxAge: 3.8 + Math.random() * 3.5,
      isAsh,
      opacity: isAsh ? 0.55 + 0.35 * exp : 0.45,
      seed: Math.random() * 20,
      hot: exp > 0.5 ? 0.65 * intens : 0,
    });
  }
}
