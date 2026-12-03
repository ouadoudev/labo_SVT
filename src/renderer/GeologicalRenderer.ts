import type { AnimationEngine } from "../engine/AnimationEngine";
import type { ScientificEngine } from "../engine/ScientificEngine";

export interface RockThinSectionProfile {
  type: "basalt" | "andesite";
  silica: number;
  gas: number;
  title: string;
}

export interface LoupePointer {
  x: number;
  y: number;
  active: boolean;
}

/**
 * MOTEUR DE RENDU GÉOLOGIQUE (GeologicalRenderer)
 * Rendu 2.5D réaliste : ciel atmosphérique, montagnes lointaines, édifice
 * naturel avec ombrages, végétation, coupe géologique stratifiée, chambre
 * magmatique irrégulière, bulles, bouchon, coulées de lave à croûte sombre,
 * nuées ardentes, panache et loupe microscopique des roches.
 */
export class GeologicalRenderer {
  showLegends = true;
  showValues = true;
  evaluationMode = false;

  render(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    engine: ScientificEngine,
    anim: AnimationEngine,
    compact = false,
    showTectonicTags = false
  ): void {
    if (width <= 0 || height <= 0) return;
    ctx.save();
    ctx.clearRect(0, 0, width, height);

    const shakeX = (Math.random() - 0.5) * anim._shake;
    const shakeY = (Math.random() - 0.5) * anim._shake;
    ctx.translate(width / 2 + shakeX, height / 2 + shakeY);
    ctx.scale(anim.cam.zoom, anim.cam.zoom);
    ctx.translate(
      -width / 2 - anim.cam.x * width,
      -height / 2 - anim.cam.y * height
    );

    const toX = (nx: number) => nx * width;
    const toY = (ny: number) => ny * height;
    const surfYFromH = (h: number) => height * (0.72 - h * 0.9);

    const ashLoad =
      engine.tectonicContext === "ridge"
        ? 0
        : Math.min(
            0.75,
            engine.eruptionIntensity * engine.explosivityPotential * 0.85
          );
    const skyGrad = ctx.createLinearGradient(0, 0, 0, height * 0.72);
    skyGrad.addColorStop(0, this._mixColor("#163252", "#262322", ashLoad));
    skyGrad.addColorStop(0.55, this._mixColor("#3b6d96", "#463e39", ashLoad));
    skyGrad.addColorStop(1, this._mixColor("#7aa5c4", "#6b594e", ashLoad));
    ctx.fillStyle = skyGrad;
    ctx.fillRect(-width, -height, width * 3, height * 3);

    this._drawDistantRelief(ctx, width, height, ashLoad, engine);
    this._drawOceanLayer(ctx, width, height, engine, surfYFromH);
    this._drawParticles(ctx, toX, toY, anim, true);
    this._drawGeologicalStrata(ctx, width, height, engine, surfYFromH);
    this._drawVolcanoSurface(ctx, width, height, engine, surfYFromH);
    this._drawEnvironmentTrees(ctx, width, engine, surfYFromH);
    this._drawSurfaceLava(ctx, width, height, engine, surfYFromH);

    if (engine.domeHeight > 0.002) {
      this._drawLavaDome(ctx, width, height, engine, surfYFromH);
    }

    this._drawSubsurfaceCutaway(ctx, width, height, engine, anim, toX, toY);
    this._drawFountainsAndBombs(ctx, toX, toY, anim);
    this._drawPyroclasticFlows(ctx, width, engine, anim, surfYFromH);
    this._drawParticles(ctx, toX, toY, anim, false);

    if (!compact && this.showLegends && !this.evaluationMode) {
      this._drawLegends(ctx, engine, toX, toY);
    } else if (showTectonicTags) {
      this._drawTectonicCallouts(ctx, engine, toX, toY);
    }
    if (!compact && this.showValues && !this.evaluationMode) {
      this._drawOnCanvasReadouts(ctx, engine, toX, toY);
    }

    ctx.restore();
  }

  private _mixColor(hexA: string, hexB: string, t: number): string {
    const a = parseInt(hexA.slice(1), 16);
    const b = parseInt(hexB.slice(1), 16);
    const r = Math.round(((a >> 16) & 255) * (1 - t) + ((b >> 16) & 255) * t);
    const g = Math.round(((a >> 8) & 255) * (1 - t) + ((b >> 8) & 255) * t);
    const bl = Math.round((a & 255) * (1 - t) + (b & 255) * t);
    return `rgb(${r},${g},${bl})`;
  }

