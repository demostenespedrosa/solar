import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Leaf,
  MapPin,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Wand2,
  XCircle,
} from 'lucide-react';
import { CITY_PRESETS } from '../data/catalog';
import {
  GridPhaseType,
  ProjectCalculationResult,
  ProjectConfig,
  TopologyType,
} from '../types/solar';

interface GuidedAssistantPanelProps {
  config: ProjectConfig;
  calc: ProjectCalculationResult;
  onAutoDesign: (
    monthlyBillBrl: number,
    cityId: string,
    phase: GridPhaseType,
    topology: TopologyType,
    customTariffBrl?: number
  ) => void;
  onAutoFixNBR: () => void;
  onSwitchToTechnical: () => void;
  onGoToRoof: () => void;
  onGoToMemorial: () => void;
}

const QUICK_BILLS = [450, 800, 1500, 3000];

const PHASE_CARDS: { id: GridPhaseType; title: string; hint: string; recommended?: boolean }[] = [
  { id: 'monofasico', title: 'Monofásico', hint: 'Taxa mín. 30 kWh' },
  { id: 'bifasico', title: 'Bifásico', hint: 'Mais comum • 50 kWh', recommended: true },
  { id: 'trifasico', title: 'Trifásico', hint: 'Grande/Comercial • 100 kWh' },
];

