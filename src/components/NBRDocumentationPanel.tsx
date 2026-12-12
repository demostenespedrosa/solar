import React from 'react';
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Download,
  FileText,
  Leaf,
  Package,
  Printer,
  ShieldCheck,
  TrendingUp,
  XCircle,
} from 'lucide-react';
import { ProjectCalculationResult, ProjectConfig } from '../types/solar';

interface NBRDocumentationPanelProps {
  config: ProjectConfig;
  calc: ProjectCalculationResult;
  onEditProjectMeta?: () => void;
}

const MONTHS = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

export const NBRDocumentationPanel: React.FC<NBRDocumentationPanelProps> = ({
  config,
  calc,
  onEditProjectMeta,
}) => {
  const maxMonthKwh = Math.max(...calc.monthlyKwhProfile, 1);

  const handleExportCsvBom = () => {
    const header = ['Categoria', 'Descrição', 'Especificação Técnica', 'Qtd', 'Unid', 'Norma'];
    const rows = calc.bom.map((item) => [
      item.category,
      item.description,
      item.spec,
      String(item.quantity),
      item.unit,
      item.normRef,
    ]);
    const csv = [header, ...rows]
      .map((row) => row.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(';'))
      .join('\n');
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${config.projectName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-bom.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex-1 overflow-y-auto bg-[#F5F5F7] px-6 py-7">
      <div className="mx-auto max-w-6xl space-y-6">
        {/* Clean Editorial Header Card */}
        <div className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-black/[0.07] bg-white p-6 shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
          <div>
            <div className="flex items-center gap-1.5 text-[12px] font-semibold text-[#0071E3]">
              <FileText className="h-4 w-4" />
              Memorial Descritivo e de Cálculo On-Grid
            </div>
            <h2 className="mt-1 text-[22px] font-semibold tracking-tight text-[#1D1D1F]">
              {config.projectName}
            </h2>
            <p className="mt-1 text-[13px] text-[#6E6E73]">
              Cliente:{' '}
              <strong className="font-medium text-[#1D1D1F]">
                {config.clientName || 'Não informado'}
              </strong>
              {config.ucNumber ? ` (UC ${config.ucNumber})` : ''} • Responsável Técnico:{' '}
              <strong className="font-medium text-[#1D1D1F]">
                {config.engineerName || 'Não informado'}
              </strong>
              {config.creaCft ? ` (${config.creaCft})` : ''} • Concessionária:{' '}
              <strong className="font-medium text-[#1D1D1F]">{config.utility}</strong>
              {(!config.clientName || !config.engineerName) && onEditProjectMeta && (
                <button
                  type="button"
                  onClick={onEditProjectMeta}
                  className="no-print ml-2 font-medium text-[#0071E3] hover:underline"
                >
                  Preencher dados
                </button>
              )}
            </p>
          </div>
          <div className="no-print flex items-center gap-2">
            <button
              type="button"
              onClick={handleExportCsvBom}
              className="inline-flex items-center gap-1.5 rounded-xl border border-black/[0.1] bg-white px-3.5 py-2 text-[12.5px] font-medium text-[#1D1D1F] shadow-2xs transition hover:bg-[#F5F5F7]"
            >
              <Download className="h-3.5 w-3.5 text-[#1E8E3E]" />
              Exportar BOM (.csv)
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0071E3] px-4 py-2 text-[12.5px] font-medium text-white shadow-xs transition hover:bg-[#0077ED]"
            >
              <Printer className="h-3.5 w-3.5" />
              Imprimir / Salvar PDF
            </button>
          </div>
        </div>

        {/* Peak-End Brazilian Savings & Impact Hero Card */}
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
          <div className="rounded-2xl border border-[#34C759]/25 bg-gradient-to-br from-white to-[#F4FCF6] p-5 shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
            <div className="flex items-center gap-1.5 text-[12px] font-semibold text-[#1E7E34]">
              <TrendingUp className="h-4 w-4" />
              Economia Estimada (Lei 14.300)
            </div>
            <div className="font-mono-tech mt-1.5 text-[26px] font-bold tracking-tight text-[#1D1D1F]">
              {calc.estimatedMonthlySavingsBrl.toLocaleString('pt-BR', {
                style: 'currency',
                currency: 'BRL',
                maximumFractionDigits: 0,
              })}
              <span className="text-[13px] font-normal text-[#6E6E73]"> /mês</span>
            </div>
            <div className="mt-1 text-[12px] text-[#3A3A3C]">
              ~
              <strong>
                {calc.estimatedAnnualSavingsBrl.toLocaleString('pt-BR', {
                  style: 'currency',
                  currency: 'BRL',
                  maximumFractionDigits: 0,
                })}
              </strong>
              /ano (tarifa ref. R$ {config.tariffBrlKwh.toFixed(2)}/kWh)
            </div>
          </div>

          <div className="rounded-2xl border border-black/[0.07] bg-white p-5 shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
            <div className="text-[12px] font-semibold text-[#6E6E73]">
              Regras da Concessionária (REN 1000)
            </div>
            <div className="font-mono-tech mt-1.5 text-[22px] font-bold tracking-tight text-[#1D1D1F]">
              {calc.minAvailabilityKwh} kWh/mês
            </div>
            <div className="mt-1 text-[12px] text-[#6E6E73]">
              Taxa mínima ({config.gridPhase}) • Área de telhado est.:{' '}
              <strong className="text-[#1D1D1F]">{calc.estimatedRoofAreaM2} m²</strong>
            </div>
          </div>

          <div className="rounded-2xl border border-black/[0.07] bg-white p-5 shadow-[0_1px_3px_rgba(0,0,0,0.03)]">
            <div className="flex items-center gap-1.5 text-[12px] font-semibold text-[#1E7E34]">
              <Leaf className="h-4 w-4" />
              Impacto Ambiental Positivo
            </div>
            <div className="font-mono-tech mt-1.5 text-[22px] font-bold tracking-tight text-[#1D1D1F]">
              {calc.co2AvoidedKgYear} kg CO₂/ano
            </div>
            <div className="mt-1 text-[12px] text-[#6E6E73]">
              Equivale a <strong className="text-[#1D1D1F]">{calc.treesEquivalentYear} árvores</strong>{' '}
              plantadas todos os anos
            </div>
          </div>
        </div>

        {/* Apple Clean KPI Metrics Row */}
        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-6">
          {[
            {
              label: 'Potência CC Total',
              value: `${calc.totalDcPowerKwp.toFixed(2)} kWp`,
              sub: `${calc.totalModules}× ${calc.module.powerWp}Wp`,
            },
            {
              label: 'Potência CA Nominal',
              value: `${calc.totalAcPowerKw.toFixed(2)} kW`,
              sub: `FDI ${calc.fdi.toFixed(2)} (${calc.overloadPct}%)`,
            },
            {
              label: 'Geração Mensal',
              value: `${calc.estimatedMonthlyKwh} kWh`,
              sub: `${calc.estimatedAnnualKwh.toLocaleString('pt-BR')} kWh/ano`,
            },
            {
              label: 'Disjuntor CA (C)',
              value: `${calc.acSizing.breakerPoles}P ${calc.acSizing.breakerRatingA} A`,
              sub: `IDR ${calc.acSizing.drRatingA}A / ${calc.acSizing.drSensitivityMa}mA`,
            },
            {
              label: 'Cabo CA / Eletroduto',
              value: `${calc.acSizing.cableSectionMm2} mm²`,
              sub: `Ø${calc.acSizing.conduitMm}mm (${calc.acSizing.conduitFillPct}% ocup.)`,
            },
            {
              label: 'Queda de Tensão CA',
              value: `${calc.acSizing.voltageDropPct}%`,
              sub: `Meta ≤ ${config.acMaxDropPct}% (NBR 5410)`,
            },
          ].map((kpi) => (
            <div
              key={kpi.label}
              className="rounded-2xl border border-black/[0.07] bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)]"
            >
              <div className="text-[11.5px] font-medium text-[#6E6E73]">{kpi.label}</div>
              <div className="font-mono-tech mt-1 text-[19px] font-semibold tracking-tight text-[#1D1D1F]">
                {kpi.value}
              </div>
              <div className="font-mono-tech mt-0.5 text-[11px] text-[#86868B]">{kpi.sub}</div>
            </div>
          ))}
        </div>

        {/* TABLE 1: Dimensionamento CC */}
        <section className="space-y-2">
          <div
            tabIndex={0}
            role="region"
            aria-labelledby="dc-table-caption"
            className="table-wrapper"
          >
            <table className="nbr-table">
              <caption id="dc-table-caption">
                1. Dimensionamento Lado CC — Arranjos, Proteções e Cabos Solares (ABNT NBR 16690:2019 / NBR 16612)
              </caption>
              <thead>
                <tr>
                  <th>Arranjo / String</th>
                  <th>Config.</th>
                  <th>Potência</th>
                  <th>Voc ({config.tMinC}°C)</th>
                  <th>Vmp Quente</th>
                  <th>Ib (1,25×Isc)</th>
                  <th>Cabo CC</th>
                  <th>ΔV CC</th>
                  <th>Fusível gPV</th>
                  <th>DPS / Secc. CC</th>
                  <th>Eletroduto CC</th>
                </tr>
              </thead>
              <tbody>
                {calc.stringResults.map((s) => (
                  <tr key={s.stringId}>
                    <th>{s.name}</th>
                    <td data-label="Config." className="font-mono-tech">
                      {s.modulesInSeries}S × {s.parallelStrings}P (MPPT {s.mpptIndex})
                    </td>
                    <td data-label="Potência" className="font-mono-tech">
                      {(s.powerWp / 1000).toFixed(2)} kWp
                    </td>
                    <td
                      data-label="Voc Frio"
                      className={`font-mono-tech font-semibold ${
                        s.vocMaxColdV > calc.inverter.maxDcVoltageV
                          ? 'text-[#D93025]'
                          : 'text-[#1E7E34]'
                      }`}
                    >
                      {s.vocMaxColdV.toFixed(1)} V
                    </td>
                    <td data-label="Vmp Quente" className="font-mono-tech">
                      {s.vmpMinHotV.toFixed(1)} V
                    </td>
                    <td data-label="Ib CC" className="font-mono-tech">
                      {s.ibDesignA.toFixed(2)} A
                    </td>
                    <td data-label="Cabo CC" className="font-mono-tech font-semibold text-[#C96A00]">
                      {s.dcCableSectionMm2} mm² (Iz&apos; {s.dcCableAmpacityCorrectedA}A)
                    </td>
                    <td data-label="ΔV CC" className="font-mono-tech">
                      {s.dcVoltageDropPct}% ({s.dcVoltageDropV}V)
                    </td>
                    <td data-label="Fusível gPV" className="font-mono-tech">
                      {s.fuseRequired
                        ? `Obrig. ${s.recommendedFuseA}A`
                        : s.recommendedFuseA
                          ? `Opc. ${s.recommendedFuseA}A`
                          : 'N/A (Micro)'}
                    </td>
                    <td data-label="DPS / Secc." className="font-mono-tech">
                      {s.dcSpdUcpvV}Vcc / {s.dcBreakerOrSwitchA}A
                    </td>
                    <td data-label="Eletroduto" className="font-mono-tech">
                      Ø{s.dcConduitMm}mm ({s.dcConduitFillPct}%)
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* TABLE 2: Dimensionamento CA */}
        <section className="space-y-2">
          <div
            tabIndex={0}
            role="region"
            aria-labelledby="ac-table-caption"
            className="table-wrapper"
          >
            <table className="nbr-table">
              <caption id="ac-table-caption">
                2. Dimensionamento Lado CA — Condutores, Proteção e Eletroduto (ABNT NBR 5410:2004)
              </caption>
              <thead>
                <tr>
                  <th>Circuito CA</th>
                  <th>Sistema / Tensão</th>
                  <th>Inom / Ib</th>
                  <th>Fatores Ft × Fa</th>
                  <th>Cabo Fase / N / PE</th>
                  <th>Iz&apos; Corrigido</th>
                  <th>ΔV CA ({config.acCableLengthM}m)</th>
                  <th>Disjuntor C</th>
                  <th>IDR / DPS CA</th>
                  <th>Eletroduto CA</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th>Saída Inversor → QGBT</th>
                  <td data-label="Sistema" className="font-mono-tech">
                    {calc.acSizing.conductorsConfig} ({calc.acSizing.operatingVoltageV}V)
                  </td>
                  <td data-label="Inom / Ib" className="font-mono-tech">
                    {calc.acSizing.nominalCurrentA}A / {calc.acSizing.designCurrentA}A
                  </td>
                  <td data-label="Ft × Fa" className="font-mono-tech">
                    {calc.acSizing.tempFactor} × {calc.acSizing.groupFactor} ({config.installMethodAc})
                  </td>
                  <td data-label="Cabo CA" className="font-mono-tech font-semibold text-[#1E7E34]">
                    {calc.acSizing.cableSectionMm2} / {calc.acSizing.neutralSectionMm2} /{' '}
                    {calc.acSizing.peSectionMm2} mm²
                  </td>
                  <td data-label="Iz Corrigido" className="font-mono-tech">
                    {calc.acSizing.cableAmpacityCorrectedA} A
                  </td>
                  <td data-label="ΔV CA" className="font-mono-tech">
                    {calc.acSizing.voltageDropPct}% ({calc.acSizing.voltageDropV}V)
                  </td>
                  <td data-label="Disjuntor" className="font-mono-tech font-semibold text-[#0071E3]">
                    {calc.acSizing.breakerPoles}P {calc.acSizing.breakerRatingA}A Curva C
                  </td>
                  <td data-label="IDR / DPS" className="font-mono-tech">
                    IDR {calc.acSizing.drRatingA}A ({calc.acSizing.drType}) • DPS {calc.acSizing.spdPoles}P {calc.acSizing.spdUcV}V
                  </td>
                  <td data-label="Eletroduto" className="font-mono-tech">
                    Ø{calc.acSizing.conduitMm}mm ({calc.acSizing.conduitFillPct}%)
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* GENERATION CHART + NORMATIVE CHECKLIST */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <section className="rounded-2xl border border-black/[0.07] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2 text-[13px] font-semibold text-[#1D1D1F]">
                <BarChart3 className="h-4 w-4 text-[#FF9500]" />
                Estimativa de Geração Mensal (kWh)
              </div>
              <span className="font-mono-tech rounded-full bg-[#F5F5F7] px-2.5 py-0.5 text-[11px] font-medium text-[#6E6E73]">
                HSP {config.hsp} • Orient. {calc.orientationEfficiency}%
              </span>
            </div>

            <div className="flex h-48 items-end gap-2 pt-4">
              {calc.monthlyKwhProfile.map((val, idx) => {
                const heightPct = Math.max(8, Math.round((val / maxMonthKwh) * 100));
                return (
                  <div key={MONTHS[idx]} className="flex flex-1 flex-col items-center gap-1">
                    <span className="font-mono-tech text-[10px] text-[#6E6E73]">{val}</span>
                    <div className="flex h-32 w-full items-end">
                      <div
                        className="w-full rounded-t-md bg-gradient-to-t from-[#0071E3] to-[#5AC8FA] transition-all"
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                    <span className="text-[10.5px] font-medium text-[#86868B]">{MONTHS[idx]}</span>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="rounded-2xl border border-black/[0.07] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
            <div className="mb-3.5 flex items-center gap-2 text-[13px] font-semibold text-[#1D1D1F]">
              <ShieldCheck className="h-4 w-4 text-[#1E8E3E]" />
              Checklist de Conformidade Normativa (ABNT / PRODIST)
            </div>
            <div className="max-h-52 space-y-2 overflow-y-auto pr-1">
              {calc.diagnostics.map((d) => (
                <div
                  key={d.id}
                  className={`flex items-start gap-2.5 rounded-xl border p-3 text-[12px] ${
                    d.severity === 'error'
                      ? 'border-[#FF3B30]/25 bg-[#FFF5F5]'
                      : d.severity === 'warning'
                        ? 'border-[#FF9500]/30 bg-[#FFFBF2]'
                        : 'border-[#34C759]/25 bg-[#F4FCF6]'
                  }`}
                >
                  {d.severity === 'error' ? (
                    <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#D93025]" />
                  ) : d.severity === 'warning' ? (
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#C96A00]" />
                  ) : (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#1E8E3E]" />
                  )}
                  <div>
                    <div className="text-[10.5px] font-semibold text-[#6E6E73]">{d.norm}</div>
                    <div className="font-semibold text-[#1D1D1F]">{d.title}</div>
                    <div className="mt-0.5 text-[11.5px] leading-relaxed text-[#3A3A3C]">
                      {d.detail}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* TABLE 3: Lista de Materiais (BOM) */}
        <section className="space-y-2 pb-6">
          <div
            tabIndex={0}
            role="region"
            aria-labelledby="bom-table-caption"
            className="table-wrapper"
          >
            <table className="nbr-table">
              <caption id="bom-table-caption">
                <span className="inline-flex items-center gap-2">
                  <Package className="h-4 w-4 text-[#0071E3]" />
                  3. Lista Quantitativa de Materiais (BOM)
                </span>
              </caption>
              <thead>
                <tr>
                  <th>Categoria</th>
                  <th>Item / Descrição</th>
                  <th>Especificação Técnica</th>
                  <th>Qtd.</th>
                  <th>Unid.</th>
                  <th>Referência Normativa</th>
                </tr>
              </thead>
              <tbody>
                {calc.bom.map((item) => (
                  <tr key={item.id}>
                    <th>{item.category}</th>
                    <td data-label="Descrição" className="font-medium text-[#1D1D1F]">
                      {item.description}
                    </td>
                    <td data-label="Especificação" className="text-[#6E6E73]">
                      {item.spec}
                    </td>
                    <td data-label="Qtd." className="font-mono-tech font-semibold text-[#0071E3]">
                      {item.quantity}
                    </td>
                    <td data-label="Unid." className="font-mono-tech">
                      {item.unit}
                    </td>
                    <td data-label="Norma" className="font-mono-tech text-[11.5px] text-[#6E6E73]">
                      {item.normRef}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
};
