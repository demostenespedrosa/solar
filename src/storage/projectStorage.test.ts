import { beforeEach, describe, expect, it } from 'vitest';
import {
  DEFAULT_DESIGNER_PROFILE,
  createBlankProject,
  loadCustomModules,
  loadDesignerProfile,
  loadSavedProjects,
  saveCustomModules,
  saveDesignerProfile,
  saveProjectsList,
} from './projectStorage';

// Minimal in-memory localStorage mock for Node Vitest environment
const memoryStore = new Map<string, string>();
const mockLocalStorage = {
  getItem: (key: string) => memoryStore.get(key) ?? null,
  setItem: (key: string, val: string) => {
    memoryStore.set(key, val);
  },
  removeItem: (key: string) => {
    memoryStore.delete(key);
  },
  clear: () => {
    memoryStore.clear();
  },
};

Object.defineProperty(globalThis, 'window', {
  value: { localStorage: mockLocalStorage },
  writable: true,
});

describe('LocalStorage Project & Catalog Persistence', () => {
  beforeEach(() => {
    memoryStore.clear();
  });

  it('creates an initial clean project with zero fictional client names', () => {
    const { projects, activeId } = loadSavedProjects(DEFAULT_DESIGNER_PROFILE);
    expect(projects.length).toBe(1);
    expect(projects[0].id).toBe(activeId);
    expect(projects[0].config.clientName).toBe('');
    expect(projects[0].config.creaCft).toBe('');
    expect(projects[0].roofLayout.obstacles).toEqual([]);
  });

  it('persists designer RT profile and inherits it in new projects', () => {
    const profile = {
      companyName: 'Engenharia Solar Real Ltda',
      engineerName: 'João Técnico',
      creaCft: 'CFT-SP 123456',
      defaultCityId: 'bh',
      defaultUtility: 'CEMIG Distribuição',
    };
    saveDesignerProfile(profile);
    expect(loadDesignerProfile()).toEqual(profile);

    const nextProj = createBlankProject(profile, 'res5k', 'Cliente Real');
    expect(nextProj.config.engineerName).toBe('João Técnico');
    expect(nextProj.config.creaCft).toBe('CFT-SP 123456');
    expect(nextProj.config.cityPresetId).toBe('bh');
    expect(nextProj.config.utility).toBe('CEMIG Distribuição');
  });

  it('saves and reloads multiple projects and custom modules', () => {
    const p1 = createBlankProject(DEFAULT_DESIGNER_PROFILE, 'res5k', 'Casa A');
    const p2 = createBlankProject(DEFAULT_DESIGNER_PROFILE, 'com15k', 'Galpão B');
    saveProjectsList([p1, p2], p2.id);

    const loaded = loadSavedProjects(DEFAULT_DESIGNER_PROFILE);
    expect(loaded.projects).toHaveLength(2);
    expect(loaded.activeId).toBe(p2.id);

    saveCustomModules([
      {
        id: 'custom-mod-1',
        brand: 'Risen',
        model: 'Titan 660W',
        powerWp: 660,
        vocV: 45.7,
        vmpV: 38.2,
        iscA: 18.4,
        impA: 17.3,
        tempCoeffVocPct: -0.25,
        tempCoeffPmaxPct: -0.34,
        tempCoeffIscPct: 0.04,
        maxSeriesFuseA: 30,
        maxSystemVoltageV: 1500,
        lengthMm: 2384,
        widthMm: 1303,
        weightKg: 34,
        efficiencyPct: 21.2,
      },
    ]);
    expect(loadCustomModules()).toHaveLength(1);
    expect(loadCustomModules()[0].model).toBe('Titan 660W');
  });
});
