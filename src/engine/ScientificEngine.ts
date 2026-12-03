export type VolcanoState =
  | "Calme"
  | "Accumulation"
  | "Activité pré-éruptive"
  | "Éruption"
  | "Refroidissement";

export type EruptionType = "Aucune" | "Effusive" | "Intermédiaire" | "Explosive";
export type ViscosityLabel = "Fluide" | "Intermédiaire" | "Visqueux";
export type LevelLabel = "Faible" | "Moyenne" | "Élevée" | "Importante";
export type TectonicContext = "standard" | "ridge" | "subduction";

export interface MagmaParams {
  silica?: number;
  temp?: number;
  gas?: number;
  tectonicContext?: TectonicContext;
}

/**
 * MOTEUR SCIENTIFIQUE (ScientificEngine)
 * Calcule toutes les grandeurs physiques, la viscosité couplée, le dégazage,
 * la pression, le bouchon, la topographie évolutive et les coulées de lave.
 */
export class ScientificEngine {
  readonly seed: number;
  readonly TERRAIN_N = 120;

  tectonicContext: TectonicContext = "standard";
  silica = 50;
  temp = 1150;
  gas = 1.8;
  autoSupply = true;

  viscosityLog = 2.5;
  viscosityPaS = 320;
  viscosityNorm = 0.2;
  viscosityLabel: ViscosityLabel = "Fluide";
  silicaLabel: LevelLabel = "Faible";
  gasLabel: LevelLabel = "Faible";
  degassingEase = 0.7;
  explosivityPotential = 0.2;
  expectedRock = "Basalte";

  pressure = 28;
  peakPressure = 28;
  trappedGas = 0.25;
  magmaLevel = 0.25;
  plugStrength = 0;
  domeHeight = 0;
  groundInflation = 0;
  seismicLevel = 0.04;
  seismicFreq = 0.2;
  state: VolcanoState = "Calme";
  eruptionType: EruptionType = "Aucune";
  eruptionIntensity = 0;
  eruptiveEnergy = 0;
  chamberSupply = 1.0;
  cooldownTimer = 0;

  lavaTotalVolume = 0;
  cooledRockVolume = 0;
  ashEmitted = 0;
  timeElapsed = 0;

  baseTerrain: Float32Array;
  rockDeposit: Float32Array;
  ashDeposit: Float32Array;
  lavaDepth: Float32Array;
  lavaTemp: Float32Array;
  treeHealth: Float32Array;

  constructor(seed = 1) {
    this.seed = seed;
    this.baseTerrain = new Float32Array(this.TERRAIN_N);
    this.rockDeposit = new Float32Array(this.TERRAIN_N);
    this.ashDeposit = new Float32Array(this.TERRAIN_N);
    this.lavaDepth = new Float32Array(this.TERRAIN_N);
    this.lavaTemp = new Float32Array(this.TERRAIN_N);
    this.treeHealth = new Float32Array(this.TERRAIN_N);
    this.reset();
  }

  reset(context: TectonicContext = "standard"): void {
    this.tectonicContext = context;
    this.silica = 50;
    this.temp = 1150;
    this.gas = 1.8;
    this.autoSupply = true;

    this.pressure = 28;
    this.peakPressure = 28;
    this.trappedGas = 0.25;
    this.magmaLevel = 0.25;
    this.plugStrength = 0;
    this.domeHeight = 0;
    this.groundInflation = 0;
    this.seismicLevel = 0.04;
    this.seismicFreq = 0.2;
    this.state = "Calme";
    this.eruptionType = "Aucune";
    this.eruptionIntensity = 0;
    this.eruptiveEnergy = 0;
    this.chamberSupply = 1.0;
    this.cooldownTimer = 0;

    this.lavaTotalVolume = 0;
    this.cooledRockVolume = 0;
    this.ashEmitted = 0;
    this.timeElapsed = 0;

    this.baseTerrain = new Float32Array(this.TERRAIN_N);
    this.rockDeposit = new Float32Array(this.TERRAIN_N);
    this.ashDeposit = new Float32Array(this.TERRAIN_N);
    this.lavaDepth = new Float32Array(this.TERRAIN_N);
    this.lavaTemp = new Float32Array(this.TERRAIN_N);
    this.treeHealth = new Float32Array(this.TERRAIN_N);

    this._initTerrain();
    this.updateDerivedProperties();
  }

