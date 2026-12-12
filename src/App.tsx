import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  Cpu,
  FileSpreadsheet,
  FolderOpen,
  LayoutGrid,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Workflow,
  XCircle,
} from 'lucide-react';
import { INVERTERS, PRESET_PROJECTS, PV_MODULES, STRING_COLORS } from './data/catalog';
import { buildDefaultDiagram, buildDefaultRoofLayout } from './engine/diagramTemplates';
import {
  autoDesignFromBill,
  autoFixNBRCompliance,
  calculateProjectNBR,
} from './engine/nbrCalculations';
import {
  createBlankProject,
  loadCustomInverters,
  loadCustomModules,
  loadDesignerProfile,
  loadSavedProjects,
  loadUserMode,
  saveCustomInverters,
  saveCustomModules,
  saveDesignerProfile,
  saveProjectsList,
  saveUserMode,
} from './storage/projectStorage';
import { CatalogModal } from './components/CatalogModal';
import { DiagramCanvas } from './components/DiagramCanvas';
import { GuidedAssistantPanel } from './components/GuidedAssistantPanel';
import { ModalDialog } from './components/ModalDialog';
import { NBRDocumentationPanel } from './components/NBRDocumentationPanel';
import { ProjectsModal } from './components/ProjectsModal';
import { PropertiesPanel } from './components/PropertiesPanel';
import { RoofLayoutEditor } from './components/RoofLayoutEditor';
import {
  DesignerProfile,
  DiagramEdge,
  DiagramNode,
  GridPhaseType,
  InverterSpec,
  PVModuleSpec,
  ProjectConfig,
  RoofLayoutState,
  SavedProjectRecord,
  TopologyType,
} from './types/solar';

type WorkspaceTab = 'diagram' | 'roof' | 'memorial';

const TABS: { id: WorkspaceTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'diagram', label: 'Unifilar', icon: Workflow },
  { id: 'roof', label: 'Telhado', icon: LayoutGrid },
  { id: 'memorial', label: 'Memorial NBR', icon: FileSpreadsheet },
];

