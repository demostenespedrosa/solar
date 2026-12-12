import React, { useRef } from 'react';
import {
  CheckCircle2,
  Copy,
  Download,
  FolderOpen,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import { PRESET_PROJECTS } from '../data/catalog';
import { calculateProjectNBR } from '../engine/nbrCalculations';
import { InverterSpec, PVModuleSpec, SavedProjectRecord } from '../types/solar';
import { ModalDialog } from './ModalDialog';

interface ProjectsModalProps {
  open: boolean;
  onClose: () => void;
  projects: SavedProjectRecord[];
  activeProjectId: string;
  modulesCatalog: PVModuleSpec[];
  invertersCatalog: InverterSpec[];
  onSelectProject: (id: string) => void;
  onCreateProject: (baseKey: keyof typeof PRESET_PROJECTS) => void;
  onDuplicateProject: (id: string) => void;
  onDeleteProject: (id: string) => void;
  onExportBackup: () => void;
  onImportJsonFile: (file: File) => void;
}

export const ProjectsModal: React.FC<ProjectsModalProps> = ({
  open,
  onClose,
  projects,
  activeProjectId,
  modulesCatalog,
  invertersCatalog,
  onSelectProject,
  onCreateProject,
  onDuplicateProject,
  onDeleteProject,
  onExportBackup,
  onImportJsonFile,
}) => {
  const fileRef = useRef<HTMLInputElement>(null);

  const formatDate = (iso: string) => {
    try {
      return new Intl.DateTimeFormat('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(iso));
    } catch {
      return 'Agora';
    }
  };

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title="Meus Projetos"
      subtitle="Todos os seus projetos ficam salvos automaticamente neste navegador (LocalStorage)."
    >
      <div className="space-y-5">
        {/* Create New Project Quick Bases */}
        <div>
          <div className="mb-2 text-[12px] font-semibold text-[#6E6E73]">
            Criar novo projeto
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {(Object.entries(PRESET_PROJECTS) as [keyof typeof PRESET_PROJECTS, (typeof PRESET_PROJECTS)[string]][]).map(
              ([key, base]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    onCreateProject(key);
                    onClose();
                  }}
                  className="group flex flex-col items-start rounded-2xl border border-black/[0.08] bg-[#FBFBFD] p-3.5 text-left transition hover:border-[#0071E3] hover:bg-[#F5F9FF]"
                >
                  <div className="flex w-full items-center justify-between">
                    <span className="rounded-full bg-[#E8F2FF] px-2 py-0.5 text-[10px] font-semibold text-[#0071E3]">
                      {base.config.topology === 'microinverter' ? 'Microinversor' : 'String'}
                    </span>
                    <Plus className="h-4 w-4 text-[#86868B] group-hover:text-[#0071E3]" />
                  </div>
                  <div className="mt-2 text-[13px] font-semibold text-[#1D1D1F]">
                    {base.title.replace('Base ', '')}
                  </div>
                  <div className="mt-0.5 text-[11px] leading-snug text-[#6E6E73]">
                    {base.subtitle}
                  </div>
                </button>
              )
            )}
          </div>
        </div>

        {/* Saved Projects List */}
        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[12px] font-semibold text-[#6E6E73]">
              Projetos salvos ({projects.length})
            </span>
            <div className="flex items-center gap-1.5">
              <input
                ref={fileRef}
                type="file"
                accept=".json"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) {
                    onImportJsonFile(f);
                    onClose();
                  }
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="inline-flex items-center gap-1 rounded-lg border border-black/[0.1] bg-white px-2.5 py-1 text-[11.5px] font-medium text-[#1D1D1F] hover:bg-[#F5F5F7]"
              >
                <Upload className="h-3.5 w-3.5 text-[#6E6E73]" />
                Importar .json
              </button>
              <button
                type="button"
                onClick={onExportBackup}
                className="inline-flex items-center gap-1 rounded-lg border border-black/[0.1] bg-white px-2.5 py-1 text-[11.5px] font-medium text-[#1D1D1F] hover:bg-[#F5F5F7]"
              >
                <Download className="h-3.5 w-3.5 text-[#0071E3]" />
                Exportar Projeto Atual
              </button>
            </div>
          </div>

          <div className="divide-y divide-black/[0.06] overflow-hidden rounded-2xl border border-black/[0.08] bg-white">
            {projects.map((proj) => {
              const isActive = proj.id === activeProjectId;
              const summary = calculateProjectNBR(proj.config, modulesCatalog, invertersCatalog);
              return (
                <div
                  key={proj.id}
                  className={`flex flex-wrap items-center justify-between gap-3 px-4 py-3 transition ${
                    isActive ? 'bg-[#F5F9FF]' : 'hover:bg-[#FBFBFD]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      onSelectProject(proj.id);
                      onClose();
                    }}
                    className="flex min-w-0 flex-1 items-center gap-3 text-left"
                  >
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                        isActive
                          ? 'bg-[#0071E3] text-white'
                          : 'bg-[#F5F5F7] text-[#6E6E73]'
                      }`}
                    >
                      {isActive ? (
                        <CheckCircle2 className="h-4 w-4" />
                      ) : (
                        <FolderOpen className="h-4 w-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-[13px] font-semibold text-[#1D1D1F]">
                          {proj.config.projectName || 'Projeto sem título'}
                        </span>
                        {isActive && (
                          <span className="rounded-full bg-[#E8F2FF] px-2 py-0.5 text-[10px] font-semibold text-[#0071E3]">
                            Aberto
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[11px] text-[#6E6E73]">
                        <span className="font-mono-tech font-medium text-[#1D1D1F]">
                          {summary.totalDcPowerKwp.toFixed(2)} kWp
                        </span>
                        <span>•</span>
                        <span>{proj.config.clientName || 'Cliente não informado'}</span>
                        <span>•</span>
                        <span>Atualizado {formatDate(proj.updatedAt)}</span>
                      </div>
                    </div>
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onDuplicateProject(proj.id)}
                      title="Duplicar projeto"
                      className="rounded-lg p-1.5 text-[#6E6E73] hover:bg-black/[0.06] hover:text-[#1D1D1F]"
                    >
                      <Copy className="h-4 w-4" />
                    </button>
                    {projects.length > 1 && (
                      <button
                        type="button"
                        onClick={() => onDeleteProject(proj.id)}
                        title="Excluir projeto"
                        className="rounded-lg p-1.5 text-[#6E6E73] hover:bg-[#FFE5E5] hover:text-[#D93025]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </ModalDialog>
  );
};
