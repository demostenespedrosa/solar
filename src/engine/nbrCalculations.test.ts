import { describe, expect, it } from 'vitest';
import { PRESET_PROJECTS } from '../data/catalog';
import { autoDesignFromBill, autoFixNBRCompliance, calculateProjectNBR, sizeConduit } from './nbrCalculations';

describe('NBR 16690 / NBR 5410 Solar Engineering Engine', () => {
  it('validates Residential 6.6 kWp preset without critical errors', () => {
    const res = calculateProjectNBR(PRESET_PROJECTS.res5k.config);
    expect(res.totalModules).toBe(12);
    expect(res.totalDcPowerKwp).toBeCloseTo(6.6, 2);
    expect(res.overallStatus).toBe('ok');
    expect(res.acSizing.breakerPoles).toBe(2);
    expect(res.acSizing.breakerRatingA).toBeGreaterThanOrEqual(32);
    expect(res.acSizing.cableAmpacityCorrectedA).toBeGreaterThanOrEqual(res.acSizing.breakerRatingA);
    expect(res.acSizing.conduitFillPct).toBeLessThanOrEqual(40);
    expect(res.estimatedMonthlySavingsBrl).toBeGreaterThan(400);
  });

  it('auto-designs a compliant Brazilian system from electricity bill (R$ 900)', () => {
    const cfg = autoDesignFromBill(PRESET_PROJECTS.res5k.config, 900, 'bh', 'bifasico', 'string');
    const res = calculateProjectNBR(cfg);
    expect(res.overallStatus).not.toBe('error');
    expect(res.totalModules).toBeGreaterThanOrEqual(8);
    expect(res.estimatedMonthlySavingsBrl).toBeGreaterThan(500);
  });

  it('1-click auto-fix resolves Voc overvoltage cleanly', () => {
    const broken = structuredClone(PRESET_PROJECTS.res5k.config);
    broken.strings[0].modulesInSeries = 15; // Triggers Voc error
    expect(calculateProjectNBR(broken).overallStatus).toBe('error');

    const fixed = autoFixNBRCompliance(broken);
    expect(calculateProjectNBR(fixed).overallStatus).not.toBe('error');
  });

  it('flags Voc overvoltage error at cold temperature per NBR 16690', () => {
    const cfg = structuredClone(PRESET_PROJECTS.res5k.config);
    cfg.strings[0].modulesInSeries = 14; // 14 * 49.6V > 600V max inverter
    const res = calculateProjectNBR(cfg);
    expect(res.overallStatus).toBe('error');
    expect(res.diagnostics.some((d) => d.id.startsWith('voc-max-'))).toBe(true);
  });

  it('requires gPV fuse when 3 parallel strings exceed module max series fuse', () => {
    const cfg = structuredClone(PRESET_PROJECTS.com15k.config);
    cfg.strings[0].parallelStrings = 3;
    const res = calculateProjectNBR(cfg);
    expect(res.stringResults[0].fuseRequired).toBe(true);
    expect(res.stringResults[0].recommendedFuseA).toBeGreaterThanOrEqual(20);
  });

  it('supports three-phase commercial 15 kW system accurately', () => {
    const res = calculateProjectNBR(PRESET_PROJECTS.com15k.config);
    expect(res.acSizing.breakerPoles).toBe(3);
    expect(res.acSizing.operatingVoltageV).toBe(380);
    expect(res.acSizing.spdClass).toBe('Classe I+II');
    expect(res.acSizing.conduitFillPct).toBeLessThanOrEqual(40);
  });

  it('supports microinverter topology cleanly', () => {
    const res = calculateProjectNBR(PRESET_PROJECTS.micro4k.config);
    expect(res.totalModules).toBe(8);
    expect(res.totalAcPowerKw).toBe(4);
    expect(res.overallStatus).toBe('ok');
  });

  it('enforces NBR 5410 max 40% conduit fill for >= 3 conductors', () => {
    const conduit = sizeConduit([4.8, 4.8, 4.8, 4.8, 4.8]);
    expect(conduit.fillPct).toBeLessThanOrEqual(40);
    expect(conduit.nominalMm).toBeGreaterThanOrEqual(20);
  });
});
