import type { RefObject } from "react";
import type {
  EruptionType,
  LevelLabel,
  ViscosityLabel,
  VolcanoState,
} from "../engine/ScientificEngine";

export interface DashboardTelemetry {
  state: VolcanoState;
  eruptionType: EruptionType;
  temp: number;
  viscosityLabel: ViscosityLabel;
  viscosityPaS: number;
  pressure: number;
  gas: number;
  gasLabel: LevelLabel;
  seismicLevel: number;
  seismicFreq: number;
  expectedRock: string;
}

interface ScientificDashboardProps {
  telemetry: DashboardTelemetry;
  seismoCanvasRef: RefObject<HTMLCanvasElement | null>;
}

const STATE_STYLES: Record<VolcanoState, { bg: string; fg: string }> = {
  Calme: { bg: "#1e3a5f", fg: "#93c5fd" },
  Accumulation: { bg: "#3f2e12", fg: "#fde047" },
  "Activité pré-éruptive": { bg: "#5c2b0c", fg: "#fdba74" },
  Éruption: { bg: "#7f1d1d", fg: "#fecaca" },
  Refroidissement: { bg: "#134e4a", fg: "#99f6e4" },
};

export function ScientificDashboard({
  telemetry,
  seismoCanvasRef,
}: ScientificDashboardProps) {
  const stateColors = STATE_STYLES[telemetry.state] ?? {
    bg: "#1e293b",
    fg: "#e2e8f0",
  };

  const seisLabel =
    telemetry.seismicLevel < 0.15
      ? "Calme"
      : telemetry.seismicLevel < 0.45
        ? "Micro-séismes"
        : "Forte sismicité";

  return (
    <aside
      className="bg-[#0e1620] p-2.5 overflow-y-auto grid grid-cols-2 sm:grid-cols-4 lg:flex lg:flex-col gap-2"
      aria-label="Tableau de bord scientifique"
    >
      <h2 className="col-span-full text-xs font-semibold tracking-wide text-[#93a7bd] border-b border-[#26384d] pb-1.5">
        Tableau de bord
      </h2>

      <div className="bg-[#172330] border border-[#26384d] rounded-lg p-2 flex flex-col gap-1">
        <span className="text-[11px] font-semibold text-[#93a7bd]">
          État du volcan
        </span>
        <span
          className="px-2 py-0.5 rounded text-[11px] font-bold text-center"
          style={{ backgroundColor: stateColors.bg, color: stateColors.fg }}
        >
          {telemetry.state}
        </span>
      </div>

      <div className="bg-[#172330] border border-[#26384d] rounded-lg p-2 flex flex-col gap-0.5">
        <span className="text-[11px] font-semibold text-[#93a7bd]">
          Type d&apos;éruption
        </span>
        <span className="font-mono-tabular text-xs font-bold text-[#e6edf5]">
          {telemetry.eruptionType}
        </span>
      </div>

      <div className="bg-[#172330] border border-[#26384d] rounded-lg p-2 flex flex-col gap-0.5">
        <span className="text-[11px] font-semibold text-[#93a7bd]">
          Température
        </span>
        <span className="font-mono-tabular text-[13px] font-bold text-[#e6edf5]">
          {telemetry.temp} °C
        </span>
      </div>

      <div className="bg-[#172330] border border-[#26384d] rounded-lg p-2 flex flex-col gap-0.5">
        <span className="text-[11px] font-semibold text-[#93a7bd]">
          Viscosité
        </span>
        <span className="font-mono-tabular text-[13px] font-bold text-[#e6edf5]">
          {telemetry.viscosityLabel}
        </span>
        <span className="font-mono-tabular text-[11px] text-sky-400">
          {telemetry.viscosityPaS.toExponential(1)} Pa·s
        </span>
      </div>

      <div className="bg-[#172330] border border-[#26384d] rounded-lg p-2 flex flex-col gap-0.5">
        <span className="text-[11px] font-semibold text-[#93a7bd]">
          Pression
        </span>
        <span className="font-mono-tabular text-[13px] font-bold text-[#e6edf5]">
          {telemetry.pressure.toFixed(1)} MPa
        </span>
        <span className="font-mono-tabular text-[11px] text-sky-400">
          {Math.round(telemetry.pressure * 10)} bar
        </span>
      </div>

      <div className="bg-[#172330] border border-[#26384d] rounded-lg p-2 flex flex-col gap-0.5">
        <span className="text-[11px] font-semibold text-[#93a7bd]">
          Gaz dissous
        </span>
        <span className="font-mono-tabular text-[13px] font-bold text-[#e6edf5]">
          {telemetry.gas.toFixed(1)} % ({telemetry.gasLabel})
        </span>
      </div>

      <div className="bg-[#172330] border border-[#26384d] rounded-lg p-2 flex flex-col gap-1">
        <span className="text-[11px] font-semibold text-[#93a7bd]">
          Activité sismique
        </span>
        <canvas
          ref={seismoCanvasRef}
          width={160}
          height={56}
          aria-label="Sismographe en direct"
          className="w-full h-14 bg-[#070c11] border border-[#1e2d3d] rounded block"
        />
        <span className="font-mono-tabular text-[11px] text-sky-400">
          {seisLabel} ({telemetry.seismicFreq.toFixed(1)} Hz)
        </span>
      </div>

      <div className="bg-[#172330] border border-[#26384d] rounded-lg p-2 flex flex-col gap-0.5">
        <span className="text-[11px] font-semibold text-[#93a7bd]">
          Roche attendue
        </span>
        <span className="font-mono-tabular text-xs font-bold text-[#e6edf5] break-words">
          {telemetry.expectedRock}
        </span>
      </div>
    </aside>
  );
}
