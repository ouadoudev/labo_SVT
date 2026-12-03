import { Flame, Mountain, Sliders, Waves } from "lucide-react";
import { PedagogicalData, type PresetKey } from "../data/pedagogicalData";
import type { LevelLabel, ViscosityLabel } from "../engine/ScientificEngine";

export interface ControlTelemetry {
  silica: number;
  silicaLabel: LevelLabel;
  temp: number;
  gas: number;
  gasLabel: LevelLabel;
  viscosityLabel: ViscosityLabel;
  viscosityNorm: number;
  viscosityPaS: number;
  pressure: number;
  degassingEase: number;
  plugStrength: number;
  autoSupply: boolean;
}

interface ControlPanelProps {
  currentPreset: PresetKey;
  telemetry: ControlTelemetry;
  onSelectPreset: (preset: PresetKey) => void;
  onUpdateParams: (params: { silica: number; temp: number; gas: number }) => void;
  onPulseMagma: () => void;
  onToggleAutoSupply: (checked: boolean) => void;
}

const PRESET_ICONS: Record<PresetKey, typeof Sliders> = {
  free: Sliders,
  ridge: Waves,
  subduction: Mountain,
};

export function ControlPanel({
  currentPreset,
  telemetry,
  onSelectPreset,
  onUpdateParams,
  onPulseMagma,
  onToggleAutoSupply,
}: ControlPanelProps) {
  const viscPct = Math.round(telemetry.viscosityNorm * 100);
  const viscColor =
    telemetry.viscosityNorm < 0.38
      ? "#22c55e"
      : telemetry.viscosityNorm < 0.68
        ? "#eab308"
        : "#ef4444";

  const pPct = Math.min(100, Math.max(5, ((telemetry.pressure - 20) / 130) * 100));
  const pColor = pPct < 45 ? "#38bdf8" : pPct < 75 ? "#f59e0b" : "#ef4444";

  const degasText =
    telemetry.degassingEase > 0.45
      ? "Dégazage : facile"
      : telemetry.degassingEase > 0.16
        ? "Dégazage : modéré"
        : "Dégazage : bloqué";

  const plugText =
    telemetry.plugStrength > 0.35 ? "Conduit : bouché" : "Conduit : ouvert";

  return (
    <aside
      className="bg-[#022249] border-b lg:border-b-0 lg:border-r border-[#26384d] p-3 overflow-y-auto flex flex-col gap-3"
      aria-label="Paramètres scientifiques"
    >
      <h2 className="text-xs font-semibold tracking-wide text-[#93a7bd] border-b border-[#26384d] pb-1.5">
        Contexte géodynamique
      </h2>

      <div className="grid grid-cols-1 gap-1.5">
        {(Object.keys(PedagogicalData.presets) as PresetKey[]).map((key) => {
          const preset = PedagogicalData.presets[key];
          const active = currentPreset === key;
          const Icon = PRESET_ICONS[key];
          return (
            <button
              key={key}
              type="button"
              onClick={() => onSelectPreset(key)}
              className={`text-left px-2.5 py-2 rounded-lg border transition-colors cursor-pointer ${
                active
                  ? "border-sky-400 bg-sky-400/12 text-[#e6edf5]"
                  : "border-[#26384d] bg-[#172330] text-[#e6edf5] hover:bg-[#1e2d3d]"
              }`}
            >
              <span className="flex items-center gap-1.5 text-xs font-bold">
                <Icon className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                <span>{preset.name}</span>
              </span>
              <span className="block text-[11px] text-[#93a7bd] mt-0.5 leading-snug">
                {preset.desc}
              </span>
            </button>
          );
        })}
      </div>

      <h2 className="text-xs font-semibold tracking-wide text-[#93a7bd] border-b border-[#26384d] pb-1.5">
        Paramètres physico-chimiques
      </h2>

      <div className="bg-[#172330] border border-[#26384d] rounded-lg p-2.5 flex flex-col gap-1.5">
        <div className="flex justify-between items-center gap-2 text-xs font-semibold">
          <label htmlFor="sliderSilica">1. Teneur en silice (SiO₂)</label>
          <span className="font-mono-tabular text-sky-400 font-bold whitespace-nowrap">
            {telemetry.silica} % · {telemetry.silicaLabel}
          </span>
        </div>
        <input
          id="sliderSilica"
          type="range"
          min={42}
          max={72}
          step={1}
          value={telemetry.silica}
          onChange={(e) =>
            onUpdateParams({
              silica: parseFloat(e.target.value),
              temp: telemetry.temp,
              gas: telemetry.gas,
            })
          }
          className="w-full accent-sky-400 cursor-pointer h-1.5"
        />
        <div className="flex justify-between text-[11px] text-[#93a7bd]">
          <span>Faible (42%)</span>
          <span>Moyenne</span>
          <span>Élevée (72%)</span>
        </div>
      </div>

      <div className="bg-[#172330] border border-[#26384d] rounded-lg p-2.5 flex flex-col gap-1.5">
        <div className="flex justify-between items-center gap-2 text-xs font-semibold">
          <label htmlFor="sliderTemp">2. Température du magma</label>
          <span className="font-mono-tabular text-sky-400 font-bold whitespace-nowrap">
            {telemetry.temp} °C
          </span>
        </div>
        <input
          id="sliderTemp"
          type="range"
          min={760}
          max={1240}
          step={10}
          value={telemetry.temp}
          onChange={(e) =>
            onUpdateParams({
              silica: telemetry.silica,
              temp: parseFloat(e.target.value),
              gas: telemetry.gas,
            })
          }
          className="w-full accent-sky-400 cursor-pointer h-1.5"
        />
        <div className="flex justify-between text-[11px] text-[#93a7bd]">
          <span>760 °C (plus froid)</span>
          <span>1240 °C (très chaud)</span>
        </div>
      </div>

      <div className="bg-[#172330] border border-[#26384d] rounded-lg p-2.5 flex flex-col gap-1.5">
        <div className="flex justify-between items-center gap-2 text-xs font-semibold">
          <span>3. Viscosité (calculée)</span>
          <span className="font-mono-tabular text-sky-400 font-bold whitespace-nowrap">
            {telemetry.viscosityLabel}
          </span>
        </div>
        <div className="w-full h-2 bg-[#0a1017] rounded-full overflow-hidden border border-[#223244]">
          <div
            className="h-full transition-all duration-150"
            style={{ width: `${viscPct}%`, backgroundColor: viscColor }}
          />
        </div>
        <div className="flex justify-between text-[11px] text-[#93a7bd]">
          <span className="font-mono-tabular">
            ~ {telemetry.viscosityPaS.toExponential(1)} Pa·s
          </span>
          <span>Dépend de SiO₂ et T°</span>
        </div>
      </div>

      <div className="bg-[#172330] border border-[#26384d] rounded-lg p-2.5 flex flex-col gap-1.5">
        <div className="flex justify-between items-center gap-2 text-xs font-semibold">
          <label htmlFor="sliderGas">4. Gaz dissous (H₂O, CO₂)</label>
          <span className="font-mono-tabular text-sky-400 font-bold whitespace-nowrap">
            {telemetry.gas.toFixed(1)} % · {telemetry.gasLabel}
          </span>
        </div>
        <input
          id="sliderGas"
          type="range"
          min={0.5}
          max={6.0}
          step={0.1}
          value={telemetry.gas}
          onChange={(e) =>
            onUpdateParams({
              silica: telemetry.silica,
              temp: telemetry.temp,
              gas: parseFloat(e.target.value),
            })
          }
          className="w-full accent-sky-400 cursor-pointer h-1.5"
        />
        <div className="flex justify-between text-[11px] text-[#93a7bd]">
          <span>Faible</span>
          <span>Moyenne</span>
          <span>Importante</span>
        </div>
      </div>

      <div className="bg-[#172330] border border-[#26384d] rounded-lg p-2.5 flex flex-col gap-1.5">
        <div className="flex justify-between items-center gap-2 text-xs font-semibold">
          <span>5. Pression chambre magmatique</span>
          <span className="font-mono-tabular text-sky-400 font-bold whitespace-nowrap">
            {telemetry.pressure.toFixed(1)} MPa
          </span>
        </div>
        <div className="w-full h-2 bg-[#0a1017] rounded-full overflow-hidden border border-[#223244]">
          <div
            className="h-full transition-all duration-150"
            style={{ width: `${pPct}%`, backgroundColor: pColor }}
          />
        </div>
        <div className="flex justify-between text-[11px] text-[#93a7bd]">
          <span>{degasText}</span>
          <span>{plugText}</span>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <button
          type="button"
          onClick={onPulseMagma}
          className="inline-flex items-center justify-center gap-2 w-full bg-linear-to-br from-orange-600 to-red-600 hover:brightness-110 text-white py-2.5 px-3 rounded-lg text-xs font-bold cursor-pointer transition"
        >
          <Flame className="w-4 h-4 shrink-0" />
          <span>Injecter une remontée de magma</span>
        </button>

        <label className="flex items-center gap-2 text-xs text-[#93a7bd] cursor-pointer">
          <input
            type="checkbox"
            checked={telemetry.autoSupply}
            onChange={(e) => onToggleAutoSupply(e.target.checked)}
            className="accent-sky-400 cursor-pointer"
          />
          <span>Alimentation magmatique continue (cycle actif)</span>
        </label>
      </div>
    </aside>
  );
}
