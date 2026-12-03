import type { PointerEvent, RefObject } from "react";
import { CheckCircle2, Clock, Flame, Microscope } from "lucide-react";
import {
  PedagogicalData,
  type AppMode,
  type CameraPreset,
} from "../data/pedagogicalData";
import type { EruptionType, VolcanoState } from "../engine/ScientificEngine";

export interface EvalPinCoord {
  id: number;
  name: string;
  px: number;
  py: number;
}

export interface CompareTelemetry {
  a: {
    silica: number;
    gas: number;
    temp: number;
    state: VolcanoState;
    eruptionType: EruptionType;
    pressure: number;
  };
  b: {
    silica: number;
    gas: number;
    temp: number;
    state: VolcanoState;
    eruptionType: EruptionType;
    pressure: number;
  };
}

export interface TectonicPaneTelemetry {
  silica: number;
  gas: number;
  temp: number;
  state: VolcanoState;
  eruptionType: EruptionType;
  pressure: number;
  expectedRock: string;
  viscosityLabel: string;
}

export interface TectonicTelemetry {
  ridge: TectonicPaneTelemetry;
  subduction: TectonicPaneTelemetry;
}

interface VisualStageProps {
  currentMode: AppMode;
  cameraPreset: CameraPreset;
  onSelectCamera: (cam: CameraPreset) => void;
  mainCanvasRef: RefObject<HTMLCanvasElement | null>;
  cmpCanvasARef: RefObject<HTMLCanvasElement | null>;
  cmpCanvasBRef: RefObject<HTMLCanvasElement | null>;
  tectonicRidgeCanvasRef: RefObject<HTMLCanvasElement | null>;
  tectonicSubCanvasRef: RefObject<HTMLCanvasElement | null>;
  onMainPointerDown: (e: PointerEvent<HTMLCanvasElement>) => void;
  onMainPointerMove: (e: PointerEvent<HTMLCanvasElement>) => void;
  onMainPointerUp: () => void;
  evalPins: EvalPinCoord[];
  evalAnswers: Record<number, string>;
  onEvalAnswerChange: (pinId: number, value: string) => void;
  quizAnswers: Record<number, number>;
  onQuizAnswer: (qi: number, oi: number) => void;
  challengeStatuses: Record<string, boolean>;
  compareTelemetry: CompareTelemetry;
  tectonicTelemetry: TectonicTelemetry;
  onPulseTectonicBoth: () => void;
  onUpdateCompareParams: (
    which: "A" | "B",
    params: { silica: number; gas: number; temp: number }
  ) => void;
  onApplyCompareScenario: (scenarioKey: string) => void;
  statusBannerHtml: { title: string; body: string };
  onOpenMicroscope: () => void;
}

const CAMERA_BUTTONS: Array<{ id: CameraPreset; label: string }> = [
  { id: "global", label: "Vue globale" },
  { id: "cutaway", label: "Vue en coupe" },
  { id: "chamber", label: "Zoom chambre magmatique" },
  { id: "crater", label: "Zoom cratère" },
];

