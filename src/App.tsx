import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import { HeaderBar } from "./components/HeaderBar";
import {
  VisualStage,
  type CompareTelemetry,
  type EvalPinCoord,
  type TectonicTelemetry,
} from "./components/VisualStage";
import { ControlPanel, type ControlTelemetry } from "./components/ControlPanel";
import {
  ScientificDashboard,
  type DashboardTelemetry,
} from "./components/ScientificDashboard";
import { MicroscopeModal } from "./components/MicroscopeModal";
import {
  PedagogicalData,
  type AppMode,
  type CameraPreset,
  type PresetKey,
} from "./data/pedagogicalData";
import { AnimationEngine } from "./engine/AnimationEngine";
import { ScientificEngine } from "./engine/ScientificEngine";
import { GeologicalRenderer } from "./renderer/GeologicalRenderer";

function computeStatusBanner(eng: ScientificEngine): { title: string; body: string } {
  if (eng.state === "Éruption" && eng.eruptionType === "Effusive") {
    return {
      title: "Éruption effusive en cours :",
      body: "Le magma fluide permet aux gaz de s'échapper ; la lave incandescente déborde et s'écoule le long des pentes en formant une croûte sombre.",
    };
  }
  if (eng.state === "Éruption" && eng.eruptionType === "Explosive") {
    return {
      title: "Éruption explosive en cours :",
      body: "La rupture du bouchon libère violemment les gaz piégés : panache de cendres, projections balistiques et nuées ardentes.",
    };
  }
  if (eng.state === "Éruption") {
    return {
      title: "Éruption intermédiaire :",
      body: "Dégazage partiel produisant à la fois des coulées lentes et des projections modérées.",
    };
  }
  if (eng.state === "Activité pré-éruptive") {
    return {
      title: "Activité pré-éruptive :",
      body: "La pression augmente dans la chambre, l'édifice se déforme légèrement et des micro-séismes apparaissent.",
    };
  }
  if (eng.state === "Refroidissement") {
    return {
      title: "Refroidissement :",
      body: "La lave se solidifie en roche volcanique. Vous pouvez observer la lame mince au microscope.",
    };
  }
  return {
    title: "Accumulation / Calme :",
    body: "Les bulles de gaz remontent selon la viscosité du magma. Observez la chambre et la cheminée.",
  };
}

function readControlTelemetry(eng: ScientificEngine): ControlTelemetry {
  return {
    silica: eng.silica,
    silicaLabel: eng.silicaLabel,
    temp: eng.temp,
    gas: eng.gas,
    gasLabel: eng.gasLabel,
    viscosityLabel: eng.viscosityLabel,
    viscosityNorm: eng.viscosityNorm,
    viscosityPaS: eng.viscosityPaS,
    pressure: eng.pressure,
    degassingEase: eng.degassingEase,
    plugStrength: eng.plugStrength,
    autoSupply: eng.autoSupply,
  };
}

function readDashboardTelemetry(eng: ScientificEngine): DashboardTelemetry {
  return {
    state: eng.state,
    eruptionType: eng.eruptionType,
    temp: eng.temp,
    viscosityLabel: eng.viscosityLabel,
    viscosityPaS: eng.viscosityPaS,
    pressure: eng.pressure,
    gas: eng.gas,
    gasLabel: eng.gasLabel,
    seismicLevel: eng.seismicLevel,
    seismicFreq: eng.seismicFreq,
    expectedRock: eng.expectedRock,
  };
}

function readCompareTelemetry(
  engA: ScientificEngine,
  engB: ScientificEngine
): CompareTelemetry {
  return {
    a: {
      silica: engA.silica,
      gas: engA.gas,
      temp: engA.temp,
      state: engA.state,
      eruptionType: engA.eruptionType,
      pressure: engA.pressure,
    },
    b: {
      silica: engB.silica,
      gas: engB.gas,
      temp: engB.temp,
      state: engB.state,
      eruptionType: engB.eruptionType,
      pressure: engB.pressure,
    },
  };
}

