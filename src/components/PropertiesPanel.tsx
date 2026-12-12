import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Plus,
  Settings2,
  ShieldCheck,
  Sparkles,
  Sun,
  Trash2,
  Wand2,
  XCircle,
  Zap,
} from 'lucide-react';
import { CITY_PRESETS, UTILITIES } from '../data/catalog';
import {
  DiagramNode,
  GridPhaseType,
  InstallMethodNBR,
  InsulationType,
  InverterSpec,
  PVModuleSpec,
  ProjectCalculationResult,
  ProjectConfig,
  StringConfig,
  TopologyType,
  VoltageSystem,
} from '../types/solar';

interface PropertiesPanelProps {
  config: ProjectConfig;
  calc: ProjectCalculationResult;
  selectedNode: DiagramNode | null;
  modulesCatalog: PVModuleSpec[];
  invertersCatalog: InverterSpec[];
  onChangeConfig: (updater: (prev: ProjectConfig) => ProjectConfig) => void;
  onSwitchTopology: (topology: TopologyType) => void;
  onAddString: () => void;
  onRemoveString: (stringId: string) => void;
  onAutoFixNBR?: () => void;
  onSwitchToEasy?: () => void;
  onOpenCatalog?: () => void;
}

const inputCls =
  'mt-1 w-full rounded-lg border border-black/[0.12] bg-white px-2.5 py-1.5 text-[12px] text-[#1D1D1F] transition focus:border-[#0071E3] focus:outline-none focus:ring-3 focus:ring-[#0071E3]/15';