export function VisualStage({
  currentMode,
  cameraPreset,
  onSelectCamera,
  mainCanvasRef,
  cmpCanvasARef,
  cmpCanvasBRef,
  tectonicRidgeCanvasRef,
  tectonicSubCanvasRef,
  onMainPointerDown,
  onMainPointerMove,
  onMainPointerUp,
  evalPins,
  evalAnswers,
  onEvalAnswerChange,
  quizAnswers,
  onQuizAnswer,
  challengeStatuses,
  compareTelemetry,
  tectonicTelemetry,
  onPulseTectonicBoth,
  onUpdateCompareParams,
  onApplyCompareScenario,
  statusBannerHtml,
  onOpenMicroscope,
}: VisualStageProps) {
  const showDrawer = currentMode === "challenge" || currentMode === "eval";
  const isSplitMode = currentMode === "compare" || currentMode === "tectonic";

  return (
    <section
      className="relative bg-[#091017] border-b lg:border-b-0 lg:border-r border-[#26384d] overflow-hidden flex flex-col min-h-105"
      aria-label="Visualisation géologique"
    >
      {!isSplitMode && (
        <div className="absolute top-3 left-3 flex gap-1.5 flex-wrap z-10">
          {CAMERA_BUTTONS.map((cam) => {
            const active = cameraPreset === cam.id;
            return (
              <button
                key={cam.id}
                type="button"
                onClick={() => onSelectCamera(cam.id)}
                className={`px-2.5 py-1.5 rounded-md text-xs font-semibold border whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active
                    ? "bg-sky-600/95 border-sky-400 text-white"
                    : "bg-[#0f1722]/92 border-[#26384d] text-[#e6edf5] hover:bg-[#1e2d3d]"
                }`}
              >
                {cam.label}
              </button>
            );
          })}
        </div>
      )}

      {!isSplitMode ? (
        <div className="relative flex-1 w-full h-full flex">
          <canvas
            ref={mainCanvasRef}
            data-testid="main-volcano-canvas"
            onPointerDown={onMainPointerDown}
            onPointerMove={onMainPointerMove}
            onPointerUp={onMainPointerUp}
            onPointerLeave={onMainPointerUp}
            className="w-full h-full block cursor-grab active:cursor-grabbing touch-none"
          />
          {currentMode === "eval" && (
            <div className="absolute inset-0 pointer-events-none">
              {evalPins.map((pin) => {
                const isCorrect = evalAnswers[pin.id] === pin.name;
                return (
                  <div
                    key={pin.id}
                    className={`absolute w-6 h-6 rounded-full font-extrabold text-xs flex items-center justify-center border-2 border-white shadow-md -translate-x-1/2 -translate-y-1/2 z-10 ${
                      isCorrect
                        ? "bg-emerald-500 text-white"
                        : "bg-amber-500 text-[#0b1118]"
                    }`}
                    style={{ left: `${pin.px}px`, top: `${pin.py}px` }}
                  >
                    {pin.id}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : currentMode === "tectonic" ? (
        <div className="flex flex-col w-full h-full flex-1 min-h-0">
          <div className="shrink-0 bg-[#0e1620] border-b border-[#26384d] px-3 py-2 flex items-center justify-between gap-2 flex-wrap z-10">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-xs sm:text-sm font-bold text-[#e6edf5]">
                Dorsale océanique vs Zone de subduction
              </h2>
              <span className="text-[11px] text-[#93a7bd]">
                Comparez divergence sous-marine et convergence continentale
              </span>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={onOpenMicroscope}
                className="inline-flex items-center gap-1.5 bg-[#172330] hover:bg-[#1e2d3d] text-[#e6edf5] border border-sky-400/60 px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors"
              >
                <Microscope className="w-3.5 h-3.5 text-sky-400" />
                <span>Lames minces</span>
              </button>
              <button
                type="button"
                onClick={onPulseTectonicBoth}
                className="inline-flex items-center gap-1.5 bg-orange-600 hover:bg-orange-500 text-white px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors"
              >
                <Flame className="w-3.5 h-3.5" />
                <span>Relancer les deux éruptions</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 w-full flex-1 min-h-0">
            <div className="flex flex-col border-b md:border-b-0 md:border-r border-[#26384d] min-w-0 min-h-60">
              <div className="shrink-0 bg-[#0d151e] border-b border-[#26384d] px-3 py-1.5 flex items-center justify-between gap-2 flex-wrap text-xs">
                <div>
                  <strong className="text-sky-400">
                    Dorsale océanique · Divergence
                  </strong>
                  <span className="ml-2 text-[11px] text-[#93a7bd]">
                    {tectonicTelemetry.ridge.silica}% SiO₂ ·{" "}
                    {tectonicTelemetry.ridge.temp} °C ·{" "}
                    {tectonicTelemetry.ridge.viscosityLabel}
                  </span>
                </div>
                <span className="font-mono-tabular text-[11px] text-sky-300">
                  {tectonicTelemetry.ridge.state} ·{" "}
                  {tectonicTelemetry.ridge.eruptionType} (
                  {tectonicTelemetry.ridge.pressure.toFixed(0)} MPa)
                </span>
              </div>
              <div className="relative flex-1 min-h-52.5">
                <canvas
                  ref={tectonicRidgeCanvasRef}
                  data-testid="tectonic-canvas-ridge"
                  className="w-full h-full block"
                />
              </div>
            </div>

            <div className="flex flex-col min-w-0 min-h-60">
              <div className="shrink-0 bg-[#0d151e] border-b border-[#26384d] px-3 py-1.5 flex items-center justify-between gap-2 flex-wrap text-xs">
                <div>
                  <strong className="text-orange-400">
                    Zone de subduction · Convergence
                  </strong>
                  <span className="ml-2 text-[11px] text-[#93a7bd]">
                    {tectonicTelemetry.subduction.silica}% SiO₂ ·{" "}
                    {tectonicTelemetry.subduction.temp} °C ·{" "}
                    {tectonicTelemetry.subduction.viscosityLabel}
                  </span>
                </div>
                <span className="font-mono-tabular text-[11px] text-orange-300">
                  {tectonicTelemetry.subduction.state} ·{" "}
                  {tectonicTelemetry.subduction.eruptionType} (
                  {tectonicTelemetry.subduction.pressure.toFixed(0)} MPa)
                </span>
              </div>
              <div className="relative flex-1 min-h-52.5">
                <canvas
                  ref={tectonicSubCanvasRef}
                  data-testid="tectonic-canvas-subduction"
                  className="w-full h-full block"
                />
              </div>
            </div>
          </div>

          <div className="shrink-0 bg-[#0d151e] border-t border-[#26384d] px-3 py-2 overflow-x-auto">
            <table className="w-full border-collapse text-[11px] leading-snug">
              <thead>
                <tr className="border-b border-[#26384d] text-[#93a7bd] text-left">
                  <th className="py-1 pr-3 font-semibold">Critère</th>
                  <th className="py-1 pr-3 font-bold text-sky-400">
                    Dorsale océanique
                  </th>
                  <th className="py-1 font-bold text-orange-400">
                    Zone de subduction
                  </th>
                </tr>
              </thead>
              <tbody>
                {PedagogicalData.tectonicComparison.map((row) => (
                  <tr
                    key={row.criterion}
                    className="border-b last:border-b-0 border-[#1b2938]"
                  >
                    <td className="py-1 pr-3 font-semibold text-[#cbd5e1] whitespace-nowrap">
                      {row.criterion}
                    </td>
                    <td className="py-1 pr-3 text-[#e6edf5] font-mono-tabular">
                      {row.ridge}
                    </td>
                    <td className="py-1 text-[#e6edf5] font-mono-tabular">
                      {row.subduction}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="flex flex-col w-full h-full flex-1 min-h-0">
          <div className="shrink-0 bg-[#0e1620] border-b border-[#26384d] px-3 py-2 flex items-center gap-2 flex-wrap z-10">
            <span className="text-xs font-bold text-[#93a7bd] whitespace-nowrap">
              Scénarios comparatifs :
            </span>
            {Object.entries(PedagogicalData.compareScenarios).map(
              ([key, sc]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => onApplyCompareScenario(key)}
                  className="bg-[#172330] border border-[#26384d] hover:bg-[#1e2d3d] hover:border-sky-400/60 text-[#e6edf5] px-2.5 py-1 rounded-md text-[11px] font-medium cursor-pointer transition-colors"
                >
                  {sc.label}
                </button>
              )
            )}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 w-full flex-1 min-h-0">
            {(["A", "B"] as const).map((side) => {
              const cmp = side === "A" ? compareTelemetry.a : compareTelemetry.b;
              const cvsRef = side === "A" ? cmpCanvasARef : cmpCanvasBRef;
              return (
                <div
                  key={side}
                  className="relative border-b md:border-b-0 md:border-r last:border-r-0 border-[#26384d] flex flex-col min-w-0 min-h-65"
                >
                  <div className="absolute top-2 left-2 right-2 bg-[#0b1118]/90 border border-[#26384d] rounded-lg p-2 z-10 text-xs">
                    <div className="flex justify-between items-center gap-2">
                      <strong
                        className={side === "A" ? "text-sky-400" : "text-orange-400"}
                      >
                        Volcan {side}
                      </strong>
                      <span className="font-mono-tabular text-orange-300 text-[11px]">
                        {cmp.state} · {cmp.eruptionType} ({cmp.pressure.toFixed(0)}{" "}
                        MPa)
                      </span>
                    </div>
                    <div className="flex gap-2 flex-wrap mt-1.5 items-center">
                      <label className="flex flex-col text-[11px] text-[#93a7bd] flex-1 min-w-21.25">
                        <span>
                          Silice:{" "}
                          <strong className="font-mono-tabular text-[#e6edf5]">
                            {cmp.silica}%
                          </strong>
                        </span>
                        <input
                          type="range"
                          min={42}
                          max={72}
                          value={cmp.silica}
                          onChange={(e) =>
                            onUpdateCompareParams(side, {
                              silica: parseFloat(e.target.value),
                              gas: cmp.gas,
                              temp: cmp.temp,
                            })
                          }
                          className="accent-sky-400 cursor-pointer"
                        />
                      </label>
                      <label className="flex flex-col text-[11px] text-[#93a7bd] flex-1 min-w-21.25">
                        <span>
                          Gaz:{" "}
                          <strong className="font-mono-tabular text-[#e6edf5]">
                            {cmp.gas.toFixed(1)}%
                          </strong>
                        </span>
                        <input
                          type="range"
                          min={0.5}
                          max={6}
                          step={0.1}
                          value={cmp.gas}
                          onChange={(e) =>
                            onUpdateCompareParams(side, {
                              silica: cmp.silica,
                              gas: parseFloat(e.target.value),
                              temp: cmp.temp,
                            })
                          }
                          className="accent-sky-400 cursor-pointer"
                        />
                      </label>
                      <label className="flex flex-col text-[11px] text-[#93a7bd] flex-1 min-w-21.25">
                        <span>
                          Temp:{" "}
                          <strong className="font-mono-tabular text-[#e6edf5]">
                            {cmp.temp}°C
                          </strong>
                        </span>
                        <input
                          type="range"
                          min={780}
                          max={1240}
                          step={10}
                          value={cmp.temp}
                          onChange={(e) =>
                            onUpdateCompareParams(side, {
                              silica: cmp.silica,
                              gas: cmp.gas,
                              temp: parseFloat(e.target.value),
                            })
                          }
                          className="accent-sky-400 cursor-pointer"
                        />
                      </label>
                    </div>
                  </div>
                  <canvas
                    ref={cvsRef}
                    data-testid={`compare-canvas-${side.toLowerCase()}`}
                    className="w-full h-full block"
                  />
                </div>
              );
            })}
          </div>
        </div>
      )}
      {currentMode !== "tectonic" && (
        <div className="absolute bottom-2.5 left-2.5 right-2.5 flex flex-wrap justify-between items-end pointer-events-none z-10 gap-2">
          <div className="bg-[#0d151e]/90 border border-[#26384d] rounded-lg px-2.5 py-1.5 sm:px-3 sm:py-2 max-w-120 pointer-events-auto text-[11px] sm:text-xs leading-snug sm:leading-relaxed">
            <strong className="text-sky-400">{statusBannerHtml.title}</strong>{" "}
            <span>{statusBannerHtml.body}</span>
          </div>
        </div>
      )}
    </section>
  );
}
