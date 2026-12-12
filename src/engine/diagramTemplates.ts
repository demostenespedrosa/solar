import {
  DiagramEdge,
  DiagramNode,
  PVModuleSpec,
  ProjectConfig,
  RoofLayoutState,
  RoofModulePlacement,
} from '../types/solar';
import { PV_MODULES } from '../data/catalog';

export function buildDefaultDiagram(config: ProjectConfig): {
  nodes: DiagramNode[];
  edges: DiagramEdge[];
} {
  const nodes: DiagramNode[] = [];
  const edges: DiagramEdge[] = [];

  const isMicro = config.topology === 'microinverter';
  const stringCount = Math.max(1, config.strings.length);
  const startY = 80;
  const rowGap = 150;
  const midY = startY + ((stringCount - 1) * rowGap) / 2;

  // 1. PV Arrays (one per string/group)
  config.strings.forEach((str, idx) => {
    nodes.push({
      id: `node-pv-${str.id}`,
      type: 'pv-array',
      label: str.name,
      subtitle: `${str.modulesInSeries}S × ${str.parallelStrings}P`,
      x: 60,
      y: startY + idx * rowGap,
      width: 175,
      height: 102,
      stringId: str.id,
    });
  });

  if (!isMicro) {
    // String Box CC
    nodes.push({
      id: 'node-sb-cc',
      type: 'string-box-cc',
      label: 'String Box CC',
      subtitle: 'Secc. + DPS CC + Fusíveis',
      x: 380,
      y: midY,
      width: 175,
      height: 108,
    });

    // Inverter String
    nodes.push({
      id: 'node-inv',
      type: 'inverter-string',
      label: 'Inversor On-Grid',
      subtitle: 'Conversor CC / CA',
      x: 700,
      y: midY,
      width: 185,
      height: 112,
    });

    // Connect PV arrays -> String Box -> Inverter
    config.strings.forEach((str) => {
      edges.push({
        id: `edge-pv-sb-${str.id}`,
        fromNodeId: `node-pv-${str.id}`,
        fromPort: 'out',
        toNodeId: 'node-sb-cc',
        toPort: 'in',
        kind: 'dc',
        stringId: str.id,
        lengthM: str.cableLengthM,
      });
    });

    edges.push({
      id: 'edge-sb-inv',
      fromNodeId: 'node-sb-cc',
      fromPort: 'out',
      toNodeId: 'node-inv',
      toPort: 'in',
      kind: 'dc',
      stringId: config.strings[0]?.id,
      lengthM: 2,
    });
  } else {
    // Microinverter block
    nodes.push({
      id: 'node-micro',
      type: 'microinverter',
      label: `Microinversores (${config.inverterCount}×)`,
      subtitle: 'Barramento Tronco CA',
      x: 390,
      y: midY,
      width: 195,
      height: 112,
    });

    config.strings.forEach((str) => {
      edges.push({
        id: `edge-pv-micro-${str.id}`,
        fromNodeId: `node-pv-${str.id}`,
        fromPort: 'out',
        toNodeId: 'node-micro',
        toPort: 'in',
        kind: 'dc',
        stringId: str.id,
        lengthM: str.cableLengthM,
      });
    });
  }

  const acStartX = isMicro ? 730 : 1030;
  const invNodeId = isMicro ? 'node-micro' : 'node-inv';

  // AC Protection Board (Quadro CA FV)
  nodes.push({
    id: 'node-ac-prot',
    type: 'ac-protection',
    label: 'Quadro Proteção CA',
    subtitle: 'Disj. C + IDR + DPS CA',
    x: acStartX,
    y: midY,
    width: 180,
    height: 110,
  });

  // QGBT
  nodes.push({
    id: 'node-qgbt',
    type: 'qgbt-ac',
    label: 'QGBT / Cargas',
    subtitle: 'Quadro Geral BT',
    x: acStartX + 320,
    y: midY,
    width: 165,
    height: 102,
  });

  // Bidirectional Meter
  nodes.push({
    id: 'node-meter',
    type: 'meter-bi',
    label: 'Medidor Bidirecional',
    subtitle: config.utility.split(' ')[0],
    x: acStartX + 625,
    y: midY,
    width: 165,
    height: 102,
  });

  // Utility Grid
  nodes.push({
    id: 'node-grid',
    type: 'grid',
    label: 'Rede Concessionária',
    subtitle: `${config.voltageSystem} • 60 Hz`,
    x: acStartX + 920,
    y: midY,
    width: 160,
    height: 102,
  });

  // Grounding Bus (BEP)
  nodes.push({
    id: 'node-pe',
    type: 'grounding',
    label: 'Malha Terra / BEP',
    subtitle: 'NBR 5410 / Equipotencial',
    x: isMicro ? 550 : 710,
    y: midY + 210,
    width: 175,
    height: 82,
  });

  // AC Edges
  edges.push(
    {
      id: 'edge-inv-acprot',
      fromNodeId: invNodeId,
      fromPort: 'out',
      toNodeId: 'node-ac-prot',
      toPort: 'in',
      kind: 'ac',
      lengthM: config.acCableLengthM,
    },
    {
      id: 'edge-acprot-qgbt',
      fromNodeId: 'node-ac-prot',
      fromPort: 'out',
      toNodeId: 'node-qgbt',
      toPort: 'in',
      kind: 'ac',
      lengthM: 4,
    },
    {
      id: 'edge-qgbt-meter',
      fromNodeId: 'node-qgbt',
      fromPort: 'out',
      toNodeId: 'node-meter',
      toPort: 'in',
      kind: 'ac',
    },
    {
      id: 'edge-meter-grid',
      fromNodeId: 'node-meter',
      fromPort: 'out',
      toNodeId: 'node-grid',
      toPort: 'in',
      kind: 'ac',
    }
  );

  // PE Edges
  if (!isMicro) {
    edges.push({
      id: 'edge-sb-pe',
      fromNodeId: 'node-sb-cc',
      fromPort: 'pe',
      toNodeId: 'node-pe',
      toPort: 'pe',
      kind: 'pe',
    });
  }
  edges.push(
    {
      id: 'edge-inv-pe',
      fromNodeId: invNodeId,
      fromPort: 'pe',
      toNodeId: 'node-pe',
      toPort: 'pe',
      kind: 'pe',
    },
    {
      id: 'edge-acprot-pe',
      fromNodeId: 'node-ac-prot',
      fromPort: 'pe',
      toNodeId: 'node-pe',
      toPort: 'pe',
      kind: 'pe',
    }
  );

  return { nodes, edges };
}

