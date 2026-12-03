import { useEffect, useRef, useState, type PointerEvent } from "react";
import { X } from "lucide-react";
import type { RockViewMode } from "../data/pedagogicalData";
import type {
  GeologicalRenderer,
  LoupePointer,
  RockThinSectionProfile,
} from "../renderer/GeologicalRenderer";

interface MicroscopeModalProps {
  open: boolean;
  onClose: () => void;
  renderer: GeologicalRenderer;
  simulatedSilica: number;
  simulatedGas: number;
}

const ROCK_TABS: Array<{ id: RockViewMode; label: string }> = [
  { id: "simulated", label: "Roche issue de la simulation" },
  { id: "basalt", label: "Référence : Basalte" },
  { id: "andesite", label: "Référence : Andésite" },
];

export function MicroscopeModal({
  open,
  onClose,
  renderer,
  simulatedSilica,
  simulatedGas,
}: MicroscopeModalProps) {
  const [rockView, setRockView] = useState<RockViewMode>("simulated");
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const loupeRef = useRef<LoupePointer>({ x: 240, y: 180, active: false });

  const profile: RockThinSectionProfile =
    rockView === "basalt"
      ? { type: "basalt", silica: 48, gas: 1.5, title: "Basalte (référence)" }
      : rockView === "andesite"
        ? {
            type: "andesite",
            silica: 62,
            gas: 4.5,
            title: "Andésite (référence)",
          }
        : {
            type: simulatedSilica < 54 ? "basalt" : "andesite",
            silica: simulatedSilica,
            gas: simulatedGas,
            title:
              simulatedSilica < 54
                ? "Basalte issu de la simulation"
                : "Andésite issue de la simulation",
          };

  const redraw = () => {
    const cvs = canvasRef.current;
    if (!cvs) return;
    const ctx = cvs.getContext("2d");
    if (!ctx) return;
    renderer.renderMicroscope(
      ctx,
      cvs.width,
      cvs.height,
      profile,
      loupeRef.current
    );
  };

  useEffect(() => {
    if (open) {
      redraw();
    }
  });

  if (!open) return null;

  const isBasalt = profile.type === "basalt";

  const handlePointerMove = (e: PointerEvent<HTMLCanvasElement>) => {
    const cvs = canvasRef.current;
    if (!cvs) return;
    const rect = cvs.getBoundingClientRect();
    loupeRef.current = {
      x: (e.clientX - rect.left) * (cvs.width / rect.width),
      y: (e.clientY - rect.top) * (cvs.height / rect.height),
      active: true,
    };
    redraw();
  };

  const handlePointerLeave = () => {
    loupeRef.current.active = false;
    redraw();
  };

  return (
    <div
      className="fixed inset-0 bg-[#04080e]/85 backdrop-blur-sm flex items-center justify-center z-50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="microTitle"
    >
      <div className="bg-[#111a24] border border-[#26384d] rounded-xl w-full max-w-[920px] max-h-[92vh] overflow-y-auto p-5 shadow-2xl">
        <div className="flex justify-between items-start gap-4 border-b border-[#26384d] pb-3 mb-3.5">
          <div>
            <h2 id="microTitle" className="text-base font-bold text-[#e6edf5]">
              Identification des roches volcaniques – Lame mince au microscope
            </h2>
            <p className="text-xs text-[#93a7bd] mt-1">
              Déplacez la loupe sur la lame mince pour observer les cristaux
              (phénocristaux, microlites), la pâte vitreuse et les vacuoles de
              gaz.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer le microscope"
            className="inline-flex items-center gap-1 bg-[#172330] border border-[#26384d] hover:bg-[#1e2d3d] text-[#e6edf5] px-2.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
          >
            <X className="w-3.5 h-3.5" />
            <span>Fermer</span>
          </button>
        </div>

        <div className="flex gap-1.5 mb-3 flex-wrap">
          {ROCK_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setRockView(tab.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold border whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                rockView === tab.id
                  ? "bg-sky-600 border-sky-400 text-white"
                  : "bg-[#172330] border-[#26384d] text-[#e6edf5] hover:bg-[#1e2d3d]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-[1.15fr_1fr] gap-4 items-start">
          <div className="relative rounded-xl overflow-hidden border-2 border-slate-700 bg-[#05080d] cursor-crosshair">
            <canvas
              ref={canvasRef}
              width={480}
              height={360}
              data-testid="microscope-canvas"
              onPointerMove={handlePointerMove}
              onPointerLeave={handlePointerLeave}
              className="w-full h-[360px] block touch-none"
            />
          </div>

          <div className="flex flex-col gap-2.5 text-xs leading-relaxed">
            <div className="bg-[#172330] border border-[#26384d] rounded-lg p-3">
              <strong className="block text-sm text-sky-400">
                {profile.title}
              </strong>
              <span className="text-[#93a7bd] font-mono-tabular">
                Teneur en silice : ~{profile.silica} % · Gaz :{" "}
                {profile.gas.toFixed(1)} %
              </span>
            </div>

            <div className="bg-[#172330] border border-[#26384d] rounded-lg p-3">
              <strong className="block text-[#e6edf5] mb-1.5">
                Caractéristiques pétrographiques :
              </strong>
              <ul className="list-disc pl-4 text-[#93a7bd] flex flex-col gap-1.5">
                <li>
                  <strong className="text-[#e6edf5]">Type :</strong> Roche
                  volcanique (magmatique effusive/extrusive).
                </li>
                <li>
                  <strong className="text-[#e6edf5]">Texture :</strong> Texture
                  généralement{" "}
                  <strong className="text-[#e6edf5]">microlithique</strong>{" "}
                  (petits cristaux en baguettes noyés dans une pâte vitreuse
                  issue d&apos;un refroidissement rapide en surface).
                </li>
                {isBasalt ? (
                  <li>
                    <strong className="text-[#e6edf5]">Minéraux :</strong>{" "}
                    Nombreux microlites de plagioclase, quelques cristaux
                    d&apos;olivine (verts) et de pyroxène dans une pâte sombre.
                  </li>
                ) : (
                  <li>
                    <strong className="text-[#e6edf5]">Minéraux :</strong>{" "}
                    Composition intermédiaire avec des{" "}
                    <strong className="text-[#e6edf5]">
                      phénocristaux visibles
                    </strong>{" "}
                    (plagioclase, amphibole) formés en profondeur, entourés de
                    microlites.
                  </li>
                )}
                <li>
                  <strong className="text-[#e6edf5]">Vacuoles :</strong>{" "}
                  {profile.gas > 2.4
                    ? "Présence nette de vacuoles (traces des bulles de gaz piégées lors du refroidissement)."
                    : "Vacuoles rares grâce au faible volume de gaz ou au dégazage facile."}
                </li>
              </ul>
            </div>

            <div className="text-[11px] text-[#93a7bd] bg-sky-400/5 border border-sky-400/25 p-3 rounded-lg">
              <strong className="text-[#e6edf5]">Précision géologique :</strong>{" "}
              La nature de la roche (basalte ou andésite) dépend avant tout de
              la{" "}
              <strong className="text-[#e6edf5]">
                composition chimique du magma
              </strong>{" "}
              (teneur en silice) et de son{" "}
              <strong className="text-[#e6edf5]">
                histoire de refroidissement
              </strong>{" "}
              (vitesse de cristallisation en profondeur puis en surface), et pas
              uniquement du caractère effusif ou explosif de l&apos;éruption.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