export function App() {
  // Hydrate persistent state from LocalStorage (zero mock projects)
  const [profile, setProfile] = useState<DesignerProfile>(() => loadDesignerProfile());
  const [customModules, setCustomModules] = useState<PVModuleSpec[]>(() => loadCustomModules());
  const [customInverters, setCustomInverters] = useState<InverterSpec[]>(() => loadCustomInverters());

  const allModules = useMemo(() => [...customModules, ...PV_MODULES], [customModules]);
  const allInverters = useMemo(() => [...customInverters, ...INVERTERS], [customInverters]);

  const initialStore = useMemo(
    () => loadSavedProjects(loadDesignerProfile(), [...loadCustomModules(), ...PV_MODULES]),
    []
  );

  const [projects, setProjects] = useState<SavedProjectRecord[]>(initialStore.projects);
  const [activeProjectId, setActiveProjectId] = useState<string>(initialStore.activeId);

  const activeProject = useMemo(
    () => projects.find((p) => p.id === activeProjectId) ?? projects[0],
    [projects, activeProjectId]
  );

  const config = activeProject.config;
  const nodes = activeProject.nodes;
  const edges = activeProject.edges;
  const roofLayout = activeProject.roofLayout;

  const [activeTab, setActiveTab] = useState<WorkspaceTab>('diagram');
  const [userMode, setUserMode] = useState<'easy' | 'technical'>(() => loadUserMode());
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);

  const [projectsOpen, setProjectsOpen] = useState(false);
  const [catalogOpen, setCatalogOpen] = useState(false);
  const [projectMetaOpen, setProjectMetaOpen] = useState(false);
  const [profileSavedToast, setProfileSavedToast] = useState(false);

  // Persist to LocalStorage automatically on every change
  useEffect(() => {
    saveProjectsList(projects, activeProjectId);
  }, [projects, activeProjectId]);

  useEffect(() => {
    saveUserMode(userMode);
  }, [userMode]);

  useEffect(() => {
    saveCustomModules(customModules);
  }, [customModules]);

  useEffect(() => {
    saveCustomInverters(customInverters);
  }, [customInverters]);

  // Helper to update the active project immutably
  const updateActiveProject = (
    updater: (proj: SavedProjectRecord) => SavedProjectRecord
  ) => {
    setProjects((prev) =>
      prev.map((p) =>
        p.id === activeProject.id
          ? { ...updater(p), updatedAt: new Date().toISOString() }
          : p
      )
    );
  };

  const setConfig = (updater: React.SetStateAction<ProjectConfig>) => {
    updateActiveProject((p) => ({
      ...p,
      config: typeof updater === 'function' ? updater(p.config) : updater,
    }));
  };

  const setNodes = (updater: React.SetStateAction<DiagramNode[]>) => {
    updateActiveProject((p) => ({
      ...p,
      nodes: typeof updater === 'function' ? updater(p.nodes) : updater,
    }));
  };

  const setEdges = (updater: React.SetStateAction<DiagramEdge[]>) => {
    updateActiveProject((p) => ({
      ...p,
      edges: typeof updater === 'function' ? updater(p.edges) : updater,
    }));
  };

  const setRoofLayout = (updater: React.SetStateAction<RoofLayoutState>) => {
    updateActiveProject((p) => ({
      ...p,
      roofLayout: typeof updater === 'function' ? updater(p.roofLayout) : updater,
    }));
  };

  // Live NBR 16690 / NBR 5410 calculation result with custom + built-in catalog
  const calc = useMemo(
    () => calculateProjectNBR(config, allModules, allInverters),
    [config, allModules, allInverters]
  );

  const selectedNode = useMemo(
    () => nodes.find((n) => n.id === selectedNodeId) ?? null,
    [nodes, selectedNodeId]
  );

  // Project CRUD Handlers
  const handleCreateProject = (baseKey: keyof typeof PRESET_PROJECTS) => {
    const nextNum = projects.length + 1;
    const newProj = createBlankProject(
      profile,
      baseKey,
      `Projeto Fotovoltaico #${nextNum}`,
      allModules
    );
    setProjects((prev) => [newProj, ...prev]);
    setActiveProjectId(newProj.id);
    setSelectedNodeId(null);
    setSelectedEdgeId(null);
  };

  const handleDuplicateProject = (id: string) => {
    const orig = projects.find((p) => p.id === id);
    if (!orig) return;
    const copy: SavedProjectRecord = {
      ...structuredClone(orig),
      id: `proj-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      updatedAt: new Date().toISOString(),
      config: {
        ...structuredClone(orig.config),
        projectName: `${orig.config.projectName} (Cópia)`,
      },
    };
    setProjects((prev) => [copy, ...prev]);
    setActiveProjectId(copy.id);
  };

  const handleDeleteProject = (id: string) => {
    if (projects.length <= 1) return;
    const remaining = projects.filter((p) => p.id !== id);
    setProjects(remaining);
    if (activeProjectId === id) {
      setActiveProjectId(remaining[0].id);
      setSelectedNodeId(null);
      setSelectedEdgeId(null);
    }
  };

  const handleSwitchTopology = (topology: TopologyType) => {
    if (topology === config.topology) return;
    const firstInv = allInverters.find((i) => i.topology === topology) ?? allInverters[0];

    const updated: ProjectConfig = {
      ...config,
      topology,
      inverterId: firstInv.id,
      inverterCount: topology === 'microinverter' ? Math.max(1, Math.ceil(calc.totalModules / 4)) : 1,
      strings:
        topology === 'microinverter'
          ? [
              {
                id: 'str-1',
                name: 'Micro 1 (4 MPPTs)',
                mpptIndex: 1,
                modulesInSeries: 1,
                parallelStrings: 4,
                cableLengthM: 3,
                azimuthDeg: roofLayout.azimuthDeg,
                tiltDeg: roofLayout.tiltDeg,
                color: STRING_COLORS[0],
              },
              {
                id: 'str-2',
                name: 'Micro 2 (4 MPPTs)',
                mpptIndex: 2,
                modulesInSeries: 1,
                parallelStrings: 4,
                cableLengthM: 3,
                azimuthDeg: roofLayout.azimuthDeg,
                tiltDeg: roofLayout.tiltDeg,
                color: STRING_COLORS[1],
              },
            ]
          : [
              {
                id: 'str-1',
                name: 'String 1 (MPPT 1)',
                mpptIndex: 1,
                modulesInSeries: 6,
                parallelStrings: 1,
                cableLengthM: 22,
                azimuthDeg: roofLayout.azimuthDeg,
                tiltDeg: roofLayout.tiltDeg,
                color: STRING_COLORS[0],
              },
              {
                id: 'str-2',
                name: 'String 2 (MPPT 2)',
                mpptIndex: 2,
                modulesInSeries: 6,
                parallelStrings: 1,
                cableLengthM: 25,
                azimuthDeg: roofLayout.azimuthDeg,
                tiltDeg: roofLayout.tiltDeg,
                color: STRING_COLORS[1],
              },
            ],
    };

    applyConfigAndRebuildVisuals(updated);
  };

  const handleAddString = () => {
    const nextIdx = config.strings.length + 1;
    const newId = `str-${Date.now()}`;
    const isMicro = config.topology === 'microinverter';
    const newStr = {
      id: newId,
      name: isMicro
        ? `Micro ${nextIdx} (4 MPPTs)`
        : `String ${nextIdx} (MPPT ${Math.min(nextIdx, calc.inverter.mpptCount)})`,
      mpptIndex: Math.min(nextIdx, Math.max(1, calc.inverter.mpptCount)),
      modulesInSeries: isMicro ? 1 : 6,
      parallelStrings: isMicro ? 4 : 1,
      cableLengthM: isMicro ? 3 : 24,
      azimuthDeg: roofLayout.azimuthDeg,
      tiltDeg: roofLayout.tiltDeg,
      color: STRING_COLORS[(nextIdx - 1) % STRING_COLORS.length],
    };

    const newNode: DiagramNode = {
      id: `node-pv-${newId}`,
      type: 'pv-array',
      label: newStr.name,
      subtitle: `${newStr.modulesInSeries}S × ${newStr.parallelStrings}P`,
      x: 60,
      y: 80 + (nextIdx - 1) * 150,
      width: 175,
      height: 102,
      stringId: newId,
    };

    updateActiveProject((p) => {
      const targetNode = p.nodes.find((n) =>
        isMicro ? n.type === 'microinverter' : n.type === 'string-box-cc'
      );
      const nextEdges = targetNode
        ? [
            ...p.edges,
            {
              id: `edge-pv-auto-${newId}`,
              fromNodeId: newNode.id,
              fromPort: 'out' as const,
              toNodeId: targetNode.id,
              toPort: 'in' as const,
              kind: 'dc' as const,
              stringId: newId,
              lengthM: newStr.cableLengthM,
            },
          ]
        : p.edges;

      return {
        ...p,
        config: {
          ...p.config,
          inverterCount: isMicro ? p.config.inverterCount + 1 : p.config.inverterCount,
          strings: [...p.config.strings, newStr],
        },
        nodes: [...p.nodes, newNode],
        edges: nextEdges,
      };
    });

    setSelectedNodeId(newNode.id);
  };

  const handleRemoveString = (stringId: string) => {
    if (config.strings.length <= 1) return;
    updateActiveProject((p) => {
      const nodeToRemove = p.nodes.find((n) => n.stringId === stringId);
      return {
        ...p,
        config: {
          ...p.config,
          strings: p.config.strings.filter((s) => s.id !== stringId),
        },
        nodes: nodeToRemove ? p.nodes.filter((n) => n.id !== nodeToRemove.id) : p.nodes,
        edges: nodeToRemove
          ? p.edges.filter(
              (e) => e.fromNodeId !== nodeToRemove.id && e.toNodeId !== nodeToRemove.id
            )
          : p.edges,
      };
    });
    setSelectedNodeId(null);
  };

  const handleAutoLayout = () => {
    const diag = buildDefaultDiagram(config);
    updateActiveProject((p) => ({
      ...p,
      nodes: diag.nodes,
      edges: diag.edges,
    }));
    setSelectedNodeId(null);
    setSelectedEdgeId(null);
  };

  const applyConfigAndRebuildVisuals = (nextConfig: ProjectConfig) => {
    const diag = buildDefaultDiagram(nextConfig);
    updateActiveProject((p) => ({
      ...p,
      config: nextConfig,
      nodes: diag.nodes,
      edges: diag.edges,
      roofLayout: {
        ...buildDefaultRoofLayout(nextConfig, allModules),
        backgroundImageUrl: p.roofLayout.backgroundImageUrl,
        backgroundOpacity: p.roofLayout.backgroundOpacity,
        obstacles: p.roofLayout.obstacles,
      },
    }));
    setSelectedNodeId(null);
    setSelectedEdgeId(null);
  };

  const handleAutoDesignFromBill = (
    monthlyBillBrl: number,
    cityId: string,
    phase: GridPhaseType,
    topology: TopologyType,
    customTariffBrl?: number
  ) => {
    const nextConfig = autoDesignFromBill(
      config,
      monthlyBillBrl,
      cityId,
      phase,
      topology,
      allModules,
      allInverters,
      customTariffBrl
    );
    applyConfigAndRebuildVisuals(nextConfig);
  };

  const handleAutoFixNBR = () => {
    const fixed = autoFixNBRCompliance(config, allModules, allInverters);
    applyConfigAndRebuildVisuals(fixed);
  };

  const handleSyncLayoutToDiagram = () => {
    setConfig((prev) => ({
      ...prev,
      strings: prev.strings.map((s) => {
        const countOnRoof = roofLayout.modules.filter((m) => m.stringId === s.id).length;
        if (countOnRoof === 0) return s;
        if (prev.topology === 'microinverter') {
          return {
            ...s,
            modulesInSeries: 1,
            parallelStrings: countOnRoof,
            azimuthDeg: roofLayout.azimuthDeg,
            tiltDeg: roofLayout.tiltDeg,
          };
        }
        return {
          ...s,
          modulesInSeries: Math.max(1, Math.round(countOnRoof / Math.max(1, s.parallelStrings))),
          azimuthDeg: roofLayout.azimuthDeg,
          tiltDeg: roofLayout.tiltDeg,
        };
      }),
    }));
  };

  const handleRegenerateRoofFromDiagram = () => {
    setRoofLayout((prev) => ({
      ...buildDefaultRoofLayout(config, allModules),
      backgroundImageUrl: prev.backgroundImageUrl,
      backgroundOpacity: prev.backgroundOpacity,
      obstacles: prev.obstacles,
    }));
  };

  const handleSaveProfileDefaults = () => {
    const nextProfile: DesignerProfile = {
      companyName: config.companyName,
      engineerName: config.engineerName,
      creaCft: config.creaCft,
      defaultCityId: config.cityPresetId,
      defaultUtility: config.utility,
    };
    setProfile(nextProfile);
    saveDesignerProfile(nextProfile);
    setProfileSavedToast(true);
    setTimeout(() => setProfileSavedToast(false), 2400);
  };

  const handleExportJson = () => {
    const payload = { version: 1, config, nodes, edges, roofLayout };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(config.projectName || 'projeto-solar').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.solarcad.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJsonFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (parsed.config && Array.isArray(parsed.nodes) && Array.isArray(parsed.edges)) {
          const imported: SavedProjectRecord = {
            id: `proj-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            updatedAt: new Date().toISOString(),
            config: {
              clientAddress: '',
              ucNumber: '',
              companyName: profile.companyName,
              tariffBrlKwh: 0.89,
              targetMonthlyBillBrl: 700,
              ...parsed.config,
            },
            nodes: parsed.nodes,
            edges: parsed.edges,
            roofLayout:
              parsed.roofLayout ?? buildDefaultRoofLayout(parsed.config, allModules),
          };
          setProjects((prev) => [imported, ...prev]);
          setActiveProjectId(imported.id);
        }
      } catch {
        // invalid json
      }
    };
    reader.readAsText(file);
  };

  const handleTabKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const idx = TABS.findIndex((t) => t.id === activeTab);
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      setActiveTab(TABS[(idx + 1) % TABS.length].id);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setActiveTab(TABS[(idx - 1 + TABS.length) % TABS.length].id);
    } else if (e.key === 'Home') {
      e.preventDefault();
      setActiveTab(TABS[0].id);
    } else if (e.key === 'End') {
      e.preventDefault();
      setActiveTab(TABS[TABS.length - 1].id);
    }
  };

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[#F5F5F7] text-[#1D1D1F]">
      {/* Unified macOS-style Frosted Toolbar */}
      <header className="no-print apple-glass z-30 flex shrink-0 items-center justify-between gap-3 border-b border-black/[0.08] px-4 py-2.5">
        {/* Left: App Icon + Active Project Selector */}
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] bg-gradient-to-b from-[#FF9F0A] to-[#FF7A00] text-white shadow-sm">
            <Sun className="h-[18px] w-[18px] stroke-[2.2]" />
          </div>

          <button
            type="button"
            onClick={() => setProjectMetaOpen(true)}
            className="group flex min-w-0 items-center gap-1.5 rounded-lg px-2 py-1 text-left transition hover:bg-black/[0.045]"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="max-w-44 truncate text-[13px] font-semibold tracking-tight text-[#1D1D1F] sm:max-w-60">
                  {config.projectName || 'Projeto sem título'}
                </span>
                <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#86868B] transition group-hover:text-[#1D1D1F]" />
              </div>
              <div className="flex items-center gap-1.5 truncate text-[11px] text-[#6E6E73]">
                <span>
                  {calc.totalDcPowerKwp.toFixed(2)} kWp • {calc.totalAcPowerKw.toFixed(1)} kW CA
                </span>
                <span className="inline-flex items-center gap-0.5 text-[#1E7E34]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#34C759]" />
                  Salvo
                </span>
              </div>
            </div>
          </button>
        </div>

        {/* Center: Apple Segmented Control Tabs */}
        <div
          role="tablist"
          aria-label="Áreas de trabalho do projeto fotovoltaico"
          onKeyDown={handleTabKeyDown}
          className="nbr-tablist shrink-0"
        >
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                id={`tab-${tab.id}`}
                aria-selected={selected}
                tabIndex={selected ? 0 : -1}
                onClick={() => setActiveTab(tab.id)}
                className="nbr-tab"
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Right: Mode Toggle + NBR Status + Projects & Catalog */}
        <div className="flex shrink-0 items-center gap-1.5">
          <div
            aria-label="Nível de interface"
            className="inline-flex items-center rounded-[10px] bg-black/[0.055] p-0.5 text-[11.5px] font-medium"
          >
            <button
              type="button"
              onClick={() => setUserMode('easy')}
              className={`inline-flex items-center gap-1 rounded-[8px] px-2.5 py-1 transition ${
                userMode === 'easy'
                  ? 'bg-white text-[#0071E3] shadow-2xs'
                  : 'text-[#6E6E73] hover:text-[#1D1D1F]'
              }`}
            >
              <Sparkles className="h-3 w-3" />
              Fácil
            </button>
            <button
              type="button"
              onClick={() => setUserMode('technical')}
              className={`inline-flex items-center gap-1 rounded-[8px] px-2.5 py-1 transition ${
                userMode === 'technical'
                  ? 'bg-white text-[#1D1D1F] shadow-2xs'
                  : 'text-[#6E6E73] hover:text-[#1D1D1F]'
              }`}
            >
              <SlidersHorizontal className="h-3 w-3" />
              NBR Pro
            </button>
          </div>

          <button
            type="button"
            onClick={() => setActiveTab('memorial')}
            className={`hidden items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-medium transition xl:inline-flex ${
              calc.overallStatus === 'error'
                ? 'bg-[#FFE5E5] text-[#C92A2A] hover:bg-[#FFD6D6]'
                : calc.overallStatus === 'warning'
                  ? 'bg-[#FFF4E0] text-[#B25E09] hover:bg-[#FFEBC7]'
                  : 'bg-[#E6F7EC] text-[#1E7E34] hover:bg-[#D5F2DF]'
            }`}
          >
            {calc.overallStatus === 'error' ? (
              <XCircle className="h-3.5 w-3.5" />
            ) : calc.overallStatus === 'warning' ? (
              <AlertTriangle className="h-3.5 w-3.5" />
            ) : (
              <CheckCircle2 className="h-3.5 w-3.5" />
            )}
            {calc.overallStatus === 'ok'
              ? 'Conforme NBR'
              : calc.overallStatus === 'warning'
                ? 'Atenção NBR'
                : 'Revisar NBR'}
          </button>

          <button
            type="button"
            onClick={() => setProjectsOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0071E3] px-3 py-1.5 text-[12px] font-medium text-white shadow-xs transition hover:bg-[#0077ED]"
          >
            <FolderOpen className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Projetos ({projects.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setCatalogOpen(true)}
            title="Catálogo de Módulos e Inversores"
            className="inline-flex items-center gap-1.5 rounded-lg border border-black/[0.09] bg-white px-2.5 py-1.5 text-[12px] font-medium text-[#1D1D1F] shadow-2xs transition hover:bg-[#F5F5F7]"
          >
            <Cpu className="h-3.5 w-3.5 text-[#6E6E73]" />
            <span className="hidden md:inline">Catálogo</span>
          </button>
        </div>
      </header>

      {/* Main Workspace Panels */}
      <main className="flex min-h-0 flex-1 overflow-hidden">
        {activeTab === 'diagram' && (
          <div
            role="tabpanel"
            aria-labelledby="tab-diagram"
            className="flex min-h-0 flex-1 overflow-hidden"
          >
            <DiagramCanvas
              config={config}
              calc={calc}
              nodes={nodes}
              edges={edges}
              selectedNodeId={selectedNodeId}
              selectedEdgeId={selectedEdgeId}
              onSelectNode={setSelectedNodeId}
              onSelectEdge={setSelectedEdgeId}
              onUpdateNodes={setNodes}
              onUpdateEdges={setEdges}
              onAddString={handleAddString}
              onAutoLayout={handleAutoLayout}
              easyMode={userMode === 'easy'}
              onAutoFixNBR={handleAutoFixNBR}
            />
            {userMode === 'easy' ? (
              <GuidedAssistantPanel
                config={config}
                calc={calc}
                onAutoDesign={handleAutoDesignFromBill}
                onAutoFixNBR={handleAutoFixNBR}
                onSwitchToTechnical={() => setUserMode('technical')}
                onGoToRoof={() => setActiveTab('roof')}
                onGoToMemorial={() => setActiveTab('memorial')}
              />
            ) : (
              <PropertiesPanel
                config={config}
                calc={calc}
                selectedNode={selectedNode}
                modulesCatalog={allModules}
                invertersCatalog={allInverters}
                onChangeConfig={setConfig}
                onSwitchTopology={handleSwitchTopology}
                onAddString={handleAddString}
                onRemoveString={handleRemoveString}
                onAutoFixNBR={handleAutoFixNBR}
                onSwitchToEasy={() => setUserMode('easy')}
                onOpenCatalog={() => setCatalogOpen(true)}
              />
            )}
          </div>
        )}

        {activeTab === 'roof' && (
          <div
            role="tabpanel"
            aria-labelledby="tab-roof"
            className="flex min-h-0 flex-1 overflow-hidden"
          >
            <RoofLayoutEditor
              config={config}
              calc={calc}
              layout={roofLayout}
              onChangeLayout={setRoofLayout}
              onSyncLayoutToDiagram={handleSyncLayoutToDiagram}
              onRegenerateFromDiagram={handleRegenerateRoofFromDiagram}
            />
          </div>
        )}

        {activeTab === 'memorial' && (
          <div
            role="tabpanel"
            aria-labelledby="tab-memorial"
            className="flex min-h-0 flex-1 overflow-hidden"
          >
            <NBRDocumentationPanel
              config={config}
              calc={calc}
              onEditProjectMeta={() => setProjectMetaOpen(true)}
            />
          </div>
        )}
      </main>

      {/* Native <dialog> Sheet: Projects Manager (LocalStorage) */}
      <ProjectsModal
        open={projectsOpen}
        onClose={() => setProjectsOpen(false)}
        projects={projects}
        activeProjectId={activeProject.id}
        modulesCatalog={allModules}
        invertersCatalog={allInverters}
        onSelectProject={(id) => {
          setActiveProjectId(id);
          setSelectedNodeId(null);
          setSelectedEdgeId(null);
        }}
        onCreateProject={handleCreateProject}
        onDuplicateProject={handleDuplicateProject}
        onDeleteProject={handleDeleteProject}
        onExportBackup={handleExportJson}
        onImportJsonFile={handleImportJsonFile}
      />

      {/* Native <dialog> Sheet: Custom Equipment Catalog (LocalStorage) */}
      <CatalogModal
        open={catalogOpen}
        onClose={() => setCatalogOpen(false)}
        builtInModules={PV_MODULES}
        customModules={customModules}
        builtInInverters={INVERTERS}
        customInverters={customInverters}
        onAddModule={(mod) => setCustomModules((prev) => [mod, ...prev])}
        onRemoveModule={(id) => setCustomModules((prev) => prev.filter((m) => m.id !== id))}
        onAddInverter={(inv) => setCustomInverters((prev) => [inv, ...prev])}
        onRemoveInverter={(id) => setCustomInverters((prev) => prev.filter((i) => i.id !== id))}
      />

      {/* Native <dialog> Sheet: Project, Client & RT Profile */}
      <ModalDialog
        open={projectMetaOpen}
        onClose={() => setProjectMetaOpen(false)}
        title="Dados do Projeto, Cliente e Responsável Técnico"
        subtitle="Salvo automaticamente no projeto atual. Você também pode gravar seus dados de RT/Empresa como padrão para todos os próximos projetos."
      >
        <div className="space-y-4 text-[13px]">
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <label className="block sm:col-span-2">
              <span className="font-medium text-[#6E6E73]">Nome do Projeto</span>
              <input
                type="text"
                placeholder="Ex: UFV Residência João Paulo — 6,6 kWp"
                value={config.projectName}
                onChange={(e) => setConfig((p) => ({ ...p, projectName: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-black/[0.12] bg-[#FBFBFD] px-3.5 py-2 text-[#1D1D1F] transition focus:border-[#0071E3] focus:bg-white focus:outline-none focus:ring-3 focus:ring-[#0071E3]/15"
              />
            </label>
            <label className="block">
              <span className="font-medium text-[#6E6E73]">Cliente / Titular da Conta</span>
              <input
                type="text"
                placeholder="Nome completo ou razão social"
                value={config.clientName}
                onChange={(e) => setConfig((p) => ({ ...p, clientName: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-black/[0.12] bg-[#FBFBFD] px-3.5 py-2 text-[#1D1D1F] transition focus:border-[#0071E3] focus:bg-white focus:outline-none focus:ring-3 focus:ring-[#0071E3]/15"
              />
            </label>
            <label className="block">
              <span className="font-medium text-[#6E6E73]">Nº da Unidade Consumidora (UC)</span>
              <input
                type="text"
                placeholder="Ex: 1004589210"
                value={config.ucNumber}
                onChange={(e) => setConfig((p) => ({ ...p, ucNumber: e.target.value }))}
                className="font-mono-tech mt-1 w-full rounded-xl border border-black/[0.12] bg-[#FBFBFD] px-3.5 py-2 text-[#1D1D1F] transition focus:border-[#0071E3] focus:bg-white focus:outline-none focus:ring-3 focus:ring-[#0071E3]/15"
              />
            </label>
            <label className="block sm:col-span-2">
              <span className="font-medium text-[#6E6E73]">Endereço da Instalação</span>
              <input
                type="text"
                placeholder="Rua, nº, bairro, cidade/UF"
                value={config.clientAddress}
                onChange={(e) => setConfig((p) => ({ ...p, clientAddress: e.target.value }))}
                className="mt-1 w-full rounded-xl border border-black/[0.12] bg-[#FBFBFD] px-3.5 py-2 text-[#1D1D1F] transition focus:border-[#0071E3] focus:bg-white focus:outline-none focus:ring-3 focus:ring-[#0071E3]/15"
              />
            </label>
          </div>

          <div className="border-t border-black/[0.07] pt-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <span className="text-[12px] font-semibold text-[#1D1D1F]">
                Responsável Técnico (ART / TRT)
              </span>
              <button
                type="button"
                onClick={handleSaveProfileDefaults}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#E8F2FF] px-3 py-1 text-[11.5px] font-medium text-[#0071E3] transition hover:bg-[#D6E8FF]"
              >
                {profileSavedToast ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#1E8E3E]" />
                    <span className="text-[#1E7E34]">Perfil padrão salvo!</span>
                  </>
                ) : (
                  'Salvar meu perfil RT como padrão'
                )}
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
              <label className="block">
                <span className="font-medium text-[#6E6E73]">Empresa / Integradora</span>
                <input
                  type="text"
                  placeholder="Sua empresa"
                  value={config.companyName}
                  onChange={(e) => setConfig((p) => ({ ...p, companyName: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-black/[0.12] bg-[#FBFBFD] px-3 py-2 text-[#1D1D1F] focus:border-[#0071E3] focus:bg-white focus:outline-none"
                />
              </label>
              <label className="block">
                <span className="font-medium text-[#6E6E73]">Nome do RT</span>
                <input
                  type="text"
                  placeholder="Eng. / Téc. Eletrotécnico"
                  value={config.engineerName}
                  onChange={(e) => setConfig((p) => ({ ...p, engineerName: e.target.value }))}
                  className="mt-1 w-full rounded-xl border border-black/[0.12] bg-[#FBFBFD] px-3 py-2 text-[#1D1D1F] focus:border-[#0071E3] focus:bg-white focus:outline-none"
                />
              </label>
              <label className="block">
                <span className="font-medium text-[#6E6E73]">CREA / CFT</span>
                <input
                  type="text"
                  placeholder="Ex: CFT-SP 0000000"
                  value={config.creaCft}
                  onChange={(e) => setConfig((p) => ({ ...p, creaCft: e.target.value }))}
                  className="font-mono-tech mt-1 w-full rounded-xl border border-black/[0.12] bg-[#FBFBFD] px-3 py-2 text-[#1D1D1F] focus:border-[#0071E3] focus:bg-white focus:outline-none"
                />
              </label>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3.5 border-t border-black/[0.07] pt-4">
            <label className="block">
              <span className="font-medium text-[#6E6E73]">Queda Máx. Alvo CC (%)</span>
              <input
                type="number"
                step={0.5}
                min={0.5}
                max={4}
                value={config.dcMaxDropPct}
                onChange={(e) =>
                  setConfig((p) => ({ ...p, dcMaxDropPct: Number(e.target.value) || 1.5 }))
                }
                className="font-mono-tech mt-1 w-full rounded-xl border border-black/[0.12] bg-[#FBFBFD] px-3.5 py-2 text-[#1D1D1F]"
              />
            </label>
            <label className="block">
              <span className="font-medium text-[#6E6E73]">Queda Máx. Alvo CA (%)</span>
              <input
                type="number"
                step={0.5}
                min={0.5}
                max={5}
                value={config.acMaxDropPct}
                onChange={(e) =>
                  setConfig((p) => ({ ...p, acMaxDropPct: Number(e.target.value) || 2.0 }))
                }
                className="font-mono-tech mt-1 w-full rounded-xl border border-black/[0.12] bg-[#FBFBFD] px-3.5 py-2 text-[#1D1D1F]"
              />
            </label>
          </div>
        </div>
      </ModalDialog>
    </div>
  );
}

export default App;
