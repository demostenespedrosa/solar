import React, { useState } from 'react';
import { Cpu, Plus, Sun, Trash2 } from 'lucide-react';
import { GridPhaseType, InverterSpec, PVModuleSpec, TopologyType } from '../types/solar';
import { ModalDialog } from './ModalDialog';

interface CatalogModalProps {
  open: boolean;
  onClose: () => void;
  builtInModules: PVModuleSpec[];
  customModules: PVModuleSpec[];
  builtInInverters: InverterSpec[];
  customInverters: InverterSpec[];
  onAddModule: (mod: PVModuleSpec) => void;
  onRemoveModule: (id: string) => void;
  onAddInverter: (inv: InverterSpec) => void;
  onRemoveInverter: (id: string) => void;
}

const inputCls =
  'mt-1 w-full rounded-xl border border-black/[0.12] bg-[#FBFBFD] px-3 py-1.5 text-[12px] text-[#1D1D1F] focus:border-[#0071E3] focus:bg-white focus:outline-none focus:ring-3 focus:ring-[#0071E3]/15';

export const CatalogModal: React.FC<CatalogModalProps> = ({
  open,
  onClose,
  builtInModules,
  customModules,
  builtInInverters,
  customInverters,
  onAddModule,
  onRemoveModule,
  onAddInverter,
  onRemoveInverter,
}) => {
  const [section, setSection] = useState<'modules' | 'inverters'>('modules');

  // New Module form state
  const [mBrand, setMBrand] = useState('');
  const [mModel, setMModel] = useState('');
  const [mPower, setMPower] = useState(580);
  const [mVoc, setMVoc] = useState(51.5);
  const [mVmp, setMVmp] = useState(43.2);
  const [mIsc, setMIsc] = useState(14.2);
  const [mImp, setMImp] = useState(13.4);
  const [mLen, setMLen] = useState(2278);
  const [mWid, setMWid] = useState(1134);

  // New Inverter form state
  const [iBrand, setIBrand] = useState('');
  const [iModel, setIModel] = useState('');
  const [iTopology, setITopology] = useState<TopologyType>('string');
  const [iAcKw, setIAcKw] = useState(6);
  const [iMaxDcKw, setIMaxDcKw] = useState(9);
  const [iMppt, setIMppt] = useState(2);
  const [iMaxV, setIMaxV] = useState(600);
  const [iMpptMin, setIMpptMin] = useState(90);
  const [iMpptMax, setIMpptMax] = useState(550);
  const [iMaxIsc, setIMaxIsc] = useState(20);
  const [iPhase, setIPhase] = useState<'mono-bi' | 'tri'>('mono-bi');

  const handleSaveModule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mBrand.trim() || !mModel.trim()) return;
    const newMod: PVModuleSpec = {
      id: `custom-mod-${Date.now()}`,
      brand: mBrand.trim(),
      model: mModel.trim(),
      powerWp: Number(mPower) || 550,
      vocV: Number(mVoc) || 50,
      vmpV: Number(mVmp) || 42,
      iscA: Number(mIsc) || 14,
      impA: Number(mImp) || 13.2,
      tempCoeffVocPct: -0.25,
      tempCoeffPmaxPct: -0.32,
      tempCoeffIscPct: 0.045,
      maxSeriesFuseA: 25,
      maxSystemVoltageV: 1500,
      lengthMm: Number(mLen) || 2278,
      widthMm: Number(mWid) || 1134,
      weightKg: 28,
      efficiencyPct: Math.round(((Number(mPower) / ((Number(mLen) * Number(mWid)) / 1e6)) / 10) * 10) / 10,
    };
    onAddModule(newMod);
    setMBrand('');
    setMModel('');
  };

  const handleSaveInverter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!iBrand.trim() || !iModel.trim()) return;
    const acW = Math.round((Number(iAcKw) || 5) * 1000);
    const maxDcW = Math.round((Number(iMaxDcKw) || Number(iAcKw) * 1.4) * 1000);
    const acPhases: GridPhaseType[] =
      iTopology === 'microinverter'
        ? ['monofasico', 'bifasico', 'trifasico']
        : iPhase === 'tri'
          ? ['trifasico']
          : ['monofasico', 'bifasico'];
    const nomV = iPhase === 'tri' && iTopology === 'string' ? 380 : 220;
    const maxAcA =
      iPhase === 'tri' && iTopology === 'string'
        ? Math.round((acW / (Math.sqrt(3) * 380)) * 1.05 * 10) / 10
        : Math.round((acW / 220) * 1.05 * 10) / 10;

    const newInv: InverterSpec = {
      id: `custom-inv-${Date.now()}`,
      brand: iBrand.trim(),
      model: iModel.trim(),
      topology: iTopology,
      acPowerW: acW,
      maxDcPowerW: maxDcW,
      mpptCount: Math.max(1, Number(iMppt) || 2),
      maxStringsPerMppt: iTopology === 'microinverter' ? 1 : 2,
      maxDcVoltageV: Number(iMaxV) || 600,
      mpptMinV: Number(iMpptMin) || 80,
      mpptMaxV: Number(iMpptMax) || 550,
      startupVoltageV: Number(iMpptMin) + 20,
      maxMpptCurrentA: Math.round((Number(iMaxIsc) || 20) * 0.8),
      maxIscPerMpptA: Number(iMaxIsc) || 20,
      acPhases,
      acNominalVoltageV: nomV,
      maxAcCurrentA: maxAcA,
      efficiencyPct: 98.0,
      integratedDcSwitch: iTopology === 'string',
      integratedDcSpd: iTopology === 'string',
      maxUnitsPerAcBranch: iTopology === 'microinverter' ? 3 : undefined,
    };
    onAddInverter(newInv);
    setIBrand('');
    setIModel('');
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="Catálogo de Equipamentos"
      subtitle="Cadastre módulos e inversores reais do seu distribuidor — ficam salvos localmente para todos os projetos."
    >
      <div className="space-y-5">
        {/* Segmented Control */}
        <div className="inline-flex rounded-[10px] bg-black/[0.055] p-0.5 text-[12px] font-medium">
          <button
            type="button"
            onClick={() => setSection('modules')}
            className={`inline-flex items-center gap-1.5 rounded-[8px] px-3 py-1.5 transition ${
              section === 'modules' ? 'bg-white text-[#1D1D1F] shadow-2xs' : 'text-[#6E6E73]'
            }`}
          >
            <Sun className="h-3.5 w-3.5 text-[#FF9500]" />
            Módulos ({builtInModules.length + customModules.length})
          </button>
          <button
            type="button"
            onClick={() => setSection('inverters')}
            className={`inline-flex items-center gap-1.5 rounded-[8px] px-3 py-1.5 transition ${
              section === 'inverters' ? 'bg-white text-[#1D1D1F] shadow-2xs' : 'text-[#6E6E73]'
            }`}
          >
            <Cpu className="h-3.5 w-3.5 text-[#0071E3]" />
            Inversores ({builtInInverters.length + customInverters.length})
          </button>
        </div>

        {section === 'modules' ? (
          <>
            <form
              onSubmit={handleSaveModule}
              className="space-y-3 rounded-2xl border border-black/[0.08] bg-[#FBFBFD] p-4"
            >
              <div className="text-[12.5px] font-semibold text-[#1D1D1F]">
                Cadastrar novo módulo (dados do datasheet)
              </div>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <label className="block sm:col-span-2">
                  <span className="text-[11px] text-[#6E6E73]">Fabricante</span>
                  <input
                    required
                    placeholder="Ex: Trina Solar"
                    value={mBrand}
                    onChange={(e) => setMBrand(e.target.value)}
                    className={inputCls}
                  />
                </label>
                <label className="block sm:col-span-2">
                  <span className="text-[11px] text-[#6E6E73]">Modelo</span>
                  <input
                    required
                    placeholder="Ex: Vertex S+ 580W"
                    value={mModel}
                    onChange={(e) => setMModel(e.target.value)}
                    className={inputCls}
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] text-[#6E6E73]">Potência (Wp)</span>
                  <input
                    type="number"
                    required
                    value={mPower}
                    onChange={(e) => setMPower(Number(e.target.value))}
                    className={`${inputCls} font-mono-tech`}
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] text-[#6E6E73]">Voc (V)</span>
                  <input
                    type="number"
                    step="0.1"
                    required
                    value={mVoc}
                    onChange={(e) => setMVoc(Number(e.target.value))}
                    className={`${inputCls} font-mono-tech`}
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] text-[#6E6E73]">Vmp (V)</span>
                  <input
                    type="number"
                    step="0.1"
                    required
                    value={mVmp}
                    onChange={(e) => setMVmp(Number(e.target.value))}
                    className={`${inputCls} font-mono-tech`}
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] text-[#6E6E73]">Isc / Imp (A)</span>
                  <div className="flex gap-1">
                    <input
                      type="number"
                      step="0.1"
                      required
                      aria-label="Isc"
                      value={mIsc}
                      onChange={(e) => setMIsc(Number(e.target.value))}
                      className={`${inputCls} font-mono-tech`}
                    />
                    <input
                      type="number"
                      step="0.1"
                      required
                      aria-label="Imp"
                      value={mImp}
                      onChange={(e) => setMImp(Number(e.target.value))}
                      className={`${inputCls} font-mono-tech`}
                    />
                  </div>
                </label>
                <label className="block sm:col-span-2">
                  <span className="text-[11px] text-[#6E6E73]">Dimensões (Comp × Larg mm)</span>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      value={mLen}
                      onChange={(e) => setMLen(Number(e.target.value))}
                      aria-label="Comprimento mm"
                      className={`${inputCls} font-mono-tech`}
                    />
                    <input
                      type="number"
                      value={mWid}
                      onChange={(e) => setMWid(Number(e.target.value))}
                      aria-label="Largura mm"
                      className={`${inputCls} font-mono-tech`}
                    />
                  </div>
                </label>
                <div className="flex items-end sm:col-span-2">
                  <button
                    type="submit"
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0071E3] px-3 py-2 text-[12px] font-medium text-white shadow-2xs transition hover:bg-[#0077ED]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Salvar Módulo no Catálogo
                  </button>
                </div>
              </div>
            </form>

            <div className="divide-y divide-black/[0.06] overflow-hidden rounded-2xl border border-black/[0.08] bg-white text-[12px]">
              {[...customModules, ...builtInModules].map((m) => {
                const isCustom = customModules.some((c) => c.id === m.id);
                return (
                  <div key={m.id} className="flex items-center justify-between px-4 py-2.5">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-[#1D1D1F]">
                          {m.brand} {m.model}
                        </span>
                        {isCustom && (
                          <span className="rounded-full bg-[#E8F2FF] px-2 py-0.5 text-[10px] font-semibold text-[#0071E3]">
                            Meu Cadastro
                          </span>
                        )}
                      </div>
                      <div className="font-mono-tech text-[11px] text-[#6E6E73]">
                        {m.powerWp}Wp • Voc {m.vocV}V • Vmp {m.vmpV}V • Isc {m.iscA}A • {m.lengthMm}×{m.widthMm}mm
                      </div>
                    </div>
                    {isCustom && (
                      <button
                        type="button"
                        onClick={() => onRemoveModule(m.id)}
                        className="rounded-lg p-1.5 text-[#6E6E73] hover:bg-[#FFE5E5] hover:text-[#D93025]"
                        aria-label={`Remover ${m.model}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        ) : (
          <>
            <form
              onSubmit={handleSaveInverter}
              className="space-y-3 rounded-2xl border border-black/[0.08] bg-[#FBFBFD] p-4"
            >
              <div className="text-[12.5px] font-semibold text-[#1D1D1F]">
                Cadastrar novo inversor ou microinversor
              </div>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <label className="block sm:col-span-2">
                  <span className="text-[11px] text-[#6E6E73]">Fabricante</span>
                  <input
                    required
                    placeholder="Ex: Fronius / GoodWe / Solis"
                    value={iBrand}
                    onChange={(e) => setIBrand(e.target.value)}
                    className={inputCls}
                  />
                </label>
                <label className="block sm:col-span-2">
                  <span className="text-[11px] text-[#6E6E73]">Modelo</span>
                  <input
                    required
                    placeholder="Ex: S6-GR1P6K"
                    value={iModel}
                    onChange={(e) => setIModel(e.target.value)}
                    className={inputCls}
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] text-[#6E6E73]">Topologia</span>
                  <select
                    value={iTopology}
                    onChange={(e) => setITopology(e.target.value as TopologyType)}
                    className={inputCls}
                  >
                    <option value="string">String</option>
                    <option value="microinverter">Microinversor</option>
                  </select>
                </label>
                <label className="block">
                  <span className="text-[11px] text-[#6E6E73]">Rede CA</span>
                  <select
                    value={iPhase}
                    onChange={(e) => setIPhase(e.target.value as 'mono-bi' | 'tri')}
                    className={inputCls}
                  >
                    <option value="mono-bi">Mono / Bi 220V</option>
                    <option value="tri">Trifásico 380V</option>
                  </select>
                </label>
                <label className="block">
                  <span className="text-[11px] text-[#6E6E73]">Pot. CA (kW)</span>
                  <input
                    type="number"
                    step="0.1"
                    required
                    value={iAcKw}
                    onChange={(e) => setIAcKw(Number(e.target.value))}
                    className={`${inputCls} font-mono-tech`}
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] text-[#6E6E73]">Máx. CC (kWp)</span>
                  <input
                    type="number"
                    step="0.1"
                    required
                    value={iMaxDcKw}
                    onChange={(e) => setIMaxDcKw(Number(e.target.value))}
                    className={`${inputCls} font-mono-tech`}
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] text-[#6E6E73]">Nº MPPTs</span>
                  <input
                    type="number"
                    min={1}
                    max={8}
                    value={iMppt}
                    onChange={(e) => setIMppt(Number(e.target.value))}
                    className={`${inputCls} font-mono-tech`}
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] text-[#6E6E73]">Vmáx CC (V)</span>
                  <input
                    type="number"
                    value={iMaxV}
                    onChange={(e) => setIMaxV(Number(e.target.value))}
                    className={`${inputCls} font-mono-tech`}
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] text-[#6E6E73]">MPPT Mín/Máx (V)</span>
                  <div className="flex gap-1">
                    <input
                      type="number"
                      aria-label="MPPT mínimo"
                      value={iMpptMin}
                      onChange={(e) => setIMpptMin(Number(e.target.value))}
                      className={`${inputCls} font-mono-tech`}
                    />
                    <input
                      type="number"
                      aria-label="MPPT máximo"
                      value={iMpptMax}
                      onChange={(e) => setIMpptMax(Number(e.target.value))}
                      className={`${inputCls} font-mono-tech`}
                    />
                  </div>
                </label>
                <label className="block">
                  <span className="text-[11px] text-[#6E6E73]">Isc Máx/MPPT (A)</span>
                  <input
                    type="number"
                    step="0.5"
                    value={iMaxIsc}
                    onChange={(e) => setIMaxIsc(Number(e.target.value))}
                    className={`${inputCls} font-mono-tech`}
                  />
                </label>
                <div className="sm:col-span-4">
                  <button
                    type="submit"
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0071E3] px-3 py-2 text-[12px] font-medium text-white shadow-2xs transition hover:bg-[#0077ED]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Salvar Inversor no Catálogo
                  </button>
                </div>
              </div>
            </form>

            <div className="divide-y divide-black/[0.06] overflow-hidden rounded-2xl border border-black/[0.08] bg-white text-[12px]">
              {[...customInverters, ...builtInInverters].map((inv) => {
                const isCustom = customInverters.some((c) => c.id === inv.id);
                return (
                  <div key={inv.id} className="flex items-center justify-between px-4 py-2.5">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-[#1D1D1F]">
                          {inv.brand} {inv.model}
                        </span>
                        {isCustom && (
                          <span className="rounded-full bg-[#E8F2FF] px-2 py-0.5 text-[10px] font-semibold text-[#0071E3]">
                            Meu Cadastro
                          </span>
                        )}
                      </div>
                      <div className="font-mono-tech text-[11px] text-[#6E6E73]">
                        {(inv.acPowerW / 1000).toFixed(2)} kW CA • Máx {(inv.maxDcPowerW / 1000).toFixed(1)} kWp •{' '}
                        {inv.mpptCount} MPPT • Vmáx {inv.maxDcVoltageV}V
                      </div>
                    </div>
                    {isCustom && (
                      <button
                        type="button"
                        onClick={() => onRemoveInverter(inv.id)}
                        className="rounded-lg p-1.5 text-[#6E6E73] hover:bg-[#FFE5E5] hover:text-[#D93025]"
                        aria-label={`Remover ${inv.model}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </ModalDialog>
  );
};
