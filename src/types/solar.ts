export type TopologyType = 'string' | 'microinverter';
export type GridPhaseType = 'monofasico' | 'bifasico' | 'trifasico';
export type VoltageSystem = '127/220V' | '220/380V';
export type InstallMethodNBR = 'B1' | 'B2' | 'C' | 'D';
export type InsulationType = 'PVC_70' | 'XLPE_90';

export interface PVModuleSpec {
  id: string;
  brand: string;
  model: string;
  powerWp: number;
  vocV: number;
  vmpV: number;
  iscA: number;
  impA: number;
  tempCoeffVocPct: number; // % / °C (negative, e.g. -0.26)
  tempCoeffPmaxPct: number; // % / °C (negative, e.g. -0.34)
  tempCoeffIscPct: number; // % / °C (positive, e.g. +0.05)
  maxSeriesFuseA: number;
  maxSystemVoltageV: number;
  lengthMm: number;
  widthMm: number;
  weightKg: number;
  efficiencyPct: number;
}

export interface InverterSpec {
  id: string;
  brand: string;
  model: string;
  topology: TopologyType;
  acPowerW: number;
  maxDcPowerW: number;
  mpptCount: number;
  maxStringsPerMppt: number;
  maxDcVoltageV: number;
  mpptMinV: number;
  mpptMaxV: number;
  startupVoltageV: number;
  maxMpptCurrentA: number;
  maxIscPerMpptA: number;
  acPhases: GridPhaseType[];
  acNominalVoltageV: number; // 220 or 380
  maxAcCurrentA: number;
  efficiencyPct: number;
  integratedDcSwitch: boolean;
  integratedDcSpd: boolean;
  maxUnitsPerAcBranch?: number; // for microinverters
}

export interface CityClimatePreset {
  id: string;
  city: string;
  state: string;
  hsp: number; // kWh/m².dia average annual
  tMinC: number; // minimum historical ambient temperature °C
  tMaxAmbC: number; // maximum ambient temperature °C
  avgTariffBrl: number; // R$/kWh reference residential tariff in Brazil
  defaultUtility: string;
  monthlyFactor: number[]; // 12 months multiplier
}

export interface StringConfig {
  id: string;
  name: string;
  mpptIndex: number; // 1-based
  modulesInSeries: number;
  parallelStrings: number;
  cableLengthM: number;
  azimuthDeg: number;
  tiltDeg: number;
  color: string;
}

export interface DesignerProfile {
  companyName: string;
  engineerName: string;
  creaCft: string;
  defaultCityId: string;
  defaultUtility: string;
}

export interface SavedProjectRecord {
  id: string;
  updatedAt: string;
  config: ProjectConfig;
  nodes: DiagramNode[];
  edges: DiagramEdge[];
  roofLayout: RoofLayoutState;
}

export interface ProjectConfig {
  projectName: string;
  clientName: string;
  clientAddress: string;
  ucNumber: string;
  engineerName: string;
  creaCft: string;
  companyName: string;
  utility: string;
  cityPresetId: string;
  tariffBrlKwh: number; // R$/kWh
  targetMonthlyBillBrl: number; // R$/mês for guided sizing
  tMinC: number;
  tMaxAmbC: number;
  roofTempC: number;
  hsp: number;
  topology: TopologyType;
  gridPhase: GridPhaseType;
  voltageSystem: VoltageSystem;
  installMethodAc: InstallMethodNBR;
  acInsulation: InsulationType;
  moduleId: string;
  inverterId: string;
  inverterCount: number; // 1 for string usually, N for microinverters
  acCableLengthM: number;
  dcMaxDropPct: number;
  acMaxDropPct: number;
  hasSpda: boolean; // affects SPD Class I+II vs Class II
  strings: StringConfig[];
}

export type DiagramNodeType =
  | 'pv-array'
  | 'string-box-cc'
  | 'inverter-string'
  | 'microinverter'
  | 'qgbt-ac'
  | 'ac-protection'
  | 'meter-bi'
  | 'grid'
  | 'grounding';

export interface DiagramNode {
  id: string;
  type: DiagramNodeType;
  label: string;
  subtitle?: string;
  x: number;
  y: number;
  width: number;
  height: number;
  stringId?: string; // links pv-array to a StringConfig
  meta?: Record<string, string | number | boolean>;
}

export type WireKind = 'dc' | 'ac' | 'pe';