  setTectonicContext(context: TectonicContext): void {
    if (this.tectonicContext === context) return;
    this.tectonicContext = context;
    this.rockDeposit.fill(0);
    this.ashDeposit.fill(0);
    this.lavaDepth.fill(0);
    this.lavaTemp.fill(0);
    this._initTerrain();
  }

  private _hash(i: number): number {
    const x = Math.sin(i * 127.1 + this.seed * 311.7) * 43758.5453;
    return x - Math.floor(x);
  }

  private _noise1D(x: number): number {
    const i = Math.floor(x);
    const f = x - i;
    const u = f * f * (3 - 2 * f);
    return this._hash(i) * (1 - u) + this._hash(i + 1) * u;
  }

  private _initTerrain(): void {
    const N = this.TERRAIN_N;
    const center = (N - 1) / 2;
    for (let i = 0; i < N; i++) {
      const nx = (i - center) / center; // -1 .. +1
      const dist = Math.abs(nx);
      const ridgeNoise =
        (this._noise1D(i * 0.22) - 0.5) * 0.025 +
        (this._noise1D(i * 0.65) - 0.5) * 0.01;

      if (this.tectonicContext === "ridge") {
        // Dorsale océanique sous-marine : dôme large + fossé d'effondrement (rift) au centre
        const broadArch = Math.exp(-Math.pow(dist / 0.62, 1.5)) * 0.25;
        const riftValley = dist < 0.08 ? (0.08 - dist) * 0.95 : 0;
        const stepFaults =
          dist > 0.08 && dist < 0.45 ? Math.floor(dist * 12) * -0.004 : 0;
        this.baseTerrain[i] = Math.max(
          0.07,
          0.09 + broadArch - riftValley + stepFaults + ridgeNoise * 0.7
        );
        this.treeHealth[i] = 0.0; // Sous-marin : pas d'arbres
      } else if (this.tectonicContext === "subduction") {
        // Zone de subduction : fosse océanique à gauche (nx < -0.35), arc volcanique au centre, continent à droite
        const oceanicPlain = nx < -0.25 ? 0.07 : 0.17;
        const trenchDip =
          nx < 0 ? Math.exp(-Math.pow((nx + 0.52) / 0.16, 2)) * 0.085 : 0;
        const cone = Math.exp(-Math.pow(dist / 0.34, 1.75)) * 0.44;
        const crater = dist < 0.06 ? (0.06 - dist) * 0.85 : 0;
        const continentalShelf =
          nx > -0.25 ? 0.14 + Math.max(0, nx + 0.25) * 0.06 : 0.06;
        const base =
          nx < -0.3
            ? oceanicPlain - trenchDip + cone * 0.55
            : continentalShelf + cone - crater;
        this.baseTerrain[i] = Math.max(0.03, base + ridgeNoise);

        // Végétation uniquement sur la marge continentale émergée (à droite de la fosse)
        if (nx > -0.2 && dist > 0.28 && dist < 0.94 && this._hash(i * 3) > 0.35) {
          this.treeHealth[i] = 1.0;
        } else {
          this.treeHealth[i] = 0.0;
        }
      } else {
        const cone = Math.exp(-Math.pow(dist / 0.38, 1.65)) * 0.42;
        const crater = dist < 0.065 ? (0.065 - dist) * 0.85 : 0;
        const plain = 0.14 + Math.max(0, dist - 0.55) * 0.09 * Math.sin(nx * 5.2);
        this.baseTerrain[i] = Math.max(0.08, plain + cone - crater + ridgeNoise);

        if (dist > 0.3 && dist < 0.92 && this._hash(i * 3) > 0.35) {
          this.treeHealth[i] = 1.0;
        } else {
          this.treeHealth[i] = 0.0;
        }
      }
    }
  }

  getTotalHeight(i: number): number {
    return this.baseTerrain[i] + this.rockDeposit[i] + this.ashDeposit[i];
  }

  setParameters({ silica, temp, gas, tectonicContext }: MagmaParams): void {
    if (tectonicContext !== undefined) {
      this.setTectonicContext(tectonicContext);
    }
    if (silica !== undefined) this.silica = Math.max(42, Math.min(72, silica));
    if (temp !== undefined) this.temp = Math.max(760, Math.min(1240, temp));
    if (gas !== undefined) this.gas = Math.max(0.5, Math.min(6.0, gas));
    this.updateDerivedProperties();
  }