function readTectonicTelemetry(
  ridge: ScientificEngine,
  subduction: ScientificEngine
): TectonicTelemetry {
  return {
    ridge: {
      silica: ridge.silica,
      gas: ridge.gas,
      temp: ridge.temp,
      state: ridge.state,
      eruptionType: ridge.eruptionType,
      pressure: ridge.pressure,
      expectedRock: ridge.expectedRock,
      viscosityLabel: ridge.viscosityLabel,
    },
    subduction: {
      silica: subduction.silica,
      gas: subduction.gas,
      temp: subduction.temp,
      state: subduction.state,
      eruptionType: subduction.eruptionType,
      pressure: subduction.pressure,
      expectedRock: subduction.expectedRock,
      viscosityLabel: subduction.viscosityLabel,
    },
  };
}

function readChallengeStatuses(eng: ScientificEngine): Record<string, boolean> {
  const out: Record<string, boolean> = {};
  for (const ch of PedagogicalData.challenges) {
    out[ch.id] = ch.check(eng);
  }
  return out;
}

export default function App() {
  const mainEngineRef = useRef<ScientificEngine | null>(null);
  const mainAnimRef = useRef<AnimationEngine | null>(null);
  const cmpEngineARef = useRef<ScientificEngine | null>(null);
  const cmpAnimARef = useRef<AnimationEngine | null>(null);
  const cmpEngineBRef = useRef<ScientificEngine | null>(null);
  const cmpAnimBRef = useRef<AnimationEngine | null>(null);
  const tectonicRidgeEngineRef = useRef<ScientificEngine | null>(null);
  const tectonicRidgeAnimRef = useRef<AnimationEngine | null>(null);
  const tectonicSubEngineRef = useRef<ScientificEngine | null>(null);
  const tectonicSubAnimRef = useRef<AnimationEngine | null>(null);
  const rendererRef = useRef<GeologicalRenderer | null>(null);

  if (!mainEngineRef.current) {
    mainEngineRef.current = new ScientificEngine(1);
    mainAnimRef.current = new AnimationEngine(mainEngineRef.current);

    cmpEngineARef.current = new ScientificEngine(2);
    cmpEngineARef.current.setParameters({ silica: 48, temp: 1180, gas: 1.5 });
    cmpAnimARef.current = new AnimationEngine(cmpEngineARef.current);
    cmpEngineBRef.current = new ScientificEngine(3);
    cmpEngineBRef.current.setParameters({ silica: 65, temp: 860, gas: 5.2 });
    cmpAnimBRef.current = new AnimationEngine(cmpEngineBRef.current);

    tectonicRidgeEngineRef.current = new ScientificEngine(4);
    tectonicRidgeEngineRef.current.setParameters(PedagogicalData.presets.ridge);
    tectonicRidgeEngineRef.current.injectMagmaPulse();
    tectonicRidgeAnimRef.current = new AnimationEngine(
      tectonicRidgeEngineRef.current
    );

    tectonicSubEngineRef.current = new ScientificEngine(5);
    tectonicSubEngineRef.current.setParameters(
      PedagogicalData.presets.subduction
    );
    tectonicSubEngineRef.current.injectMagmaPulse();
    tectonicSubAnimRef.current = new AnimationEngine(
      tectonicSubEngineRef.current
    );

    rendererRef.current = new GeologicalRenderer();
  }

  const mainCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const cmpCanvasARef = useRef<HTMLCanvasElement | null>(null);
  const cmpCanvasBRef = useRef<HTMLCanvasElement | null>(null);
  const tectonicRidgeCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const tectonicSubCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const seismoCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const [currentMode, setCurrentMode] = useState<AppMode>("free");
  const [currentPreset, setCurrentPreset] = useState<PresetKey>("free");
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>("global");
  const [paused, setPaused] = useState(false);
  const [speed, setSpeed] = useState(1.0);
  const [showLegends, setShowLegends] = useState(true);
  const [showValues, setShowValues] = useState(true);
  const [microscopeOpen, setMicroscopeOpen] = useState(false);

  const [evalAnswers, setEvalAnswers] = useState<Record<number, string>>({});
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [evalPins, setEvalPins] = useState<EvalPinCoord[]>([]);

  const [controlTelemetry, setControlTelemetry] = useState<ControlTelemetry>(() =>
    readControlTelemetry(mainEngineRef.current!)
  );
  const [dashboardTelemetry, setDashboardTelemetry] =
    useState<DashboardTelemetry>(() =>
      readDashboardTelemetry(mainEngineRef.current!)
    );
  const [compareTelemetry, setCompareTelemetry] = useState<CompareTelemetry>(() =>
    readCompareTelemetry(cmpEngineARef.current!, cmpEngineBRef.current!)
  );
  const [tectonicTelemetry, setTectonicTelemetry] = useState<TectonicTelemetry>(
    () =>
      readTectonicTelemetry(
        tectonicRidgeEngineRef.current!,
        tectonicSubEngineRef.current!
      )
  );
  const [challengeStatuses, setChallengeStatuses] = useState<
    Record<string, boolean>
  >(() => readChallengeStatuses(mainEngineRef.current!));
  const [statusBanner, setStatusBanner] = useState(() =>
    computeStatusBanner(mainEngineRef.current!)
  );

  // Refs synced for the RAF loop so the loop mounts once and never resets on React state changes
  const modeRef = useRef(currentMode);
  modeRef.current = currentMode;
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const speedRef = useRef(speed);
  speedRef.current = speed;
  const needsDrawRef = useRef(true);

  const dragStateRef = useRef({ active: false, lastX: 0, lastY: 0 });

  const resizeCanvases = useCallback(() => {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    [
      mainCanvasRef.current,
      cmpCanvasARef.current,
      cmpCanvasBRef.current,
      tectonicRidgeCanvasRef.current,
      tectonicSubCanvasRef.current,
    ].forEach((cvs) => {
      if (!cvs || !cvs.parentElement) return;
      const rect = cvs.parentElement.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        cvs.width = Math.floor(rect.width * dpr);
        cvs.height = Math.floor(rect.height * dpr);
      }
    });
    needsDrawRef.current = true;
  }, []);

  const syncUiFromEngines = useCallback(() => {
    const eng = mainEngineRef.current!;
    setControlTelemetry(readControlTelemetry(eng));
    setDashboardTelemetry(readDashboardTelemetry(eng));
    setStatusBanner(computeStatusBanner(eng));
    if (modeRef.current === "compare") {
      setCompareTelemetry(
        readCompareTelemetry(cmpEngineARef.current!, cmpEngineBRef.current!)
      );
    }
    if (modeRef.current === "tectonic") {
      setTectonicTelemetry(
        readTectonicTelemetry(
          tectonicRidgeEngineRef.current!,
          tectonicSubEngineRef.current!
        )
      );
    }
    if (modeRef.current === "challenge") {
      setChallengeStatuses(readChallengeStatuses(eng));
    }
  }, []);

  const computeEvalPins = useCallback((): EvalPinCoord[] => {
    const cvs = mainCanvasRef.current;
    const anim = mainAnimRef.current;
    if (!cvs || !anim) return [];
    const w = cvs.clientWidth;
    const h = cvs.clientHeight;
    const cam = anim.cam;
    return PedagogicalData.evalStructures.map((st) => ({
      id: st.id,
      name: st.name,
      px: ((st.rx - 0.5 - cam.x) * cam.zoom + 0.5) * w,
      py: ((st.ry - 0.5 - cam.y) * cam.zoom + 0.5) * h,
    }));
  }, []);

  useEffect(() => {
    resizeCanvases();
    window.addEventListener("resize", resizeCanvases);
    return () => window.removeEventListener("resize", resizeCanvases);
  }, [resizeCanvases]);

  useEffect(() => {
    const id = requestAnimationFrame(() => resizeCanvases());
    return () => cancelAnimationFrame(id);
  }, [currentMode, resizeCanvases]);

  useEffect(() => {
    let rafId = 0;
    let timerId = 0;
    let lastTime = performance.now();
    let lastRender = 0;
    let lastUiSync = 0;

    const tick = (now: number) => {
      if (pausedRef.current && !needsDrawRef.current) {
        timerId = window.setTimeout(() => {
          rafId = requestAnimationFrame(tick);
        }, 120);
        return;
      }

      if (!needsDrawRef.current && now - lastRender < 32) {
        rafId = requestAnimationFrame(tick);
        return;
      }
      lastRender = now;
      needsDrawRef.current = false;

      const rawDt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const dt = pausedRef.current ? 0 : rawDt * speedRef.current;

      const renderer = rendererRef.current!;
      const mainEng = mainEngineRef.current!;
      const mainAnim = mainAnimRef.current!;

      if (modeRef.current === "compare") {
        const cmpEngA = cmpEngineARef.current!;
        const cmpAnimA = cmpAnimARef.current!;
        const cmpEngB = cmpEngineBRef.current!;
        const cmpAnimB = cmpAnimBRef.current!;
        cmpEngA.step(dt);
        cmpAnimA.step(dt);
        cmpEngB.step(dt);
        cmpAnimB.step(dt);

        const cvsA = cmpCanvasARef.current;
        const cvsB = cmpCanvasBRef.current;
        if (cvsA) {
          const ctxA = cvsA.getContext("2d");
          if (ctxA) renderer.render(ctxA, cvsA.width, cvsA.height, cmpEngA, cmpAnimA, true);
        }
        if (cvsB) {
          const ctxB = cvsB.getContext("2d");
          if (ctxB) renderer.render(ctxB, cvsB.width, cvsB.height, cmpEngB, cmpAnimB, true);
        }
      } else if (modeRef.current === "tectonic") {
        const ridgeEng = tectonicRidgeEngineRef.current!;
        const ridgeAnim = tectonicRidgeAnimRef.current!;
        const subEng = tectonicSubEngineRef.current!;
        const subAnim = tectonicSubAnimRef.current!;
        ridgeEng.step(dt);
        ridgeAnim.step(dt);
        subEng.step(dt);
        subAnim.step(dt);

        const cvsR = tectonicRidgeCanvasRef.current;
        const cvsS = tectonicSubCanvasRef.current;
        if (cvsR) {
          const ctxR = cvsR.getContext("2d");
          if (ctxR) {
            renderer.render(ctxR, cvsR.width, cvsR.height, ridgeEng, ridgeAnim, true, true);
          }
        }
        if (cvsS) {
          const ctxS = cvsS.getContext("2d");
          if (ctxS) {
            renderer.render(ctxS, cvsS.width, cvsS.height, subEng, subAnim, true, true);
          }
        }
      } else {
        mainEng.step(dt);
        mainAnim.step(dt);
        const cvs = mainCanvasRef.current;
        if (cvs) {
          const ctx = cvs.getContext("2d");
          if (ctx) renderer.render(ctx, cvs.width, cvs.height, mainEng, mainAnim, false);
        }
      }

      const seismoCvs = seismoCanvasRef.current;
      if (seismoCvs) {
        const sCtx = seismoCvs.getContext("2d");
        if (sCtx) {
          const activeHist =
            modeRef.current === "tectonic"
              ? tectonicSubAnimRef.current!.seismicHistory
              : mainAnim.seismicHistory;
          renderer.renderSeismograph(
            sCtx,
            seismoCvs.width,
            seismoCvs.height,
            activeHist
          );
        }
      }

      if (now - lastUiSync >= 140) {
        lastUiSync = now;
        syncUiFromEngines();
        if (modeRef.current === "eval") {
          setEvalPins(computeEvalPins());
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(timerId);
    };
  }, [computeEvalPins, syncUiFromEngines]);

  const handleSwitchMode = (mode: AppMode) => {
    setCurrentMode(mode);
    rendererRef.current!.evaluationMode = mode === "eval";
    needsDrawRef.current = true;
    if (mode === "eval") {
      mainAnimRef.current!.setCameraPreset("cutaway");
      setCameraPreset("cutaway");
      setEvalPins(computeEvalPins());
    } else if (mode === "compare") {
      setCompareTelemetry(
        readCompareTelemetry(cmpEngineARef.current!, cmpEngineBRef.current!)
      );
    } else if (mode === "tectonic") {
      setTectonicTelemetry(
        readTectonicTelemetry(
          tectonicRidgeEngineRef.current!,
          tectonicSubEngineRef.current!
        )
      );
    } else if (mode === "challenge") {
      setChallengeStatuses(readChallengeStatuses(mainEngineRef.current!));
    }
  };

  const handleToggleLegends = () => {
    const next = !showLegends;
    rendererRef.current!.showLegends = next;
    needsDrawRef.current = true;
    setShowLegends(next);
  };

  const handleToggleValues = () => {
    const next = !showValues;
    rendererRef.current!.showValues = next;
    needsDrawRef.current = true;
    setShowValues(next);
  };

  const handleReset = () => {
    const eng = mainEngineRef.current!;
    const { silica, temp, gas, autoSupply, tectonicContext } = eng;
    eng.reset(tectonicContext);
    eng.setParameters({ silica, temp, gas });
    eng.autoSupply = autoSupply;
    mainAnimRef.current!.reset();

    if (currentMode === "compare") {
      const a = cmpEngineARef.current!;
      const b = cmpEngineBRef.current!;
      const pA = { silica: a.silica, temp: a.temp, gas: a.gas };
      const pB = { silica: b.silica, temp: b.temp, gas: b.gas };
      a.reset(a.tectonicContext);
      a.setParameters(pA);
      cmpAnimARef.current!.reset();
      b.reset(b.tectonicContext);
      b.setParameters(pB);
      cmpAnimBRef.current!.reset();
    } else if (currentMode === "tectonic") {
      const r = tectonicRidgeEngineRef.current!;
      const s = tectonicSubEngineRef.current!;
      r.reset("ridge");
      r.setParameters(PedagogicalData.presets.ridge);
      r.injectMagmaPulse();
      tectonicRidgeAnimRef.current!.reset();
      s.reset("subduction");
      s.setParameters(PedagogicalData.presets.subduction);
      s.injectMagmaPulse();
      tectonicSubAnimRef.current!.reset();
    }
    needsDrawRef.current = true;
    syncUiFromEngines();
  };

  const handleSelectCamera = (cam: CameraPreset) => {
    setCameraPreset(cam);
    mainAnimRef.current!.setCameraPreset(cam);
    needsDrawRef.current = true;
  };

  const handleSelectPreset = (key: PresetKey) => {
    setCurrentPreset(key);
    if (key === "free") {
      mainEngineRef.current!.setTectonicContext("standard");
    } else {
      const p = PedagogicalData.presets[key];
      mainEngineRef.current!.setParameters(p);
    }
    needsDrawRef.current = true;
    syncUiFromEngines();
  };

  const handleUpdateParams = (params: {
    silica: number;
    temp: number;
    gas: number;
  }) => {
    setCurrentPreset("free");
    mainEngineRef.current!.setParameters(params);
    needsDrawRef.current = true;
    syncUiFromEngines();
  };

  const handlePulseMagma = () => {
    mainEngineRef.current!.injectMagmaPulse();
    needsDrawRef.current = true;
    syncUiFromEngines();
  };

  const handlePulseTectonicBoth = () => {
    tectonicRidgeEngineRef.current!.injectMagmaPulse();
    tectonicSubEngineRef.current!.injectMagmaPulse();
    needsDrawRef.current = true;
    setTectonicTelemetry(
      readTectonicTelemetry(
        tectonicRidgeEngineRef.current!,
        tectonicSubEngineRef.current!
      )
    );
  };

  const handleToggleAutoSupply = (checked: boolean) => {
    mainEngineRef.current!.autoSupply = checked;
    syncUiFromEngines();
  };

  const handleUpdateCompareParams = (
    which: "A" | "B",
    params: { silica: number; gas: number; temp: number }
  ) => {
    const eng = which === "A" ? cmpEngineARef.current! : cmpEngineBRef.current!;
    eng.setParameters(params);
    needsDrawRef.current = true;
    setCompareTelemetry(
      readCompareTelemetry(cmpEngineARef.current!, cmpEngineBRef.current!)
    );
  };

  const handleApplyCompareScenario = (scenarioKey: string) => {
    const sc = PedagogicalData.compareScenarios[scenarioKey];
    if (!sc) return;
    cmpEngineARef.current!.reset(sc.a.tectonicContext ?? "standard");
    cmpEngineARef.current!.setParameters(sc.a);
    cmpAnimARef.current!.reset();
    cmpEngineBRef.current!.reset(sc.b.tectonicContext ?? "standard");
    cmpEngineBRef.current!.setParameters(sc.b);
    cmpAnimBRef.current!.reset();
    needsDrawRef.current = true;
    setCompareTelemetry(
      readCompareTelemetry(cmpEngineARef.current!, cmpEngineBRef.current!)
    );
  };

  const handleMainPointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
    dragStateRef.current = { active: true, lastX: e.clientX, lastY: e.clientY };
  };

  const handleMainPointerMove = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!dragStateRef.current.active || !mainCanvasRef.current) return;
    const cvs = mainCanvasRef.current;
    const dx = (e.clientX - dragStateRef.current.lastX) / cvs.clientWidth;
    const dy = (e.clientY - dragStateRef.current.lastY) / cvs.clientHeight;
    dragStateRef.current.lastX = e.clientX;
    dragStateRef.current.lastY = e.clientY;
    const anim = mainAnimRef.current!;
    anim.manualPan.x = Math.max(
      -0.35,
      Math.min(0.35, anim.manualPan.x - dx / anim.cam.zoom)
    );
    anim.manualPan.y = Math.max(
      -0.35,
      Math.min(0.35, anim.manualPan.y - dy / anim.cam.zoom)
    );
    needsDrawRef.current = true;
  };

  const handleMainPointerUp = () => {
    dragStateRef.current.active = false;
  };

  return (
    <div
      className="min-h-screen lg:h-screen lg:overflow-hidden flex flex-col bg-[#0b1118] text-[#e6edf5] select-none"
      data-volcano-state={dashboardTelemetry.state}
      data-eruption-type={dashboardTelemetry.eruptionType}
    >
      <HeaderBar
        currentMode={currentMode}
        onSwitchMode={handleSwitchMode}
        paused={paused}
        onTogglePause={() => setPaused((p) => !p)}
        speed={speed}
        onChangeSpeed={setSpeed}
        showLegends={showLegends}
        onToggleLegends={handleToggleLegends}
        showValues={showValues}
        onToggleValues={handleToggleValues}
        onReset={handleReset}
      />

      <main className="flex-1 grid grid-cols-1 lg:grid-cols-[70%_20%_10%] min-h-0 relative">
        <VisualStage
          currentMode={currentMode}
          cameraPreset={cameraPreset}
          onSelectCamera={handleSelectCamera}
          mainCanvasRef={mainCanvasRef}
          cmpCanvasARef={cmpCanvasARef}
          cmpCanvasBRef={cmpCanvasBRef}
          tectonicRidgeCanvasRef={tectonicRidgeCanvasRef}
          tectonicSubCanvasRef={tectonicSubCanvasRef}
          onMainPointerDown={handleMainPointerDown}
          onMainPointerMove={handleMainPointerMove}
          onMainPointerUp={handleMainPointerUp}
          evalPins={evalPins}
          evalAnswers={evalAnswers}
          onEvalAnswerChange={(pinId, val) =>
            setEvalAnswers((prev) => ({ ...prev, [pinId]: val }))
          }
          quizAnswers={quizAnswers}
          onQuizAnswer={(qi, oi) =>
            setQuizAnswers((prev) => ({ ...prev, [qi]: oi }))
          }
          challengeStatuses={challengeStatuses}
          compareTelemetry={compareTelemetry}
          tectonicTelemetry={tectonicTelemetry}
          onPulseTectonicBoth={handlePulseTectonicBoth}
          onUpdateCompareParams={handleUpdateCompareParams}
          onApplyCompareScenario={handleApplyCompareScenario}
          statusBannerHtml={statusBanner}
          onOpenMicroscope={() => setMicroscopeOpen(true)}
        />

        <ControlPanel
          currentPreset={currentPreset}
          telemetry={controlTelemetry}
          onSelectPreset={handleSelectPreset}
          onUpdateParams={handleUpdateParams}
          onPulseMagma={handlePulseMagma}
          onToggleAutoSupply={handleToggleAutoSupply}
        />

        <ScientificDashboard
          telemetry={dashboardTelemetry}
          seismoCanvasRef={seismoCanvasRef}
        />
      </main>

      <MicroscopeModal
        open={microscopeOpen}
        onClose={() => setMicroscopeOpen(false)}
        renderer={rendererRef.current!}
        simulatedSilica={controlTelemetry.silica}
        simulatedGas={controlTelemetry.gas}
      />
    </div>
  );
}
