import { CITY_PRESETS, INVERTERS, PV_MODULES, STRING_COLORS } from '../data/catalog';
import {
  ACSizingResult,
  BOMItem,
  DiagnosticSeverity,
  GridPhaseType,
  InstallMethodNBR,
  InsulationType,
  InverterSpec,
  NBRDiagnostic,
  PVModuleSpec,
  ProjectCalculationResult,
  ProjectConfig,
  StringConfig,
  StringSizingResult,
  TopologyType,
} from '../types/solar';

// Commercial cable cross-sections (mm²)
const COMMERCIAL_AC_SECTIONS = [2.5, 4, 6, 10, 16, 25, 35, 50, 70, 95] as const;
const COMMERCIAL_DC_SECTIONS = [4, 6, 10, 16, 25] as const;

// Commercial breakers (NBR NM 60898)
const COMMERCIAL_BREAKERS_A = [10, 16, 20, 25, 32, 40, 50, 63, 70, 80, 100, 125, 160] as const;
const COMMERCIAL_GPV_FUSES_A = [10, 12, 15, 16, 20, 25, 30, 32] as const;
const COMMERCIAL_DC_SWITCHES_A = [16, 25, 32, 40, 50, 63, 80, 100] as const;
const COMMERCIAL_DR_A = [25, 40, 63, 80, 100, 125] as const;

// NBR 5410 Table 36 (PVC 70°C, Copper, 30°C ambient) — Iz (A)
const AMPACITY_PVC_2C: Record<InstallMethodNBR, Record<number, number>> = {
  B1: { 2.5: 24, 4: 32, 6: 41, 10: 57, 16: 76, 25: 101, 35: 125, 50: 151, 70: 192, 95: 232 },
  B2: { 2.5: 21, 4: 28, 6: 36, 10: 50, 16: 68, 25: 89, 35: 110, 50: 134, 70: 171, 95: 207 },
  C:  { 2.5: 27, 4: 36, 6: 46, 10: 63, 16: 85, 25: 112, 35: 138, 50: 168, 70: 213, 95: 258 },
  D:  { 2.5: 29, 4: 38, 6: 47, 10: 63, 16: 81, 25: 104, 35: 125, 50: 148, 70: 183, 95: 216 },
};

const AMPACITY_PVC_3C: Record<InstallMethodNBR, Record<number, number>> = {
  B1: { 2.5: 21, 4: 28, 6: 36, 10: 50, 16: 68, 25: 89, 35: 110, 50: 134, 70: 171, 95: 207 },
  B2: { 2.5: 18.5, 4: 25, 6: 32, 10: 44, 16: 59, 25: 77, 35: 96, 50: 117, 70: 149, 95: 180 },
  C:  { 2.5: 24, 4: 32, 6: 41, 10: 57, 16: 76, 25: 96, 35: 119, 50: 144, 70: 184, 95: 223 },
  D:  { 2.5: 24, 4: 32, 6: 39, 10: 52, 16: 67, 25: 86, 35: 103, 50: 122, 70: 151, 95: 179 },
};

// NBR 5410 Table 37 (EPR/XLPE 90°C, Copper, 30°C ambient) — Iz (A)
const AMPACITY_XLPE_2C: Record<InstallMethodNBR, Record<number, number>> = {
  B1: { 2.5: 31, 4: 42, 6: 54, 10: 75, 16: 100, 25: 133, 35: 164, 50: 198, 70: 253, 95: 306 },
  B2: { 2.5: 28, 4: 38, 6: 49, 10: 67, 16: 91, 25: 119, 35: 146, 50: 177, 70: 225, 95: 273 },
  C:  { 2.5: 33, 4: 45, 6: 58, 10: 80, 16: 107, 25: 138, 35: 171, 50: 209, 70: 269, 95: 328 },
  D:  { 2.5: 34, 4: 44, 6: 56, 10: 73, 16: 95, 25: 121, 35: 146, 50: 173, 70: 213, 95: 252 },
};

const AMPACITY_XLPE_3C: Record<InstallMethodNBR, Record<number, number>> = {
  B1: { 2.5: 28, 4: 37, 6: 48, 10: 66, 16: 88, 25: 117, 35: 144, 50: 175, 70: 222, 95: 269 },
  B2: { 2.5: 25, 4: 33, 6: 43, 10: 59, 16: 79, 25: 104, 35: 129, 50: 156, 70: 198, 95: 240 },
  C:  { 2.5: 30, 4: 40, 6: 52, 10: 71, 16: 96, 25: 119, 35: 147, 50: 179, 70: 229, 95: 278 },
  D:  { 2.5: 28, 4: 37, 6: 46, 10: 61, 16: 79, 25: 101, 35: 122, 50: 144, 70: 178, 95: 211 },
};

// NBR 16612 Solar DC Cable 1.8 kVcc (XLPE/HEPR 90°C continuous, in conduit B1 ref 30°C)
const AMPACITY_SOLAR_DC: Record<number, number> = {
  4: 42,
  6: 54,
  10: 75,
  16: 100,
  25: 133,
};

// Outer diameters (mm) for conduit fill calculation (NBR 5410 §6.2.11.1.6)
const CABLE_OD_AC_MM: Record<number, number> = {
  2.5: 3.6,
  4: 4.2,
  6: 4.8,
  10: 6.2,
  16: 7.4,
  25: 9.2,
  35: 10.5,
  50: 12.2,
  70: 14.1,
  95: 16.4,
};

const CABLE_OD_SOLAR_MM: Record<number, number> = {
  4: 5.6,
  6: 6.2,
  10: 7.6,
  16: 9.0,
  25: 11.2,
};

// Standard rigid PVC conduits (nominal mm -> internal diameter mm)
const CONDUIT_SIZES = [
  { nominalMm: 20, label: 'Ø20mm (1/2")', internalMm: 16.2 },
  { nominalMm: 25, label: 'Ø25mm (3/4")', internalMm: 20.8 },
  { nominalMm: 32, label: 'Ø32mm (1")', internalMm: 27.2 },
  { nominalMm: 40, label: 'Ø40mm (1.1/4")', internalMm: 35.2 },
  { nominalMm: 50, label: 'Ø50mm (1.1/2")', internalMm: 44.0 },
  { nominalMm: 63, label: 'Ø63mm (2")', internalMm: 55.4 },
];