  updateDerivedProperties(): void {
    const sn = (this.silica - 42) / 30;
    const tn = (1240 - this.temp) / 480;
    const logVisc = 1.4 + 4.15 * sn + 1.55 * tn + 0.55 * sn * tn;
    this.viscosityLog = logVisc;
    this.viscosityPaS = Math.pow(10, logVisc);
    this.viscosityNorm = Math.max(0, Math.min(1, (logVisc - 1.4) / 6.25));

    if (this.viscosityNorm < 0.36) this.viscosityLabel = "Fluide";
    else if (this.viscosityNorm < 0.66) this.viscosityLabel = "Intermédiaire";
    else this.viscosityLabel = "Visqueux";

    if (this.silica < 52) this.silicaLabel = "Faible";
    else if (this.silica < 61) this.silicaLabel = "Moyenne";
    else this.silicaLabel = "Élevée";

    if (this.gas < 2.2) this.gasLabel = "Faible";
    else if (this.gas < 4.1) this.gasLabel = "Moyenne";
    else this.gasLabel = "Importante";

    const gasFactor = (this.gas - 0.5) / 5.5;
    this.degassingEase = Math.max(0.03, Math.pow(1 - this.viscosityNorm, 1.8));
    this.explosivityPotential = Math.max(
      0,
      Math.min(
        1,
        0.58 * this.viscosityNorm + 0.42 * gasFactor * (0.35 + 0.65 * this.viscosityNorm)
      )
    );

    if (this.silica < 52) this.expectedRock = "Basalte";
    else if (this.silica <= 63) this.expectedRock = "Andésite";
    else this.expectedRock = "Andésite riche en SiO₂ / Dacite";
  }

  injectMagmaPulse(): void {
    this.chamberSupply = Math.min(1.6, this.chamberSupply + 0.85);
    this.pressure = Math.min(145, this.pressure + 24);
    this.cooldownTimer = 0;
    if (this.state === "Calme" || this.state === "Refroidissement") {
      this.state = "Accumulation";
    }
  }