export const PropertiesPanel: React.FC<PropertiesPanelProps> = ({
  config,
  calc,
  selectedNode,
  modulesCatalog,
  invertersCatalog,
  onChangeConfig,
  onSwitchTopology,
  onAddString,
  onRemoveString,
  onAutoFixNBR,
  onSwitchToEasy,
  onOpenCatalog,
}) => {
  const compatibleInverters = invertersCatalog.filter((i) => i.topology === config.topology);

  const updateString = (stringId: string, patch: Partial<StringConfig>) => {
    onChangeConfig((prev) => ({
      ...prev,
      strings: prev.strings.map((s) => (s.id === stringId ? { ...s, ...patch } : s)),
    }));
  };

  const handleCityChange = (cityId: string) => {
    const preset = CITY_PRESETS.find((c) => c.id === cityId);
    if (!preset) return;
    onChangeConfig((prev) => ({
      ...prev,
      cityPresetId: preset.id,
      hsp: preset.hsp,
      tMinC: preset.tMinC,
      tMaxAmbC: preset.tMaxAmbC,
      tariffBrlKwh: preset.avgTariffBrl,
      utility: preset.defaultUtility,
    }));
  };

  const activeString =
    selectedNode?.type === 'pv-array'
      ? config.strings.find((s) => s.id === selectedNode.stringId) ?? config.strings[0]
      : null;

  const activeStringResult = activeString
    ? calc.stringResults.find((r) => r.stringId === activeString.id)
    : null;

  return (
    <aside
      aria-label="Inspetor de propriedades e dimensionamento NBR"
      className="no-print flex w-80 shrink-0 flex-col border-l border-black/[0.08] bg-[#FBFBFD]"
    >
      {/* Inspector Header */}
      <div className="border-b border-black/[0.06] px-4 py-3.5">
        <div className="flex items-center gap-2">
          {selectedNode?.type === 'pv-array' ? (
            <Sun className="h-4 w-4 text-[#FF9500]" />
          ) : selectedNode?.type === 'inverter-string' || selectedNode?.type === 'microinverter' ? (
            <Cpu className="h-4 w-4 text-[#0071E3]" />
          ) : selectedNode?.type === 'ac-protection' || selectedNode?.type === 'qgbt-ac' ? (
            <ShieldCheck className="h-4 w-4 text-[#1E8E3E]" />
          ) : (
            <Settings2 className="h-4 w-4 text-[#0071E3]" />
          )}
          <h2 className="text-[13px] font-semibold tracking-tight text-[#1D1D1F]">
            {selectedNode ? selectedNode.label : 'Inspetor NBR'}
          </h2>
        </div>
        <p className="mt-0.5 text-[11px] text-[#6E6E73]">
          {selectedNode
            ? 'Edite os parâmetros — os cálculos NBR 16690 e 5410 atualizam na hora.'
            : 'Selecione um bloco no diagrama ou ajuste os parâmetros gerais do projeto.'}
        </p>
      </div>

      {/* Scrollable macOS Grouped Cards */}
      <div className="flex-1 space-y-4 overflow-y-auto p-3.5 text-[12px]">
        {/* CONTEXT 1: PV ARRAY / STRING SELECTED */}
        {selectedNode?.type === 'pv-array' && activeString && activeStringResult && (
          <section className="space-y-3 rounded-2xl border border-[#0071E3]/25 bg-white p-3.5 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-semibold text-[#1D1D1F]">
                Configuração da String CC
              </span>
              {config.strings.length > 1 && (
                <button
                  type="button"
                  onClick={() => onRemoveString(activeString.id)}
                  className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium text-[#D93025] hover:bg-[#FFE5E5]"
                >
                  <Trash2 className="h-3 w-3" /> Remover
                </button>
              )}
            </div>

            <label className="block">
              <span className="text-[11px] font-medium text-[#6E6E73]">Nome do Arranjo</span>
              <input
                type="text"
                value={activeString.name}
                onChange={(e) => updateString(activeString.id, { name: e.target.value })}
                className={inputCls}
              />
            </label>

            <div className="grid grid-cols-2 gap-2.5">
              <label className="block">
                <span className="text-[11px] font-medium text-[#6E6E73]">Módulos em Série</span>
                <input
                  type="number"
                  min={1}
                  max={28}
                  value={activeString.modulesInSeries}
                  onChange={(e) =>
                    updateString(activeString.id, {
                      modulesInSeries: Math.max(1, Number(e.target.value) || 1),
                    })
                  }
                  className={`${inputCls} font-mono-tech`}
                />
              </label>

              <label className="block">
                <span className="text-[11px] font-medium text-[#6E6E73]">Strings Paralelo</span>
                <input
                  type="number"
                  min={1}
                  max={6}
                  value={activeString.parallelStrings}
                  onChange={(e) =>
                    updateString(activeString.id, {
                      parallelStrings: Math.max(1, Number(e.target.value) || 1),
                    })
                  }
                  className={`${inputCls} font-mono-tech`}
                />
              </label>

              <label className="block">
                <span className="text-[11px] font-medium text-[#6E6E73]">MPPT #</span>
                <input
                  type="number"
                  min={1}
                  max={Math.max(4, calc.inverter.mpptCount)}
                  value={activeString.mpptIndex}
                  onChange={(e) =>
                    updateString(activeString.id, {
                      mpptIndex: Math.max(1, Number(e.target.value) || 1),
                    })
                  }
                  className={`${inputCls} font-mono-tech`}
                />
              </label>

              <label className="block">
                <span className="text-[11px] font-medium text-[#6E6E73]">Distância CC (m)</span>
                <input
                  type="number"
                  min={1}
                  max={180}
                  value={activeString.cableLengthM}
                  onChange={(e) =>
                    updateString(activeString.id, {
                      cableLengthM: Math.max(1, Number(e.target.value) || 1),
                    })
                  }
                  className={`${inputCls} font-mono-tech`}
                />
              </label>
            </div>

            {/* Live NBR 16690 Readout */}
            <div className="space-y-1.5 rounded-xl bg-[#F5F5F7] p-3 font-mono-tech text-[11px]">
              <div className="flex justify-between">
                <span className="text-[#6E6E73]">Voc a frio ({config.tMinC}°C)</span>
                <span
                  className={
                    activeStringResult.vocMaxColdV > calc.inverter.maxDcVoltageV
                      ? 'font-semibold text-[#D93025]'
                      : 'font-semibold text-[#1E7E34]'
                  }
                >
                  {activeStringResult.vocMaxColdV.toFixed(1)} V / {calc.inverter.maxDcVoltageV} V
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6E6E73]">Vmp a quente</span>
                <span
                  className={
                    activeStringResult.vmpMinHotV < calc.inverter.mpptMinV
                      ? 'font-semibold text-[#D93025]'
                      : 'font-medium text-[#0071E3]'
                  }
                >
                  {activeStringResult.vmpMinHotV.toFixed(1)} V (≥ {calc.inverter.mpptMinV}V)
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6E6E73]">Ib CC (1,25×Isc)</span>
                <span className="font-medium text-[#1D1D1F]">
                  {activeStringResult.ibDesignA.toFixed(2)} A
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6E6E73]">Cabo Solar 16612</span>
                <span className="font-semibold text-[#C96A00]">
                  {activeStringResult.dcCableSectionMm2} mm² (ΔV {activeStringResult.dcVoltageDropPct}%)
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6E6E73]">Fusível gPV</span>
                <span className="font-medium text-[#1D1D1F]">
                  {activeStringResult.fuseRequired
                    ? `Obrig. ${activeStringResult.recommendedFuseA} A`
                    : `Opc. (${activeStringResult.recommendedFuseA ?? '—'} A)`}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6E6E73]">Eletroduto CC</span>
                <span className="font-medium text-[#1D1D1F]">
                  Ø{activeStringResult.dcConduitMm}mm ({activeStringResult.dcConduitFillPct}%)
                </span>
              </div>
            </div>
          </section>
        )}

        {/* TOPOLOGY & EQUIPMENT CARD */}
        <section className="space-y-3 rounded-2xl border border-black/[0.07] bg-white p-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-1.5 text-[12px] font-semibold text-[#1D1D1F]">
              <Zap className="h-3.5 w-3.5 text-[#FF9500]" />
              Topologia e Equipamentos
            </h3>
            {onOpenCatalog && (
              <button
                type="button"
                onClick={onOpenCatalog}
                className="text-[11px] font-medium text-[#0071E3] hover:underline"
              >
                + Cadastrar
              </button>
            )}
          </div>

          {/* Apple Segmented Toggle */}
          <div className="grid grid-cols-2 gap-1 rounded-[10px] bg-black/[0.055] p-0.5">
            <button
              type="button"
              onClick={() => onSwitchTopology('string')}
              className={`rounded-[8px] py-1.5 text-[11.5px] font-medium transition ${
                config.topology === 'string'
                  ? 'bg-white text-[#1D1D1F] shadow-xs'
                  : 'text-[#6E6E73] hover:text-[#1D1D1F]'
              }`}
            >
              Inversor String
            </button>
            <button
              type="button"
              onClick={() => onSwitchTopology('microinverter')}
              className={`rounded-[8px] py-1.5 text-[11.5px] font-medium transition ${
                config.topology === 'microinverter'
                  ? 'bg-white text-[#1D1D1F] shadow-xs'
                  : 'text-[#6E6E73] hover:text-[#1D1D1F]'
              }`}
            >
              Microinversor
            </button>
          </div>

          <label className="block">
            <span className="text-[11px] font-medium text-[#6E6E73]">Módulo Fotovoltaico</span>
            <select
              value={config.moduleId}
              onChange={(e) => onChangeConfig((prev) => ({ ...prev, moduleId: e.target.value }))}
              className={inputCls}
            >
              {modulesCatalog.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.brand} {m.powerWp}W — {m.model}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="text-[11px] font-medium text-[#6E6E73]">
              {config.topology === 'microinverter' ? 'Microinversor' : 'Inversor On-Grid'}
            </span>
            <select
              value={config.inverterId}
              onChange={(e) => onChangeConfig((prev) => ({ ...prev, inverterId: e.target.value }))}
              className={inputCls}
            >
              {compatibleInverters.map((inv) => (
                <option key={inv.id} value={inv.id}>
                  {inv.brand} {inv.model} ({(inv.acPowerW / 1000).toFixed(1)} kW)
                </option>
              ))}
            </select>
          </label>

          {config.topology === 'microinverter' && (
            <label className="block">
              <span className="text-[11px] font-medium text-[#6E6E73]">
                Quantidade de Microinversores
              </span>
              <input
                type="number"
                min={1}
                max={20}
                value={config.inverterCount}
                onChange={(e) =>
                  onChangeConfig((prev) => ({
                    ...prev,
                    inverterCount: Math.max(1, Number(e.target.value) || 1),
                  }))
                }
                className={`${inputCls} font-mono-tech`}
              />
            </label>
          )}

          {/* Overload / FDI Bar */}
          <div className="rounded-xl bg-[#F5F5F7] p-2.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-medium text-[#6E6E73]">Overload (CC / CA)</span>
              <span
                className={`font-mono-tech font-semibold ${
                  calc.totalDcPowerWp > calc.inverter.maxDcPowerW * config.inverterCount
                    ? 'text-[#D93025]'
                    : calc.overloadPct > 135
                      ? 'text-[#C96A00]'
                      : 'text-[#1E7E34]'
                }`}
              >
                {calc.overloadPct.toFixed(0)}% (FDI {calc.fdi.toFixed(2)})
              </span>
            </div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-black/[0.08]">
              <div
                className={`h-full rounded-full transition-all ${
                  calc.totalDcPowerWp > calc.inverter.maxDcPowerW * config.inverterCount
                    ? 'bg-[#FF3B30]'
                    : calc.overloadPct > 135
                      ? 'bg-[#FF9500]'
                      : 'bg-[#34C759]'
                }`}
                style={{ width: `${Math.min(100, (calc.overloadPct / 160) * 100)}%` }}
              />
            </div>
          </div>
        </section>

        {/* STRINGS LIST CARD */}
        <section className="space-y-2.5 rounded-2xl border border-black/[0.07] bg-white p-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
          <div className="flex items-center justify-between">
            <h3 className="text-[12px] font-semibold text-[#1D1D1F]">
              Strings / Arranjos ({config.strings.length})
            </h3>
            <button
              type="button"
              onClick={onAddString}
              className="inline-flex items-center gap-1 rounded-full bg-[#E8F2FF] px-2.5 py-0.5 text-[11px] font-medium text-[#0071E3] transition hover:bg-[#D6E8FF]"
            >
              <Plus className="h-3 w-3" /> Nova
            </button>
          </div>

          <div className="divide-y divide-black/[0.06] overflow-hidden rounded-xl border border-black/[0.06] bg-[#FBFBFD]">
            {config.strings.map((str) => {
              const res = calc.stringResults.find((r) => r.stringId === str.id);
              return (
                <div
                  key={str.id}
                  className="flex items-center justify-between px-2.5 py-2"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: str.color }}
                    />
                    <div>
                      <div className="text-[11.5px] font-medium text-[#1D1D1F]">{str.name}</div>
                      <div className="font-mono-tech text-[10px] text-[#6E6E73]">
                        {str.modulesInSeries}S×{str.parallelStrings}P • {res?.dcCableSectionMm2}mm² •{' '}
                        {res?.vocMaxColdV.toFixed(0)}V
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      min={1}
                      max={28}
                      aria-label={`Módulos em série em ${str.name}`}
                      value={str.modulesInSeries}
                      onChange={(e) =>
                        updateString(str.id, {
                          modulesInSeries: Math.max(1, Number(e.target.value) || 1),
                        })
                      }
                      className="font-mono-tech w-12 rounded-md border border-black/[0.12] bg-white px-1.5 py-0.5 text-center text-[11.5px] text-[#1D1D1F]"
                    />
                    <span className="text-[10px] text-[#86868B]">mód</span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* AC GRID & NBR 5410 CARD */}
        <section className="space-y-2.5 rounded-2xl border border-black/[0.07] bg-white p-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
          <h3 className="flex items-center gap-1.5 text-[12px] font-semibold text-[#1D1D1F]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#1E8E3E]" />
            Rede CA e NBR 5410
          </h3>

          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className="text-[11px] font-medium text-[#6E6E73]">Fornecimento</span>
              <select
                value={config.gridPhase}
                onChange={(e) =>
                  onChangeConfig((prev) => ({
                    ...prev,
                    gridPhase: e.target.value as GridPhaseType,
                  }))
                }
                className={inputCls}
              >
                <option value="monofasico">Monofásico</option>
                <option value="bifasico">Bifásico</option>
                <option value="trifasico">Trifásico</option>
              </select>
            </label>

            <label className="block">
              <span className="text-[11px] font-medium text-[#6E6E73]">Tensão Rede</span>
              <select
                value={config.voltageSystem}
                onChange={(e) =>
                  onChangeConfig((prev) => ({
                    ...prev,
                    voltageSystem: e.target.value as VoltageSystem,
                  }))
                }
                className={inputCls}
              >
                <option value="127/220V">127 / 220 V</option>
                <option value="220/380V">220 / 380 V</option>
              </select>
            </label>

            <label className="block">
              <span className="text-[11px] font-medium text-[#6E6E73]">Método NBR 5410</span>
              <select
                value={config.installMethodAc}
                onChange={(e) =>
                  onChangeConfig((prev) => ({
                    ...prev,
                    installMethodAc: e.target.value as InstallMethodNBR,
                  }))
                }
                className={inputCls}
              >
                <option value="B1">B1 — Eletroduto</option>
                <option value="B2">B2 — Multip.</option>
                <option value="C">C — Eletrocalha</option>
                <option value="D">D — Enterrado</option>
              </select>
            </label>

            <label className="block">
              <span className="text-[11px] font-medium text-[#6E6E73]">Isolação CA</span>
              <select
                value={config.acInsulation}
                onChange={(e) =>
                  onChangeConfig((prev) => ({
                    ...prev,
                    acInsulation: e.target.value as InsulationType,
                  }))
                }
                className={inputCls}
              >
                <option value="PVC_70">PVC 70°C</option>
                <option value="XLPE_90">XLPE 90°C</option>
              </select>
            </label>

            <label className="block">
              <span className="text-[11px] font-medium text-[#6E6E73]">Distância CA (m)</span>
              <input
                type="number"
                min={1}
                max={200}
                value={config.acCableLengthM}
                onChange={(e) =>
                  onChangeConfig((prev) => ({
                    ...prev,
                    acCableLengthM: Math.max(1, Number(e.target.value) || 1),
                  }))
                }
                className={`${inputCls} font-mono-tech`}
              />
            </label>

            <label className="block">
              <span className="text-[11px] font-medium text-[#6E6E73]">Temp. Telhado (°C)</span>
              <input
                type="number"
                min={30}
                max={75}
                value={config.roofTempC}
                onChange={(e) =>
                  onChangeConfig((prev) => ({
                    ...prev,
                    roofTempC: Math.max(30, Number(e.target.value) || 50),
                  }))
                }
                className={`${inputCls} font-mono-tech`}
              />
            </label>
          </div>

          <label className="flex cursor-pointer items-center gap-2 rounded-xl bg-[#F5F5F7] px-3 py-2">
            <input
              type="checkbox"
              checked={config.hasSpda}
              onChange={(e) => onChangeConfig((prev) => ({ ...prev, hasSpda: e.target.checked }))}
              className="h-3.5 w-3.5 rounded accent-[#0071E3]"
            />
            <span className="text-[11.5px] font-medium text-[#1D1D1F]">
              Edificação com SPDA (DPS Classe I+II)
            </span>
          </label>

          <label className="block">
            <span className="text-[11px] font-medium text-[#6E6E73]">Localidade (CRESESB)</span>
            <select
              value={config.cityPresetId}
              onChange={(e) => handleCityChange(e.target.value)}
              className={inputCls}
            >
              {CITY_PRESETS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.city} - {c.state} (HSP {c.hsp} | Tmín {c.tMinC}°C)
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="text-[11px] font-medium text-[#6E6E73]">Concessionária</span>
            <select
              value={config.utility}
              onChange={(e) => onChangeConfig((prev) => ({ ...prev, utility: e.target.value }))}
              className={inputCls}
            >
              {UTILITIES.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
          </label>

          <div className="grid grid-cols-3 gap-2">
            <label className="block">
              <span className="text-[11px] font-medium text-[#6E6E73]">Tarifa R$/kWh</span>
              <input
                type="number"
                step={0.01}
                min={0.3}
                max={3.0}
                value={config.tariffBrlKwh}
                onChange={(e) =>
                  onChangeConfig((prev) => ({
                    ...prev,
                    tariffBrlKwh: Math.max(0.3, Number(e.target.value) || 0.89),
                  }))
                }
                className={`${inputCls} font-mono-tech`}
              />
            </label>
            <label className="block">
              <span className="text-[11px] font-medium text-[#6E6E73]">HSP (h/dia)</span>
              <input
                type="number"
                step={0.05}
                min={2.5}
                max={7.5}
                value={config.hsp}
                onChange={(e) =>
                  onChangeConfig((prev) => ({
                    ...prev,
                    hsp: Math.max(2.5, Number(e.target.value) || 4.65),
                  }))
                }
                className={`${inputCls} font-mono-tech`}
              />
            </label>
            <label className="block">
              <span className="text-[11px] font-medium text-[#6E6E73]">T_mín (°C)</span>
              <input
                type="number"
                step={1}
                min={-10}
                max={30}
                value={config.tMinC}
                onChange={(e) =>
                  onChangeConfig((prev) => ({
                    ...prev,
                    tMinC: Number(e.target.value),
                  }))
                }
                className={`${inputCls} font-mono-tech`}
              />
            </label>
          </div>
        </section>

        {/* LIVE DIAGNOSTICS FEED */}
        <section className="space-y-2">
          <div className="flex items-center justify-between px-1">
            <h3 className="text-[11.5px] font-semibold text-[#6E6E73]">
              Auditoria Normativa
            </h3>
            {calc.overallStatus === 'error' && onAutoFixNBR && (
              <button
                type="button"
                onClick={onAutoFixNBR}
                className="inline-flex items-center gap-1 rounded-full bg-[#D93025] px-2.5 py-0.5 text-[10.5px] font-medium text-white hover:bg-[#B91C1C]"
              >
                <Wand2 className="h-3 w-3" />
                Corrigir NBR
              </button>
            )}
          </div>
          <div className="space-y-2">
            {calc.diagnostics.map((diag) => (
              <div
                key={diag.id}
                className={`rounded-2xl border p-3 ${
                  diag.severity === 'error'
                    ? 'border-[#FF3B30]/25 bg-[#FFF5F5]'
                    : diag.severity === 'warning'
                      ? 'border-[#FF9500]/30 bg-[#FFFBF2]'
                      : 'border-[#34C759]/25 bg-[#F4FCF6]'
                }`}
              >
                <div className="flex items-start gap-2">
                  {diag.severity === 'error' ? (
                    <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#D93025]" />
                  ) : diag.severity === 'warning' ? (
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#C96A00]" />
                  ) : (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#1E8E3E]" />
                  )}
                  <div className="min-w-0">
                    <div className="text-[10px] font-semibold text-[#6E6E73]">{diag.norm}</div>
                    <div className="text-[12px] font-semibold text-[#1D1D1F]">{diag.title}</div>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-[#3A3A3C]">
                      {diag.detail}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {onSwitchToEasy && (
        <div className="border-t border-black/[0.06] bg-white px-3.5 py-2.5">
          <button
            type="button"
            onClick={onSwitchToEasy}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#F5F5F7] px-3 py-2 text-[11.5px] font-medium text-[#1D1D1F] transition hover:bg-black/[0.08]"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#0071E3]" />
            Voltar ao Modo Fácil (por Conta de Luz)
          </button>
        </div>
      )}
    </aside>
  );
};