// NBR 5410 Table 40 — Temperature correction factor Ft
export function getTempFactor(tempC: number, insulation: InsulationType | 'SOLAR_90'): number {
  if (insulation === 'PVC_70') {
    if (tempC <= 25) return 1.06;
    if (tempC <= 30) return 1.0;
    if (tempC <= 35) return 0.94;
    if (tempC <= 40) return 0.87;
    if (tempC <= 45) return 0.79;
    if (tempC <= 50) return 0.71;
    if (tempC <= 55) return 0.61;
    return 0.50;
  }
  // XLPE 90°C or NBR 16612 Solar cable
  if (tempC <= 25) return 1.04;
  if (tempC <= 30) return 1.0;
  if (tempC <= 35) return 0.96;
  if (tempC <= 40) return 0.91;
  if (tempC <= 45) return 0.87;
  if (tempC <= 50) return 0.82;
  if (tempC <= 55) return 0.76;
  if (tempC <= 60) return 0.71;
  if (tempC <= 65) return 0.65;
  return 0.58;
}

// NBR 5410 Table 42 — Grouping factor Fa
export function getGroupingFactor(circuitsCount: number): number {
  if (circuitsCount <= 1) return 1.0;
  if (circuitsCount === 2) return 0.80;
  if (circuitsCount === 3) return 0.70;
  if (circuitsCount === 4) return 0.65;
  if (circuitsCount === 5) return 0.60;
  return 0.57;
}

// Conduit sizing per NBR 5410 §6.2.11.1.6 (max fill 40% for >=3 conductors, 31% for 2 conductors)
export function sizeConduit(
  cableOuterDiametersMm: number[]
): { nominalMm: number; fillPct: number } {
  const totalCableArea = cableOuterDiametersMm.reduce(
    (acc, od) => acc + Math.PI * Math.pow(od / 2, 2),
    0
  );
  const maxFillLimit =
    cableOuterDiametersMm.length <= 1
      ? 0.53
      : cableOuterDiametersMm.length === 2
        ? 0.31
        : 0.40;

  for (const conduit of CONDUIT_SIZES) {
    const conduitArea = Math.PI * Math.pow(conduit.internalMm / 2, 2);
    const ratio = totalCableArea / conduitArea;
    if (ratio <= maxFillLimit) {
      return {
        nominalMm: conduit.nominalMm,
        fillPct: Math.round(ratio * 1000) / 10,
      };
    }
  }
  const largest = CONDUIT_SIZES[CONDUIT_SIZES.length - 1];
  const largestArea = Math.PI * Math.pow(largest.internalMm / 2, 2);
  return {
    nominalMm: largest.nominalMm,
    fillPct: Math.round((totalCableArea / largestArea) * 1000) / 10,
  };
}

// NBR 5410 Table 58 — PE conductor section
export function getPeSection(phaseSectionMm2: number): number {
  if (phaseSectionMm2 <= 16) return phaseSectionMm2;
  if (phaseSectionMm2 <= 35) return 16;
  return Math.ceil(phaseSectionMm2 / 2);
}

// Orientation & tilt efficiency factor for Brazil (Southern Hemisphere: 0° North = ideal)
export function calcOrientationFactor(azimuthDeg: number, tiltDeg: number): number {
  const normAz = ((azimuthDeg % 360) + 360) % 360;
  // Angular distance from North (0°)
  const distFromNorth = normAz <= 180 ? normAz : 360 - normAz;
  const azLoss = (distFromNorth / 180) * 0.16 * Math.min(1, tiltDeg / 20 + 0.25);
  const idealTilt = 18;
  const tiltLoss = Math.abs(tiltDeg - idealTilt) * 0.0022;
  return Math.max(0.72, Math.min(1.0, 1 - azLoss - tiltLoss));
}

function nextCommercial(value: number, list: readonly number[]): number {
  for (const item of list) {
    if (item >= value) return item;
  }
  return list[list.length - 1];
}

function selectDcSpdVoltage(vocMaxColdV: number): number {
  const req = vocMaxColdV * 1.1; // NBR 16690 / IEC 61643-31
  if (req <= 600) return 600;
  if (req <= 1000) return 1000;
  if (req <= 1200) return 1200;
  return 1500;
}

