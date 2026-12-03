import { Pause, Play, RotateCcw, Tag, BarChart3 } from "lucide-react";
import type { AppMode } from "../data/pedagogicalData";

interface HeaderBarProps {
  currentMode: AppMode;
  onSwitchMode: (mode: AppMode) => void;
  paused: boolean;
  onTogglePause: () => void;
  speed: number;
  onChangeSpeed: (speed: number) => void;
  showLegends: boolean;
  onToggleLegends: () => void;
  showValues: boolean;
  onToggleValues: () => void;
  onReset: () => void;
}

const MODE_TABS: Array<{ id: AppMode; label: string }> = [
  { id: "free", label: "Expérimentation libre" },
  { id: "tectonic", label: "Dorsale vs Subduction" },
  { id: "compare", label: "Comparaison (×2)" },
];

const SPEEDS = [
  { value: 0.5, label: "×0,5", title: "Ralenti" },
  { value: 1, label: "×1", title: "Vitesse normale" },
  { value: 2, label: "×2", title: "Accéléré" },
];

export function HeaderBar({
  currentMode,
  onSwitchMode,
  paused,
  onTogglePause,
  speed,
  onChangeSpeed,
  showLegends,
  onToggleLegends,
  showValues,
  onToggleValues,
  onReset,
}: HeaderBarProps) {
  return (
    <header className="min-h-12.5 bg-[#0d151e] border-b border-[#26384d] flex flex-wrap xl:flex-nowrap items-center justify-between px-3 py-1.5 xl:py-0 gap-2 shrink-0 z-20">
      <div className="flex items-center gap-2 whitespace-nowrap shrink-0">
        <span className="text-sm font-bold tracking-tight text-[#e6edf5]">
          Laboratoire de Volcanologie
        </span>
      </div>

      <nav
        className="flex items-center gap-1 bg-[#111a24] p-1 rounded-lg border border-[#26384d] overflow-x-auto max-w-full"
        role="tablist"
        aria-label="Modes pédagogiques"
      >
        {MODE_TABS.map((tab) => {
          const active = currentMode === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onSwitchMode(tab.id)}
              className={`px-2.5 py-1 rounded-md text-[11px] xl:text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                active
                  ? "bg-blue-700 text-white"
                  : "text-[#93a7bd] hover:text-[#e6edf5] hover:bg-[#1e2d3d]"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </nav>

      <div
        className="flex items-center gap-1 flex-wrap xl:flex-nowrap max-w-full shrink-0"
        aria-label="Contrôles d'observation"
      >
        <button
          type="button"
          onClick={onTogglePause}
          title="Lecture / Pause"
          className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] xl:text-xs font-semibold border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
            !paused
              ? "bg-sky-600 border-sky-400 text-white"
              : "bg-[#172330] border-[#26384d] text-[#e6edf5] hover:bg-[#1e2d3d]"
          }`}
        >
          {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
          <span>{paused ? "Lecture" : "Pause"}</span>
        </button>

        <div className="flex items-center gap-1">
          {SPEEDS.map((s) => (
            <button
              key={s.value}
              type="button"
              title={s.title}
              aria-label={`Vitesse ${s.label}`}
              onClick={() => onChangeSpeed(s.value)}
              className={`px-1.5 py-1 rounded-md text-[11px] xl:text-xs font-semibold border whitespace-nowrap shrink-0 transition-colors cursor-pointer font-mono-tabular ${
                speed === s.value
                  ? "bg-sky-600 border-sky-400 text-white"
                  : "bg-[#172330] border-[#26384d] text-[#e6edf5] hover:bg-[#1e2d3d]"
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onToggleLegends}
          title="Afficher ou masquer les légendes"
          aria-pressed={showLegends}
          className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] xl:text-xs font-semibold border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
            showLegends
              ? "bg-sky-600 border-sky-400 text-white"
              : "bg-[#172330] border-[#26384d] text-[#e6edf5] hover:bg-[#1e2d3d]"
          }`}
        >
          <Tag className="w-3.5 h-3.5" />
          <span>Légendes</span>
        </button>

        <button
          type="button"
          onClick={onToggleValues}
          title="Afficher ou masquer les valeurs sur coupe"
          aria-pressed={showValues}
          className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] xl:text-xs font-semibold border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
            showValues
              ? "bg-sky-600 border-sky-400 text-white"
              : "bg-[#172330] border-[#26384d] text-[#e6edf5] hover:bg-[#1e2d3d]"
          }`}
        >
          <BarChart3 className="w-3.5 h-3.5" />
          <span>Valeurs</span>
        </button>

        <button
          type="button"
          onClick={onReset}
          title="Réinitialiser le volcan"
          className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] xl:text-xs font-semibold border border-orange-600/80 bg-orange-500/15 text-orange-200 hover:bg-orange-500/25 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Réinitialiser</span>
        </button>
      </div>
    </header>
  );
}