  private _drawDistantRelief(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    ashLoad: number,
    engine: ScientificEngine
  ): void {
    if (engine.tectonicContext === "ridge") return;

    ctx.fillStyle = this._mixColor("#335370", "#3a3533", ashLoad);
    ctx.beginPath();
    const startX = engine.tectonicContext === "subduction" ? width * 0.36 : 0;
    ctx.moveTo(startX, height * 0.65);
    for (let x = startX; x <= width; x += 28) {
      const reliefLift = engine.tectonicContext === "subduction" ? 18 : 0;
      const y =
        height * 0.5 -
        reliefLift -
        Math.sin(x * 0.008) * 32 -
        Math.cos(x * 0.021) * 16;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(width, height * 0.72);
    ctx.lineTo(startX, height * 0.72);
    ctx.closePath();
    ctx.fill();
  }

  private _drawOceanLayer(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    engine: ScientificEngine,
    surfYFromH: (h: number) => number
  ): void {
    if (engine.tectonicContext === "standard") return;
    const t = engine.timeElapsed;

    if (engine.tectonicContext === "ridge") {
      const seaBaseY = height * 0.18;
      const oceanGrad = ctx.createLinearGradient(0, seaBaseY, 0, height * 0.62);
      oceanGrad.addColorStop(0, "#106599");
      oceanGrad.addColorStop(0.45, "#0b3e66");
      oceanGrad.addColorStop(1, "#061f38");

      ctx.fillStyle = oceanGrad;
      ctx.beginPath();
      ctx.moveTo(-width * 0.2, height * 0.72);
      for (let x = -width * 0.2; x <= width * 1.2; x += 24) {
        const wy = seaBaseY + Math.sin(x * 0.025 + t * 1.6) * 2.5;
        ctx.lineTo(x, wy);
      }
      ctx.lineTo(width * 1.2, height * 0.72);
      ctx.closePath();
      ctx.fill();

      // Surface wave highlight
      ctx.strokeStyle = "rgba(125, 211, 252, 0.6)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let x = 0; x <= width; x += 20) {
        const wy = seaBaseY + Math.sin(x * 0.025 + t * 1.6) * 2.5;
        if (x === 0) ctx.moveTo(x, wy);
        else ctx.lineTo(x, wy);
      }
      ctx.stroke();

      // Subtle underwater hydrothermal light shafts above rift
      if (engine.eruptionIntensity > 0.05 || engine.pressure > 36) {
        const glowAlpha = Math.min(0.32, 0.1 + engine.eruptionIntensity * 0.25);
        ctx.fillStyle = `rgba(251, 146, 60, ${glowAlpha})`;
        ctx.beginPath();
        ctx.arc(width * 0.5, height * 0.45, width * 0.11, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }

    // Subduction left oceanic basin & trench
    const seaLevelY = height * 0.5;
    const N = engine.TERRAIN_N;
    let shoreX = width * 0.36;
    for (let i = 0; i < Math.floor(N * 0.55); i++) {
      const sy = surfYFromH(engine.baseTerrain[i]);
      if (sy <= seaLevelY) {
        shoreX = (i / (N - 1)) * width;
        break;
      }
    }

    const trenchGrad = ctx.createLinearGradient(0, seaLevelY, 0, height * 0.7);
    trenchGrad.addColorStop(0, "#126da3");
    trenchGrad.addColorStop(0.55, "#0a3c61");
    trenchGrad.addColorStop(1, "#06213a");
    ctx.fillStyle = trenchGrad;
    ctx.beginPath();
    ctx.moveTo(0, height * 0.72);
    for (let x = 0; x <= shoreX + 8; x += 16) {
      const wy = seaLevelY + Math.sin(x * 0.03 + t * 1.5) * 2;
      ctx.lineTo(x, wy);
    }
    ctx.lineTo(shoreX + 8, height * 0.72);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = "rgba(125, 211, 252, 0.55)";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (let x = 0; x <= shoreX; x += 14) {
      const wy = seaLevelY + Math.sin(x * 0.03 + t * 1.5) * 2;
      if (x === 0) ctx.moveTo(x, wy);
      else ctx.lineTo(x, wy);
    }
    ctx.stroke();
  }

  private _drawPlateArrow(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    angleRad: number,
    length: number,
    color: string
  ): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angleRad);
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 2.6;
    ctx.lineCap = "round";

    const half = length * 0.5;
    ctx.beginPath();
    ctx.moveTo(-half, 0);
    ctx.lineTo(half - 7, 0);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(half, 0);
    ctx.lineTo(half - 10, -5.5);
    ctx.lineTo(half - 10, 5.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  private _drawGeologicalStrata(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    engine: ScientificEngine,
    surfYFromH: (h: number) => number
  ): void {
    const N = engine.TERRAIN_N;
    const infl = engine.groundInflation * 18;
    const t = engine.timeElapsed;

    const rockGrad = ctx.createLinearGradient(0, height * 0.45, 0, height);
    if (engine.tectonicContext === "ridge") {
      rockGrad.addColorStop(0, "#2b3642");
      rockGrad.addColorStop(0.45, "#1f2730");
      rockGrad.addColorStop(1, "#451a14");
    } else {
      rockGrad.addColorStop(0, "#3b3532");
      rockGrad.addColorStop(0.45, "#26211f");
      rockGrad.addColorStop(1, "#171211");
    }
    ctx.fillStyle = rockGrad;

    ctx.beginPath();
    for (let i = 0; i < N; i++) {
      const x = (i / (N - 1)) * width;
      const distCenter = Math.abs(i / (N - 1) - 0.5);
      const uplift = Math.exp(-distCenter * distCenter * 18) * infl;
      const y = surfYFromH(engine.getTotalHeight(i)) - uplift;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.lineTo(width, height);
    ctx.lineTo(0, height);
    ctx.closePath();
    ctx.fill();

    if (engine.tectonicContext === "ridge") {
      // Asthenosphere upwelling dome beneath central rift
      ctx.fillStyle = "#5c2018";
      ctx.beginPath();
      ctx.moveTo(0, height * 0.74);
      for (let i = 0; i < N; i++) {
        const nx = i / (N - 1);
        const d = Math.abs(nx - 0.5);
        const upwelling = Math.exp(-d * d * 12) * 0.14;
        const y = height * (0.74 - upwelling);
        ctx.lineTo(nx * width, y);
      }
      ctx.lineTo(width, height);
      ctx.lineTo(0, height);
      ctx.closePath();
      ctx.fill();

      // Hot mantle core plume
      ctx.fillStyle = "#7c2d12";
      ctx.beginPath();
      ctx.moveTo(width * 0.25, height);
      ctx.quadraticCurveTo(width * 0.5, height * 0.62, width * 0.75, height);
      ctx.closePath();
      ctx.fill();

      // Normal step faults bordering the central rift
      ctx.strokeStyle = "rgba(148, 163, 184, 0.35)";
      ctx.lineWidth = 1.4;
      for (const fx of [0.39, 0.44, 0.56, 0.61]) {
        const dir = fx < 0.5 ? 0.025 : -0.025;
        ctx.beginPath();
        ctx.moveTo(width * fx, height * 0.49);
        ctx.lineTo(width * (fx + dir), height * 0.71);
        ctx.stroke();
      }

      // Animated divergence plate arrows
      const drift = ((t * 14) % 14) - 7;
      this._drawPlateArrow(
        ctx,
        width * 0.2 - drift * 0.5,
        height * 0.64,
        Math.PI,
        42,
        "#38bdf8"
      );
      this._drawPlateArrow(
        ctx,
        width * 0.8 + drift * 0.5,
        height * 0.64,
        0,
        42,
        "#38bdf8"
      );
      return;
    }

    if (engine.tectonicContext === "subduction") {
      // Continental crust layers on right overriding block
      const contStrata = [
        { yBase: 0.59, color: "#4d4239" },
        { yBase: 0.68, color: "#3d332d" },
        { yBase: 0.78, color: "#2b221e" },
      ];
      for (const st of contStrata) {
        ctx.fillStyle = st.color;
        ctx.beginPath();
        for (let i = Math.floor(N * 0.24); i < N; i++) {
          const nx = i / (N - 1);
          const x = nx * width;
          const sy = Math.max(
            surfYFromH(engine.baseTerrain[i]) + 8,
            (st.yBase - Math.exp(-Math.pow(nx - 0.5, 2) * 20) * 0.025) * height
          );
          if (i === Math.floor(N * 0.24)) ctx.moveTo(x, sy);
          else ctx.lineTo(x, sy);
        }
        ctx.lineTo(width, height);
        ctx.lineTo(width * 0.24, height);
        ctx.closePath();
        ctx.fill();
      }

      // Subducting oceanic lithosphere slab plunging from left into mantle
      ctx.fillStyle = "#1e293b";
      ctx.beginPath();
      ctx.moveTo(0, height * 0.62);
      ctx.quadraticCurveTo(width * 0.24, height * 0.65, width * 0.62, height * 1.04);
      ctx.lineTo(width * 0.48, height * 1.06);
      ctx.quadraticCurveTo(width * 0.2, height * 0.75, 0, height * 0.74);
      ctx.closePath();
      ctx.fill();

      // Darker oceanic basaltic crust top rim on the plunging slab
      ctx.strokeStyle = "#475569";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, height * 0.62);
      ctx.quadraticCurveTo(width * 0.24, height * 0.65, width * 0.6, height * 1.02);
      ctx.stroke();

      // Partial melting aureole above subducting slab beneath volcano
      ctx.fillStyle = "rgba(234, 88, 12, 0.25)";
      ctx.beginPath();
      ctx.ellipse(width * 0.48, height * 0.84, width * 0.13, height * 0.07, 0, 0, Math.PI * 2);
      ctx.fill();

      // H2O dehydration markers rising from slab toward magma chamber
      const h2oCycle = (t * 0.45) % 1;
      for (let k = 0; k < 3; k++) {
        const bx = width * (0.37 + k * 0.045);
        const by = height * (0.83 - k * 0.015 - h2oCycle * 0.06);
        ctx.fillStyle = "rgba(56, 189, 248, 0.85)";
        ctx.beginPath();
        ctx.arc(bx, by, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(bx, by - 4);
        ctx.lineTo(bx, by - 12);
        ctx.strokeStyle = "rgba(56, 189, 248, 0.75)";
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
      ctx.font = '700 10px "IBM Plex Mono", monospace';
      ctx.fillStyle = "#7dd3fc";
      ctx.fillText("H₂O", width * 0.34, height * 0.74);

      // Animated convergence arrows
      const push = ((t * 12) % 12) - 6;
      this._drawPlateArrow(
        ctx,
        width * 0.13 + push * 0.4,
        height * 0.67,
        0.08,
        36,
        "#38bdf8"
      );
      this._drawPlateArrow(
        ctx,
        width * 0.31 + push * 0.35,
        height * 0.75,
        0.58,
        34,
        "#38bdf8"
      );
      this._drawPlateArrow(
        ctx,
        width * 0.82 - push * 0.4,
        height * 0.68,
        Math.PI,
        38,
        "#fb923c"
      );
      return;
    }

    const strata = [
      { yBase: 0.6, amp: 0.025, color: "#4d433b" },
      { yBase: 0.67, amp: 0.032, color: "#3d332d" },
      { yBase: 0.75, amp: 0.022, color: "#312925" },
      { yBase: 0.84, amp: 0.018, color: "#241d1b" },
    ];

    for (let s = 0; s < strata.length; s++) {
      const st = strata[s];
      ctx.fillStyle = st.color;
      ctx.beginPath();
      for (let i = 0; i < N; i++) {
        const nx = i / (N - 1);
        const x = nx * width;
        const d = Math.abs(nx - 0.5);
        const domeWarp =
          Math.exp(-d * d * 24) * (st.amp + engine.groundInflation * 0.035);
        const wave = Math.sin(nx * 14 + s * 1.7) * 0.008;
        const sy = Math.max(
          surfYFromH(engine.baseTerrain[i]) + 8,
          (st.yBase - domeWarp + wave) * height
        );
        if (i === 0) ctx.moveTo(x, sy);
        else ctx.lineTo(x, sy);
      }
      ctx.lineTo(width, height);
      ctx.lineTo(0, height);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = "rgba(255,255,255,0.06)";
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  private _drawVolcanoSurface(
    ctx: CanvasRenderingContext2D,
    width: number,
    _height: number,
    engine: ScientificEngine,
    surfYFromH: (h: number) => number
  ): void {
    const N = engine.TERRAIN_N;
    const infl = engine.groundInflation * 18;

    ctx.beginPath();
    for (let i = 0; i < N; i++) {
      const nx = i / (N - 1);
      const x = nx * width;
      const d = Math.abs(nx - 0.5);
      const uplift = Math.exp(-d * d * 18) * infl;
      const y = surfYFromH(engine.baseTerrain[i]) - uplift;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    for (let i = N - 1; i >= 0; i--) {
      const nx = i / (N - 1);
      const x = nx * width;
      const d = Math.abs(nx - 0.5);
      const uplift = Math.exp(-d * d * 18) * infl;
      const y = surfYFromH(engine.baseTerrain[i]) - uplift + 22;
      ctx.lineTo(x, y);
    }
    ctx.closePath();

    const surfGrad = ctx.createLinearGradient(0, 0, width, 0);
    if (engine.tectonicContext === "ridge") {
      surfGrad.addColorStop(0, "#374351");
      surfGrad.addColorStop(0.5, "#465463");
      surfGrad.addColorStop(1, "#2a333f");
    } else {
      surfGrad.addColorStop(0, "#5e5347");
      surfGrad.addColorStop(0.45, "#6c5f52");
      surfGrad.addColorStop(0.55, "#423a34");
      surfGrad.addColorStop(1, "#39332d");
    }
    ctx.fillStyle = surfGrad;
    ctx.fill();

    // Smooth cooled volcanic rock deposit polygon
    ctx.fillStyle = engine.silica < 53 ? "#1f2024" : "#5b5c61";
    ctx.beginPath();
    for (let i = 0; i < N; i++) {
      const x = (i / (N - 1)) * width;
      const d = Math.abs(i / (N - 1) - 0.5);
      const uplift = Math.exp(-d * d * 18) * infl;
      const yTop = surfYFromH(engine.baseTerrain[i] + engine.rockDeposit[i]) - uplift;
      if (i === 0) ctx.moveTo(x, yTop);
      else ctx.lineTo(x, yTop);
    }
    for (let i = N - 1; i >= 0; i--) {
      const x = (i / (N - 1)) * width;
      const d = Math.abs(i / (N - 1) - 0.5);
      const uplift = Math.exp(-d * d * 18) * infl;
      const yBot = surfYFromH(engine.baseTerrain[i]) - uplift;
      ctx.lineTo(x, yBot);
    }
    ctx.closePath();
    ctx.fill();

    // Smooth ash blanket polygon
    ctx.fillStyle = "rgba(130, 126, 122, 0.85)";
    ctx.beginPath();
    for (let i = 0; i < N; i++) {
      const x = (i / (N - 1)) * width;
      const d = Math.abs(i / (N - 1) - 0.5);
      const uplift = Math.exp(-d * d * 18) * infl;
      const yTop = surfYFromH(engine.getTotalHeight(i)) - uplift;
      if (i === 0) ctx.moveTo(x, yTop);
      else ctx.lineTo(x, yTop);
    }
    for (let i = N - 1; i >= 0; i--) {
      const x = (i / (N - 1)) * width;
      const d = Math.abs(i / (N - 1) - 0.5);
      const uplift = Math.exp(-d * d * 18) * infl;
      const yBot = surfYFromH(engine.baseTerrain[i] + engine.rockDeposit[i]) - uplift;
      ctx.lineTo(x, yBot);
    }
    ctx.closePath();
    ctx.fill();
  }

  private _drawEnvironmentTrees(
    ctx: CanvasRenderingContext2D,
    width: number,
    engine: ScientificEngine,
    surfYFromH: (h: number) => number
  ): void {
    const N = engine.TERRAIN_N;
    for (let i = 4; i < N - 4; i += 2) {
      const health = engine.treeHealth[i];
      if (health <= 0.05) continue;
      const x = (i / (N - 1)) * width;
      const y = surfYFromH(engine.getTotalHeight(i));
      const h = 10 + (i % 5) * 2.2;

      ctx.fillStyle = "#3e2723";
      ctx.fillRect(x - 1, y - 4, 2, 5);

      ctx.fillStyle = this._mixColor("#33221a", "#265c36", health);
      ctx.beginPath();
      ctx.moveTo(x, y - h - 3);
      ctx.lineTo(x - 5.5, y - 3);
      ctx.lineTo(x + 5.5, y - 3);
      ctx.closePath();
      ctx.fill();
    }
  }

  private _drawSurfaceLava(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    engine: ScientificEngine,
    surfYFromH: (h: number) => number
  ): void {
    const N = engine.TERRAIN_N;
    const dx = width / (N - 1);

    for (let i = 1; i < N - 1; i++) {
      const d = engine.lavaDepth[i];
      if (d < 0.0006) continue;

      const x0 = (i - 0.55) * dx;
      const x1 = (i + 0.55) * dx;
      const h0 = (engine.getTotalHeight(i - 1) + engine.getTotalHeight(i)) * 0.5;
      const h1 = (engine.getTotalHeight(i) + engine.getTotalHeight(i + 1)) * 0.5;
      const d0 = (engine.lavaDepth[i - 1] + d) * 0.5;
      const d1 = (d + engine.lavaDepth[i + 1]) * 0.5;

      const yBot0 = surfYFromH(h0) + 2;
      const yBot1 = surfYFromH(h1) + 2;
      const thick0 = Math.max(2.5, d0 * height * 0.95);
      const thick1 = Math.max(2.5, d1 * height * 0.95);
      const yTop0 = yBot0 - thick0;
      const yTop1 = yBot1 - thick1;

      const heat = Math.max(0, Math.min(1, (engine.lavaTemp[i] - 660) / 520));

      // Incandescent lava body following slope
      ctx.fillStyle = heat > 0.65 ? "#fb923c" : "#b91c1c";
      ctx.beginPath();
      ctx.moveTo(x0, yTop0);
      ctx.lineTo(x1, yTop1);
      ctx.lineTo(x1, yBot1);
      ctx.lineTo(x0, yBot0);
      ctx.closePath();
      ctx.fill();

      // Hot inner core band
      if (heat > 0.5) {
        ctx.fillStyle = heat > 0.72 ? "#fde047" : "#f97316";
        ctx.beginPath();
        ctx.moveTo(x0, yTop0 + thick0 * 0.28);
        ctx.lineTo(x1, yTop1 + thick1 * 0.28);
        ctx.lineTo(x1, yTop1 + thick1 * 0.72);
        ctx.lineTo(x0, yTop0 + thick0 * 0.72);
        ctx.closePath();
        ctx.fill();
      }

      // Dark cooling surface crust
      const crust0 = Math.max(1.5, thick0 * 0.24);
      const crust1 = Math.max(1.5, thick1 * 0.24);
      ctx.fillStyle = heat > 0.65 ? "rgba(124, 45, 18, 0.85)" : "rgba(28, 25, 23, 0.92)";
      ctx.beginPath();
      ctx.moveTo(x0, yTop0);
      ctx.lineTo(x1, yTop1);
      ctx.lineTo(x1, yTop1 + crust1);
      ctx.lineTo(x0, yTop0 + crust0);
      ctx.closePath();
      ctx.fill();

      if (heat > 0.72) {
        ctx.fillStyle = `rgba(255, 160, 40, ${0.14 * heat})`;
        ctx.beginPath();
        ctx.arc((x0 + x1) * 0.5, (yTop0 + yTop1) * 0.5, thick0 * 1.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Submarine pillow-lava lobes along oceanic ridge flanks
      if (engine.tectonicContext === "ridge" && i % 2 === 0) {
        const px = (x0 + x1) * 0.5;
        const py = (yBot0 + yBot1) * 0.5 - thick0 * 0.35;
        const pr = Math.max(4.5, dx * 0.85);
        ctx.fillStyle = "#1c1917";
        ctx.beginPath();
        ctx.arc(px, py, pr, Math.PI, 0);
        ctx.fill();
        if (heat > 0.35) {
          ctx.strokeStyle = heat > 0.65 ? "#fb923c" : "#ef4444";
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(px, py, pr * 0.68, Math.PI * 1.15, -0.15);
          ctx.stroke();
        }
      }
    }
  }

  private _drawLavaDome(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    engine: ScientificEngine,
    surfYFromH: (h: number) => number
  ): void {
    const c = Math.floor(engine.TERRAIN_N / 2);
    const cx = width * 0.5;
    const baseY = surfYFromH(engine.getTotalHeight(c)) + 5;
    const domeW = width * (0.042 + engine.domeHeight * 0.25);
    const domeH = height * engine.domeHeight * 0.85;

    const grad = ctx.createRadialGradient(
      cx,
      baseY - domeH * 0.4,
      2,
      cx,
      baseY - domeH * 0.4,
      domeW
    );
    grad.addColorStop(0, "#fb923c");
    grad.addColorStop(0.5, "#7c2d12");
    grad.addColorStop(1, "#3f3a36");

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(cx - domeW, baseY);
    ctx.quadraticCurveTo(
      cx - domeW * 0.6,
      baseY - domeH * 1.15,
      cx,
      baseY - domeH
    );
    ctx.quadraticCurveTo(
      cx + domeW * 0.6,
      baseY - domeH * 1.15,
      cx + domeW,
      baseY
    );
    ctx.closePath();
    ctx.fill();
  }

  private _drawSubsurfaceCutaway(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    engine: ScientificEngine,
    anim: AnimationEngine,
    toX: (nx: number) => number,
    toY: (ny: number) => number
  ): void {
    const cx = toX(0.5);
    const chamberY = toY(0.84);
    const cw = width * (0.14 + (engine.pressure - 25) * 0.00035);
    const ch = height * (0.085 + (engine.pressure - 25) * 0.00025);

    const centerIdx = Math.floor(engine.TERRAIN_N / 2);
    const infl = engine.groundInflation * 18;
    const craterY = height * (0.72 - engine.baseTerrain[centerIdx] * 0.9) - infl + 2;

    // Draw secondary dykes BEFORE building the chamber+chimney clip path
    this._drawSecondaryFissures(ctx, cx, toY, width, engine);

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx - cw, chamberY);
    ctx.bezierCurveTo(
      cx - cw * 1.08,
      chamberY - ch * 0.85,
      cx - cw * 0.35,
      chamberY - ch * 1.08,
      cx - width * 0.022,
      toY(0.76)
    );
    const conduitHalf = width * (0.018 + engine.eruptionIntensity * 0.005);
    ctx.lineTo(cx - conduitHalf, craterY);
    ctx.lineTo(cx + conduitHalf, craterY);
    ctx.lineTo(cx + width * 0.024, toY(0.76));
    ctx.bezierCurveTo(
      cx + cw * 0.42,
      chamberY - ch * 1.12,
      cx + cw * 1.05,
      chamberY - ch * 0.78,
      cx + cw,
      chamberY
    );
    ctx.bezierCurveTo(
      cx + cw * 0.85,
      chamberY + ch * 0.95,
      cx - cw * 0.85,
      chamberY + ch * 0.95,
      cx - cw,
      chamberY
    );
    ctx.closePath();

    ctx.lineWidth = 6;
    ctx.strokeStyle = "#1c1311";
    ctx.stroke();

    ctx.clip();

    ctx.fillStyle = "#191110";
    ctx.fillRect(0, 0, width, height);

    const magmaTopY = toY(0.85) - engine.magmaLevel * (toY(0.85) - craterY);
    const tempFactor = (engine.temp - 760) / 480;

    const magmaGrad = ctx.createRadialGradient(
      cx,
      chamberY,
      cw * 0.1,
      cx,
      chamberY,
      cw * 1.3
    );
    const coreColor = tempFactor > 0.55 ? "#fef08a" : "#fb923c";
    const midColor = tempFactor > 0.55 ? "#f97316" : "#dc2626";
    const edgeColor = tempFactor > 0.55 ? "#b91c1c" : "#7f1d1d";
    magmaGrad.addColorStop(0, coreColor);
    magmaGrad.addColorStop(0.55, midColor);
    magmaGrad.addColorStop(1, edgeColor);

    ctx.fillStyle = magmaGrad;
    ctx.fillRect(cx - cw * 1.3, magmaTopY, cw * 2.6, height - magmaTopY);

    const t = engine.timeElapsed;
    ctx.strokeStyle = "rgba(254, 240, 138, 0.28)";
    ctx.lineWidth = 2.2;
    for (let k = -1; k <= 1; k += 2) {
      ctx.beginPath();
      for (let a = 0; a <= Math.PI * 1.6; a += 0.25) {
        const px =
          cx +
          k *
            (cw * 0.38 +
              Math.cos(a + t * (1.4 - engine.viscosityNorm)) * cw * 0.25);
        const py =
          chamberY +
          Math.sin(a + t * (1.4 - engine.viscosityNorm)) * ch * 0.42;
        if (a === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }

    for (const b of anim.bubbles) {
      const bx = toX(b.x);
      const by = toY(b.y);
      if (by < magmaTopY) continue;
      ctx.fillStyle = "rgba(255, 248, 220, 0.62)";
      ctx.beginPath();
      ctx.arc(bx, by, b.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.85)";
      ctx.lineWidth = 0.8;
      ctx.stroke();
    }

    if (engine.plugStrength > 0.08) {
      const plugTop = craterY + height * 0.05;
      const plugH = height * (0.045 * engine.plugStrength + 0.015);
      ctx.fillStyle = "#443d3b";
      ctx.fillRect(cx - conduitHalf * 1.4, plugTop, conduitHalf * 2.8, plugH);

      if (engine.pressure > 75) {
        ctx.strokeStyle = `rgba(251, 146, 60, ${Math.min(
          1,
          (engine.pressure - 70) / 45
        )})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(cx - conduitHalf * 0.6, plugTop + plugH);
        ctx.lineTo(cx, plugTop + plugH * 0.45);
        ctx.lineTo(cx + conduitHalf * 0.5, plugTop + 2);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  private _drawSecondaryFissures(
    ctx: CanvasRenderingContext2D,
    cx: number,
    toY: (ny: number) => number,
    width: number,
    engine: ScientificEngine
  ): void {
    const glow = Math.min(1, Math.max(0.15, (engine.pressure - 30) / 90));
    ctx.save();
    ctx.strokeStyle = `rgba(234, 88, 12, ${glow * 0.85})`;
    ctx.lineWidth = 2.8;
    ctx.lineCap = "round";

    ctx.beginPath();
    ctx.moveTo(cx - width * 0.018, toY(0.66));
    ctx.quadraticCurveTo(
      cx - width * 0.075,
      toY(0.6),
      cx - width * 0.12,
      toY(0.49)
    );
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(cx + width * 0.018, toY(0.58));
    ctx.quadraticCurveTo(
      cx + width * 0.06,
      toY(0.55),
      cx + width * 0.09,
      toY(0.5)
    );
    ctx.stroke();
    ctx.restore();
  }

  private _drawFountainsAndBombs(
    ctx: CanvasRenderingContext2D,
    toX: (nx: number) => number,
    toY: (ny: number) => number,
    anim: AnimationEngine
  ): void {
    for (const f of anim.fountainDrops) {
      ctx.fillStyle = `rgba(255, 195, 50, ${Math.max(0, f.life)})`;
      ctx.beginPath();
      ctx.arc(toX(f.x), toY(f.y), f.size, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const b of anim.bombs) {
      if (b.trail.length > 1) {
        ctx.strokeStyle = "rgba(251, 146, 60, 0.55)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(toX(b.trail[0].x), toY(b.trail[0].y));
        for (let k = 1; k < b.trail.length; k++) {
          ctx.lineTo(toX(b.trail[k].x), toY(b.trail[k].y));
        }
        ctx.stroke();
      }

      ctx.save();
      ctx.translate(toX(b.x), toY(b.y));
      ctx.rotate(b.rot);
      ctx.fillStyle = "#ea580c";
      ctx.beginPath();
      ctx.ellipse(0, 0, b.size, b.size * 0.65, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fde047";
      ctx.beginPath();
      ctx.arc(0, 0, b.size * 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private _drawPyroclasticFlows(
    ctx: CanvasRenderingContext2D,
    width: number,
    engine: ScientificEngine,
    anim: AnimationEngine,
    surfYFromH: (h: number) => number
  ): void {
    for (const pc of anim.pyroclastics) {
      const idx = Math.max(
        0,
        Math.min(engine.TERRAIN_N - 1, Math.floor(pc.nx * (engine.TERRAIN_N - 1)))
      );
      const px = pc.nx * width;
      const py = surfYFromH(engine.getTotalHeight(idx)) - pc.radius * 0.35;

      ctx.fillStyle = `rgba(82, 74, 70, ${0.58 * pc.life})`;
      ctx.beginPath();
      ctx.arc(px, py, pc.radius, 0, Math.PI * 2);
      ctx.fill();

      if (pc.heat > 0.1) {
        ctx.fillStyle = `rgba(249, 115, 22, ${0.42 * pc.heat * pc.life})`;
        ctx.beginPath();
        ctx.arc(px, py, pc.radius * 0.48, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  private _drawParticles(
    ctx: CanvasRenderingContext2D,
    toX: (nx: number) => number,
    toY: (ny: number) => number,
    anim: AnimationEngine,
    backgroundOnly: boolean
  ): void {
    for (const p of anim.particles) {
      if (backgroundOnly && p.age > 0.35) continue;
      if (!backgroundOnly && p.age <= 0.35) continue;

      const t = p.age / p.maxAge;
      const alpha = p.opacity * (1 - t);
      const x = toX(p.x);
      const y = toY(p.y);

      if (p.isAsh) {
        const glow = Math.max(0, p.hot * (1 - t * 3.5));
        ctx.fillStyle = `rgba(86, 81, 77, ${alpha * 0.55})`;
        ctx.beginPath();
        ctx.arc(x, y, p.size, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle =
          glow > 0.05
            ? `rgba(249, 115, 22, ${alpha * 0.72})`
            : `rgba(68, 64, 60, ${alpha * 0.78})`;
        ctx.beginPath();
        ctx.arc(x, y, p.size * 0.56, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = `rgba(215, 225, 236, ${alpha * 0.45})`;
        ctx.beginPath();
        ctx.arc(x, y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  private _drawLegends(
    ctx: CanvasRenderingContext2D,
    engine: ScientificEngine,
    toX: (nx: number) => number,
    toY: (ny: number) => number
  ): void {
    let labels: Array<{ text: string; x: number; y: number; tx: number; ty: number }>;

    if (engine.tectonicContext === "ridge") {
      labels = [
        { text: "Océan", x: 0.16, y: 0.27, tx: 0.22, ty: 0.14 },
        { text: "Rift (dorsale océanique)", x: 0.5, y: 0.48, tx: 0.62, ty: 0.34 },
        { text: "Plaque divergente ↔", x: 0.2, y: 0.64, tx: 0.28, ty: 0.56 },
        { text: "Remontée du manteau", x: 0.5, y: 0.92, tx: 0.72, ty: 0.91 },
        { text: "Chambre magmatique", x: 0.5, y: 0.83, tx: 0.28, ty: 0.83 },
      ];
    } else if (engine.tectonicContext === "subduction") {
      labels = [
        { text: "Fosse océanique", x: 0.24, y: 0.66, tx: 0.2, ty: 0.42 },
        { text: "Plaque océanique plongeante", x: 0.31, y: 0.75, tx: 0.26, ty: 0.82 },
        { text: "Déshydratation (H₂O)", x: 0.41, y: 0.76, tx: 0.33, ty: 0.58 },
        { text: "Croûte continentale", x: 0.78, y: 0.62, tx: 0.74, ty: 0.49 },
        { text: "Cratère (arc volcanique)", x: 0.5, y: 0.23, tx: 0.63, ty: 0.18 },
        { text: "Chambre magmatique", x: 0.5, y: 0.84, tx: 0.72, ty: 0.85 },
      ];
    } else {
      labels = [
        { text: "Cratère", x: 0.5, y: 0.26, tx: 0.62, ty: 0.2 },
        { text: "Cheminée principale", x: 0.5, y: 0.56, tx: 0.65, ty: 0.54 },
        { text: "Chambre magmatique", x: 0.5, y: 0.85, tx: 0.7, ty: 0.86 },
        { text: "Fissure secondaire", x: 0.4, y: 0.56, tx: 0.24, ty: 0.51 },
        { text: "Couches géologiques", x: 0.24, y: 0.74, tx: 0.18, ty: 0.82 },
      ];
    }

    if (engine.plugStrength > 0.2) {
      labels.push({
        text: "Bouchon magmatique",
        x: 0.5,
        y: engine.tectonicContext === "subduction" ? 0.31 : 0.34,
        tx: 0.31,
        ty: 0.3,
      });
    }

    ctx.save();
    ctx.font = '600 12px "Plus Jakarta Sans", sans-serif';
    for (const lb of labels) {
      const x1 = toX(lb.x);
      const y1 = toY(lb.y);
      const x2 = toX(lb.tx);
      const y2 = toY(lb.ty);

      ctx.strokeStyle = "rgba(226, 232, 240, 0.72)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      ctx.fillStyle = "#38bdf8";
      ctx.beginPath();
      ctx.arc(x1, y1, 3.2, 0, Math.PI * 2);
      ctx.fill();

      const w = ctx.measureText(lb.text).width + 14;
      const bx = x2 < x1 ? x2 - w : x2;
      ctx.fillStyle = "rgba(11, 17, 24, 0.85)";
      ctx.fillRect(bx, y2 - 11, w, 22);
      ctx.strokeStyle = "rgba(56, 189, 248, 0.45)";
      ctx.strokeRect(bx, y2 - 11, w, 22);
      ctx.fillStyle = "#f1f5f9";
      ctx.fillText(lb.text, bx + 7, y2 + 4);
    }
    ctx.restore();
  }

  private _drawTectonicCallouts(
    ctx: CanvasRenderingContext2D,
    engine: ScientificEngine,
    toX: (nx: number) => number,
    toY: (ny: number) => number
  ): void {
    const tags =
      engine.tectonicContext === "ridge"
        ? [
            { text: "Océan", x: 0.14, y: 0.28, color: "#7dd3fc" },
            { text: "Rift · Pillow lavas", x: 0.5, y: 0.33, color: "#fdba74" },
            { text: "Divergence ←", x: 0.2, y: 0.58, color: "#38bdf8" },
            { text: "Divergence →", x: 0.8, y: 0.58, color: "#38bdf8" },
            { text: "Remontée du manteau", x: 0.5, y: 0.94, color: "#fca5a5" },
          ]
        : [
            { text: "Fosse océanique", x: 0.22, y: 0.45, color: "#7dd3fc" },
            { text: "Plaque plongeante →", x: 0.22, y: 0.84, color: "#38bdf8" },
            { text: "Croûte continentale ←", x: 0.78, y: 0.59, color: "#fdba74" },
            { text: "Arc volcanique", x: 0.5, y: 0.16, color: "#fca5a5" },
          ];

    ctx.save();
    ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = "center";
    for (const tag of tags) {
      const tx = toX(tag.x);
      const ty = toY(tag.y);
      const w = ctx.measureText(tag.text).width + 12;
      ctx.fillStyle = "rgba(11, 17, 24, 0.82)";
      ctx.fillRect(tx - w / 2, ty - 10, w, 19);
      ctx.strokeStyle = "rgba(38, 56, 77, 0.95)";
      ctx.lineWidth = 1;
      ctx.strokeRect(tx - w / 2, ty - 10, w, 19);
      ctx.fillStyle = tag.color;
      ctx.fillText(tag.text, tx, ty + 3);
    }
    ctx.restore();
  }

  private _drawOnCanvasReadouts(
    ctx: CanvasRenderingContext2D,
    engine: ScientificEngine,
    toX: (nx: number) => number,
    toY: (ny: number) => number
  ): void {
    ctx.save();
    ctx.font = '700 12px "IBM Plex Mono", monospace';
    const cx = toX(0.5);
    const cy = toY(0.86);
    const txt = `P = ${engine.pressure.toFixed(1)} MPa | T = ${engine.temp} °C`;
    const w = ctx.measureText(txt).width + 16;
    ctx.fillStyle = "rgba(0, 0, 0, 0.72)";
    ctx.fillRect(cx - w / 2, cy - 10, w, 20);
    ctx.fillStyle = "#fde047";
    ctx.fillText(txt, cx - w / 2 + 8, cy + 4);
    ctx.restore();
  }

  renderSeismograph(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    history: number[]
  ): void {
    ctx.clearRect(0, 0, width, height);
    ctx.strokeStyle = "rgba(56, 189, 248, 0.15)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, height / 2);
    ctx.lineTo(width, height / 2);
    ctx.stroke();

    ctx.strokeStyle = "#22c55e";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < history.length; i++) {
      const x = (i / (history.length - 1)) * width;
      const y = height / 2 - history[i] * (height * 0.45);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  renderMicroscope(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    rockProfile: RockThinSectionProfile,
    mouse: LoupePointer
  ): void {
    ctx.clearRect(0, 0, width, height);
    this._drawThinSection(ctx, width, height, rockProfile, 1.0);

    if (mouse.active) {
      const r = 74;
      ctx.save();
      ctx.beginPath();
      ctx.arc(mouse.x, mouse.y, r, 0, Math.PI * 2);
      ctx.clip();

      ctx.fillStyle = "#080c12";
      ctx.fillRect(mouse.x - r, mouse.y - r, r * 2, r * 2);

      ctx.translate(mouse.x, mouse.y);
      ctx.scale(2.3, 2.3);
      ctx.translate(-mouse.x, -mouse.y);
      this._drawThinSection(ctx, width, height, rockProfile, 2.3);
      ctx.restore();

      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(mouse.x, mouse.y, r, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  private _drawThinSection(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    profile: RockThinSectionProfile,
    zoom: number
  ): void {
    ctx.fillStyle = profile.type === "basalt" ? "#1e2024" : "#3a3c42";
    ctx.fillRect(0, 0, w, h);

    const rand = (seed: number) => {
      const x = Math.sin(seed * 91.7) * 43758.5453;
      return x - Math.floor(x);
    };

    const microCount = profile.type === "basalt" ? 260 : 180;
    for (let i = 0; i < microCount; i++) {
      const x = rand(i * 3 + 1) * w;
      const y = rand(i * 3 + 2) * h;
      const angle = rand(i * 3 + 3) * Math.PI;
      const len = 7 + rand(i * 5) * 9;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.fillStyle =
        profile.type === "basalt"
          ? "rgba(203, 213, 225, 0.72)"
          : "rgba(226, 232, 240, 0.65)";
      ctx.fillRect(-len / 2, -1.1, len, 2.2);
      ctx.restore();
    }

    const phenoCount = profile.type === "basalt" ? 10 : 28;
    for (let i = 0; i < phenoCount; i++) {
      const x = rand(i * 7 + 20) * w;
      const y = rand(i * 7 + 21) * h;
      const sz =
        (profile.type === "basalt" ? 8 : 13) + rand(i * 7 + 22) * 12;
      const rot = rand(i * 7 + 23) * Math.PI;

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      if (profile.type === "basalt") {
        ctx.fillStyle = i % 2 === 0 ? "#65a30d" : "#4d7c0f";
      } else {
        ctx.fillStyle = i % 3 === 0 ? "#475569" : "#cbd5e1";
      }
      ctx.fillRect(-sz / 2, -sz * 0.35, sz, sz * 0.7);
      ctx.strokeStyle = "rgba(15, 23, 42, 0.7)";
      ctx.lineWidth = 1;
      ctx.strokeRect(-sz / 2, -sz * 0.35, sz, sz * 0.7);
      ctx.restore();
    }

    const vacCount = Math.round(profile.gas * 4);
    for (let i = 0; i < vacCount; i++) {
      const x = rand(i * 11 + 99) * w;
      const y = rand(i * 11 + 100) * h;
      const vr = 4 + rand(i * 11 + 101) * 9;
      ctx.fillStyle = "#090d14";
      ctx.beginPath();
      ctx.arc(x, y, vr, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(148, 163, 184, 0.4)";
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    if (zoom > 1.5) {
      ctx.fillStyle = "rgba(56, 189, 248, 0.9)";
      ctx.font = '700 9px "IBM Plex Mono", monospace';
      ctx.fillText("×2,3", w * 0.03, h * 0.06);
    }
  }
}