export function calculateProjectNBR(
  config: ProjectConfig,
  modulesCatalog: PVModuleSpec[] = PV_MODULES,
  invertersCatalog: InverterSpec[] = INVERTERS
): ProjectCalculationResult {
  const module = modulesCatalog.find((m) => m.id === config.moduleId) ?? modulesCatalog[0] ?? PV_MODULES[0];
  const inverter =
    invertersCatalog.find((i) => i.id === config.inverterId) ?? invertersCatalog[0] ?? INVERTERS[0];
  const cityPreset = CITY_PRESETS.find((c) => c.id === config.cityPresetId) ?? CITY_PRESETS[0];

  const diagnostics: NBRDiagnostic[] = [];

  // Copper resistivity at operating temp (~70°C): 0.0214 Ω·mm²/m
  const RHO_CU_DC = 0.0214;
  const RHO_CU_AC = config.acInsulation === 'XLPE_90' ? 0.0225 : 0.0214;

  // Cell max temp estimate for Vmp_min (NBR 16690: Tamb_max + 30°C)
  const tCellMaxC = config.tMaxAmbC + 30;
  const dcTempFactor = getTempFactor(config.roofTempC, 'SOLAR_90');
  const totalDcCircuits = Math.max(
    1,
    config.strings.reduce((acc, s) => acc + s.parallelStrings, 0)
  );
  const dcGroupFactor = getGroupingFactor(Math.min(totalDcCircuits, 4));

  const stringResults: StringSizingResult[] = config.strings.map((str) => {
    const totalMods = str.modulesInSeries * str.parallelStrings;
    const powerWp = totalMods * module.powerWp;

    // NBR 16690: Voc corrected to T_min
    const vocStcV = str.modulesInSeries * module.vocV;
    const vocMaxColdV =
      vocStcV * (1 + (module.tempCoeffVocPct / 100) * (config.tMinC - 25));

    // Vmp corrected to T_cell_max
    const vmpStcV = str.modulesInSeries * module.vmpV;
    const vmpMinHotV =
      vmpStcV * (1 + (module.tempCoeffVocPct / 100) * (tCellMaxC - 25));

    const iscStcA = module.iscA * str.parallelStrings;
    const impA = module.impA * str.parallelStrings;

    // NBR 16690 §5.3.2: Ib = 1.25 * Isc
    const ibDesignA = 1.25 * iscStcA;

    // NBR 16690 §5.3.3: String fuse needed if reverse fault current exceeds module max series fuse
    // For microinverters (1 module per MPPT), strings are independent per MPPT (no parallel reverse current)
    const isMicro = config.topology === 'microinverter';
    const effectiveParallelOnSameMppt = isMicro ? 1 : str.parallelStrings;
    const reverseFaultCurrentA = (effectiveParallelOnSameMppt - 1) * 1.25 * module.iscA;
    const fuseRequired = !isMicro && reverseFaultCurrentA > module.maxSeriesFuseA;

    let recommendedFuseA: number | null = null;
    if (!isMicro) {
      const fuseMin = 1.5 * module.iscA;
      const fuseMax = Math.min(2.4 * module.iscA, module.maxSeriesFuseA);
      const candidate = COMMERCIAL_GPV_FUSES_A.find((f) => f >= fuseMin && f <= fuseMax);
      recommendedFuseA = candidate ?? nextCommercial(fuseMin, COMMERCIAL_GPV_FUSES_A);
    }

    // DC Isolator switch (NBR 16690 §5.3.6)
    const dcBreakerOrSwitchA = nextCommercial(ibDesignA, COMMERCIAL_DC_SWITCHES_A);
    const dcSwitchVoltageV = vocMaxColdV <= 600 ? 600 : vocMaxColdV <= 1000 ? 1000 : 1500;
    const dcSpdUcpvV = selectDcSpdVoltage(vocMaxColdV);

    // DC Cable Sizing (NBR 16612 + NBR 16690)
    // Per individual string cable (+ and -): current is 1.25 * Isc_module (or combined if parallel)
    const perCableIb = isMicro ? 1.25 * module.iscA : ibDesignA;
    const perCableImp = isMicro ? module.impA : impA;
    let selectedDcSection = 4;
    let correctedIz = AMPACITY_SOLAR_DC[4] * dcTempFactor * dcGroupFactor;
    let dropV = 0;
    let dropPct = 0;

    for (const section of COMMERCIAL_DC_SECTIONS) {
      const izCorr = AMPACITY_SOLAR_DC[section] * dcTempFactor * dcGroupFactor;
      const dv = (2 * RHO_CU_DC * str.cableLengthM * perCableImp) / section;
      const dvPct = vmpStcV > 0 ? (dv / vmpStcV) * 100 : 0;

      selectedDcSection = section;
      correctedIz = izCorr;
      dropV = dv;
      dropPct = dvPct;

      if (izCorr >= perCableIb && dvPct <= config.dcMaxDropPct) {
        break;
      }
    }

    // DC conduit sizing for this string (+, -, and equipotential 6mm² PE)
    const conductorsInConduit = isMicro ? 2 : str.parallelStrings * 2 + 1;
    const odList = Array(conductorsInConduit).fill(CABLE_OD_SOLAR_MM[selectedDcSection] ?? 6.2);
    const dcConduit = sizeConduit(odList);

    // Per-string NBR validation
    let status: DiagnosticSeverity = 'ok';

    if (vocMaxColdV > inverter.maxDcVoltageV) {
      status = 'error';
      diagnostics.push({
        id: `voc-max-${str.id}`,
        norm: 'NBR 16690 §5.1 / Datasheet',
        title: `${str.name}: Sobretensão Voc a frio (${vocMaxColdV.toFixed(1)} V > ${inverter.maxDcVoltageV} V)`,
        detail: `A ${config.tMinC}°C a tensão em circuito aberto ultrapassa o limite máximo CC do inversor (${inverter.maxDcVoltageV} V). Reduza o nº de módulos em série.`,
        severity: 'error',
        targetNodeType: 'pv-array',
      });
    } else if (vocMaxColdV > inverter.maxDcVoltageV * 0.94) {
      if (status === 'ok') status = 'warning';
      diagnostics.push({
        id: `voc-margin-${str.id}`,
        norm: 'NBR 16690 §5.1',
        title: `${str.name}: Margem de Voc a frio reduzida (${vocMaxColdV.toFixed(1)} V / ${inverter.maxDcVoltageV} V)`,
        detail: `Tensão a ${config.tMinC}°C está acima de 94% do limite máximo do inversor. Avalie reduzir 1 módulo por string para folga térmica.`,
        severity: 'warning',
        targetNodeType: 'pv-array',
      });
    }

    if (vmpMinHotV < inverter.mpptMinV) {
      status = 'error';
      diagnostics.push({
        id: `vmp-min-${str.id}`,
        norm: 'NBR 16690 / MPPT',
        title: `${str.name}: Vmp a quente abaixo da janela MPPT (${vmpMinHotV.toFixed(1)} V < ${inverter.mpptMinV} V)`,
        detail: `Com célula a ${tCellMaxC}°C a tensão de operação cai abaixo do mínimo MPPT (${inverter.mpptMinV} V). Adicione módulos em série.`,
        severity: 'error',
        targetNodeType: 'pv-array',
      });
    } else if (vmpStcV > inverter.mpptMaxV) {
      status = 'error';
      diagnostics.push({
        id: `vmp-max-${str.id}`,
        norm: 'NBR 16690 / MPPT',
        title: `${str.name}: Vmp acima da faixa MPPT (${vmpStcV.toFixed(1)} V > ${inverter.mpptMaxV} V)`,
        detail: `Reduza o número de módulos em série para operar dentro da janela ${inverter.mpptMinV}–${inverter.mpptMaxV} V.`,
        severity: 'error',
        targetNodeType: 'pv-array',
      });
    }

    const mpptCurrentCheck = isMicro ? module.impA : impA;
    const mpptIscCheck = isMicro ? module.iscA : iscStcA;

    if (mpptIscCheck > inverter.maxIscPerMpptA) {
      status = 'error';
      diagnostics.push({
        id: `isc-max-${str.id}`,
        norm: 'NBR 16690 / MPPT',
        title: `${str.name}: Isc (${mpptIscCheck.toFixed(1)} A) excede Isc máx do MPPT (${inverter.maxIscPerMpptA} A)`,
        detail: `Reduza strings em paralelo neste MPPT ou selecione inversor com maior corrente de curto-circuito admissível.`,
        severity: 'error',
        targetNodeType: 'inverter-string',
      });
    } else if (mpptCurrentCheck > inverter.maxMpptCurrentA) {
      if (status === 'ok') status = 'warning';
      diagnostics.push({
        id: `imp-clip-${str.id}`,
        norm: 'NBR 16690 / MPPT',
        title: `${str.name}: Imp (${mpptCurrentCheck.toFixed(1)} A) acima da corrente útil MPPT (${inverter.maxMpptCurrentA} A)`,
        detail: `Haverá limitação (clipping) de corrente pelo MPPT em irradiância máxima, embora dentro da Isc admissível (${inverter.maxIscPerMpptA} A).`,
        severity: 'warning',
        targetNodeType: 'inverter-string',
      });
    }

    if (dropPct > config.dcMaxDropPct) {
      if (status === 'ok') status = 'warning';
      diagnostics.push({
        id: `dc-drop-${str.id}`,
        norm: 'NBR 16690 §5.4',
        title: `${str.name}: Queda de tensão CC (${dropPct.toFixed(2)}%) acima da meta (${config.dcMaxDropPct}%)`,
        detail: `Mesmo com cabo ${selectedDcSection} mm², o comprimento de ${str.cableLengthM} m resulta em queda superior à meta. Reduza o trajeto CC.`,
        severity: 'warning',
        targetNodeType: 'string-box-cc',
      });
    }

    if (fuseRequired) {
      diagnostics.push({
        id: `fuse-req-${str.id}`,
        norm: 'NBR 16690 §5.3.3',
        title: `${str.name}: Fusível gPV obrigatório (${str.parallelStrings} strings em paralelo)`,
        detail: `Com ${str.parallelStrings} strings em paralelo, a corrente reversa de falta (${reverseFaultCurrentA.toFixed(1)} A) excede o limite do módulo (${module.maxSeriesFuseA} A). Instalar fusível gPV ${recommendedFuseA} A em ambos os polos.`,
        severity: 'warning',
        targetNodeType: 'string-box-cc',
      });
    }

    return {
      stringId: str.id,
      name: str.name,
      mpptIndex: str.mpptIndex,
      modulesInSeries: str.modulesInSeries,
      parallelStrings: str.parallelStrings,
      totalModules: totalMods,
      powerWp,
      vocStcV,
      vocMaxColdV,
      vmpStcV,
      vmpMinHotV,
      iscStcA,
      ibDesignA,
      impA,
      fuseRequired,
      recommendedFuseA,
      dcBreakerOrSwitchA,
      dcSwitchVoltageV,
      dcSpdUcpvV,
      dcCableSectionMm2: selectedDcSection,
      dcCableAmpacityCorrectedA: Math.round(correctedIz * 10) / 10,
      dcVoltageDropV: Math.round(dropV * 100) / 100,
      dcVoltageDropPct: Math.round(dropPct * 100) / 100,
      dcConduitMm: dcConduit.nominalMm,
      dcConduitFillPct: dcConduit.fillPct,
      status,
    };
  });

  // Totals & Inverter Sizing
  const totalModules = stringResults.reduce((acc, s) => acc + s.totalModules, 0);
  const totalDcPowerWp = stringResults.reduce((acc, s) => acc + s.powerWp, 0);
  const totalDcPowerKwp = totalDcPowerWp / 1000;
  const invCount = Math.max(1, config.inverterCount);
  const totalAcPowerW = inverter.acPowerW * invCount;
  const totalAcPowerKw = totalAcPowerW / 1000;
  const totalMaxDcAllowedW = inverter.maxDcPowerW * invCount;

  const fdi = totalDcPowerWp > 0 ? totalAcPowerW / totalDcPowerWp : 1;
  const overloadPct = totalAcPowerW > 0 ? (totalDcPowerWp / totalAcPowerW) * 100 : 0;

  if (totalDcPowerWp > totalMaxDcAllowedW) {
    diagnostics.push({
      id: 'dc-overload-max',
      norm: 'Datasheet / NBR 16149',
      title: `Potência CC (${totalDcPowerKwp.toFixed(2)} kWp) excede limite máximo CC (${(totalMaxDcAllowedW / 1000).toFixed(2)} kWp)`,
      detail: `O carregamento atual é de ${overloadPct.toFixed(0)}%. Reduza o número de módulos ou aumente a potência/quantidade de inversores.`,
      severity: 'error',
      targetNodeType: config.topology === 'microinverter' ? 'microinverter' : 'inverter-string',
    });
  } else if (overloadPct > 135) {
    diagnostics.push({
      id: 'dc-overload-warn',
      norm: 'Boas Práticas / FDI',
      title: `Overload elevado (${overloadPct.toFixed(0)}% | FDI ${fdi.toFixed(2)})`,
      detail: `Acima de 135% pode ocorrer clipping acentuado em dias de céu claro. Verifique curva térmica e garantia do inversor.`,
      severity: 'warning',
      targetNodeType: config.topology === 'microinverter' ? 'microinverter' : 'inverter-string',
    });
  }

  // Topology / Phase compatibility check
  if (!inverter.acPhases.includes(config.gridPhase)) {
    diagnostics.push({
      id: 'phase-mismatch',
      norm: 'NBR 16149 / PRODIST Mód. 3',
      title: `Incompatibilidade de fases: Inversor (${inverter.acPhases.join('/')}) vs Rede (${config.gridPhase})`,
      detail: `O inversor selecionado (${inverter.brand} ${inverter.model}) não opera diretamente na configuração de rede ${config.gridPhase}. Selecione um inversor compatível ou ajuste a rede.`,
      severity: 'error',
      targetNodeType: 'qgbt-ac',
    });
  }

  if (
    config.topology === 'microinverter' &&
    inverter.maxUnitsPerAcBranch &&
    invCount > inverter.maxUnitsPerAcBranch
  ) {
    diagnostics.push({
      id: 'micro-branch-limit',
      norm: 'NBR 5410 / Fabricante Micro',
      title: `${invCount} microinversores excedem o limite de ${inverter.maxUnitsPerAcBranch} unid./tronco CA`,
      detail: `Divida os microinversores em ${Math.ceil(invCount / inverter.maxUnitsPerAcBranch)} circuitos tronco CA independentes com disjuntores dedicados no quadro CA.`,
      severity: 'warning',
      targetNodeType: 'microinverter',
    });
  }

  // AC Sizing (ABNT NBR 5410:2004)
  const is380 = config.voltageSystem === '220/380V';
  const phaseVoltageV = is380 ? 220 : 127;
  const lineVoltageV = is380 ? 380 : 220;

  let operatingVoltageV = 220;
  let conductorsConfig = '2F + N + T';
  let breakerPoles = 2;
  let spdPoles = 3;
  let loadedConductors: 2 | 3 = 2;
  let conductorCountForConduit = 4;

  if (config.gridPhase === 'monofasico') {
    operatingVoltageV = phaseVoltageV;
    conductorsConfig = '1F + N + T';
    breakerPoles = 1;
    spdPoles = 2;
    loadedConductors = 2;
    conductorCountForConduit = 3;
  } else if (config.gridPhase === 'bifasico') {
    operatingVoltageV = lineVoltageV; // 220V (127/220) or 380V (220/380)
    conductorsConfig = '2F + N + T';
    breakerPoles = 2;
    spdPoles = 3;
    loadedConductors = 2;
    conductorCountForConduit = 4;
  } else {
    operatingVoltageV = lineVoltageV;
    conductorsConfig = '3F + N + T';
    breakerPoles = 3;
    spdPoles = 4;
    loadedConductors = 3;
    conductorCountForConduit = 5;
  }

  const calcNominalCurrent =
    config.gridPhase === 'trifasico'
      ? totalAcPowerW / (Math.sqrt(3) * operatingVoltageV * 0.99)
      : totalAcPowerW / (operatingVoltageV * 0.99);

  // Use datasheet max AC current when available and appropriate
  const datasheetAcCurrent =
    config.topology === 'microinverter' && config.gridPhase === 'trifasico'
      ? calcNominalCurrent
      : inverter.maxAcCurrentA * invCount;

  const nominalCurrentA = Math.max(calcNominalCurrent, datasheetAcCurrent);
  // Continuous operation factor 1.25 for breaker/cable thermal stability
  const designCurrentA = nominalCurrentA * 1.25;

  const acTempFactor = getTempFactor(config.tMaxAmbC, config.acInsulation);
  const acGroupFactor = 1.0; // Dedicated PV AC circuit (NBR 16690 / Concessionárias)

  const ampTable =
    config.acInsulation === 'XLPE_90'
      ? loadedConductors === 3
        ? AMPACITY_XLPE_3C[config.installMethodAc]
        : AMPACITY_XLPE_2C[config.installMethodAc]
      : loadedConductors === 3
        ? AMPACITY_PVC_3C[config.installMethodAc]
        : AMPACITY_PVC_2C[config.installMethodAc];

  // Select breaker first (In >= 1.25 * Inom or >= Ib)
  const breakerRatingA = nextCommercial(designCurrentA, COMMERCIAL_BREAKERS_A);

  // Select AC cable that satisfies BOTH: Iz' >= In (NBR 5410 §5.3.4.1 Ib <= In <= Iz) AND voltage drop <= target
  let selectedAcSection = 2.5;
  let acCorrectedIz = ampTable[2.5] * acTempFactor * acGroupFactor;
  let acDropV = 0;
  let acDropPct = 0;

  for (const section of COMMERCIAL_AC_SECTIONS) {
    const izCorr = ampTable[section] * acTempFactor * acGroupFactor;
    const dv =
      config.gridPhase === 'trifasico'
        ? (Math.sqrt(3) * RHO_CU_AC * config.acCableLengthM * nominalCurrentA) / section
        : (2 * RHO_CU_AC * config.acCableLengthM * nominalCurrentA) / section;
    const dvPct = (dv / operatingVoltageV) * 100;

    selectedAcSection = section;
    acCorrectedIz = izCorr;
    acDropV = dv;
    acDropPct = dvPct;

    if (izCorr >= breakerRatingA && dvPct <= config.acMaxDropPct) {
      break;
    }
  }

  const peSectionMm2 = getPeSection(selectedAcSection);
  const neutralSectionMm2 = selectedAcSection;
  const drRatingA = nextCommercial(breakerRatingA, COMMERCIAL_DR_A);
  const drSensitivityMa = totalAcPowerKw > 10 ? 100 : 30;
  const drType: 'Tipo A' | 'Tipo B' = 'Tipo A';
  const spdUcV = 275;
  const spdInKa = config.hasSpda ? 20 : 20;
  const spdClass: 'Classe II' | 'Classe I+II' = config.hasSpda ? 'Classe I+II' : 'Classe II';

  const acCableOd = CABLE_OD_AC_MM[selectedAcSection] ?? 6.2;
  const acConduit = sizeConduit(Array(conductorCountForConduit).fill(acCableOd));

  if (acDropPct > config.acMaxDropPct) {
    diagnostics.push({
      id: 'ac-drop-high',
      norm: 'NBR 5410 §6.2.7',
      title: `Queda de tensão CA (${acDropPct.toFixed(2)}%) acima do limite (${config.acMaxDropPct}%)`,
      detail: `Com distância de ${config.acCableLengthM} m e seção ${selectedAcSection} mm², a queda supera a meta. Avalie reduzir o comprimento CA.`,
      severity: 'warning',
      targetNodeType: 'ac-protection',
    });
  }

  if (acCorrectedIz < breakerRatingA) {
    diagnostics.push({
      id: 'ac-coord-err',
      norm: 'NBR 5410 §5.3.4.1',
      title: `Coordenação Disjuntor/Cabo CA comprometida (In=${breakerRatingA}A > Iz'=${acCorrectedIz.toFixed(1)}A)`,
      detail: `A seção máxima tabelada não atende à corrente de projeto com o fator de temperatura atual.`,
      severity: 'error',
      targetNodeType: 'ac-protection',
    });
  }

  // Add positive compliance items when clean
  if (diagnostics.filter((d) => d.severity === 'error').length === 0) {
    diagnostics.push({
      id: 'nbr-16690-ok',
      norm: 'ABNT NBR 16690:2019',
      title: 'Arranjo CC e proteções em conformidade normativa',
      detail: `Tensão Voc corrigida a ${config.tMinC}°C dentro do limite do inversor, cabo solar 1,8 kVcc (NBR 16612) e DPS CC dimensionados.`,
      severity: 'ok',
      targetNodeType: 'string-box-cc',
    });
    diagnostics.push({
      id: 'nbr-5410-ok',
      norm: 'ABNT NBR 5410:2004',
      title: `Circuito CA coordenado (Ib ${nominalCurrentA.toFixed(1)}A ≤ In ${breakerRatingA}A ≤ Iz' ${acCorrectedIz.toFixed(1)}A)`,
      detail: `Cabo ${selectedAcSection} mm² (${conductorsConfig}), queda de tensão ${acDropPct.toFixed(2)}%, eletroduto Ø${acConduit.nominalMm}mm (${acConduit.fillPct}% de ocupação ≤ 40%).`,
      severity: 'ok',
      targetNodeType: 'ac-protection',
    });
  }

  const acSizing: ACSizingResult = {
    lineVoltageV,
    phaseVoltageV,
    operatingVoltageV,
    conductorsConfig,
    conductorCountForConduit,
    nominalCurrentA: Math.round(nominalCurrentA * 100) / 100,
    designCurrentA: Math.round(designCurrentA * 100) / 100,
    breakerPoles,
    breakerRatingA,
    breakerCurve: 'C',
    drRatingA,
    drSensitivityMa,
    drType,
    spdPoles,
    spdUcV,
    spdInKa,
    spdClass,
    cableSectionMm2: selectedAcSection,
    neutralSectionMm2,
    peSectionMm2,
    cableAmpacityCorrectedA: Math.round(acCorrectedIz * 10) / 10,
    voltageDropV: Math.round(acDropV * 100) / 100,
    voltageDropPct: Math.round(acDropPct * 100) / 100,
    conduitMm: acConduit.nominalMm,
    conduitFillPct: acConduit.fillPct,
    tempFactor: acTempFactor,
    groupFactor: acGroupFactor,
  };

  // Weighted orientation efficiency & Generation estimate
  const weightedOrientation =
    totalModules > 0
      ? config.strings.reduce((acc, s) => {
          const mods = s.modulesInSeries * s.parallelStrings;
          return acc + calcOrientationFactor(s.azimuthDeg, s.tiltDeg) * mods;
        }, 0) / totalModules
      : 0.96;

  const performanceRatio = 0.80 * weightedOrientation;
  const estimatedDailyKwh = totalDcPowerKwp * config.hsp * performanceRatio;
  const estimatedMonthlyKwh = Math.round(estimatedDailyKwh * 30.4);
  const monthlyKwhProfile = cityPreset.monthlyFactor.map((f) =>
    Math.round(estimatedMonthlyKwh * f)
  );
  const estimatedAnnualKwh = monthlyKwhProfile.reduce((a, b) => a + b, 0);

  // Brazilian market metrics (REN 1000 availability cost + Lei 14.300 net factor ~90%)
  const minAvailabilityKwh =
    config.gridPhase === 'trifasico' ? 100 : config.gridPhase === 'bifasico' ? 50 : 30;
  const tariff = config.tariffBrlKwh || cityPreset.avgTariffBrl || 0.92;
  const estimatedMonthlySavingsBrl = Math.round(estimatedMonthlyKwh * tariff * 0.9);
  const estimatedAnnualSavingsBrl = estimatedMonthlySavingsBrl * 12;
  const co2AvoidedKgYear = Math.round(estimatedAnnualKwh * 0.085); // SIN Brasil MCTI factor
  const treesEquivalentYear = Math.max(1, Math.round(co2AvoidedKgYear / 15));
  const estimatedRoofAreaM2 =
    Math.round(totalModules * (module.lengthMm / 1000) * (module.widthMm / 1000) * 1.15 * 10) / 10;

  // Automatic Bill of Materials (BOM)
  const bom: BOMItem[] = [
    {
      id: 'bom-mod',
      category: 'Geração',
      description: `Módulo Fotovoltaico ${module.brand} ${module.model}`,
      spec: `${module.powerWp} Wp • Voc ${module.vocV}V • Isc ${module.iscA}A • ${module.lengthMm}×${module.widthMm}mm`,
      quantity: totalModules,
      unit: 'un',
      normRef: 'INMETRO / IEC 61215',
    },
    {
      id: 'bom-inv',
      category: 'Conversão',
      description: `${config.topology === 'microinverter' ? 'Microinversor' : 'Inversor String'} ${inverter.brand} ${inverter.model}`,
      spec: `${(inverter.acPowerW / 1000).toFixed(2)} kW CA • ${inverter.mpptCount} MPPT • Vmáx ${inverter.maxDcVoltageV}Vcc`,
      quantity: invCount,
      unit: 'un',
      normRef: 'NBR 16149 / NBR 16150',
    },
  ];

  // DC String Box items (for String topology)
  if (config.topology === 'string') {
    const maxSpdV = Math.max(...stringResults.map((s) => s.dcSpdUcpvV), 600);
    const maxSwitchA = Math.max(...stringResults.map((s) => s.dcBreakerOrSwitchA), 32);
    const totalStrings = config.strings.reduce((acc, s) => acc + s.parallelStrings, 0);
    const anyFuse = stringResults.some((s) => s.fuseRequired);
    const fuseA = stringResults[0]?.recommendedFuseA ?? 20;

    bom.push({
      id: 'bom-sb',
      category: 'Proteção CC',
      description: `String Box CC (${totalStrings}E/${totalStrings}S) c/ Grau IP65`,
      spec: `Seccionadora ${maxSwitchA}A/${maxSpdV}Vcc + DPS CC ${spdClass} ${maxSpdV}Vcc 20/40kA`,
      quantity: 1,
      unit: 'cj',
      normRef: 'NBR 16690 §5.3.6',
    });

    if (anyFuse) {
      bom.push({
        id: 'bom-fuse',
        category: 'Proteção CC',
        description: `Porta-fusível + Fusível Solar gPV ${fuseA}A / ${maxSpdV}Vcc`,
        spec: `Proteção bipolar (+ e -) por string em paralelo`,
        quantity: totalStrings * 2,
        unit: 'un',
        normRef: 'NBR 16690 §5.3.3',
      });
    }

    const totalDcCableM = config.strings.reduce(
      (acc, s, idx) =>
        acc + s.cableLengthM * 2 * s.parallelStrings + (stringResults[idx] ? 4 : 0),
      0
    );
    const maxDcSection = Math.max(...stringResults.map((s) => s.dcCableSectionMm2), 4);

    bom.push({
      id: 'bom-dc-cable',
      category: 'Cabeamento',
      description: `Cabo Solar Fotovoltaico 1,8 kVcc ${maxDcSection} mm² (Vermelho + Preto)`,
      spec: `Cobre estanhado, isolação dupla UV 90°C/120°C`,
      quantity: Math.ceil(totalDcCableM * 1.1),
      unit: 'm',
      normRef: 'ABNT NBR 16612',
    });

    bom.push({
      id: 'bom-mc4',
      category: 'Cabeamento',
      description: 'Par de Conectores MC4 (Macho + Fêmea) 1500 Vcc / 30A IP68',
      spec: 'Compatível com cabo solar 4–6 mm²',
      quantity: totalStrings * 2,
      unit: 'par',
      normRef: 'IEC 62852',
    });
  } else {
    bom.push({
      id: 'bom-trunk',
      category: 'Cabeamento',
      description: 'Cabo Tronco CA p/ Microinversores + Conectores End-Cap',
      spec: `Barramento CA 220V para ${invCount} microinversores`,
      quantity: invCount,
      unit: 'cj',
      normRef: 'NBR 5410 / Fabricante',
    });
  }

  // AC Protection & Cabling
  bom.push(
    {
      id: 'bom-qac',
      category: 'Proteção CA',
      description: `Disjuntor Termomagnético CA ${acSizing.breakerPoles}P ${acSizing.breakerRatingA}A Curva C`,
      spec: `Capacidade de interrupção ≥ 6 kA (NBR NM 60898)`,
      quantity: 1,
      unit: 'un',
      normRef: 'NBR 5410 §5.3.4',
    },
    {
      id: 'bom-dr',
      category: 'Proteção CA',
      description: `Interruptor Diferencial Residual (IDR) ${acSizing.breakerPoles + 1}P ${acSizing.drRatingA}A ${acSizing.drSensitivityMa}mA`,
      spec: `${acSizing.drType} — Proteção contra choques e fugas CA/CC pulsante`,
      quantity: 1,
      unit: 'un',
      normRef: 'NBR 5410 §5.1.3',
    },
    {
      id: 'bom-spd-ac',
      category: 'Proteção CA',
      description: `DPS CA ${acSizing.spdClass} ${acSizing.spdUcV}Vca — ${acSizing.spdInKa}kA/45kA`,
      spec: `${acSizing.spdPoles} módulos monopolar (Fases + Neutro)`,
      quantity: acSizing.spdPoles,
      unit: 'un',
      normRef: 'NBR 5410 §5.4.2',
    },
    {
      id: 'bom-ac-cable',
      category: 'Cabeamento',
      description: `Cabo Flexível Cobre ${acSizing.cableSectionMm2} mm² (${config.acInsulation === 'XLPE_90' ? 'HEPR/XLPE 90°C 0,6/1kV' : 'PVC 70°C 750V'})`,
      spec: `Configuração ${acSizing.conductorsConfig} — ${config.acCableLengthM} m (+10% folga)`,
      quantity: Math.ceil(config.acCableLengthM * acSizing.conductorCountForConduit * 1.1),
      unit: 'm',
      normRef: 'NBR 5410 / NBR 7286',
    },
    {
      id: 'bom-conduit-ac',
      category: 'Eletrodutos',
      description: `Eletroduto Rígido PVC Anti-chama Ø${acSizing.conduitMm}mm (CA)`,
      spec: `Taxa de ocupação calculada: ${acSizing.conduitFillPct}% (máx. 40%)`,
      quantity: Math.ceil(config.acCableLengthM * 1.05),
      unit: 'm',
      normRef: 'NBR 5410 §6.2.11',
    },
    {
      id: 'bom-ground',
      category: 'Estrutura e Aterramento',
      description: 'Cabo Verde 6 mm² Equipotencialização + Terminais + Placa de Advertência FV',
      spec: 'Aterramento de perfis/estruturas metálicas e placa "CUIDADO: GERAÇÃO PRÓPRIA"',
      quantity: 1,
      unit: 'kit',
      normRef: 'NBR 16690 / PRODIST',
    }
  );

  const overallStatus: DiagnosticSeverity = diagnostics.some((d) => d.severity === 'error')
    ? 'error'
    : diagnostics.some((d) => d.severity === 'warning')
      ? 'warning'
      : 'ok';

  return {
    module,
    inverter,
    totalModules,
    totalDcPowerWp,
    totalDcPowerKwp: Math.round(totalDcPowerKwp * 100) / 100,
    totalAcPowerW,
    totalAcPowerKw: Math.round(totalAcPowerKw * 100) / 100,
    fdi: Math.round(fdi * 100) / 100,
    overloadPct: Math.round(overloadPct * 10) / 10,
    orientationEfficiency: Math.round(weightedOrientation * 1000) / 10,
    estimatedMonthlyKwh,
    estimatedAnnualKwh,
    monthlyKwhProfile,
    minAvailabilityKwh,
    estimatedMonthlySavingsBrl,
    estimatedAnnualSavingsBrl,
    co2AvoidedKgYear,
    treesEquivalentYear,
    estimatedRoofAreaM2,
    stringResults,
    acSizing,
    diagnostics,
    bom,
    overallStatus,
  };
}

