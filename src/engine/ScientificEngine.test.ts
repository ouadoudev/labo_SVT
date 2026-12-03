import test from "node:test";
import assert from "node:assert/strict";
import { ScientificEngine } from "./ScientificEngine";
import { PedagogicalData } from "../data/pedagogicalData";

test("viscosity increases with silica and decreases with temperature", () => {
  const eng = new ScientificEngine(1);

  eng.setParameters({ silica: 45, temp: 1200, gas: 1.5 });
  const fluidVisc = eng.viscosityPaS;
  assert.equal(eng.viscosityLabel, "Fluide");

  eng.setParameters({ silica: 68, temp: 1200, gas: 1.5 });
  const highSilicaVisc = eng.viscosityPaS;
  assert.ok(highSilicaVisc > fluidVisc * 100);

  eng.setParameters({ silica: 68, temp: 820, gas: 1.5 });
  const coldHighSilicaVisc = eng.viscosityPaS;
  assert.ok(coldHighSilicaVisc > highSilicaVisc * 10);
  assert.equal(eng.viscosityLabel, "Visqueux");
});

test("geodynamic presets configure expected magma and rock expectations", () => {
  const eng = new ScientificEngine(1);

  eng.setParameters(PedagogicalData.presets.ridge);
  assert.equal(eng.expectedRock, "Basalte");
  assert.ok(eng.degassingEase > 0.5);
  assert.ok(eng.explosivityPotential < 0.35);

  eng.setParameters(PedagogicalData.presets.subduction);
  assert.equal(eng.expectedRock, "Andésite riche en SiO₂ / Dacite");
  assert.ok(eng.degassingEase < 0.1);
  assert.ok(eng.explosivityPotential > 0.7);
});

test("ridge preset leads to effusive eruption and lava flow along slopes", () => {
  const eng = new ScientificEngine(1);
  eng.setParameters(PedagogicalData.presets.ridge);
  eng.injectMagmaPulse();

  for (let i = 0; i < 600; i++) {
    eng.step(0.05);
  }

  assert.equal(eng.eruptionType, "Effusive");
  assert.ok(eng.lavaTotalVolume > 2.0);

  // Mission 1 (Effusive) should succeed
  const mission1 = PedagogicalData.challenges.find((c) => c.id === "c1");
  assert.ok(mission1);
  assert.equal(mission1.check(eng), true);
});

test("subduction preset builds plug, traps gas above 105 MPa, and triggers explosive eruption", () => {
  const eng = new ScientificEngine(1);
  eng.setParameters(PedagogicalData.presets.subduction);
  eng.injectMagmaPulse();

  let sawPlug = false;
  let sawExplosive = false;
  for (let i = 0; i < 900; i++) {
    eng.step(0.05);
    if (eng.plugStrength > 0.25) sawPlug = true;
    if (eng.eruptionType === "Explosive") sawExplosive = true;
  }

  assert.equal(sawPlug, true);
  assert.equal(sawExplosive, true);
  assert.ok(eng.peakPressure >= 105);
  assert.ok(eng.ashEmitted > 8);

  const mission2 = PedagogicalData.challenges.find((c) => c.id === "c2");
  const mission4 = PedagogicalData.challenges.find((c) => c.id === "c4");
  assert.ok(mission2 && mission4);
  assert.equal(mission2.check(eng), true);
  assert.equal(mission4.check(eng), true);
});

test("reset clears accumulated deposits, pressure peaks, and elapsed time", () => {
  const eng = new ScientificEngine(1);
  eng.setParameters(PedagogicalData.presets.ridge);
  eng.injectMagmaPulse();
  for (let i = 0; i < 200; i++) eng.step(0.05);
  assert.ok(eng.timeElapsed > 0);
  assert.ok(eng.lavaTotalVolume > 0);

  eng.reset();
  assert.equal(eng.timeElapsed, 0);
  assert.equal(eng.lavaTotalVolume, 0);
  assert.equal(eng.pressure, 28);
  assert.equal(eng.state, "Calme");
});

test("ridge and subduction presets build distinct geological terrain profiles", () => {
  const eng = new ScientificEngine(1);
  const center = Math.floor(eng.TERRAIN_N / 2);

  // Standard profile has summit cone and trees on both flanks
  assert.equal(eng.tectonicContext, "standard");
  const standardSummit = eng.baseTerrain[center];
  assert.ok(standardSummit > 0.44);

  // Oceanic ridge has lower submarine rift valley and zero vegetation
  eng.setParameters(PedagogicalData.presets.ridge);
  assert.equal(eng.tectonicContext, "ridge");
  const ridgeRift = eng.baseTerrain[center];
  const ridgeFlank = eng.baseTerrain[center - 10];
  assert.ok(ridgeRift < ridgeFlank);
  assert.ok(ridgeRift < standardSummit - 0.15);
  assert.equal(eng.treeHealth.every((h) => h === 0), true);

  // Subduction zone has a deep left oceanic trench, tall central arc cone, and continental vegetation on right
  eng.setParameters(PedagogicalData.presets.subduction);
  assert.equal(eng.tectonicContext, "subduction");
  const trenchMin = Math.min(...Array.from(eng.baseTerrain.slice(15, 40)));
  const rightShelfAvg =
    Array.from(eng.baseTerrain.slice(90, 115)).reduce((a, b) => a + b, 0) / 25;
  assert.ok(trenchMin < rightShelfAvg);
  assert.ok(eng.baseTerrain[center] > ridgeRift + 0.2);
  assert.ok(eng.treeHealth.slice(75, 115).some((h) => h === 1));
  assert.equal(eng.treeHealth.slice(0, 40).every((h) => h === 0), true);

  // Resetting preserves explicit context if provided
  eng.reset("subduction");
  assert.equal(eng.tectonicContext, "subduction");
});