  step(dt: number): void {
    if (dt <= 0) return;
    this.timeElapsed += dt;
    this.updateDerivedProperties();

    const supplyRate = this.autoSupply ? 0.22 : this.chamberSupply > 0.05 ? 0.16 : 0;
    if (!this.autoSupply) {
      this.chamberSupply = Math.max(0, this.chamberSupply - dt * 0.045);
    }

    const gasNorm = (this.gas - 0.5) / 5.5;
    const thermalBuoyancy = 0.55 + ((this.temp - 760) / 480) * 0.7;

    const openConduitFactor = 1 - this.plugStrength * 0.92;
    const passiveDegassing =
      this.degassingEase * openConduitFactor * (0.28 + 0.72 * this.magmaLevel);

    const gasExsolution =
      (0.08 + 0.34 * gasNorm) * (supplyRate > 0 ? 1 : 0.25) * thermalBuoyancy;
    this.trappedGas = Math.max(
      0,
      Math.min(
        2.2,
        this.trappedGas + (gasExsolution - passiveDegassing * this.trappedGas * 0.95) * dt
      )
    );

    if (
      this.magmaLevel > 0.56 &&
      this.viscosityNorm > 0.5 &&
      this.eruptionIntensity < 0.2
    ) {
      const plugBuild = (this.viscosityNorm - 0.42) * 0.48 * dt;
      this.plugStrength = Math.min(1.0, this.plugStrength + plugBuild);
    } else if (this.viscosityNorm < 0.4) {
      this.plugStrength = Math.max(0, this.plugStrength - dt * 0.35);
    }

    const baseP = 25;
    const pressureGain =
      (supplyRate * 15 + this.trappedGas * (12 + 22 * this.viscosityNorm)) * dt;
    const overpressureRatio = Math.min(1.5, Math.max(0.2, (this.pressure - 24) / 28));
    const pressureRelief =
      (passiveDegassing * 9.5 * overpressureRatio +
        this.eruptionIntensity * (28 + 38 * this.explosivityPotential)) *
      dt;
    this.pressure = Math.max(baseP, Math.min(165, this.pressure + pressureGain - pressureRelief));
    if (this.pressure > this.peakPressure) this.peakPressure = this.pressure;

    const effusiveThreshold = 46 + this.viscosityNorm * 14;
    const explosiveThreshold = 82 + this.plugStrength * 42;
    const fractureThreshold =
      this.viscosityNorm < 0.45
        ? effusiveThreshold
        : effusiveThreshold * (1 - this.viscosityNorm) +
          explosiveThreshold * this.viscosityNorm;

    const ascentSpeed = (0.18 + 0.48 * (1 - this.viscosityNorm * 0.8)) * thermalBuoyancy;
    const levelDenom = Math.max(18, fractureThreshold * 0.92 - 24);
    let targetLevel = Math.min(
      1.0,
      Math.max(0.22, 0.22 + 0.78 * ((this.pressure - 24) / levelDenom))
    );
    if (this.eruptiveEnergy > 0.1) {
      targetLevel = Math.max(targetLevel, 0.94 + 0.06 * Math.min(1, this.eruptiveEnergy));
    }
    this.magmaLevel += (targetLevel - this.magmaLevel) * Math.min(1, ascentSpeed * dt * 1.4);

    const targetInflation =
      Math.max(0, (this.pressure - 42) / 110) * (0.25 + 0.75 * this.viscosityNorm);
    this.groundInflation += (targetInflation - this.groundInflation) * Math.min(1, dt * 2.5);

    if (
      this.magmaLevel > 0.88 &&
      this.pressure >= fractureThreshold &&
      this.eruptionIntensity < 0.15
    ) {
      const overP = Math.max(
        0.2,
        (this.pressure - fractureThreshold) / 35 + this.explosivityPotential
      );
      this.eruptiveEnergy = Math.min(1.8, 0.55 + overP * 0.65);

      if (this.plugStrength > 0.35 || this.explosivityPotential > 0.58) {
        this._erodeCrater(0.015 + 0.025 * this.explosivityPotential);
        this.plugStrength *= 0.12;
      }
    }

    if (this.eruptiveEnergy > 0.04) {
      this.state = "Éruption";
      this.eruptionIntensity = Math.min(1, this.eruptiveEnergy);

      if (this.explosivityPotential < 0.37) {
        this.eruptionType = "Effusive";
      } else if (this.explosivityPotential < 0.63) {
        this.eruptionType = "Intermédiaire";
      } else {
        this.eruptionType = "Explosive";
      }

      this._emitSurfaceProducts(dt);

      const drain = this.autoSupply ? 0.065 : 0.15;
      if (this.autoSupply && this.eruptionType === "Effusive") {
        this.eruptiveEnergy = Math.max(0.55, this.eruptiveEnergy - dt * 0.02);
      } else {
        this.eruptiveEnergy = Math.max(0, this.eruptiveEnergy - dt * drain);
      }

      if (this.eruptiveEnergy <= 0.05) {
        this.eruptionIntensity = 0;
        this.state = "Refroidissement";
        this.cooldownTimer = 6.0;
      }
    } else {
      this.eruptionIntensity = Math.max(0, this.eruptionIntensity - dt * 0.8);
      if (this.cooldownTimer > 0) {
        this.cooldownTimer -= dt;
        this.state = "Refroidissement";
        if (this.cooldownTimer <= 0) {
          this.eruptionType = "Aucune";
          this.state = this.autoSupply ? "Accumulation" : "Calme";
        }
      } else if (this.pressure > fractureThreshold * 0.72) {
        this.state = "Activité pré-éruptive";
        this.eruptionType = "Aucune";
      } else if (supplyRate > 0 && this.pressure > 32) {
        this.state = "Accumulation";
        this.eruptionType = "Aucune";
      } else {
        this.state = "Calme";
        this.eruptionType = "Aucune";
      }
    }

    let targetSeis = 0.03;
    let targetFreq = 0.25;
    if (this.state === "Accumulation") {
      targetSeis = 0.14 + 0.18 * (this.pressure / 120);
      targetFreq = 1.2;
    } else if (this.state === "Activité pré-éruptive") {
      targetSeis = 0.35 + 0.45 * this.viscosityNorm + 0.2 * this.plugStrength;
      targetFreq = 3.8 + 2.5 * this.plugStrength;
    } else if (this.state === "Éruption") {
      targetSeis = 0.4 + 0.58 * this.explosivityPotential * this.eruptionIntensity;
      targetFreq = 5.5 + 4.0 * this.explosivityPotential;
    } else if (this.state === "Refroidissement") {
      targetSeis = 0.09;
      targetFreq = 0.6;
    }
    this.seismicLevel += (targetSeis - this.seismicLevel) * Math.min(1, dt * 4);
    this.seismicFreq += (targetFreq - this.seismicFreq) * Math.min(1, dt * 4);

    this._stepLavaFlow(dt);
  }

  private _erodeCrater(amount: number): void {
    const c = Math.floor(this.TERRAIN_N / 2);
    for (let i = c - 5; i <= c + 5; i++) {
      const w = 1 - Math.abs(i - c) / 6;
      this.baseTerrain[i] = Math.max(0.25, this.baseTerrain[i] - amount * w);
      this.domeHeight = Math.max(0, this.domeHeight - amount * 0.8);
    }
  }