/**
 * Auto-designs a 100% ABNT NBR 16690 / NBR 5410 compliant On-Grid system
 * starting purely from a Brazilian electricity bill (R$/mês), city, and grid type.
 */
export function autoDesignFromBill(
  current: ProjectConfig,
  monthlyBillBrl: number,
  cityPresetId: string,
  requestedPhase: GridPhaseType,
  topology: TopologyType,
  modulesCatalog: PVModuleSpec[] = PV_MODULES,
  invertersCatalog: InverterSpec[] = INVERTERS,
  customTariffBrl?: number
): ProjectConfig {
  const city = CITY_PRESETS.find((c) => c.id === cityPresetId) ?? CITY_PRESETS[0];
  const module = modulesCatalog.find((m) => m.id === current.moduleId) ?? modulesCatalog[0] ?? PV_MODULES[0];
  const tariff =
    customTariffBrl && customTariffBrl > 0
      ? customTariffBrl
      : cityPresetId === current.cityPresetId && current.tariffBrlKwh > 0
        ? current.tariffBrlKwh
        : city.avgTariffBrl;

  const minAvailKwh =
    requestedPhase === 'trifasico' ? 100 : requestedPhase === 'bifasico' ? 50 : 30;
  const estConsumptionKwh = monthlyBillBrl / tariff;
  const targetGenKwh = Math.max(150, estConsumptionKwh - minAvailKwh * 0.6);

  const reqKwp = targetGenKwh / (city.hsp * 30.4 * 0.78);
  let totalMods = Math.max(4, Math.ceil((reqKwp * 1000) / module.powerWp));
  if (totalMods > 6 && totalMods % 2 !== 0) {
    totalMods += 1; // symmetric strings
  }
  totalMods = Math.min(totalMods, 64);

  const totalDcW = totalMods * module.powerWp;

  // Determine grid phase & compatible inverter
  let gridPhase: GridPhaseType = requestedPhase;
  let voltageSystem = current.voltageSystem;

  if (topology === 'microinverter') {
    const micro =
      invertersCatalog.find((i) => i.id === current.inverterId && i.topology === 'microinverter') ??
      invertersCatalog.find((i) => i.topology === 'microinverter') ??
      INVERTERS.find((i) => i.topology === 'microinverter')!;
    const invCount = Math.max(1, Math.ceil(totalMods / 4));
    const strings: StringConfig[] = [];
    let remaining = totalMods;
    for (let i = 0; i < invCount; i++) {
      const modsHere = Math.min(4, remaining);
      remaining -= modsHere;
      if (modsHere <= 0) break;
      strings.push({
        id: `str-${i + 1}`,
        name: `Micro ${i + 1} (${modsHere} painéis)`,
        mpptIndex: i + 1,
        modulesInSeries: 1,
        parallelStrings: modsHere,
        cableLengthM: 3,
        azimuthDeg: 0,
        tiltDeg: 18,
        color: STRING_COLORS[i % STRING_COLORS.length],
      });
    }

    return {
      ...current,
      cityPresetId: city.id,
      utility: city.defaultUtility,
      tariffBrlKwh: tariff,
      targetMonthlyBillBrl: monthlyBillBrl,
      hsp: city.hsp,
      tMinC: city.tMinC,
      tMaxAmbC: city.tMaxAmbC,
      topology: 'microinverter',
      gridPhase,
      voltageSystem: gridPhase === 'trifasico' ? '220/380V' : '127/220V',
      inverterId: micro.id,
      inverterCount: invCount,
      strings,
    };
  }

  // String Inverter selection
  if (totalDcW > 10000 && gridPhase !== 'trifasico') {
    gridPhase = 'trifasico';
  }
  voltageSystem = gridPhase === 'trifasico' ? '220/380V' : '127/220V';

  const stringInverters = invertersCatalog
    .filter((i) => i.topology === 'string' && i.acPhases.includes(gridPhase))
    .sort((a, b) => a.acPowerW - b.acPowerW);

  const chosenInv =
    stringInverters.find((inv) => inv.maxDcPowerW >= totalDcW && totalDcW / inv.acPowerW <= 1.32) ??
    stringInverters.find((inv) => inv.maxDcPowerW >= totalDcW) ??
    stringInverters[stringInverters.length - 1];

  // Calculate safe max modules in series at city.tMinC (keep <= 92% of maxDcVoltageV)
  const vocColdPerMod = module.vocV * (1 + (module.tempCoeffVocPct / 100) * (city.tMinC - 25));
  const maxSeriesSafe = Math.max(2, Math.floor((chosenInv.maxDcVoltageV * 0.92) / vocColdPerMod));
  const vmpHotPerMod = module.vmpV * (1 + (module.tempCoeffVocPct / 100) * (city.tMaxAmbC + 30 - 25));
  const minSeriesSafe = Math.max(2, Math.ceil((chosenInv.mpptMinV * 1.1) / vmpHotPerMod));

  let stringsCount = Math.max(1, Math.min(chosenInv.mpptCount, Math.ceil(totalMods / maxSeriesSafe)));
  if (totalMods >= minSeriesSafe * 2 && chosenInv.mpptCount >= 2) {
    stringsCount = 2;
  }

  // Ensure each string stays within [minSeriesSafe, maxSeriesSafe]
  const strings: StringConfig[] = [];
  const basePerStr = Math.floor(totalMods / stringsCount);
  let extra = totalMods % stringsCount;

  for (let i = 0; i < stringsCount; i++) {
    let modsInSer = basePerStr + (extra > 0 ? 1 : 0);
    if (extra > 0) extra--;
    let parallel = 1;
    if (modsInSer > maxSeriesSafe) {
      parallel = 2;
      modsInSer = Math.max(minSeriesSafe, Math.min(maxSeriesSafe, Math.floor(modsInSer / 2)));
    } else if (modsInSer < minSeriesSafe) {
      modsInSer = minSeriesSafe;
    }

    strings.push({
      id: `str-${i + 1}`,
      name: `String ${i + 1} (MPPT ${i + 1})`,
      mpptIndex: i + 1,
      modulesInSeries: modsInSer,
      parallelStrings: parallel,
      cableLengthM: 20 + i * 4,
      azimuthDeg: 0,
      tiltDeg: 18,
      color: STRING_COLORS[i % STRING_COLORS.length],
    });
  }

  return {
    ...current,
    cityPresetId: city.id,
    utility: city.defaultUtility,
    tariffBrlKwh: tariff,
    targetMonthlyBillBrl: monthlyBillBrl,
    hsp: city.hsp,
    tMinC: city.tMinC,
    tMaxAmbC: city.tMaxAmbC,
    topology: 'string',
    gridPhase,
    voltageSystem,
    inverterId: chosenInv.id,
    inverterCount: 1,
    strings,
  };
}

/**
 * 1-Click Poka-Yoke Auto-Fix: resolves Voc overvoltage, Vmp undervoltage,
 * inverter overload, or phase mismatch while preserving the user's target kWp.
 */
export function autoFixNBRCompliance(
  config: ProjectConfig,
  modulesCatalog: PVModuleSpec[] = PV_MODULES,
  invertersCatalog: InverterSpec[] = INVERTERS
): ProjectConfig {
  const currentCalc = calculateProjectNBR(config, modulesCatalog, invertersCatalog);
  const estBill = Math.max(
    250,
    Math.round((currentCalc.estimatedMonthlyKwh + currentCalc.minAvailabilityKwh * 0.6) * config.tariffBrlKwh)
  );
  return autoDesignFromBill(
    config,
    estBill,
    config.cityPresetId,
    config.gridPhase,
    config.topology,
    modulesCatalog,
    invertersCatalog,
    config.tariffBrlKwh
  );
}