export function buildDefaultRoofLayout(
  config: ProjectConfig,
  modulesCatalog: PVModuleSpec[] = PV_MODULES
): RoofLayoutState {
  const mod = modulesCatalog.find((m) => m.id === config.moduleId) ?? modulesCatalog[0] ?? PV_MODULES[0];
  const modW = mod.widthMm / 1000;
  const modH = mod.lengthMm / 1000;
  const gap = 0.05;

  const totalMods = config.strings.reduce(
    (acc, s) => acc + s.modulesInSeries * s.parallelStrings,
    0
  );
  const colsPerRow = Math.min(Math.max(6, Math.ceil(totalMods / 2)), 12);
  const rowsNeeded = Math.max(2, Math.ceil(totalMods / colsPerRow));

  const roofW = Math.max(11, Math.ceil(colsPerRow * (modW + gap) + 2.0));
  const roofH = Math.max(7.5, Math.ceil(rowsNeeded * (modH + 0.35) + 2.0));

  const placements: RoofModulePlacement[] = [];
  let row = 0;
  let col = 0;
  let count = 0;

  for (const str of config.strings) {
    const qty = str.modulesInSeries * str.parallelStrings;
    for (let i = 0; i < qty; i++) {
      placements.push({
        id: `rmod-${++count}`,
        xM: Math.round((0.8 + col * (modW + gap)) * 100) / 100,
        yM: Math.round((0.8 + row * (modH + 0.35)) * 100) / 100,
        orientation: 'portrait',
        stringId: str.id,
      });
      col++;
      if (col >= colsPerRow) {
        col = 0;
        row++;
      }
    }
  }

  return {
    widthM: roofW,
    heightM: roofH,
    azimuthDeg: config.strings[0]?.azimuthDeg ?? 0,
    tiltDeg: config.strings[0]?.tiltDeg ?? 18,
    roofType: 'ceramica',
    backgroundOpacity: 0.45,
    modules: placements,
    obstacles: [],
  };
}