  private _emitSurfaceProducts(dt: number): void {
    const c = Math.floor(this.TERRAIN_N / 2);
    const fluidity = 1 - this.viscosityNorm;

    if (fluidity > 0.22) {
      const lavaRate = fluidity * this.eruptionIntensity * 0.11 * dt;
      this.lavaDepth[c - 1] += lavaRate * 0.5;
      this.lavaDepth[c] += lavaRate * 0.6;
      this.lavaDepth[c + 1] += lavaRate * 0.5;
      this.lavaTemp[c - 1] = this.temp;
      this.lavaTemp[c] = this.temp;
      this.lavaTemp[c + 1] = this.temp;
      this.lavaTotalVolume += lavaRate * 1.6;
    }

    if (this.viscosityNorm > 0.58) {
      const domeRate = (this.viscosityNorm - 0.55) * this.eruptionIntensity * 0.025 * dt;
      this.domeHeight = Math.min(0.11, this.domeHeight + domeRate);
    }

    if (this.explosivityPotential > 0.35) {
      const ashRate = this.explosivityPotential * this.eruptionIntensity * dt;
      this.ashEmitted += ashRate * 5.2;
      for (let i = 4; i < this.TERRAIN_N - 4; i++) {
        const dist = Math.abs(i - c) / (this.TERRAIN_N * 0.5);
        const windBias = i > c ? 1.35 : 0.75;
        const deposit = Math.exp(-dist * 2.8) * ashRate * 0.0022 * windBias;
        this.ashDeposit[i] = Math.min(0.08, this.ashDeposit[i] + deposit);
        if (dist < 0.42 && this.explosivityPotential > 0.62) {
          this.treeHealth[i] = Math.max(0, this.treeHealth[i] - dt * 0.18);
        }
      }
    }
  }

  private _stepLavaFlow(dt: number): void {
    const N = this.TERRAIN_N;
    const fluidity = Math.max(0.02, Math.pow(1 - this.viscosityNorm, 1.45));
    const flowCoeff = fluidity * 3.8 * dt;
    const nextDepth = new Float32Array(this.lavaDepth);
    const nextTemp = new Float32Array(this.lavaTemp);

    for (let i = 1; i < N - 1; i++) {
      const d = this.lavaDepth[i];
      if (d < 0.0004) continue;

      const coolRate = (18 + 38 * (1 - Math.min(1, d * 40))) * dt;
      const tNow = Math.max(25, this.lavaTemp[i] - coolRate);
      nextTemp[i] = tNow;

      const mobility = Math.max(0, Math.min(1, (tNow - 680) / 320));
      if (mobility <= 0.02) {
        const solid = d * Math.min(1, dt * 1.4);
        nextDepth[i] -= solid;
        this.rockDeposit[i] += solid * 0.85;
        this.cooledRockVolume += solid * 0.85;
        continue;
      }

      const hHere = this.getTotalHeight(i) + d;
      const hLeft = this.getTotalHeight(i - 1) + this.lavaDepth[i - 1];
      const hRight = this.getTotalHeight(i + 1) + this.lavaDepth[i + 1];

      const diffL = hHere - hLeft;
      const diffR = hHere - hRight;
      let outL = diffL > 0.0005 ? Math.min(d * 0.42, diffL * flowCoeff * mobility) : 0;
      let outR = diffR > 0.0005 ? Math.min(d * 0.42, diffR * flowCoeff * mobility) : 0;

      if (outL + outR > d * 0.85) {
        const scale = (d * 0.85) / (outL + outR);
        outL *= scale;
        outR *= scale;
      }

      if (outL > 0) {
        nextDepth[i] -= outL;
        nextDepth[i - 1] += outL;
        nextTemp[i - 1] = Math.max(nextTemp[i - 1], tNow * 0.99);
        this.treeHealth[i - 1] = Math.max(0, this.treeHealth[i - 1] - dt * 1.2);
      }
      if (outR > 0) {
        nextDepth[i] -= outR;
        nextDepth[i + 1] += outR;
        nextTemp[i + 1] = Math.max(nextTemp[i + 1], tNow * 0.99);
        this.treeHealth[i + 1] = Math.max(0, this.treeHealth[i + 1] - dt * 1.2);
      }
    }

    this.lavaDepth = nextDepth;
    this.lavaTemp = nextTemp;
  }
}
