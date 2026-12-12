import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  GitBranch,
  Grid,
  Maximize2,
  Plus,
  RotateCcw,
  Sun,
  Trash2,
  Wand2,
  XCircle,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  DiagramEdge,
  DiagramNode,
  DiagramNodeType,
  ProjectCalculationResult,
  ProjectConfig,
  WireKind,
} from '../types/solar';
import { ElectricalSymbol } from './ElectricalSymbol';

interface DiagramCanvasProps {
  config: ProjectConfig;
  calc: ProjectCalculationResult;
  nodes: DiagramNode[];
  edges: DiagramEdge[];
  selectedNodeId: string | null;
  selectedEdgeId: string | null;
  onSelectNode: (id: string | null) => void;
  onSelectEdge: (id: string | null) => void;
  onUpdateNodes: (updater: (prev: DiagramNode[]) => DiagramNode[]) => void;
  onUpdateEdges: (updater: (prev: DiagramEdge[]) => DiagramEdge[]) => void;
  onAddString: () => void;
  onAutoLayout: () => void;
  easyMode?: boolean;
  onAutoFixNBR?: () => void;
}

interface PaletteItem {
  type: DiagramNodeType;
  label: string;
  subtitle: string;
  group: 'Geração & Proteção CC' | 'Conversão' | 'Proteção & Rede CA';
  width: number;
  height: number;
}

const PALETTE_ITEMS: PaletteItem[] = [
  {
    type: 'pv-array',
    label: 'Arranjo / String FV',
    subtitle: 'Módulos em série',
    group: 'Geração & Proteção CC',
    width: 175,
    height: 102,
  },
  {
    type: 'string-box-cc',
    label: 'String Box CC',
    subtitle: 'Secc. + DPS + Fusível gPV',
    group: 'Geração & Proteção CC',
    width: 175,
    height: 108,
  },
  {
    type: 'inverter-string',
    label: 'Inversor String',
    subtitle: 'Conversor CC/CA On-Grid',
    group: 'Conversão',
    width: 185,
    height: 112,
  },
  {
    type: 'microinverter',
    label: 'Microinversor',
    subtitle: 'MLPE / Tronco CA',
    group: 'Conversão',
    width: 195,
    height: 112,
  },
  {
    type: 'ac-protection',
    label: 'Quadro Proteção CA',
    subtitle: 'Disj. C + IDR + DPS CA',
    group: 'Proteção & Rede CA',
    width: 180,
    height: 110,
  },
  {
    type: 'qgbt-ac',
    label: 'QGBT / Cargas',
    subtitle: 'Quadro Geral BT',
    group: 'Proteção & Rede CA',
    width: 165,
    height: 102,
  },
  {
    type: 'meter-bi',
    label: 'Medidor Bidirecional',
    subtitle: 'Padrão Concessionária',
    group: 'Proteção & Rede CA',
    width: 165,
    height: 102,
  },
  {
    type: 'grid',
    label: 'Rede Concessionária',
    subtitle: 'Baixa Tensão 60 Hz',
    group: 'Proteção & Rede CA',
    width: 160,
    height: 102,
  },
  {
    type: 'grounding',
    label: 'Malha Terra / BEP',
    subtitle: 'Equipotencialização PE',
    group: 'Proteção & Rede CA',
    width: 175,
    height: 82,
  },
];

const SNAP = 20;
const snap = (v: number) => Math.round(v / SNAP) * SNAP;

function getPortCoords(node: DiagramNode, port: 'in' | 'out' | 'pe'): { x: number; y: number } {
  if (port === 'in') {
    return { x: node.x, y: node.y + node.height / 2 };
  }
  if (port === 'out') {
    return { x: node.x + node.width, y: node.y + node.height / 2 };
  }
  if (node.type === 'grounding') {
    return { x: node.x + node.width / 2, y: node.y };
  }
  return { x: node.x + node.width / 2, y: node.y + node.height };
}

function buildOrthogonalPath(
  p1: { x: number; y: number },
  p2: { x: number; y: number },
  kind: WireKind
): { path: string; labelPos: { x: number; y: number } } {
  if (kind === 'pe') {
    const midY = p1.y + (p2.y - p1.y) * 0.55;
    return {
      path: `M ${p1.x} ${p1.y} L ${p1.x} ${midY} L ${p2.x} ${midY} L ${p2.x} ${p2.y}`,
      labelPos: { x: (p1.x + p2.x) / 2, y: midY - 6 },
    };
  }
  const midX = p1.x + (p2.x - p1.x) / 2;
  if (p2.x >= p1.x + 20) {
    return {
      path: `M ${p1.x} ${p1.y} L ${midX} ${p1.y} L ${midX} ${p2.y} L ${p2.x} ${p2.y}`,
      labelPos: { x: midX, y: Math.min(p1.y, p2.y) - 18 },
    };
  }
  const offset = 40;
  const routeY = Math.min(p1.y, p2.y) - 65;
  return {
    path: `M ${p1.x} ${p1.y} L ${p1.x + offset} ${p1.y} L ${p1.x + offset} ${routeY} L ${p2.x - offset} ${routeY} L ${p2.x - offset} ${p2.y} L ${p2.x} ${p2.y}`,
    labelPos: { x: (p1.x + p2.x) / 2, y: routeY - 8 },
  };
}

