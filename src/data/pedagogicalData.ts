import type { ScientificEngine, TectonicContext } from "../engine/ScientificEngine";

export type PresetKey = "free" | "ridge" | "subduction";
export type AppMode = "free" | "tectonic" | "challenge" | "compare" | "eval";
export type CameraPreset = "global" | "cutaway" | "chamber" | "crater";
export type RockViewMode = "simulated" | "basalt" | "andesite";

export interface GeodynamicPreset {
  name: string;
  desc: string;
  silica: number;
  temp: number;
  gas: number;
  tectonicContext: TectonicContext;
}

export interface ChallengeMission {
  id: string;
  title: string;
  desc: string;
  check: (eng: ScientificEngine) => boolean;
}

export interface EvalStructurePin {
  id: number;
  name: string;
  rx: number;
  ry: number;
}

export interface QuizQuestion {
  q: string;
  options: string[];
  answer: number;
  explain: string;
}

export interface CompareScenario {
  label: string;
  a: { silica: number; temp: number; gas: number; tectonicContext?: TectonicContext };
  b: { silica: number; temp: number; gas: number; tectonicContext?: TectonicContext };
}

export interface TectonicComparisonRow {
  criterion: string;
  ridge: string;
  subduction: string;
}

export const PedagogicalData = {
  presets: {
    free: {
      name: "Mode libre",
      desc: "Choix indépendant des paramètres du magma.",
      silica: 50,
      temp: 1150,
      gas: 1.8,
      tectonicContext: "standard",
    },
    ridge: {
      name: "Dorsale océanique",
      desc: "Magma basaltique fluide, pauvre en silice, dégazage aisé.",
      silica: 47,
      temp: 1190,
      gas: 1.3,
      tectonicContext: "ridge",
    },
    subduction: {
      name: "Zone de subduction",
      desc: "Magma plus siliceux et visqueux, riche en gaz dissous.",
      silica: 64,
      temp: 850,
      gas: 5.1,
      tectonicContext: "subduction",
    },
  } satisfies Record<PresetKey, GeodynamicPreset>,

  tectonicComparison: [
    {
      criterion: "Mouvement des plaques",
      ridge: "Divergence (écartement ↔)",
      subduction: "Convergence (enfoncement →←)",
    },
    {
      criterion: "Origine du magma",
      ridge: "Remontée du manteau sous le rift",
      subduction: "Hydratation (H₂O) & fusion du manteau",
    },
    {
      criterion: "Silice & Température",
      ridge: "47 % SiO₂ · ~1190 °C (fluide)",
      subduction: "64 % SiO₂ · ~850 °C (visqueux)",
    },
    {
      criterion: "Gaz & Éruption",
      ridge: "Dégazage facile · Effusive (pillow lavas)",
      subduction: "Gaz piégés + bouchon · Explosive",
    },
    {
      criterion: "Roche formée",
      ridge: "Basalte (croûte océanique)",
      subduction: "Andésite (arc volcanique)",
    },
  ] satisfies TectonicComparisonRow[],

  challenges: [
    {
      id: "c1",
      title: "Mission 1 : Déclencher une éruption effusive",
      desc: "Réglez les paramètres pour observer un débordement fluide de lave incandescente sur les pentes sans explosion violente.",
      check: (eng) => eng.eruptionType === "Effusive" && eng.lavaTotalVolume > 2.2,
    },
    {
      id: "c2",
      title: "Mission 2 : Déclencher une éruption explosive",
      desc: "Créez les conditions d'un bouchon magmatique, d'une forte pression et d'une explosion avec panache de cendres et nuées ardentes.",
      check: (eng) => eng.eruptionType === "Explosive" && eng.ashEmitted > 8,
    },
    {
      id: "c3",
      title: "Mission 3 : Favoriser la formation du basalte",
      desc: "Simulez un magma pauvre en silice refroidissant en coulée de lave sombre à texture microlithique.",
      check: (eng) => eng.silica <= 52 && eng.cooledRockVolume > 1.2,
    },
    {
      id: "c4",
      title: "Mission 4 : Piéger les gaz par la viscosité",
      desc: "Obtenez une pression supérieure à 105 MPa avant rupture grâce à un magma visqueux riche en gaz.",
      check: (eng) => eng.peakPressure >= 105 && eng.viscosityPaS >= 50000,
    },
    {
      id: "c5",
      title: "Mission 5 : Observer un comportement intermédiaire",
      desc: "Choisissez des paramètres intermédiaires pour obtenir simultanément des coulées lentes et des projections modérées.",
      check: (eng) => eng.eruptionType === "Intermédiaire" && eng.state === "Éruption",
    },
  ] satisfies ChallengeMission[],

  evalStructures: [
    { id: 1, name: "Chambre magmatique", rx: 0.5, ry: 0.85 },
    { id: 2, name: "Cheminée volcanique", rx: 0.5, ry: 0.6 },
    { id: 3, name: "Bouchon magmatique / Zone sommitale", rx: 0.5, ry: 0.34 },
    { id: 4, name: "Cratère", rx: 0.5, ry: 0.25 },
    { id: 5, name: "Fissure secondaire (dyke)", rx: 0.39, ry: 0.61 },
    { id: 6, name: "Couches géologiques", rx: 0.22, ry: 0.75 },
    { id: 7, name: "Coulée de lave / Dépôt volcanique", rx: 0.32, ry: 0.42 },
  ] satisfies EvalStructurePin[],

  evalOptions: [
    "Chambre magmatique",
    "Cheminée volcanique",
    "Bouchon magmatique / Zone sommitale",
    "Cratère",
    "Fissure secondaire (dyke)",
    "Couches géologiques",
    "Coulée de lave / Dépôt volcanique",
  ],

  quizQuestions: [
    {
      q: "Pourquoi un magma riche en silice et en gaz favorise-t-il une éruption explosive ?",
      options: [
        "Sa forte viscosité empêche les bulles de gaz de s'échapper, ce qui augmente fortement la pression.",
        "Il est tellement fluide qu'il s'écoule trop vite vers la mer.",
        "Il ne contient jamais de bulles de gaz dans la chambre magmatique.",
      ],
      answer: 0,
      explain:
        "La silice forme des chaînes qui rendent le magma visqueux. Les gaz restent piégés, la pression monte jusqu'à fracturer brutalement le bouchon.",
    },
    {
      q: "Quelle roche volcanique est typiquement associée au magma fluide pauvre en silice des dorsales ?",
      options: ["Le granite", "Le basalte", "Le calcaire"],
      answer: 1,
      explain:
        "Le basalte est une roche volcanique sombre à texture microlithique issue d'un magma pauvre en silice (~45-52 %).",
    },
    {
      q: "Quel indicateur annonce souvent une éruption explosive imminente lorsque le conduit est bouché ?",
      options: [
        "La disparition totale des gaz et la baisse de température à 0 °C.",
        "L'augmentation de la pression, le gonflement de l'édifice et des micro-séismes.",
        "Le refroidissement immédiat de toute la chambre magmatique.",
      ],
      answer: 1,
      explain:
        "L'accumulation de gaz sous un bouchon déforme le sol et provoque des fractures générant des micro-séismes.",
    },
  ] satisfies QuizQuestion[],

  compareScenarios: {
    diffVisc: {
      label: "Même température (1020 °C), viscosités différentes",
      a: { silica: 46, temp: 1020, gas: 2.8, tectonicContext: "standard" },
      b: { silica: 66, temp: 1020, gas: 2.8, tectonicContext: "standard" },
    },
    diffGas: {
      label: "Même viscosité (SiO₂ 58%, 960°C), gaz différents",
      a: { silica: 58, temp: 960, gas: 0.9, tectonicContext: "standard" },
      b: { silica: 58, temp: 960, gas: 5.5, tectonicContext: "standard" },
    },
    basaltVsAndesite: {
      label: "Magma basaltique (dorsale) vs Magma andésitique (subduction)",
      a: { silica: 47, temp: 1190, gas: 1.3, tectonicContext: "ridge" },
      b: { silica: 64, temp: 850, gas: 5.1, tectonicContext: "subduction" },
    },
  } as Record<string, CompareScenario>,
};
