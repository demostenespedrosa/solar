import React, { useRef, useState } from 'react';
import {
  Compass,
  Grid2x2Plus,
  ImagePlus,
  Layers,
  Plus,
  RefreshCw,
  RotateCw,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { calcOrientationFactor } from '../engine/nbrCalculations';
import {
  ModuleOrientation,
  ProjectCalculationResult,
  ProjectConfig,
  RoofLayoutState,
  RoofModulePlacement,
  RoofObstacle,
} from '../types/solar';

interface RoofLayoutEditorProps {
  config: ProjectConfig;
  calc: ProjectCalculationResult;
  layout: RoofLayoutState;
  onChangeLayout: (updater: (prev: RoofLayoutState) => RoofLayoutState) => void;
  onSyncLayoutToDiagram: () => void;
  onRegenerateFromDiagram: () => void;
}

const PX_PER_M = 58;

const inputCls =
  'mt-1 w-full rounded-lg border border-black/[0.12] bg-white px-2.5 py-1.5 text-[12px] text-[#1D1D1F] transition focus:border-[#0071E3] focus:outline-none focus:ring-3 focus:ring-[#0071E3]/15';

export const RoofLayoutEditor: React.FC<RoofLayoutEditorProps> = ({
  config,
  calc,
  layout,
  onChangeLayout,
  onSyncLayoutToDiagram,
  onRegenerateFromDiagram,
}) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [activeStringId, setActiveStringId] = useState<string>(config.strings[0]?.id ?? 'str-1');
  const [defaultOrientation, setDefaultOrientation] = useState<ModuleOrientation>('portrait');
  const [selectedModId, setSelectedModId] = useState<string | null>(null);
  const [selectedObsId, setSelectedObsId] = useState<string | null>(null);

  const [dragState, setDragState] = useState<{
    kind: 'module' | 'obstacle';
    id: string;
    startClientX: number;
    startClientY: number;
    origXM: number;
    origYM: number;
  } | null>(null);

  const modWPortrait = calc.module.widthMm / 1000;
  const modHPortrait = calc.module.lengthMm / 1000;

  const getModDims = (ori: ModuleOrientation) =>
    ori === 'portrait'
      ? { w: modWPortrait, h: modHPortrait }
      : { w: modHPortrait, h: modWPortrait };

  const orientationEff =
    Math.round(calcOrientationFactor(layout.azimuthDeg, layout.tiltDeg) * 1000) / 10;

  const roofCountByString = config.strings.map((s) => ({
    string: s,
    placed: layout.modules.filter((m) => m.stringId === s.id).length,
    diagramQty: s.modulesInSeries * s.parallelStrings,
  }));
  const isOutOfSync =
    layout.modules.length !== calc.totalModules ||
    roofCountByString.some((item) => item.placed !== item.diagramQty);

  const snapM = (val: number) => Math.round(val * 20) / 20;

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragState) return;
    const dxM = (e.clientX - dragState.startClientX) / PX_PER_M;
    const dyM = (e.clientY - dragState.startClientY) / PX_PER_M;

    if (dragState.kind === 'module') {
      onChangeLayout((prev) => ({
        ...prev,
        modules: prev.modules.map((m) => {
          if (m.id !== dragState.id) return m;
          const dims = getModDims(m.orientation);
          const nx = Math.max(0.1, Math.min(prev.widthM - dims.w - 0.1, snapM(dragState.origXM + dxM)));
          const ny = Math.max(0.1, Math.min(prev.heightM - dims.h - 0.1, snapM(dragState.origYM + dyM)));
          return { ...m, xM: nx, yM: ny };
        }),
      }));
    } else {
      onChangeLayout((prev) => ({
        ...prev,
        obstacles: prev.obstacles.map((o) => {
          if (o.id !== dragState.id) return o;
          const nx = Math.max(0, Math.min(prev.widthM - o.widthM, snapM(dragState.origXM + dxM)));
          const ny = Math.max(0, Math.min(prev.heightM - o.heightM, snapM(dragState.origYM + dyM)));
          return { ...o, xM: nx, yM: ny };
        }),
      }));
    }
  };

  const handleAddSingleModule = () => {
    const dims = getModDims(defaultOrientation);
    const offset = (layout.modules.length % 6) * 0.25;
    const newMod: RoofModulePlacement = {
      id: `rmod-${Date.now()}`,
      xM: snapM(Math.min(layout.widthM - dims.w - 0.3, 0.6 + offset)),
      yM: snapM(Math.min(layout.heightM - dims.h - 0.3, 0.6 + offset)),
      orientation: defaultOrientation,
      stringId: config.strings.some((s) => s.id === activeStringId)
        ? activeStringId
        : config.strings[0].id,
    };
    onChangeLayout((prev) => ({ ...prev, modules: [...prev.modules, newMod] }));
    setSelectedModId(newMod.id);
    setSelectedObsId(null);
  };

  const handleAutoFillRow = () => {
    const dims = getModDims(defaultOrientation);
    const gap = 0.05;
    const margin = 0.6;
    const maxCols = Math.max(1, Math.floor((layout.widthM - margin * 2) / (dims.w + gap)));
    const existingMaxY =
      layout.modules.length > 0
        ? Math.max(...layout.modules.map((m) => m.yM + getModDims(m.orientation).h)) + 0.35
        : margin;

    const targetY = existingMaxY + dims.h <= layout.heightM - 0.3 ? existingMaxY : margin;
    const strId = config.strings.some((s) => s.id === activeStringId)
      ? activeStringId
      : config.strings[0].id;

    const newMods: RoofModulePlacement[] = [];
    for (let c = 0; c < maxCols; c++) {
      const xM = snapM(margin + c * (dims.w + gap));
      const hitsObs = layout.obstacles.some(
        (o) =>
          xM < o.xM + o.widthM + 0.15 &&
          xM + dims.w > o.xM - 0.15 &&
          targetY < o.yM + o.heightM + 0.15 &&
          targetY + dims.h > o.yM - 0.15
      );
      if (hitsObs) continue;

      newMods.push({
        id: `rmod-${Date.now()}-${c}`,
        xM,
        yM: snapM(targetY),
        orientation: defaultOrientation,
        stringId: strId,
      });
    }

    onChangeLayout((prev) => ({ ...prev, modules: [...prev.modules, ...newMods] }));
  };

  const handleAddObstacle = () => {
    const obs: RoofObstacle = {
      id: `obs-${Date.now()}`,
      label: 'Caixa d’água',
      xM: snapM(layout.widthM / 2 - 0.6),
      yM: snapM(layout.heightM / 2 - 0.6),
      widthM: 1.2,
      heightM: 1.2,
    };
    onChangeLayout((prev) => ({ ...prev, obstacles: [...prev.obstacles, obs] }));
    setSelectedObsId(obs.id);
    setSelectedModId(null);
  };

  const handleBackgroundUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onChangeLayout((prev) => ({ ...prev, backgroundImageUrl: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const selectedMod = layout.modules.find((m) => m.id === selectedModId) ?? null;

  const getAzimuthCardinal = (deg: number) => {
    const dirs = ['N (Ideal BR)', 'NE', 'L', 'SE', 'S (Menor ganho)', 'SO', 'O', 'NO'];
    const idx = Math.round((((deg % 360) + 360) % 360) / 45) % 8;
    return dirs[idx];
  };

  const totalRoofAreaM2 = layout.widthM * layout.heightM;
  const occupiedModulesAreaM2 = layout.modules.length * modWPortrait * modHPortrait;
  const roofWeightKg = layout.modules.length * (calc.module.weightKg + 3.2);

  return (
    <div className="flex h-full min-h-0 flex-1 overflow-hidden">
      {/* Left macOS Roof Inspector Sidebar */}
      <aside className="no-print flex w-76 shrink-0 flex-col border-r border-black/[0.08] bg-[#FBFBFD]">
        <div className="border-b border-black/[0.06] px-4 py-3.5">
          <h2 className="text-[13px] font-semibold tracking-tight text-[#1D1D1F]">
            Layout de Telhado
          </h2>
          <p className="mt-0.5 text-[11px] text-[#6E6E73]">
            Módulos em escala real ({calc.module.lengthMm}×{calc.module.widthMm}mm) integrados ao unifilar.
          </p>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-3.5 text-[12px]">
          {/* Sync Card */}
          <div
            className={`rounded-2xl border p-3 ${
              isOutOfSync
                ? 'border-[#FF9500]/35 bg-[#FFFBF2]'
                : 'border-[#34C759]/30 bg-[#F4FCF6]'
            }`}
          >
            <div className="flex items-center justify-between font-semibold">
              <span className={isOutOfSync ? 'text-[#B25E09]' : 'text-[#1E7E34]'}>
                {isOutOfSync ? 'Fora de sincronia' : 'Sincronizado'}
              </span>
              <span className="font-mono-tech text-[11px] text-[#1D1D1F]">
                {layout.modules.length} / {calc.totalModules} mód
              </span>
            </div>
            <div className="mt-2.5 flex gap-1.5">
              <button
                type="button"
                onClick={onSyncLayoutToDiagram}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#0071E3] px-2.5 py-1.5 text-[11.5px] font-medium text-white shadow-2xs transition hover:bg-[#0077ED]"
              >
                <RefreshCw className="h-3 w-3" />
                Aplicar ao Unifilar
              </button>
              <button
                type="button"
                onClick={onRegenerateFromDiagram}
                title="Recriar módulos no telhado a partir das strings do diagrama"
                className="rounded-lg border border-black/[0.1] bg-white px-2.5 py-1.5 text-[11.5px] font-medium text-[#1D1D1F] transition hover:bg-[#F5F5F7]"
              >
                Do Unifilar
              </button>
            </div>
          </div>

          {/* Roof Geometry Card */}
          <section className="space-y-2.5 rounded-2xl border border-black/[0.07] bg-white p-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
            <h3 className="flex items-center gap-1.5 text-[12px] font-semibold text-[#1D1D1F]">
              <Compass className="h-3.5 w-3.5 text-[#FF9500]" />
              Geometria e Orientação
            </h3>

            <div className="grid grid-cols-2 gap-2">
              <label className="block">
                <span className="text-[11px] font-medium text-[#6E6E73]">Largura (m)</span>
                <input
                  type="number"
                  min={4}
                  max={40}
                  step={0.5}
                  value={layout.widthM}
                  onChange={(e) =>
                    onChangeLayout((prev) => ({
                      ...prev,
                      widthM: Math.max(4, Number(e.target.value) || 10),
                    }))
                  }
                  className={`${inputCls} font-mono-tech`}
                />
              </label>

              <label className="block">
                <span className="text-[11px] font-medium text-[#6E6E73]">Comprimento (m)</span>
                <input
                  type="number"
                  min={4}
                  max={30}
                  step={0.5}
                  value={layout.heightM}
                  onChange={(e) =>
                    onChangeLayout((prev) => ({
                      ...prev,
                      heightM: Math.max(4, Number(e.target.value) || 8),
                    }))
                  }
                  className={`${inputCls} font-mono-tech`}
                />
              </label>
            </div>

            <label className="block pt-1">
              <div className="flex justify-between text-[11px]">
                <span className="font-medium text-[#6E6E73]">Azimute ({layout.azimuthDeg}°)</span>
                <span className="font-semibold text-[#0071E3]">
                  {getAzimuthCardinal(layout.azimuthDeg)}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={355}
                step={5}
                value={layout.azimuthDeg}
                onChange={(e) =>
                  onChangeLayout((prev) => ({ ...prev, azimuthDeg: Number(e.target.value) }))
                }
                className="mt-1 w-full accent-[#0071E3]"
              />
            </label>

            <label className="block">
              <div className="flex justify-between text-[11px]">
                <span className="font-medium text-[#6E6E73]">Inclinação</span>
                <span className="font-mono-tech font-medium text-[#1D1D1F]">{layout.tiltDeg}°</span>
              </div>
              <input
                type="range"
                min={0}
                max={45}
                step={1}
                value={layout.tiltDeg}
                onChange={(e) =>
                  onChangeLayout((prev) => ({ ...prev, tiltDeg: Number(e.target.value) }))
                }
                className="mt-1 w-full accent-[#0071E3]"
              />
            </label>

            <div className="flex items-center justify-between rounded-xl bg-[#F5F5F7] px-3 py-2 text-[11.5px]">
              <span className="text-[#6E6E73]">Eficiência de Orientação</span>
              <span
                className={`font-mono-tech font-semibold ${
                  orientationEff >= 95
                    ? 'text-[#1E7E34]'
                    : orientationEff >= 88
                      ? 'text-[#C96A00]'
                      : 'text-[#D93025]'
                }`}
              >
                {orientationEff}%
              </span>
            </div>
          </section>

          {/* String Allocation Card */}
          <section className="space-y-2 rounded-2xl border border-black/[0.07] bg-white p-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
            <h3 className="flex items-center gap-1.5 text-[12px] font-semibold text-[#1D1D1F]">
              <Layers className="h-3.5 w-3.5 text-[#0071E3]" />
              Alocação por String / MPPT
            </h3>

            <div className="space-y-1.5">
              {roofCountByString.map(({ string, placed, diagramQty }) => (
                <button
                  key={string.id}
                  type="button"
                  onClick={() => setActiveStringId(string.id)}
                  className={`flex w-full items-center justify-between rounded-xl border px-2.5 py-2 text-left transition ${
                    activeStringId === string.id
                      ? 'border-[#0071E3] bg-[#F5F9FF]'
                      : 'border-black/[0.06] bg-[#FBFBFD] hover:bg-[#F5F5F7]'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: string.color }}
                    />
                    <span className="font-medium text-[#1D1D1F]">{string.name}</span>
                  </div>
                  <span className="font-mono-tech text-[11px] text-[#6E6E73]">
                    {placed} mód {placed !== diagramQty ? `(unif: ${diagramQty})` : ''}
                  </span>
                </button>
              ))}
            </div>
          </section>

          {/* Insertion Controls Card */}
          <section className="space-y-2.5 rounded-2xl border border-black/[0.07] bg-white p-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
            <div className="grid grid-cols-2 gap-1 rounded-[10px] bg-black/[0.055] p-0.5">
              <button
                type="button"
                onClick={() => setDefaultOrientation('portrait')}
                className={`rounded-[8px] py-1 text-[11px] font-medium transition ${
                  defaultOrientation === 'portrait'
                    ? 'bg-white text-[#1D1D1F] shadow-xs'
                    : 'text-[#6E6E73] hover:text-[#1D1D1F]'
                }`}
              >
                Retrato
              </button>
              <button
                type="button"
                onClick={() => setDefaultOrientation('landscape')}
                className={`rounded-[8px] py-1 text-[11px] font-medium transition ${
                  defaultOrientation === 'landscape'
                    ? 'bg-white text-[#1D1D1F] shadow-xs'
                    : 'text-[#6E6E73] hover:text-[#1D1D1F]'
                }`}
              >
                Paisagem
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={handleAddSingleModule}
                className="flex items-center justify-center gap-1 rounded-xl bg-[#E8F2FF] px-2.5 py-2 text-[11.5px] font-medium text-[#0071E3] transition hover:bg-[#D6E8FF]"
              >
                <Plus className="h-3.5 w-3.5" /> Módulo
              </button>
              <button
                type="button"
                onClick={handleAutoFillRow}
                className="flex items-center justify-center gap-1 rounded-xl bg-[#E6F7EC] px-2.5 py-2 text-[11.5px] font-medium text-[#1E7E34] transition hover:bg-[#D5F2DF]"
              >
                <Grid2x2Plus className="h-3.5 w-3.5" /> Fileira
              </button>
            </div>

            <button
              type="button"
              onClick={handleAddObstacle}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-black/[0.09] bg-[#FBFBFD] px-2.5 py-1.5 text-[11.5px] font-medium text-[#1D1D1F] transition hover:bg-[#F5F5F7]"
            >
              <ShieldAlert className="h-3.5 w-3.5 text-[#D93025]" />
              Inserir Obstáculo / Sombra
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleBackgroundUpload}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-black/[0.18] bg-[#FBFBFD] px-2.5 py-2 text-[11.5px] font-medium text-[#6E6E73] transition hover:border-[#0071E3] hover:text-[#0071E3]"
            >
              <ImagePlus className="h-3.5 w-3.5" />
              Importar Foto / Planta
            </button>

            {layout.backgroundImageUrl && (
              <div className="space-y-1 pt-1">
                <div className="flex items-center justify-between text-[11px] text-[#6E6E73]">
                  <span>Opacidade da planta</span>
                  <button
                    type="button"
                    onClick={() =>
                      onChangeLayout((prev) => ({ ...prev, backgroundImageUrl: undefined }))
                    }
                    className="font-medium text-[#D93025] hover:underline"
                  >
                    Remover
                  </button>
                </div>
                <input
                  type="range"
                  min={0.1}
                  max={0.9}
                  step={0.05}
                  value={layout.backgroundOpacity}
                  onChange={(e) =>
                    onChangeLayout((prev) => ({
                      ...prev,
                      backgroundOpacity: Number(e.target.value),
                    }))
                  }
                  className="w-full accent-[#0071E3]"
                />
              </div>
            )}
          </section>

          {/* Structural Summary */}
          <section className="space-y-1.5 rounded-2xl border border-black/[0.07] bg-white p-3.5 font-mono-tech text-[11px]">
            <div className="flex justify-between">
              <span className="text-[#6E6E73]">Área do telhado</span>
              <span className="font-medium text-[#1D1D1F]">{totalRoofAreaM2.toFixed(1)} m²</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#6E6E73]">Área ocupada</span>
              <span className="font-medium text-[#0071E3]">{occupiedModulesAreaM2.toFixed(1)} m²</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#6E6E73]">Peso estimado</span>
              <span className="font-medium text-[#1D1D1F]">
                {roofWeightKg.toFixed(0)} kg ({(roofWeightKg / Math.max(1, occupiedModulesAreaM2)).toFixed(1)} kg/m²)
              </span>
            </div>
          </section>
        </div>
      </aside>

      {/* Main Freeform Architectural Roof Canvas */}
      <div className="cad-grid-freeform relative flex flex-1 flex-col items-center justify-start overflow-auto px-10 pb-10 pt-24">
        {/* Selected Module Floating Apple Pill */}
        {selectedMod && (
          <div className="no-print apple-glass apple-shadow absolute top-4 z-20 flex items-center gap-2 rounded-full border border-black/[0.08] px-3.5 py-1.5 text-[12px]">
            <span className="font-medium text-[#6E6E73]">Módulo:</span>
            <button
              type="button"
              onClick={() =>
                onChangeLayout((prev) => ({
                  ...prev,
                  modules: prev.modules.map((m) =>
                    m.id === selectedMod.id
                      ? {
                          ...m,
                          orientation: m.orientation === 'portrait' ? 'landscape' : 'portrait',
                        }
                      : m
                  ),
                }))
              }
              className="inline-flex items-center gap-1 rounded-full bg-black/[0.05] px-2.5 py-1 font-medium text-[#1D1D1F] hover:bg-black/[0.09]"
            >
              <RotateCw className="h-3.5 w-3.5 text-[#0071E3]" />
              Girar 90°
            </button>
            <select
              aria-label="Atribuir módulo à string"
              value={selectedMod.stringId}
              onChange={(e) =>
                onChangeLayout((prev) => ({
                  ...prev,
                  modules: prev.modules.map((m) =>
                    m.id === selectedMod.id ? { ...m, stringId: e.target.value } : m
                  ),
                }))
              }
              className="rounded-full border border-black/[0.1] bg-white px-2.5 py-1 text-[12px] text-[#1D1D1F]"
            >
              {config.strings.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => {
                onChangeLayout((prev) => ({
                  ...prev,
                  modules: prev.modules.filter((m) => m.id !== selectedMod.id),
                }));
                setSelectedModId(null);
              }}
              className="inline-flex items-center gap-1 rounded-full bg-[#FFE5E5] px-2.5 py-1 font-medium text-[#C92A2A] hover:bg-[#FFD6D6]"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Remover
            </button>
          </div>
        )}

        {selectedObsId && (
          <div className="no-print apple-glass apple-shadow absolute top-4 z-20 flex items-center gap-2 rounded-full border border-black/[0.08] px-3.5 py-1.5 text-[12px]">
            <span className="font-medium text-[#C92A2A]">Obstáculo selecionado</span>
            <button
              type="button"
              onClick={() => {
                onChangeLayout((prev) => ({
                  ...prev,
                  obstacles: prev.obstacles.filter((o) => o.id !== selectedObsId),
                }));
                setSelectedObsId(null);
              }}
              className="inline-flex items-center gap-1 rounded-full bg-[#FFE5E5] px-2.5 py-1 font-medium text-[#C92A2A] hover:bg-[#FFD6D6]"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Remover
            </button>
          </div>
        )}

        {/* Frosted Apple Compass Widget Top-Right */}
        <div className="no-print apple-glass apple-shadow pointer-events-none absolute right-5 top-4 flex items-center gap-2.5 rounded-2xl border border-black/[0.08] px-3 py-2">
          <svg width="42" height="42" viewBox="0 0 60 60">
            <circle cx="30" cy="30" r="24" fill="#FFFFFF" stroke="rgba(0,0,0,0.12)" strokeWidth="1.5" />
            <text x="30" y="13" textAnchor="middle" fontSize="9" fontWeight="700" fill="#FF3B30">
              N
            </text>
            <text x="30" y="53" textAnchor="middle" fontSize="8" fill="#86868B">
              S
            </text>
            <text x="50" y="33" textAnchor="middle" fontSize="8" fill="#86868B">
              L
            </text>
            <text x="10" y="33" textAnchor="middle" fontSize="8" fill="#86868B">
              O
            </text>
            <g transform={`rotate(${layout.azimuthDeg}, 30, 30)`}>
              <polygon points="30,13 34,30 30,27 26,30" fill="#0071E3" />
              <polygon points="30,47 33,30 30,33 27,30" fill="#C7C7CC" />
            </g>
          </svg>
          <div className="font-mono-tech text-[11px] leading-tight">
            <div className="font-semibold text-[#1D1D1F]">Az {layout.azimuthDeg}°</div>
            <div className="text-[#6E6E73]">Incl. {layout.tiltDeg}°</div>
          </div>
        </div>

        {/* Scaled Architectural Roof Plan SVG */}
        <svg
          ref={svgRef}
          width={layout.widthM * PX_PER_M + 80}
          height={layout.heightM * PX_PER_M + 80}
          className="max-w-none select-none overflow-visible"
          onPointerMove={handlePointerMove}
          onPointerUp={() => setDragState(null)}
          onPointerLeave={() => setDragState(null)}
          onClick={() => {
            setSelectedModId(null);
            setSelectedObsId(null);
          }}
        >
          <defs>
            <filter id="roof-shadow" x="-6%" y="-6%" width="112%" height="116%">
              <feDropShadow dx="0" dy="8" stdDeviation="12" floodColor="#000000" floodOpacity="0.08" />
            </filter>
          </defs>

          <g transform="translate(40, 40)">
            {/* Crisp White Architectural Roof Plane */}
            <rect
              x="0"
              y="0"
              width={layout.widthM * PX_PER_M}
              height={layout.heightM * PX_PER_M}
              rx="12"
              fill="#FFFFFF"
              stroke="rgba(0,0,0,0.14)"
              strokeWidth="1.5"
              filter="url(#roof-shadow)"
            />

            {layout.backgroundImageUrl && (
              <image
                href={layout.backgroundImageUrl}
                x="0"
                y="0"
                width={layout.widthM * PX_PER_M}
                height={layout.heightM * PX_PER_M}
                preserveAspectRatio="xMidYMid slice"
                opacity={layout.backgroundOpacity}
              />
            )}

            {/* 1m Architectural Grid */}
            {Array.from({ length: Math.floor(layout.widthM) }).map((_, i) => (
              <line
                key={`gx-${i}`}
                x1={(i + 1) * PX_PER_M}
                y1="0"
                x2={(i + 1) * PX_PER_M}
                y2={layout.heightM * PX_PER_M}
                stroke="rgba(0,0,0,0.06)"
                strokeDasharray="4 4"
              />
            ))}
            {Array.from({ length: Math.floor(layout.heightM) }).map((_, i) => (
              <line
                key={`gy-${i}`}
                x1="0"
                y1={(i + 1) * PX_PER_M}
                x2={layout.widthM * PX_PER_M}
                y2={(i + 1) * PX_PER_M}
                stroke="rgba(0,0,0,0.06)"
                strokeDasharray="4 4"
              />
            ))}

            {/* Architectural Dimension Labels */}
            <text
              x={(layout.widthM * PX_PER_M) / 2}
              y="-14"
              textAnchor="middle"
              fontSize="11.5"
              fontFamily="SF Mono, JetBrains Mono, monospace"
              fontWeight="500"
              fill="#6E6E73"
            >
              ← {layout.widthM.toFixed(1)} m →
            </text>
            <text
              x="-16"
              y={(layout.heightM * PX_PER_M) / 2}
              textAnchor="middle"
              fontSize="11.5"
              fontFamily="SF Mono, JetBrains Mono, monospace"
              fontWeight="500"
              fill="#6E6E73"
              transform={`rotate(-90, -16, ${(layout.heightM * PX_PER_M) / 2})`}
            >
              ← {layout.heightM.toFixed(1)} m →
            </text>

            {/* Obstacles */}
            {layout.obstacles.map((obs) => {
              const isSel = selectedObsId === obs.id;
              return (
                <g
                  key={obs.id}
                  transform={`translate(${obs.xM * PX_PER_M}, ${obs.yM * PX_PER_M})`}
                  className="cursor-move"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedObsId(obs.id);
                    setSelectedModId(null);
                  }}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    setSelectedObsId(obs.id);
                    setSelectedModId(null);
                    setDragState({
                      kind: 'obstacle',
                      id: obs.id,
                      startClientX: e.clientX,
                      startClientY: e.clientY,
                      origXM: obs.xM,
                      origYM: obs.yM,
                    });
                  }}
                >
                  <rect
                    x={-0.3 * PX_PER_M}
                    y={-0.3 * PX_PER_M}
                    width={(obs.widthM + 0.6) * PX_PER_M}
                    height={(obs.heightM + 0.6) * PX_PER_M}
                    rx="8"
                    fill="rgba(255, 59, 48, 0.08)"
                    stroke="rgba(255, 59, 48, 0.35)"
                    strokeDasharray="4 3"
                  />
                  <rect
                    width={obs.widthM * PX_PER_M}
                    height={obs.heightM * PX_PER_M}
                    rx="6"
                    fill="#FFE5E5"
                    stroke={isSel ? '#0071E3' : '#FF3B30'}
                    strokeWidth={isSel ? 2 : 1.3}
                  />
                  <text
                    x={(obs.widthM * PX_PER_M) / 2}
                    y={(obs.heightM * PX_PER_M) / 2 + 3}
                    textAnchor="middle"
                    fontSize="9.5"
                    fontWeight="600"
                    fill="#C92A2A"
                  >
                    {obs.label.slice(0, 12)}
                  </text>
                </g>
              );
            })}

            {/* PV Modules (Sleek Monocrystalline Glass Panels) */}
            {layout.modules.map((mod, idx) => {
              const dims = getModDims(mod.orientation);
              const wPx = dims.w * PX_PER_M;
              const hPx = dims.h * PX_PER_M;
              const str = config.strings.find((s) => s.id === mod.stringId);
              const color = str?.color ?? '#FF9500';
              const isSel = selectedModId === mod.id;

              return (
                <g
                  key={mod.id}
                  transform={`translate(${mod.xM * PX_PER_M}, ${mod.yM * PX_PER_M})`}
                  className="cursor-move"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedModId(mod.id);
                    setSelectedObsId(null);
                  }}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    setSelectedModId(mod.id);
                    setSelectedObsId(null);
                    setDragState({
                      kind: 'module',
                      id: mod.id,
                      startClientX: e.clientX,
                      startClientY: e.clientY,
                      origXM: mod.xM,
                      origYM: mod.yM,
                    });
                  }}
                >
                  {isSel && (
                    <rect
                      x="-3"
                      y="-3"
                      width={wPx + 6}
                      height={hPx + 6}
                      rx="6"
                      fill="none"
                      stroke="#0071E3"
                      strokeWidth="2.5"
                      strokeOpacity="0.4"
                    />
                  )}
                  <rect
                    width={wPx}
                    height={hPx}
                    rx="4"
                    fill="#1D2B3E"
                    stroke={isSel ? '#0071E3' : '#CBD5E1'}
                    strokeWidth={isSel ? 2.2 : 1.4}
                  />
                  {/* Subtle cell lines */}
                  <line
                    x1={wPx / 2}
                    y1="2"
                    x2={wPx / 2}
                    y2={hPx - 2}
                    stroke="rgba(255, 255, 255, 0.16)"
                    strokeWidth="0.8"
                  />
                  <line
                    x1="2"
                    y1={hPx / 2}
                    x2={wPx - 2}
                    y2={hPx / 2}
                    stroke="rgba(255, 255, 255, 0.16)"
                    strokeWidth="0.8"
                  />
                  {/* String Color Strip */}
                  <rect x="3" y="3" width={wPx - 6} height="4.5" rx="2" fill={color} />
                  <text
                    x={wPx / 2}
                    y={hPx / 2 + 4}
                    textAnchor="middle"
                    fontSize="10"
                    fontWeight="600"
                    fontFamily="SF Mono, JetBrains Mono, monospace"
                    fill="#FFFFFF"
                  >
                    M{idx + 1}
                  </text>
                  <text
                    x={wPx / 2}
                    y={hPx - 7}
                    textAnchor="middle"
                    fontSize="8.5"
                    fontFamily="SF Mono, JetBrains Mono, monospace"
                    fill="rgba(255,255,255,0.72)"
                  >
                    {calc.module.powerWp}W
                  </text>
                </g>
              );
            })}
          </g>
        </svg>
      </div>
    </div>
  );
};