export const DiagramCanvas: React.FC<DiagramCanvasProps> = ({
  config,
  calc,
  nodes,
  edges,
  selectedNodeId,
  selectedEdgeId,
  onSelectNode,
  onSelectEdge,
  onUpdateNodes,
  onUpdateEdges,
  onAddString,
  onAutoLayout,
  easyMode = false,
  onAutoFixNBR,
}) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const [zoom, setZoom] = useState(0.58);
  const [pan, setPan] = useState({ x: 30, y: 50 });
  const [paperMode, setPaperMode] = useState(false);

  const [draggingNode, setDraggingNode] = useState<{
    id: string;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const [panning, setPanning] = useState<{
    startClientX: number;
    startClientY: number;
    origPanX: number;
    origPanY: number;
  } | null>(null);

  const [wiringFrom, setWiringFrom] = useState<{
    nodeId: string;
    port: 'out' | 'pe';
    x: number;
    y: number;
  } | null>(null);
  const [mouseWorld, setMouseWorld] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  const clientToWorld = useCallback(
    (clientX: number, clientY: number) => {
      const rect = svgRef.current?.getBoundingClientRect();
      if (!rect) return { x: 0, y: 0 };
      return {
        x: (clientX - rect.left - pan.x) / zoom,
        y: (clientY - rect.top - pan.y) / zoom,
      };
    },
    [pan, zoom]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedNodeId) {
          onUpdateNodes((prev) => prev.filter((n) => n.id !== selectedNodeId));
          onUpdateEdges((prev) =>
            prev.filter((ed) => ed.fromNodeId !== selectedNodeId && ed.toNodeId !== selectedNodeId)
          );
          onSelectNode(null);
        } else if (selectedEdgeId) {
          onUpdateEdges((prev) => prev.filter((ed) => ed.id !== selectedEdgeId));
          onSelectEdge(null);
        }
      } else if (e.key === 'Escape') {
        setWiringFrom(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedNodeId, selectedEdgeId, onUpdateNodes, onUpdateEdges, onSelectNode, onSelectEdge]);

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (wiringFrom) {
      setMouseWorld(clientToWorld(e.clientX, e.clientY));
    }
    if (draggingNode) {
      const dx = (e.clientX - draggingNode.startClientX) / zoom;
      const dy = (e.clientY - draggingNode.startClientY) / zoom;
      const nx = snap(draggingNode.origX + dx);
      const ny = snap(draggingNode.origY + dy);
      onUpdateNodes((prev) =>
        prev.map((n) => (n.id === draggingNode.id ? { ...n, x: nx, y: ny } : n))
      );
    } else if (panning) {
      setPan({
        x: panning.origPanX + (e.clientX - panning.startClientX),
        y: panning.origPanY + (e.clientY - panning.startClientY),
      });
    }
  };

  const handleSvgPointerUp = () => {
    setDraggingNode(null);
    setPanning(null);
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.target === svgRef.current || (e.target as SVGElement).dataset.canvasBg === 'true') {
      onSelectNode(null);
      onSelectEdge(null);
      setWiringFrom(null);
      setPanning({
        startClientX: e.clientX,
        startClientY: e.clientY,
        origPanX: pan.x,
        origPanY: pan.y,
      });
    }
  };

  const handleWheel = (e: React.WheelEvent<SVGSVGElement>) => {
    if (e.ctrlKey || Math.abs(e.deltaY) > 0) {
      const factor = e.deltaY < 0 ? 1.08 : 0.92;
      setZoom((z) => Math.max(0.32, Math.min(1.8, Math.round(z * factor * 100) / 100)));
    }
  };

  const handlePaletteDragStart = (e: React.DragEvent, item: PaletteItem) => {
    e.dataTransfer.setData('application/solarcad-node', JSON.stringify(item));
    e.dataTransfer.effectAllowed = 'copy';
  };

  const addNodeToCanvas = (item: PaletteItem, worldX: number, worldY: number) => {
    const newNode: DiagramNode = {
      id: `node-${item.type}-${Date.now()}`,
      type: item.type,
      label: item.label,
      subtitle: item.subtitle,
      x: snap(worldX - item.width / 2),
      y: snap(worldY - item.height / 2),
      width: item.width,
      height: item.height,
      stringId: item.type === 'pv-array' ? config.strings[0]?.id : undefined,
    };
    onUpdateNodes((prev) => [...prev, newNode]);
    onSelectNode(newNode.id);
    onSelectEdge(null);
  };

  const handleCanvasDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const raw = e.dataTransfer.getData('application/solarcad-node');
    if (!raw) return;
    try {
      const item: PaletteItem = JSON.parse(raw);
      const pt = clientToWorld(e.clientX, e.clientY);
      addNodeToCanvas(item, pt.x, pt.y);
    } catch {
      // ignore invalid drag payload
    }
  };

  const handlePortClick = (
    e: React.MouseEvent,
    node: DiagramNode,
    port: 'in' | 'out' | 'pe'
  ) => {
    e.stopPropagation();
    if (!wiringFrom) {
      if (port === 'out' || port === 'pe') {
        const coords = getPortCoords(node, port);
        setWiringFrom({ nodeId: node.id, port, x: coords.x, y: coords.y });
        setMouseWorld(coords);
      }
      return;
    }

    if (wiringFrom.nodeId === node.id) {
      setWiringFrom(null);
      return;
    }

    const fromNode = nodes.find((n) => n.id === wiringFrom.nodeId);
    if (!fromNode) {
      setWiringFrom(null);
      return;
    }

    const isPe = wiringFrom.port === 'pe' || port === 'pe';
    const isDc =
      !isPe &&
      (fromNode.type === 'pv-array' ||
        fromNode.type === 'string-box-cc' ||
        node.type === 'string-box-cc');
    const kind: WireKind = isPe ? 'pe' : isDc ? 'dc' : 'ac';
    const targetPort: 'in' | 'pe' = port === 'pe' ? 'pe' : 'in';

    const newEdge: DiagramEdge = {
      id: `edge-${Date.now()}`,
      fromNodeId: wiringFrom.nodeId,
      fromPort: wiringFrom.port,
      toNodeId: node.id,
      toPort: targetPort,
      kind,
      stringId: fromNode.stringId ?? config.strings[0]?.id,
    };

    onUpdateEdges((prev) => [...prev, newEdge]);
    onSelectEdge(newEdge.id);
    onSelectNode(null);
    setWiringFrom(null);
  };

  const getNodeLiveDetails = (
    node: DiagramNode
  ): { title?: string; line1: string; line2: string; badge?: string; status: 'ok' | 'warning' | 'error' } => {
    const ac = calc.acSizing;

    switch (node.type) {
      case 'pv-array': {
        const strRes =
          calc.stringResults.find((s) => s.stringId === node.stringId) ?? calc.stringResults[0];
        if (!strRes) {
          return { line1: 'Configure o arranjo', line2: 'Sem módulos', status: 'warning' };
        }
        if (easyMode) {
          return {
            title: `Placas Solares (${strRes.totalModules}×)`,
            line1: `${(strRes.powerWp / 1000).toFixed(2)} kWp no telhado`,
            line2: `Geração limpa • ${calc.module.powerWp}W cada`,
            badge: `Grupo ${strRes.mpptIndex}`,
            status: strRes.status,
          };
        }
        return {
          line1: `${strRes.modulesInSeries}S×${strRes.parallelStrings}P • ${(strRes.powerWp / 1000).toFixed(2)} kWp`,
          line2: `Voc(${config.tMinC}°C): ${strRes.vocMaxColdV.toFixed(0)}V • Isc: ${strRes.iscStcA.toFixed(1)}A`,
          badge: `MPPT ${strRes.mpptIndex}`,
          status: strRes.status,
        };
      }
      case 'string-box-cc': {
        const maxSpd = Math.max(...calc.stringResults.map((s) => s.dcSpdUcpvV), 600);
        const maxSw = Math.max(...calc.stringResults.map((s) => s.dcBreakerOrSwitchA), 32);
        const anyFuse = calc.stringResults.some((s) => s.fuseRequired);
        const fuseA = calc.stringResults[0]?.recommendedFuseA ?? 20;
        if (easyMode) {
          return {
            title: 'Proteção Solar (CC)',
            line1: 'Chave + Anti-raios DPS',
            line2: 'Protege as placas e o inversor',
            badge: 'Seguro',
            status: anyFuse ? 'warning' : 'ok',
          };
        }
        return {
          line1: `Secc. ${maxSw}A • DPS ${maxSpd}Vcc`,
          line2: anyFuse ? `Fusível gPV ${fuseA}A (Obrig.)` : `Fusível gPV opc. (≤2 strings)`,
          badge: 'NBR 16690',
          status: anyFuse ? 'warning' : 'ok',
        };
      }
      case 'inverter-string': {
        const hasErr = calc.diagnostics.some(
          (d) => d.severity === 'error' && d.targetNodeType === 'inverter-string'
        );
        const hasWarn = calc.diagnostics.some(
          (d) => d.severity === 'warning' && d.targetNodeType === 'inverter-string'
        );
        if (easyMode) {
          return {
            title: `Inversor ${calc.inverter.brand}`,
            line1: `Potência ${calc.totalAcPowerKw.toFixed(1)} kW`,
            line2: 'Transforma sol em energia da casa',
            badge: 'Coração',
            status: hasErr ? 'error' : hasWarn ? 'warning' : 'ok',
          };
        }
        return {
          line1: `${calc.inverter.brand} ${calc.inverter.model.slice(0, 15)}`,
          line2: `${calc.totalAcPowerKw.toFixed(1)} kW • FDI ${calc.fdi.toFixed(2)} (${calc.overloadPct.toFixed(0)}%)`,
          badge: `${calc.inverter.mpptCount} MPPT`,
          status: hasErr ? 'error' : hasWarn ? 'warning' : 'ok',
        };
      }
      case 'microinverter': {
        const hasErr = calc.diagnostics.some(
          (d) => d.severity === 'error' && d.targetNodeType === 'microinverter'
        );
        const hasWarn = calc.diagnostics.some(
          (d) => d.severity === 'warning' && d.targetNodeType === 'microinverter'
        );
        if (easyMode) {
          return {
            title: `Microinversores (${config.inverterCount}×)`,
            line1: `${calc.inverter.brand} • Total ${calc.totalAcPowerKw.toFixed(1)} kW`,
            line2: 'Conversão independente sob as placas',
            badge: 'Anti-sombra',
            status: hasErr ? 'error' : hasWarn ? 'warning' : 'ok',
          };
        }
        return {
          line1: `${config.inverterCount}× ${calc.inverter.brand} ${(calc.inverter.acPowerW / 1000).toFixed(1)}kW`,
          line2: `Total ${calc.totalAcPowerKw.toFixed(1)} kW • ${calc.inverter.mpptCount} MPPT/un`,
          badge: 'MLPE',
          status: hasErr ? 'error' : hasWarn ? 'warning' : 'ok',
        };
      }
      case 'ac-protection': {
        const hasErr = calc.diagnostics.some(
          (d) => d.severity === 'error' && d.targetNodeType === 'ac-protection'
        );
        const hasWarn = calc.diagnostics.some(
          (d) => d.severity === 'warning' && d.targetNodeType === 'ac-protection'
        );
        if (easyMode) {
          return {
            title: 'Quadro de Proteção CA',
            line1: `Disjuntor ${ac.breakerRatingA}A + IDR + DPS`,
            line2: 'Segurança contra choques e surtos',
            badge: 'NBR 5410',
            status: hasErr ? 'error' : hasWarn ? 'warning' : 'ok',
          };
        }
        return {
          line1: `Disj ${ac.breakerPoles}P ${ac.breakerRatingA}A (C) • IDR ${ac.drRatingA}A`,
          line2: `DPS ${ac.spdPoles}P ${ac.spdUcV}V ${ac.spdInKa}kA (${ac.spdClass})`,
          badge: 'NBR 5410',
          status: hasErr ? 'error' : hasWarn ? 'warning' : 'ok',
        };
      }
      case 'qgbt-ac':
        if (easyMode) {
          return {
            title: 'Quadro da Casa (QGBT)',
            line1: 'Alimenta os aparelhos da casa',
            line2: `Padrão ${config.gridPhase} ${ac.operatingVoltageV}V`,
            status: calc.diagnostics.some((d) => d.id === 'phase-mismatch') ? 'error' : 'ok',
          };
        }
        return {
          line1: `${ac.conductorsConfig} • ${ac.operatingVoltageV}V`,
          line2: `Inom CA: ${ac.nominalCurrentA.toFixed(1)}A`,
          badge: config.gridPhase.slice(0, 4).toUpperCase(),
          status: calc.diagnostics.some((d) => d.id === 'phase-mismatch') ? 'error' : 'ok',
        };
      case 'meter-bi':
        if (easyMode) {
          return {
            title: 'Relógio Bidirecional',
            line1: `Troca créditos (${config.utility.split(' ')[0]})`,
            line2: `~${calc.estimatedMonthlyKwh} kWh/mês gerados`,
            badge: 'Créditos',
            status: 'ok',
          };
        }
        return {
          line1: config.utility.split(' ')[0],
          line2: `Geração ~${calc.estimatedMonthlyKwh} kWh/mês`,
          badge: 'PRODIST',
          status: 'ok',
        };
      case 'grid':
        return {
          title: easyMode ? 'Rede da Rua' : undefined,
          line1: `Rede ${config.voltageSystem}`,
          line2: `${config.gridPhase.toUpperCase()} • 60 Hz`,
          status: 'ok',
        };
      case 'grounding':
        if (easyMode) {
          return {
            title: 'Aterramento Elétrico',
            line1: `Fio Terra ${Math.max(6, ac.peSectionMm2)} mm²`,
            line2: 'Descarrega surtos para o solo',
            badge: 'Terra',
            status: 'ok',
          };
        }
        return {
          line1: `Cabo PE ${Math.max(6, ac.peSectionMm2)} mm² (Verde)`,
          line2: `BEP + Equipotencial FV`,
          badge: 'PE',
          status: 'ok',
        };
    }
  };

  const getEdgeLabel = (edge: DiagramEdge): string => {
    if (edge.label) return edge.label;
    if (edge.kind === 'pe') {
      return `PE ${Math.max(6, calc.acSizing.peSectionMm2)}mm²`;
    }
    if (edge.kind === 'dc') {
      const strRes =
        calc.stringResults.find((s) => s.stringId === edge.stringId) ?? calc.stringResults[0];
      if (!strRes) return 'CC 4mm²';
      if (easyMode) return `Cabo Solar ${strRes.dcCableSectionMm2}mm²`;
      return `${strRes.parallelStrings * 2}×${strRes.dcCableSectionMm2}mm² • ΔV ${strRes.dcVoltageDropPct}%`;
    }
    const ac = calc.acSizing;
    if (easyMode) return `Cabo CA ${ac.cableSectionMm2}mm²`;
    return `${ac.cableSectionMm2}mm² • Ø${ac.conduitMm}mm • ${ac.voltageDropPct}%`;
  };

  const handleExportSvg = () => {
    const svg = svgRef.current;
    if (!svg) return;
    const clone = svg.cloneNode(true) as SVGSVGElement;
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    const serialized = new XMLSerializer().serializeToString(clone);
    const blob = new Blob([serialized], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${config.projectName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-unifilar.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const fitView = useCallback(() => {
    if (nodes.length === 0) return;
    const minX = Math.min(...nodes.map((n) => n.x));
    const minY = Math.min(...nodes.map((n) => n.y));
    const maxX = Math.max(...nodes.map((n) => n.x + n.width));
    const maxY = Math.max(...nodes.map((n) => n.y + n.height));
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return;
    const contentW = Math.max(400, maxX - minX + 120);
    const contentH = Math.max(300, maxY - minY + 140);
    const scale = Math.min(rect.width / contentW, rect.height / contentH, 1.0);
    const clamped = Math.max(0.32, Math.round(scale * 100) / 100);
    setZoom(clamped);
    setPan({
      x: (rect.width - (maxX - minX) * clamped) / 2 - minX * clamped,
      y: (rect.height - (maxY - minY) * clamped) / 2 - minY * clamped + 16,
    });
  }, [nodes]);

  useEffect(() => {
    const raf = requestAnimationFrame(() => fitView());
    return () => cancelAnimationFrame(raf);
  }, [config.topology, easyMode, nodes.length]);

  const groups = ['Geração & Proteção CC', 'Conversão', 'Proteção & Rede CA'] as const;

  return (
    <div className="flex h-full min-h-0 flex-1 overflow-hidden">
      {/* Left macOS Translucent Component Library (shown in Technical NBR Pro Mode for progressive disclosure) */}
      {!easyMode && (
      <aside
        aria-label="Biblioteca de componentes fotovoltaicos"
        className="no-print flex w-60 shrink-0 flex-col border-r border-black/[0.08] bg-[#FBFBFD]"
      >
        <div className="border-b border-black/[0.06] px-4 py-3.5">
          <div className="flex items-center justify-between">
            <h2 className="text-[13px] font-semibold tracking-tight text-[#1D1D1F]">
              Componentes
            </h2>
            <span className="rounded-full bg-black/[0.05] px-2 py-0.5 text-[10px] font-medium text-[#6E6E73]">
              Arraste
            </span>
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-[#6E6E73]">
            Arraste para o quadro ou clique para adicionar. Conecte clicando nas portas.
          </p>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-3">
          {groups.map((group) => (
            <div key={group}>
              <h3 className="mb-1.5 px-1.5 text-[11px] font-semibold text-[#86868B]">
                {group}
              </h3>
              <div className="space-y-1">
                {PALETTE_ITEMS.filter((i) => i.group === group).map((item) => (
                  <button
                    key={item.type}
                    type="button"
                    draggable
                    onDragStart={(e) => handlePaletteDragStart(e, item)}
                    onClick={() => addNodeToCanvas(item, 460 - pan.x / zoom, 220 - pan.y / zoom)}
                    className="group flex w-full cursor-grab items-center gap-2.5 rounded-xl border border-transparent bg-white px-2.5 py-2 text-left shadow-[0_1px_2px_rgba(0,0,0,0.04)] ring-1 ring-black/[0.06] transition hover:ring-[#0071E3]/40 hover:bg-[#F5F9FF] active:cursor-grabbing"
                  >
                    <svg width="26" height="24" viewBox="0 0 32 30" className="shrink-0">
                      <ElectricalSymbol type={item.type} />
                    </svg>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[12px] font-medium text-[#1D1D1F]">
                        {item.label}
                      </div>
                      <div className="truncate text-[10.5px] text-[#6E6E73]">{item.subtitle}</div>
                    </div>
                    <Plus className="h-3.5 w-3.5 shrink-0 text-[#AEAEB2] transition group-hover:text-[#0071E3]" />
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="border-t border-black/[0.06] p-3">
          <button
            type="button"
            onClick={onAddString}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0071E3] px-3 py-2 text-[12px] font-medium text-white shadow-xs transition hover:bg-[#0077ED]"
          >
            <Sun className="h-3.5 w-3.5" />
            Adicionar String / MPPT
          </button>
        </div>
      </aside>
      )}

      {/* Main Freeform Light Canvas Viewport */}
      <div
        className={`relative flex-1 overflow-hidden ${paperMode ? 'cad-grid-paper' : 'cad-grid-freeform'}`}
        onDragOver={(e) => {
          e.preventDefault();
          e.dataTransfer.dropEffect = 'copy';
        }}
        onDrop={handleCanvasDrop}
      >
        {/* Top Floating Apple Frosted Pill Toolbar */}
        <div className="no-print apple-glass apple-shadow absolute left-1/2 top-3.5 z-10 flex -translate-x-1/2 items-center gap-1 rounded-full border border-black/[0.08] px-2.5 py-1.5">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.32, Math.round((z - 0.12) * 100) / 100))}
            title="Diminuir Zoom"
            className="rounded-full p-1.5 text-[#6E6E73] transition hover:bg-black/[0.06] hover:text-[#1D1D1F]"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <span className="font-mono-tech min-w-10 text-center text-[11px] font-medium text-[#1D1D1F]">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.8, Math.round((z + 0.12) * 100) / 100))}
            title="Aumentar Zoom"
            className="rounded-full p-1.5 text-[#6E6E73] transition hover:bg-black/[0.06] hover:text-[#1D1D1F]"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={fitView}
            title="Enquadrar Diagrama"
            className="rounded-full p-1.5 text-[#6E6E73] transition hover:bg-black/[0.06] hover:text-[#1D1D1F]"
          >
            <Maximize2 className="h-3.5 w-3.5" />
          </button>

          <div className="mx-1 h-4 w-px bg-black/[0.1]" />

          <button
            type="button"
            onClick={onAutoLayout}
            title="Reorganizar diagrama automaticamente"
            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-medium text-[#1D1D1F] transition hover:bg-black/[0.06]"
          >
            <RotateCcw className="h-3.5 w-3.5 text-[#0071E3]" />
            Organizar
          </button>

          <button
            type="button"
            onClick={() => setPaperMode((p) => !p)}
            title="Alternar estilo de grade"
            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-medium text-[#1D1D1F] transition hover:bg-black/[0.06]"
          >
            <Grid className="h-3.5 w-3.5 text-[#6E6E73]" />
            {paperMode ? 'Pontos' : 'Grade'}
          </button>

          <button
            type="button"
            onClick={handleExportSvg}
            title="Exportar Diagrama Vetorial SVG"
            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-medium text-[#0071E3] transition hover:bg-[#0071E3]/10"
          >
            <Download className="h-3.5 w-3.5" />
            SVG
          </button>

          {(selectedNodeId || selectedEdgeId) && (
            <>
              <div className="mx-1 h-4 w-px bg-black/[0.1]" />
              <button
                type="button"
                onClick={() => {
                  if (selectedNodeId) {
                    onUpdateNodes((prev) => prev.filter((n) => n.id !== selectedNodeId));
                    onUpdateEdges((prev) =>
                      prev.filter(
                        (ed) => ed.fromNodeId !== selectedNodeId && ed.toNodeId !== selectedNodeId
                      )
                    );
                    onSelectNode(null);
                  } else if (selectedEdgeId) {
                    onUpdateEdges((prev) => prev.filter((ed) => ed.id !== selectedEdgeId));
                    onSelectEdge(null);
                  }
                }}
                className="inline-flex items-center gap-1 rounded-full bg-[#FFE5E5] px-2.5 py-1 text-[12px] font-medium text-[#C92A2A] transition hover:bg-[#FFD6D6]"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remover
              </button>
            </>
          )}
        </div>

        {/* Wiring Active Banner */}
        {wiringFrom && (
          <div className="no-print apple-glass apple-shadow absolute bottom-14 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2 rounded-full border border-[#0071E3]/30 px-4 py-1.5 text-[12px] font-medium text-[#1D1D1F]">
            <GitBranch className="h-3.5 w-3.5 text-[#0071E3]" />
            Clique na porta de entrada ou PE de outro equipamento • ESC cancela
          </div>
        )}

        {/* Non-overlapping Bottom Legend + NBR Status Footer */}
        <div className="no-print pointer-events-none absolute inset-x-3.5 bottom-3.5 z-10 flex flex-wrap items-center justify-between gap-2">
          <div className="apple-glass pointer-events-auto flex flex-wrap items-center gap-3.5 rounded-full border border-black/[0.08] px-3.5 py-1.5 text-[11px] font-medium text-[#3A3A3C] shadow-xs">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-3.5 rounded-full bg-[#E03131]" />
              Circuito CC (NBR 16612)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-3.5 rounded-full bg-[#1E8E3E]" />
              Circuito CA (NBR 5410)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-0.5 w-3.5 border-t-2 border-dashed border-[#2B8A3E]" />
              Aterramento PE
            </span>
          </div>

          <div className="apple-glass pointer-events-auto flex items-center gap-1.5 rounded-full border border-black/[0.08] px-3.5 py-1.5 text-[12px] font-medium shadow-xs">
            {calc.overallStatus === 'ok' && (
              <>
                <CheckCircle2 className="h-4 w-4 text-[#1E8E3E]" />
                <span className="text-[#1E7E34]">NBR 16690 &amp; NBR 5410 OK</span>
              </>
            )}
            {calc.overallStatus === 'warning' && (
              <>
                <AlertTriangle className="h-4 w-4 text-[#D97706]" />
                <span className="text-[#B25E09]">
                  {calc.diagnostics.filter((d) => d.severity === 'warning').length} Alerta(s) NBR
                </span>
              </>
            )}
            {calc.overallStatus === 'error' && (
              <>
                <XCircle className="h-4 w-4 text-[#D93025]" />
                <span className="text-[#C92A2A]">
                  {calc.diagnostics.filter((d) => d.severity === 'error').length} Não Conformidade(s)
                </span>
                {onAutoFixNBR && (
                  <button
                    type="button"
                    onClick={onAutoFixNBR}
                    className="ml-1 inline-flex items-center gap-1 rounded-full bg-[#D93025] px-2.5 py-0.5 text-[11px] font-medium text-white hover:bg-[#B91C1C]"
                  >
                    <Wand2 className="h-3 w-3" />
                    Corrigir
                  </button>
                )}
              </>
            )}
          </div>
        </div>

        {/* Interactive SVG Canvas */}
        <svg
          ref={svgRef}
          className="h-full w-full cursor-grab active:cursor-grabbing"
          onPointerDown={handleCanvasPointerDown}
          onPointerMove={handleSvgPointerMove}
          onPointerUp={handleSvgPointerUp}
          onWheel={handleWheel}
        >
          <defs>
            <filter id="apple-card-shadow" x="-12%" y="-12%" width="124%" height="132%">
              <feDropShadow dx="0" dy="3" stdDeviation="4.5" floodColor="#000000" floodOpacity="0.07" />
            </filter>
            <marker
              id="arrow-dc"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#E03131" />
            </marker>
            <marker
              id="arrow-ac"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#1E8E3E" />
            </marker>
          </defs>

          <rect
            data-canvas-bg="true"
            x="0"
            y="0"
            width="100%"
            height="100%"
            fill="transparent"
          />

          <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
            {/* Clean Technical Drawing Header */}
            <g transform="translate(38, -8)">
              <text x="0" y="0" fontSize="16" fontWeight="600" fill="#1D1D1F" letterSpacing="-0.015em">
                Diagrama Unifilar On-Grid — {config.projectName}
              </text>
              <text x="0" y="18" fontSize="11.5" fill="#6E6E73">
                {calc.totalDcPowerKwp.toFixed(2)} kWp ({calc.totalModules}× {calc.module.powerWp}Wp) •{' '}
                {calc.totalAcPowerKw.toFixed(2)} kW CA • {config.gridPhase.toUpperCase()}{' '}
                {config.voltageSystem} • ABNT NBR 16690 / NBR 5410 / NBR 16149
              </text>
            </g>

            {/* Zone Dividers (Clean Architectural Framing) */}
            <rect
              x="35"
              y="35"
              width={config.topology === 'microinverter' ? 245 : 550}
              height={Math.max(430, config.strings.length * 155 + 140)}
              rx="18"
              fill="rgba(255, 255, 255, 0.55)"
              stroke="rgba(224, 49, 49, 0.24)"
              strokeWidth="1.2"
              strokeDasharray="6 5"
            />
            <text
              x="52"
              y="58"
              fontSize="10.5"
              fontWeight="600"
              fill="#C92A2A"
              letterSpacing="0.04em"
            >
              LADO CC — ABNT NBR 16690 / NBR 16612
            </text>

            <rect
              x={config.topology === 'microinverter' ? 690 : 990}
              y="35"
              width="1150"
              height={Math.max(430, config.strings.length * 155 + 140)}
              rx="18"
              fill="rgba(255, 255, 255, 0.55)"
              stroke="rgba(30, 142, 62, 0.25)"
              strokeWidth="1.2"
              strokeDasharray="6 5"
            />
            <text
              x={config.topology === 'microinverter' ? 707 : 1007}
              y="58"
              fontSize="10.5"
              fontWeight="600"
              fill="#1E7E34"
              letterSpacing="0.04em"
            >
              LADO CA — ABNT NBR 5410 / PRODIST MÓD. 3
            </text>

            {/* Orthogonal Electrical Connections */}
            {edges.map((edge) => {
              const fromNode = nodes.find((n) => n.id === edge.fromNodeId);
              const toNode = nodes.find((n) => n.id === edge.toNodeId);
              if (!fromNode || !toNode) return null;

              const p1 = getPortCoords(fromNode, edge.fromPort);
              const p2 = getPortCoords(toNode, edge.toPort);
              const { path, labelPos } = buildOrthogonalPath(p1, p2, edge.kind);
              const isSelected = selectedEdgeId === edge.id;

              const strokeColor =
                edge.kind === 'dc'
                  ? '#E03131'
                  : edge.kind === 'pe'
                    ? '#2B8A3E'
                    : '#1E8E3E';

              const labelText = getEdgeLabel(edge);

              return (
                <g
                  key={edge.id}
                  className="cursor-pointer"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectEdge(edge.id);
                    onSelectNode(null);
                  }}
                >
                  <path d={path} fill="none" stroke="transparent" strokeWidth="14" />
                  {isSelected && (
                    <path
                      d={path}
                      fill="none"
                      stroke="#0071E3"
                      strokeWidth="6"
                      strokeOpacity="0.28"
                    />
                  )}
                  <path
                    d={path}
                    fill="none"
                    stroke={isSelected ? '#0071E3' : strokeColor}
                    strokeWidth={isSelected ? 2.6 : 2}
                    strokeDasharray={edge.kind === 'pe' ? '6 4' : undefined}
                    markerEnd={
                      edge.kind === 'dc'
                        ? 'url(#arrow-dc)'
                        : edge.kind === 'ac'
                          ? 'url(#arrow-ac)'
                          : undefined
                    }
                  />
                  {edge.kind !== 'pe' && (
                    <g transform={`translate(${labelPos.x}, ${labelPos.y})`}>
                      <rect
                        x={-(labelText.length * 3.1 + 9)}
                        y="-10"
                        width={labelText.length * 6.2 + 18}
                        height="19"
                        rx="9.5"
                        fill="#FFFFFF"
                        stroke={isSelected ? '#0071E3' : 'rgba(0,0,0,0.12)'}
                        strokeWidth="1"
                      />
                      <text
                        x="0"
                        y="2.5"
                        textAnchor="middle"
                        fontSize="9.5"
                        fontFamily="SF Mono, JetBrains Mono, monospace"
                        fontWeight="500"
                        fill="#1D1D1F"
                      >
                        {labelText}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}

            {/* Live wiring rubber-band */}
            {wiringFrom && (
              <path
                d={`M ${wiringFrom.x} ${wiringFrom.y} L ${mouseWorld.x} ${mouseWorld.y}`}
                stroke="#0071E3"
                strokeWidth="2"
                strokeDasharray="5 4"
                fill="none"
              />
            )}

            {/* Apple Clean White Equipment Cards */}
            {nodes.map((node) => {
              const isSelected = selectedNodeId === node.id;
              const live = getNodeLiveDetails(node);

              const borderColor = isSelected
                ? '#0071E3'
                : live.status === 'error'
                  ? '#E03131'
                  : live.status === 'warning'
                    ? '#F59F00'
                    : 'rgba(0, 0, 0, 0.1)';

              const inPort = getPortCoords(node, 'in');
              const outPort = getPortCoords(node, 'out');
              const pePort = getPortCoords(node, 'pe');

              return (
                <g
                  key={node.id}
                  transform={`translate(${node.x}, ${node.y})`}
                  className="cursor-move select-none"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    onSelectNode(node.id);
                    onSelectEdge(null);
                    setDraggingNode({
                      id: node.id,
                      startClientX: e.clientX,
                      startClientY: e.clientY,
                      origX: node.x,
                      origY: node.y,
                    });
                  }}
                >
                  {/* Soft Apple Focus Ring when selected */}
                  {isSelected && (
                    <rect
                      x="-4"
                      y="-4"
                      width={node.width + 8}
                      height={node.height + 8}
                      rx="17"
                      fill="none"
                      stroke="#0071E3"
                      strokeWidth="2.5"
                      strokeOpacity="0.28"
                    />
                  )}

                  {/* Pure White Elevated Card */}
                  <rect
                    x="0"
                    y="0"
                    width={node.width}
                    height={node.height}
                    rx="14"
                    fill="#FFFFFF"
                    stroke={borderColor}
                    strokeWidth={isSelected ? 1.8 : 1.1}
                    filter="url(#apple-card-shadow)"
                  />

                  {/* Subtle Tinted Card Header */}
                  <path
                    d={`M 14 0 H ${node.width - 14} Q ${node.width} 0 ${node.width} 14 V 28 H 0 V 14 Q 0 0 14 0 Z`}
                    fill="#FBFBFD"
                  />
                  <line
                    x1="0"
                    y1="28"
                    x2={node.width}
                    y2="28"
                    stroke="rgba(0, 0, 0, 0.06)"
                    strokeWidth="1"
                  />

                  {/* Card Title */}
                  <text
                    x="12"
                    y="18"
                    fontSize="11"
                    fontWeight="600"
                    fill="#1D1D1F"
                    letterSpacing="-0.01em"
                  >
                    {(live.title ?? node.label).length > 22
                      ? `${(live.title ?? node.label).slice(0, 21)}…`
                      : (live.title ?? node.label)}
                  </text>

                  {/* Status Dot */}
                  <circle
                    cx={node.width - 13}
                    cy="14"
                    r="4"
                    fill={
                      live.status === 'error'
                        ? '#FF3B30'
                        : live.status === 'warning'
                          ? '#FF9500'
                          : '#34C759'
                    }
                  />

                  {/* Electrical Symbol */}
                  <g transform="translate(10, 35)">
                    <ElectricalSymbol type={node.type} />
                  </g>

                  {/* Badge Pill */}
                  {live.badge && (
                    <g transform={`translate(${node.width - 60}, 36)`}>
                      <rect width="50" height="16" rx="8" fill="#F2F2F7" />
                      <text
                        x="25"
                        y="11"
                        textAnchor="middle"
                        fontSize="8.5"
                        fontWeight="600"
                        fontFamily="SF Mono, JetBrains Mono, monospace"
                        fill="#3A3A3C"
                      >
                        {live.badge}
                      </text>
                    </g>
                  )}

                  {/* Technical Metrics */}
                  <text
                    x="48"
                    y="64"
                    fontSize="9.5"
                    fontWeight="600"
                    fontFamily="SF Mono, JetBrains Mono, monospace"
                    fill="#1D1D1F"
                  >
                    {live.line1.length > 22 ? `${live.line1.slice(0, 21)}…` : live.line1}
                  </text>
                  <text
                    x="12"
                    y={node.height - 12}
                    fontSize="9.5"
                    fontFamily="SF Mono, JetBrains Mono, monospace"
                    fill="#6E6E73"
                  >
                    {live.line2.length > 29 ? `${live.line2.slice(0, 28)}…` : live.line2}
                  </text>

                  {/* Clean Connection Ports */}
                  {node.type !== 'pv-array' && node.type !== 'grounding' && (
                    <circle
                      cx={inPort.x - node.x}
                      cy={inPort.y - node.y}
                      r="5"
                      fill={wiringFrom ? '#0071E3' : '#FFFFFF'}
                      stroke="#0071E3"
                      strokeWidth="1.8"
                      className="cursor-crosshair"
                      onClick={(e) => handlePortClick(e, node, 'in')}
                    />
                  )}
                  {node.type !== 'grid' && node.type !== 'grounding' && (
                    <circle
                      cx={outPort.x - node.x}
                      cy={outPort.y - node.y}
                      r="5"
                      fill={
                        wiringFrom?.nodeId === node.id && wiringFrom.port === 'out'
                          ? '#0071E3'
                          : '#FFFFFF'
                      }
                      stroke="#FF9500"
                      strokeWidth="1.8"
                      className="cursor-crosshair"
                      onClick={(e) => handlePortClick(e, node, 'out')}
                    />
                  )}
                  {(node.type === 'string-box-cc' ||
                    node.type === 'inverter-string' ||
                    node.type === 'microinverter' ||
                    node.type === 'ac-protection' ||
                    node.type === 'grounding') && (
                    <circle
                      cx={pePort.x - node.x}
                      cy={pePort.y - node.y}
                      r="4.5"
                      fill={
                        wiringFrom?.nodeId === node.id && wiringFrom.port === 'pe'
                          ? '#2B8A3E'
                          : '#FFFFFF'
                      }
                      stroke="#2B8A3E"
                      strokeWidth="1.8"
                      className="cursor-crosshair"
                      onClick={(e) => handlePortClick(e, node, 'pe')}
                    />
                  )}
                </g>
              );
            })}
          </g>
        </svg>
      </div>
    </div>
  );
};