export interface DiagramEdge {
  id: string;
  fromNodeId: string;
  fromPort: 'out' | 'pe';
  toNodeId: string;
  toPort: 'in' | 'pe';
  kind: WireKind;
  label?: string;
  lengthM?: number;
  stringId?: string;
}

export type ModuleOrientation = 'portrait' | 'landscape';

export interface RoofModulePlacement {
  id: string;
  xM: number; // meters from roof left
  yM: number; // meters from roof top
  orientation: ModuleOrientation;
  stringId: string;
}

export interface RoofObstacle {
  id: string;
  label: string;
  xM: number;
  yM: number;
  widthM: number;
  heightM: number;
}

export interface RoofLayoutState {
  widthM: number;
  heightM: number;
  azimuthDeg: number; // 0 = Norte, 90 = Leste, 180 = Sul, 270 = Oeste
  tiltDeg: number;
  roofType: 'ceramica' | 'metalico' | 'fibrocimento' | 'laje';
  backgroundImageUrl?: string;
  backgroundOpacity: number;
  modules: RoofModulePlacement[];
  obstacles: RoofObstacle[];
}

export type DiagnosticSeverity = 'ok' | 'warning' | 'error';

export interface NBRDiagnostic {
  id: string;
  norm: string;
  title: string;
  detail: string;
  severity: DiagnosticSeverity;
  targetNodeType?: DiagramNodeType;
}

export interface StringSizingResult {
  stringId: string;
  name: string;
  mpptIndex: number;
  modulesInSeries: number;
  parallelStrings: number;
  totalModules: number;
  powerWp: number;
  vocStcV: number;
  vocMaxColdV: number;
  vmpStcV: number;
  vmpMinHotV: number;
  iscStcA: number;
  ibDesignA: number; // 1.25 * Isc * parallel
  impA: number;
  fuseRequired: boolean;
  recommendedFuseA: number | null;
  dcBreakerOrSwitchA: number;
  dcSwitchVoltageV: number;
  dcSpdUcpvV: number;
  dcCableSectionMm2: number;
  dcCableAmpacityCorrectedA: number;
  dcVoltageDropV: number;
  dcVoltageDropPct: number;
  dcConduitMm: number;
  dcConduitFillPct: number;
  status: DiagnosticSeverity;
}

export interface ACSizingResult {
  lineVoltageV: number;
  phaseVoltageV: number;
  operatingVoltageV: number;
  conductorsConfig: string; // e.g. "2F + N + T" or "3F + N + T"
  conductorCountForConduit: number;
  nominalCurrentA: number;
  designCurrentA: number;
  breakerPoles: number;
  breakerRatingA: number;
  breakerCurve: 'C';
  drRatingA: number;
  drSensitivityMa: number;
  drType: 'Tipo A' | 'Tipo B';
  spdPoles: number;
  spdUcV: number;
  spdInKa: number;
  spdClass: 'Classe II' | 'Classe I+II';
  cableSectionMm2: number;
  neutralSectionMm2: number;
  peSectionMm2: number;
  cableAmpacityCorrectedA: number;
  voltageDropV: number;
  voltageDropPct: number;
  conduitMm: number;
  conduitFillPct: number;
  tempFactor: number;
  groupFactor: number;
}

export interface BOMItem {
  id: string;
  category: 'Geração' | 'Conversão' | 'Proteção CC' | 'Proteção CA' | 'Cabeamento' | 'Eletrodutos' | 'Estrutura e Aterramento';
  description: string;
  spec: string;
  quantity: number;
  unit: string;
  normRef: string;
}

export interface ProjectCalculationResult {
  module: PVModuleSpec;
  inverter: InverterSpec;
  totalModules: number;
  totalDcPowerWp: number;
  totalDcPowerKwp: number;
  totalAcPowerW: number;
  totalAcPowerKw: number;
  fdi: number; // Pca / Pcc
  overloadPct: number; // (Pcc / Pca) * 100
  orientationEfficiency: number; // 0..1
  estimatedMonthlyKwh: number;
  estimatedAnnualKwh: number;
  monthlyKwhProfile: number[];
  minAvailabilityKwh: number; // 30 mono, 50 bi, 100 tri (REN 1000)
  estimatedMonthlySavingsBrl: number;
  estimatedAnnualSavingsBrl: number;
  co2AvoidedKgYear: number;
  treesEquivalentYear: number;
  estimatedRoofAreaM2: number;
  stringResults: StringSizingResult[];
  acSizing: ACSizingResult;
  diagnostics: NBRDiagnostic[];
  bom: BOMItem[];
  overallStatus: DiagnosticSeverity;
}
