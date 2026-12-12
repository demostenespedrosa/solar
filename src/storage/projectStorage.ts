import { CITY_PRESETS, PRESET_PROJECTS } from '../data/catalog';
import { buildDefaultDiagram, buildDefaultRoofLayout } from '../engine/diagramTemplates';
import {
  DesignerProfile,
  InverterSpec,
  PVModuleSpec,
  ProjectConfig,
  SavedProjectRecord,
} from '../types/solar';

const STORAGE_KEYS = {
  PROJECTS: 'solarcad_nbr_v1_projects',
  ACTIVE_ID: 'solarcad_nbr_v1_active_id',
  PROFILE: 'solarcad_nbr_v1_profile',
  CUSTOM_MODULES: 'solarcad_nbr_v1_custom_modules',
  CUSTOM_INVERTERS: 'solarcad_nbr_v1_custom_inverters',
  USER_MODE: 'solarcad_nbr_v1_user_mode',
} as const;

export const DEFAULT_DESIGNER_PROFILE: DesignerProfile = {
  companyName: '',
  engineerName: '',
  creaCft: '',
  defaultCityId: 'sp',
  defaultUtility: 'CPFL Paulista / Piratininga',
};

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite(key: string, value: unknown): boolean {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function loadDesignerProfile(): DesignerProfile {
  const stored = safeRead<Partial<DesignerProfile>>(STORAGE_KEYS.PROFILE, {});
  return { ...DEFAULT_DESIGNER_PROFILE, ...stored };
}

export function saveDesignerProfile(profile: DesignerProfile): boolean {
  return safeWrite(STORAGE_KEYS.PROFILE, profile);
}

export function loadCustomModules(): PVModuleSpec[] {
  const items = safeRead<PVModuleSpec[]>(STORAGE_KEYS.CUSTOM_MODULES, []);
  return Array.isArray(items) ? items : [];
}

export function saveCustomModules(modules: PVModuleSpec[]): boolean {
  return safeWrite(STORAGE_KEYS.CUSTOM_MODULES, modules);
}

export function loadCustomInverters(): InverterSpec[] {
  const items = safeRead<InverterSpec[]>(STORAGE_KEYS.CUSTOM_INVERTERS, []);
  return Array.isArray(items) ? items : [];
}

export function saveCustomInverters(inverters: InverterSpec[]): boolean {
  return safeWrite(STORAGE_KEYS.CUSTOM_INVERTERS, inverters);
}

export function loadUserMode(): 'easy' | 'technical' {
  const mode = safeRead<string>(STORAGE_KEYS.USER_MODE, 'easy');
  return mode === 'technical' ? 'technical' : 'easy';
}

export function saveUserMode(mode: 'easy' | 'technical'): boolean {
  return safeWrite(STORAGE_KEYS.USER_MODE, mode);
}

export function createBlankProject(
  profile: DesignerProfile,
  baseKey: keyof typeof PRESET_PROJECTS = 'res5k',
  customName?: string,
  modulesCatalog?: PVModuleSpec[]
): SavedProjectRecord {
  const base = structuredClone(PRESET_PROJECTS[baseKey]?.config ?? PRESET_PROJECTS.res5k.config);
  const city = CITY_PRESETS.find((c) => c.id === profile.defaultCityId);

  const config: ProjectConfig = {
    ...base,
    projectName: customName ?? base.projectName,
    clientName: '',
    clientAddress: '',
    ucNumber: '',
    companyName: profile.companyName,
    engineerName: profile.engineerName,
    creaCft: profile.creaCft,
    cityPresetId: city?.id ?? base.cityPresetId,
    utility: profile.defaultUtility || city?.defaultUtility || base.utility,
    tariffBrlKwh: city?.avgTariffBrl ?? base.tariffBrlKwh,
    hsp: city?.hsp ?? base.hsp,
    tMinC: city?.tMinC ?? base.tMinC,
    tMaxAmbC: city?.tMaxAmbC ?? base.tMaxAmbC,
  };

  const diagram = buildDefaultDiagram(config);
  const roofLayout = buildDefaultRoofLayout(config, modulesCatalog);

  return {
    id: `proj-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    updatedAt: new Date().toISOString(),
    config,
    nodes: diagram.nodes,
    edges: diagram.edges,
    roofLayout,
  };
}

export function loadSavedProjects(
  profile: DesignerProfile,
  modulesCatalog?: PVModuleSpec[]
): { projects: SavedProjectRecord[]; activeId: string } {
  const raw = safeRead<SavedProjectRecord[]>(STORAGE_KEYS.PROJECTS, []);
  const valid = Array.isArray(raw)
    ? raw.filter((p) => p && p.id && p.config && Array.isArray(p.nodes) && Array.isArray(p.edges))
    : [];

  if (valid.length === 0) {
    const first = createBlankProject(profile, 'res5k', 'Projeto Fotovoltaico #1', modulesCatalog);
    saveProjectsList([first], first.id);
    return { projects: [first], activeId: first.id };
  }

  // Normalize missing new fields on older saved records
  const normalized = valid.map((p) => ({
    ...p,
    config: {
      ...p.config,
      clientAddress: p.config.clientAddress ?? '',
      ucNumber: p.config.ucNumber ?? '',
      companyName: p.config.companyName ?? '',
      tariffBrlKwh: p.config.tariffBrlKwh ?? 0.89,
      targetMonthlyBillBrl: p.config.targetMonthlyBillBrl ?? 700,
    },
  }));

  const storedActive = safeRead<string>(STORAGE_KEYS.ACTIVE_ID, normalized[0].id);
  const activeId = normalized.some((p) => p.id === storedActive) ? storedActive : normalized[0].id;
  return { projects: normalized, activeId };
}

export function saveProjectsList(projects: SavedProjectRecord[], activeId: string): boolean {
  const ok1 = safeWrite(STORAGE_KEYS.PROJECTS, projects);
  const ok2 = safeWrite(STORAGE_KEYS.ACTIVE_ID, activeId);
  return ok1 && ok2;
}
