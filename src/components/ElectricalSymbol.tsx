import React from 'react';
import { DiagramNodeType } from '../types/solar';

interface ElectricalSymbolProps {
  type: DiagramNodeType;
  accentColor?: string;
}

/**
 * Clean Apple-inspired vector electrical symbols (ABNT NBR 5444 / IEC 60617)
 * crafted for high clarity on light studio paper and frosted sidebars.
 */
export const ElectricalSymbol: React.FC<ElectricalSymbolProps> = ({ type, accentColor }) => {
  const stroke = accentColor ?? '#1D1D1F';
  const subtle = '#86868B';

  switch (type) {
    case 'pv-array':
      return (
        <g stroke={stroke} strokeWidth="1.5" fill="none">
          <rect x="2" y="4" width="28" height="22" rx="4" fill="#FFF4E0" stroke="#D97706" />
          <line x1="11.3" y1="4" x2="11.3" y2="26" stroke="#D97706" strokeOpacity="0.65" />
          <line x1="20.6" y1="4" x2="20.6" y2="26" stroke="#D97706" strokeOpacity="0.65" />
          <line x1="2" y1="15" x2="30" y2="15" stroke="#D97706" strokeOpacity="0.65" />
          <path d="M5 0.5 L9 3.5 M11 0.5 L15 3.5" stroke="#FF9500" strokeWidth="1.5" strokeLinecap="round" />
        </g>
      );

    case 'string-box-cc':
      return (
        <g stroke={stroke} strokeWidth="1.5" fill="none">
          <rect x="2" y="3" width="28" height="24" rx="4" fill="#FFF0F0" stroke="#E03131" />
          <line x1="6" y1="12" x2="12" y2="12" stroke="#1D1D1F" />
          <line x1="12" y1="12" x2="20" y2="7" stroke="#E03131" strokeWidth="1.8" strokeLinecap="round" />
          <line x1="20" y1="12" x2="26" y2="12" stroke="#1D1D1F" />
          <path d="M16 15.5 L13.5 20.5 L17 20.5 L14.5 24.5" stroke="#D97706" strokeWidth="1.4" strokeLinejoin="round" />
        </g>
      );

    case 'inverter-string':
      return (
        <g stroke={stroke} strokeWidth="1.5" fill="none">
          <rect x="2" y="3" width="28" height="24" rx="5" fill="#EBF5FF" stroke="#0071E3" />
          <line x1="4" y1="25" x2="28" y2="5" stroke={subtle} strokeWidth="1.1" strokeOpacity="0.6" />
          <line x1="6" y1="9" x2="13" y2="9" stroke="#E03131" strokeWidth="1.6" strokeLinecap="round" />
          <line x1="6" y1="12" x2="13" y2="12" stroke="#E03131" strokeDasharray="2 1.5" strokeWidth="1.4" />
          <path d="M17 20 Q19.5 16 22 20 T27 20" stroke="#1E8E3E" strokeWidth="1.7" strokeLinecap="round" />
        </g>
      );

    case 'microinverter':
      return (
        <g stroke={stroke} strokeWidth="1.5" fill="none">
          <rect x="2" y="4" width="28" height="22" rx="5" fill="#EAF9EE" stroke="#1E8E3E" />
          <circle cx="9" cy="10" r="2.1" fill="#FF9500" stroke="none" />
          <circle cx="9" cy="20" r="2.1" fill="#FF9500" stroke="none" />
          <line x1="12" y1="10" x2="17" y2="15" stroke="#6E6E73" />
          <line x1="12" y1="20" x2="17" y2="15" stroke="#6E6E73" />
          <path d="M18 15 Q20.5 11 23 15 T28 15" stroke="#1E8E3E" strokeWidth="1.7" strokeLinecap="round" />
        </g>
      );

    case 'ac-protection':
      return (
        <g stroke={stroke} strokeWidth="1.5" fill="none">
          <rect x="2" y="3" width="28" height="24" rx="4" fill="#EAF9EE" stroke="#1E8E3E" />
          <line x1="6" y1="15" x2="11" y2="15" stroke="#1D1D1F" />
          <line x1="11" y1="15" x2="20" y2="9" stroke="#1E8E3E" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M18 12 L21 15 L18 18" stroke="#1E8E3E" strokeWidth="1.4" />
          <line x1="21" y1="15" x2="26" y2="15" stroke="#1D1D1F" />
          <line x1="10" y1="13" x2="12" y2="17" stroke="#D97706" strokeWidth="1.4" />
        </g>
      );

    case 'qgbt-ac':
      return (
        <g stroke={stroke} strokeWidth="1.5" fill="none">
          <rect x="3" y="3" width="26" height="24" rx="4" fill="#F2F2F7" stroke="#8E8E93" />
          <line x1="7" y1="10" x2="25" y2="10" stroke="#1E8E3E" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="10" y1="10" x2="10" y2="22" stroke="#3A3A3C" />
          <line x1="16" y1="10" x2="16" y2="22" stroke="#3A3A3C" />
          <line x1="22" y1="10" x2="22" y2="22" stroke="#3A3A3C" />
        </g>
      );

    case 'meter-bi':
      return (
        <g stroke={stroke} strokeWidth="1.4" fill="none">
          <circle cx="16" cy="15" r="11" fill="#F5F0FF" stroke="#7C3AED" />
          <text
            x="16"
            y="14"
            textAnchor="middle"
            fontSize="7"
            fontWeight="700"
            fill="#1D1D1F"
            stroke="none"
          >
            kWh
          </text>
          <path d="M10 19 H22 M19 17 L22 19 L19 21 M13 17 L10 19 L13 21" stroke="#7C3AED" strokeWidth="1.3" />
        </g>
      );

    case 'grid':
      return (
        <g stroke="#1D1D1F" strokeWidth="1.5" fill="none">
          <path d="M16 3 L10 26 M16 3 L22 26 M8 10 H24 M10 16 H22 M12 22 H20" strokeLinecap="round" />
          <circle cx="8" cy="10" r="1.6" fill="#0071E3" stroke="none" />
          <circle cx="24" cy="10" r="1.6" fill="#0071E3" stroke="none" />
        </g>
      );

    case 'grounding':
      return (
        <g stroke="#2B8A3E" strokeWidth="1.8" fill="none" strokeLinecap="round">
          <line x1="16" y1="4" x2="16" y2="14" />
          <line x1="6" y1="14" x2="26" y2="14" />
          <line x1="9.5" y1="19" x2="22.5" y2="19" />
          <line x1="13" y1="24" x2="19" y2="24" />
        </g>
      );
  }
};