export const GuidedAssistantPanel: React.FC<GuidedAssistantPanelProps> = ({
  config,
  calc,
  onAutoDesign,
  onAutoFixNBR,
  onSwitchToTechnical,
  onGoToRoof,
  onGoToMemorial,
}) => {
  const billValue = config.targetMonthlyBillBrl || 720;
  const estConsumptionKwh = Math.round(billValue / (config.tariffBrlKwh || 0.9));

  const formatBrl = (v: number) =>
    v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });

  return (
    <aside
      aria-label="Assistente guiado de dimensionamento solar"
      className="no-print flex w-84 shrink-0 flex-col border-l border-black/[0.08] bg-[#FBFBFD]"
    >
      {/* Header */}
      <div className="border-b border-black/[0.06] px-4 py-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#0071E3]" />
            <h2 className="text-[13.5px] font-semibold tracking-tight text-[#1D1D1F]">
              Assistente Rápido
            </h2>
          </div>
          <span className="rounded-full bg-[#E8F2FF] px-2 py-0.5 text-[10.5px] font-semibold text-[#0071E3]">
            Modo Fácil
          </span>
        </div>
        <p className="mt-0.5 text-[11.5px] leading-snug text-[#6E6E73]">
          Informe sua conta de luz e montamos o sistema completo dentro das normas brasileiras.
        </p>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto p-3.5 text-[12px]">
        {/* POKAYOKE 1-CLICK AUTO-FIX BANNER IF ANY NBR ERROR EXISTS */}
        {calc.overallStatus === 'error' && (
          <div className="rounded-2xl border border-[#FF3B30]/30 bg-[#FFF5F5] p-3.5 shadow-xs">
            <div className="flex items-start gap-2">
              <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#D93025]" />
              <div>
                <div className="text-[12.5px] font-semibold text-[#C92A2A]">
                  Precisamos ajustar a proteção elétrica
                </div>
                <p className="mt-0.5 text-[11px] leading-relaxed text-[#5F2120]">
                  A combinação atual ultrapassou um limite de segurança da norma NBR. Clique abaixo para corrigir automaticamente.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onAutoFixNBR}
              className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#D93025] px-3 py-2 text-[12px] font-medium text-white shadow-xs transition hover:bg-[#B91C1C]"
            >
              <Wand2 className="h-3.5 w-3.5" />
              Corrigir automaticamente pela NBR
            </button>
          </div>
        )}

        {/* GAIN FRAMING + LOSS AVERSION HERO RESULT CARD */}
        <section className="rounded-2xl border border-[#34C759]/25 bg-gradient-to-b from-[#FFFFFF] to-[#F4FCF6] p-4 shadow-[0_2px_8px_rgba(0,0,0,0.04)]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#1E7E34]">
              Economia estimada na conta
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#E6F7EC] px-2 py-0.5 text-[10.5px] font-semibold text-[#1E7E34]">
              <CheckCircle2 className="h-3 w-3" />
              Lei 14.300
            </span>
          </div>

          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="font-mono-tech text-[26px] font-bold tracking-tight text-[#1D1D1F]">
              {formatBrl(calc.estimatedMonthlySavingsBrl)}
            </span>
            <span className="text-[12px] font-medium text-[#6E6E73]">/mês</span>
          </div>

          <p className="mt-1 text-[11.5px] leading-relaxed text-[#3A3A3C]">
            Cerca de <strong className="text-[#1E7E34]">{formatBrl(calc.estimatedAnnualSavingsBrl)}/ano</strong> que deixam de sair do seu bolso para a concessionária.
          </p>

          {/* Plain-Portuguese System Summary Pills */}
          <div className="mt-3 grid grid-cols-3 gap-1.5 border-t border-black/[0.06] pt-3 text-center">
            <div className="rounded-xl bg-white/90 px-2 py-1.5 ring-1 ring-black/[0.05]">
              <div className="font-mono-tech text-[13px] font-bold text-[#1D1D1F]">
                {calc.totalModules}
              </div>
              <div className="text-[10px] text-[#6E6E73]">placas</div>
            </div>
            <div className="rounded-xl bg-white/90 px-2 py-1.5 ring-1 ring-black/[0.05]">
              <div className="font-mono-tech text-[13px] font-bold text-[#1D1D1F]">
                {calc.estimatedRoofAreaM2} m²
              </div>
              <div className="text-[10px] text-[#6E6E73]">telhado</div>
            </div>
            <div className="rounded-xl bg-white/90 px-2 py-1.5 ring-1 ring-black/[0.05]">
              <div className="font-mono-tech text-[13px] font-bold text-[#1E7E34]">
                {calc.estimatedMonthlyKwh}
              </div>
              <div className="text-[10px] text-[#6E6E73]">kWh/mês</div>
            </div>
          </div>
        </section>

        {/* STEP 1: ELECTRICITY BILL ANCHOR */}
        <section className="space-y-3 rounded-2xl border border-black/[0.07] bg-white p-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-[12px] font-semibold text-[#1D1D1F]">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#0071E3] text-[10.5px] font-bold text-white">
                1
              </span>
              Sua conta de luz mensal
            </span>
            <span className="font-mono-tech text-[13px] font-bold text-[#0071E3]">
              {formatBrl(billValue)}
            </span>
          </div>

          <input
            type="range"
            min={250}
            max={4500}
            step={50}
            aria-label="Valor mensal da conta de luz em reais"
            value={Math.min(4500, Math.max(250, billValue))}
            onChange={(e) =>
              onAutoDesign(
                Number(e.target.value),
                config.cityPresetId,
                config.gridPhase,
                config.topology
              )
            }
            className="w-full accent-[#0071E3]"
          />

          <div className="grid grid-cols-4 gap-1.5">
            {QUICK_BILLS.map((val) => {
              const active = Math.abs(billValue - val) < 30;
              return (
                <button
                  key={val}
                  type="button"
                  onClick={() =>
                    onAutoDesign(val, config.cityPresetId, config.gridPhase, config.topology)
                  }
                  className={`rounded-lg py-1.5 text-[11px] font-medium transition ${
                    active
                      ? 'bg-[#0071E3] text-white shadow-2xs'
                      : 'bg-[#F5F5F7] text-[#1D1D1F] hover:bg-black/[0.09]'
                  }`}
                >
                  R$ {val >= 1000 ? `${(val / 1000).toFixed(val % 1000 === 0 ? 0 : 1)}k` : val}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between gap-2 pt-0.5 text-[11px] text-[#6E6E73]">
            <span>
              Consumo aprox.: <strong className="text-[#1D1D1F]">{estConsumptionKwh} kWh/mês</strong>
            </span>
            <label className="inline-flex items-center gap-1">
              <span>Tarifa R$</span>
              <input
                type="number"
                step={0.01}
                min={0.3}
                max={3}
                aria-label="Tarifa real de energia em reais por kWh"
                value={config.tariffBrlKwh}
                onChange={(e) => {
                  const t = Math.max(0.3, Number(e.target.value) || 0.89);
                  onAutoDesign(billValue, config.cityPresetId, config.gridPhase, config.topology, t);
                }}
                className="font-mono-tech w-14 rounded-md border border-black/[0.12] bg-[#FBFBFD] px-1.5 py-0.5 text-right text-[11px] text-[#1D1D1F]"
              />
            </label>
          </div>
        </section>

        {/* STEP 2: CITY & BRAZILIAN GRID PATTERN */}
        <section className="space-y-3 rounded-2xl border border-black/[0.07] bg-white p-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
          <div className="flex items-center gap-1.5 text-[12px] font-semibold text-[#1D1D1F]">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#0071E3] text-[10.5px] font-bold text-white">
              2
            </span>
            Cidade e padrão de energia
          </div>

          <label className="block">
            <span className="flex items-center gap-1 text-[11px] font-medium text-[#6E6E73]">
              <MapPin className="h-3 w-3" /> Cidade (ajusta sol e tarifa)
            </span>
            <select
              value={config.cityPresetId}
              onChange={(e) =>
                onAutoDesign(billValue, e.target.value, config.gridPhase, config.topology)
              }
              className="mt-1 w-full rounded-xl border border-black/[0.12] bg-[#FBFBFD] px-3 py-2 text-[12px] text-[#1D1D1F] focus:border-[#0071E3] focus:bg-white focus:outline-none focus:ring-3 focus:ring-[#0071E3]/15"
            >
              {CITY_PRESETS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.city} - {c.state} (R$ {c.avgTariffBrl.toFixed(2)}/kWh)
                </option>
              ))}
            </select>
          </label>

          <div className="space-y-1.5">
            <span className="text-[11px] font-medium text-[#6E6E73]">
              Tipo do relógio / padrão (está na conta de luz)
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              {PHASE_CARDS.map((p) => {
                const active = config.gridPhase === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() =>
                      onAutoDesign(billValue, config.cityPresetId, p.id, config.topology)
                    }
                    className={`rounded-xl border px-2 py-2 text-center transition ${
                      active
                        ? 'border-[#0071E3] bg-[#F5F9FF] text-[#0071E3]'
                        : 'border-black/[0.08] bg-[#FBFBFD] text-[#1D1D1F] hover:bg-[#F5F5F7]'
                    }`}
                  >
                    <div className="text-[11.5px] font-semibold">{p.title}</div>
                    <div className="mt-0.5 text-[9.5px] leading-tight text-[#6E6E73]">{p.hint}</div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* STEP 3: TECHNOLOGY CHOICE (DEFAULT EFFECT + SIMPLICITY) */}
        <section className="space-y-2.5 rounded-2xl border border-black/[0.07] bg-white p-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
          <div className="flex items-center gap-1.5 text-[12px] font-semibold text-[#1D1D1F]">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#0071E3] text-[10.5px] font-bold text-white">
              3
            </span>
            Tipo de tecnologia solar
          </div>

          <div className="space-y-2">
            <button
              type="button"
              onClick={() =>
                onAutoDesign(billValue, config.cityPresetId, config.gridPhase, 'string')
              }
              className={`w-full rounded-xl border p-2.5 text-left transition ${
                config.topology === 'string'
                  ? 'border-[#0071E3] bg-[#F5F9FF]'
                  : 'border-black/[0.08] bg-[#FBFBFD] hover:bg-[#F5F5F7]'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-semibold text-[#1D1D1F]">
                  Inversor Tradicional (String)
                </span>
                <span className="rounded-full bg-[#E8F2FF] px-2 py-0.5 text-[9.5px] font-semibold text-[#0071E3]">
                  Recomendado
                </span>
              </div>
              <p className="mt-0.5 text-[11px] text-[#6E6E73]">
                Melhor custo-benefício para a maioria dos telhados brasileiros sem sombra.
              </p>
            </button>

            <button
              type="button"
              onClick={() =>
                onAutoDesign(billValue, config.cityPresetId, config.gridPhase, 'microinverter')
              }
              className={`w-full rounded-xl border p-2.5 text-left transition ${
                config.topology === 'microinverter'
                  ? 'border-[#0071E3] bg-[#F5F9FF]'
                  : 'border-black/[0.08] bg-[#FBFBFD] hover:bg-[#F5F5F7]'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-semibold text-[#1D1D1F]">Microinversor</span>
                <span className="rounded-full bg-[#E6F7EC] px-2 py-0.5 text-[9.5px] font-semibold text-[#1E7E34]">
                  Anti-sombra
                </span>
              </div>
              <p className="mt-0.5 text-[11px] text-[#6E6E73]">
                Placas independentes — ideal para telhados com sombra ou várias direções.
              </p>
            </button>
          </div>
        </section>

        {/* TRUST & ENVIRONMENTAL PROOF + NEXT STEPS (GOAL-GRADIENT) */}
        <section className="space-y-2.5 rounded-2xl border border-black/[0.07] bg-white p-3.5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
          <div className="flex items-center gap-2 text-[11.5px] font-medium text-[#1D1D1F]">
            {calc.overallStatus === 'warning' ? (
              <AlertTriangle className="h-4 w-4 shrink-0 text-[#C96A00]" />
            ) : (
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#1E8E3E]" />
            )}
            <span>
              {calc.overallStatus === 'ok'
                ? 'Cabos, disjuntores e DPS calculados automaticamente pelas normas ABNT.'
                : 'Projeto funcional com pequenas observações técnicas no Memorial.'}
            </span>
          </div>

          <div className="flex items-center gap-2 rounded-xl bg-[#F5F5F7] px-3 py-2 text-[11px] text-[#3A3A3C]">
            <Leaf className="h-4 w-4 shrink-0 text-[#1E8E3E]" />
            <span>
              Evita <strong>{calc.co2AvoidedKgYear} kg de CO₂/ano</strong> (equivale a{' '}
              <strong>{calc.treesEquivalentYear} árvores</strong> plantadas).
            </span>
          </div>

          <div className="grid grid-cols-2 gap-1.5 pt-1">
            <button
              type="button"
              onClick={onGoToRoof}
              className="inline-flex items-center justify-center gap-1 rounded-xl border border-black/[0.1] bg-white px-2.5 py-2 text-[11.5px] font-medium text-[#1D1D1F] transition hover:bg-[#F5F5F7]"
            >
              <Sun className="h-3.5 w-3.5 text-[#FF9500]" />
              Ver Telhado
            </button>
            <button
              type="button"
              onClick={onGoToMemorial}
              className="inline-flex items-center justify-center gap-1 rounded-xl bg-[#0071E3] px-2.5 py-2 text-[11.5px] font-medium text-white shadow-2xs transition hover:bg-[#0077ED]"
            >
              Lista &amp; PDF
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </section>
      </div>

      {/* Footer Switch to Technical Mode */}
      <div className="border-t border-black/[0.06] bg-white px-3.5 py-2.5">
        <button
          type="button"
          onClick={onSwitchToTechnical}
          className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#F5F5F7] px-3 py-2 text-[11.5px] font-medium text-[#1D1D1F] transition hover:bg-black/[0.08]"
        >
          <SlidersHorizontal className="h-3.5 w-3.5 text-[#0071E3]" />
          Sou técnico / engenheiro — Abrir Modo NBR Pro
        </button>
      </div>
    </aside>
  );
};
