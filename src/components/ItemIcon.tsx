import React from 'react';
import { BuildingType } from '../game/types/game';

interface Props {
  itemId: string;
  size?: number;
  className?: string;
}

export const ItemIcon: React.FC<Props> = ({ itemId, size = 28, className = '' }) => {
  const s = size;

  const renderShape = () => {
    switch (itemId) {
      // Resources & Materials
      case 'wood':
        return (
          <g>
            <rect x="6" y="14" width="20" height="7" rx="2" fill="#9A6B43" stroke="#5C3A1E" strokeWidth="1.5" />
            <circle cx="8" cy="17.5" r="2.5" fill="#C49A6C" />
            <rect x="9" y="8" width="16" height="6" rx="2" fill="#7D522D" stroke="#472B14" strokeWidth="1.5" />
          </g>
        );
      case 'stone':
        return (
          <polygon
            points="7,22 10,11 19,8 26,15 23,24 12,25"
            fill="#8D99AE"
            stroke="#475569"
            strokeWidth="1.6"
          />
        );
      case 'leaves':
        return (
          <g>
            <path d="M8 23 C8 12, 18 7, 25 8 C24 18, 18 24, 8 23 Z" fill="#34D399" stroke="#065F46" strokeWidth="1.5" />
            <path d="M8 23 L21 11" stroke="#065F46" strokeWidth="1.5" />
          </g>
        );
      case 'fiber':
        return (
          <g stroke="#E5C07B" strokeWidth="2" fill="none" strokeLinecap="round">
            <path d="M8 24 Q14 14 22 8" />
            <path d="M11 25 Q17 16 25 11" />
            <path d="M12 18 L20 18" stroke="#A16207" />
          </g>
        );
      case 'iron_ore':
        return (
          <g>
            <polygon points="6,21 11,9 21,8 26,17 21,25 10,25" fill="#64748B" stroke="#334155" strokeWidth="1.5" />
            <polygon points="12,13 17,11 19,16 14,18" fill="#D97706" />
            <polygon points="18,19 23,17 22,22 17,22" fill="#F59E0B" />
          </g>
        );
      case 'crystal':
        return (
          <g>
            <polygon points="16,4 22,12 19,26 13,26 10,12" fill="#38BDF8" stroke="#0284C7" strokeWidth="1.5" />
            <polygon points="16,4 22,12 16,26" fill="#7DD3FC" opacity="0.5" />
          </g>
        );
      case 'energy_shard':
        return (
          <g>
            <polygon points="16,3 24,14 16,28 8,14" fill="#2DD4BF" stroke="#0F766E" strokeWidth="1.5" />
            <polygon points="16,7 20,14 16,23 12,14" fill="#CCFBF1" />
          </g>
        );
      case 'hide':
        return (
          <path
            d="M8 9 L14 11 L18 11 L24 9 L22 16 L24 23 L17 21 L14 21 L8 23 L10 16 Z"
            fill="#B47B4E"
            stroke="#6B4226"
            strokeWidth="1.5"
          />
        );

      // Melee Weapons
      case 'stone_sword':
      case 'ancient_blade':
      case 'energy_sword': {
        const bladeCol =
          itemId === 'energy_sword' ? '#2DD4BF' : itemId === 'ancient_blade' ? '#CBD5E1' : '#94A3B8';
        const guardCol = itemId === 'stone_sword' ? '#8B5E3C' : '#E59A3C';
        return (
          <g>
            <polygon points="24,5 26,7 13,20 11,18" fill={bladeCol} stroke="#1E293B" strokeWidth="1.2" />
            <line x1="9" y1="15" x2="16" y2="22" stroke={guardCol} strokeWidth="3" strokeLinecap="round" />
            <line x1="7" y1="24" x2="11" y2="20" stroke="#78350F" strokeWidth="3" strokeLinecap="round" />
          </g>
        );
      }

      // Ranged Weapons
      case 'wooden_bow':
      case 'crystal_bow': {
        const col = itemId === 'crystal_bow' ? '#38BDF8' : '#A16207';
        return (
          <g fill="none">
            <path d="M10 6 Q23 16 10 26" stroke={col} strokeWidth="2.8" strokeLinecap="round" />
            <line x1="10" y1="6" x2="10" y2="26" stroke="#E2E8F0" strokeWidth="1.2" />
            <line x1="8" y1="16" x2="24" y2="16" stroke="#FBBF24" strokeWidth="1.8" />
          </g>
        );
      }
      case 'energy_blaster':
        return (
          <g>
            <rect x="6" y="11" width="19" height="7" rx="2" fill="#475569" stroke="#CBD5E1" strokeWidth="1.2" />
            <rect x="11" y="13" width="10" height="3" fill="#2DD4BF" />
            <path d="M8 18 L6 25 L11 25 L12 18 Z" fill="#92400E" />
          </g>
        );

      // Tools
      case 'mining_tool':
        return (
          <g>
            <line x1="7" y1="25" x2="21" y2="11" stroke="#8B5E3C" strokeWidth="3" strokeLinecap="round" />
            <path d="M14 7 Q22 9 25 17" stroke="#94A3B8" strokeWidth="3.2" fill="none" strokeLinecap="round" />
          </g>
        );
      case 'woodcutting_axe':
        return (
          <g>
            <line x1="8" y1="25" x2="22" y2="11" stroke="#8B5E3C" strokeWidth="3" strokeLinecap="round" />
            <path d="M16 8 L24 7 L22 16 L16 14 Z" fill="#CBD5E1" stroke="#475569" strokeWidth="1.3" />
          </g>
        );
      case 'repair_tool':
        return (
          <g>
            <line x1="8" y1="24" x2="20" y2="12" stroke="#78350F" strokeWidth="3" strokeLinecap="round" />
            <rect x="16" y="7" width="9" height="6" rx="1.5" transform="rotate(45 20 10)" fill="#E59A3C" />
          </g>
        );
      case 'repair_kit':
        return (
          <g>
            <rect x="6" y="10" width="20" height="14" rx="2.5" fill="#334155" stroke="#E59A3C" strokeWidth="1.5" />
            <path d="M12 10 V7 H20 V10" stroke="#E59A3C" strokeWidth="1.5" fill="none" />
            <path d="M16 13 V21 M12 17 H20" stroke="#4ADE80" strokeWidth="2.2" strokeLinecap="round" />
          </g>
        );

      // Food & Water
      case 'berries':
        return (
          <g>
            <circle cx="12" cy="18" r="4.5" fill="#F59E0B" stroke="#B45309" strokeWidth="1.2" />
            <circle cx="20" cy="19" r="4.5" fill="#FB923C" stroke="#B45309" strokeWidth="1.2" />
            <circle cx="16" cy="12" r="4.2" fill="#FBBF24" stroke="#B45309" strokeWidth="1.2" />
            <path d="M16 8 L19 5" stroke="#34D399" strokeWidth="2" strokeLinecap="round" />
          </g>
        );
      case 'cooked_ration':
        return (
          <g>
            <ellipse cx="16" cy="17" rx="10" ry="6.5" fill="#B45309" stroke="#FDE68A" strokeWidth="1.3" />
            <path d="M11 15 Q16 12 21 15" stroke="#FDE68A" strokeWidth="1.5" fill="none" />
          </g>
        );
      case 'water_flask':
        return (
          <g>
            <rect x="13" y="5" width="6" height="4" rx="1" fill="#A16207" />
            <path d="M11 9 H21 L23 24 Q16 27 9 24 Z" fill="#38BDF8" stroke="#0369A1" strokeWidth="1.5" />
          </g>
        );
      case 'healing_salve':
        return (
          <g>
            <rect x="8" y="10" width="16" height="15" rx="3" fill="#065F46" stroke="#34D399" strokeWidth="1.5" />
            <path d="M16 14 V21 M12.5 17.5 H19.5" stroke="#ECFDF5" strokeWidth="2.2" strokeLinecap="round" />
          </g>
        );

      // Equipment & Backpacks
      case 'basic_backpack':
      case 'expedition_pack': {
        const pCol = itemId === 'expedition_pack' ? '#475569' : '#92613A';
        return (
          <g>
            <rect x="8" y="8" width="16" height="18" rx="3" fill={pCol} stroke="#E59A3C" strokeWidth="1.5" />
            <rect x="10" y="15" width="12" height="7" rx="1.5" fill="#1E293B" opacity="0.55" />
          </g>
        );
      }
      case 'field_lantern':
        return (
          <g>
            <path d="M12 8 H20 L21 23 H11 Z" fill="#FBBF24" stroke="#78350F" strokeWidth="1.6" />
            <path d="M13 8 Q16 4 19 8" stroke="#94A3B8" strokeWidth="1.8" fill="none" />
          </g>
        );
      case 'crystal_buckler':
        return (
          <g>
            <circle cx="16" cy="16" r="10" fill="#0EA5E9" stroke="#CBD5E1" strokeWidth="2.2" />
            <circle cx="16" cy="16" r="3.5" fill="#F59E0B" />
          </g>
        );

      default:
        // Armor or Placeable Building fallback with distinctive silhouettes
        if (itemId.includes('hood') || itemId.includes('hat') || itemId.includes('helmet') || itemId.includes('visor')) {
          const col = itemId.includes('energy') ? '#2DD4BF' : itemId.includes('reinforced') ? '#94A3B8' : '#D97706';
          return (
            <path d="M8 20 C8 10, 24 10, 24 20 L22 24 H10 Z" fill={col} stroke="#1E293B" strokeWidth="1.5" />
          );
        }
        if (itemId.includes('outfit') || itemId.includes('suit')) {
          const col = itemId.includes('energy') ? '#14B8A6' : itemId.includes('reinforced') ? '#64748B' : itemId.includes('explorer') ? '#B45309' : '#4D7C5B';
          return (
            <path d="M9 8 L13 7 L16 10 L19 7 L23 8 L26 14 L22 16 L21 25 H11 L10 16 L6 14 Z" fill={col} stroke="#E2E8F0" strokeWidth="1.3" />
          );
        }
        if (itemId.includes('legs')) {
          return (
            <path d="M10 7 H22 L23 25 H18 L16 15 L14 25 H9 Z" fill="#64748B" stroke="#1E293B" strokeWidth="1.4" />
          );
        }
        if (itemId.includes('boots')) {
          return (
            <path d="M10 8 H16 V19 H23 V24 H10 Z" fill="#92613A" stroke="#451A03" strokeWidth="1.5" />
          );
        }
        return (
          <g>
            <polygon points="16,6 26,13 24,25 8,25 6,13" fill="#B45309" stroke="#FDE68A" strokeWidth="1.4" />
            <rect x="13" y="16" width="6" height="9" fill="#451A03" />
          </g>
        );
    }
  };

  return (
    <svg
      width={s}
      height={s}
      viewBox="0 0 32 32"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      {renderShape()}
    </svg>
  );
};

export function buildingToIconId(type: BuildingType): string {
  switch (type) {
    case 'campfire':
      return 'campfire_item';
    case 'basic_workbench':
      return 'crafting_table_item';
    case 'advanced_workbench':
      return 'advanced_workbench_item';
    case 'research_station':
      return 'research_station_item';
    case 'repair_station':
      return 'repair_station_item';
    case 'storage_box':
      return 'storage_box_item';
    case 'wooden_shelter':
      return 'wooden_shelter_item';
    case 'wooden_house':
      return 'wooden_house_item';
    default:
      return 'stone';
  }
}
