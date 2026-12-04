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

      // Animal Feed, Treats, Toys, Products & Homestead Recipes
      case 'pet_kibble':
        return (
          <g>
            <path d="M7 19 L10 25 H22 L25 19 Z" fill="#0D9488" stroke="#134E4A" strokeWidth="1.4" />
            <circle cx="12" cy="17" r="2.2" fill="#B45309" />
            <circle cx="16" cy="15.5" r="2.2" fill="#92400E" />
            <circle cx="20" cy="17" r="2.2" fill="#D97706" />
          </g>
        );
      case 'bird_seed':
        return (
          <g>
            <rect x="9" y="9" width="14" height="17" rx="3" fill="#D97706" stroke="#78350F" strokeWidth="1.4" />
            <ellipse cx="14" cy="16" rx="1.6" ry="2.4" fill="#FEF3C7" />
            <ellipse cx="18.5" cy="18" rx="1.6" ry="2.4" fill="#FDE68A" />
            <ellipse cx="15" cy="21" rx="1.5" ry="2" fill="#FBBF24" />
          </g>
        );
      case 'animal_treat':
        return (
          <g>
            <path d="M16 24 C10 19, 7 15, 7 11.5 C7 8.5, 10 7, 13 8.5 C14.5 9.3, 15.4 10.6, 16 11.5 C16.6 10.6, 17.5 9.3, 19 8.5 C22 7, 25 8.5, 25 11.5 C25 15, 22 19, 16 24 Z" fill="#F59E0B" stroke="#92400E" strokeWidth="1.4" />
          </g>
        );
      case 'fresh_hay':
        return (
          <g>
            <rect x="6" y="11" width="20" height="12" rx="2" fill="#EAB308" stroke="#854D0E" strokeWidth="1.5" />
            <line x1="12" y1="11" x2="12" y2="23" stroke="#92400E" strokeWidth="1.8" />
            <line x1="20" y1="11" x2="20" y2="23" stroke="#92400E" strokeWidth="1.8" />
            <line x1="7" y1="15" x2="25" y2="15" stroke="#FEF08A" strokeWidth="1.2" opacity="0.7" />
          </g>
        );
      case 'pet_ball':
        return (
          <g>
            <circle cx="16" cy="16" r="9.5" fill="#EF4444" stroke="#991B1B" strokeWidth="1.5" />
            <path d="M9 11 Q16 16 23 11" stroke="#F8FAFC" strokeWidth="2.2" fill="none" />
            <path d="M9 21 Q16 16 23 21" stroke="#F8FAFC" strokeWidth="2.2" fill="none" />
          </g>
        );
      case 'feather_wand':
        return (
          <g>
            <line x1="7" y1="25" x2="20" y2="11" stroke="#94A3B8" strokeWidth="2.6" strokeLinecap="round" />
            <path d="M20 11 Q26 6 26 12 Q23 15 19 13 Z" fill="#38BDF8" stroke="#0369A1" strokeWidth="1.2" />
            <path d="M21 13 Q26 12 24 18 Q20 17 19 14 Z" fill="#F472B6" stroke="#9D174D" strokeWidth="1.1" />
          </g>
        );
      case 'chew_bone':
        return (
          <g>
            <rect x="10" y="13.5" width="12" height="5" fill="#F1F5F9" />
            <circle cx="9.5" cy="13" r="3.2" fill="#F1F5F9" stroke="#94A3B8" strokeWidth="1.1" />
            <circle cx="9.5" cy="19" r="3.2" fill="#F1F5F9" stroke="#94A3B8" strokeWidth="1.1" />
            <circle cx="22.5" cy="13" r="3.2" fill="#F1F5F9" stroke="#94A3B8" strokeWidth="1.1" />
            <circle cx="22.5" cy="19" r="3.2" fill="#F1F5F9" stroke="#94A3B8" strokeWidth="1.1" />
          </g>
        );
      case 'fresh_egg':
        return (
          <g>
            <path d="M16 6 C11.5 6, 9 13, 9 18.5 C9 23.2, 12 26, 16 26 C20 26, 23 23.2, 23 18.5 C23 13, 20.5 6, 16 6 Z" fill="#FEF3C7" stroke="#D97706" strokeWidth="1.5" />
            <ellipse cx="13.5" cy="13" rx="1.6" ry="3" fill="#FFFFFF" opacity="0.7" />
          </g>
        );
      case 'fresh_milk':
        return (
          <g>
            <rect x="12" y="5" width="8" height="3.5" rx="1" fill="#38BDF8" />
            <path d="M11 9 H21 L22 25 H10 Z" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="1.4" />
            <rect x="11" y="15" width="10" height="5" fill="#38BDF8" opacity="0.35" />
          </g>
        );
      case 'soft_wool':
        return (
          <g>
            <circle cx="13" cy="17" r="5" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1.3" />
            <circle cx="19" cy="17" r="5" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1.3" />
            <circle cx="16" cy="12.5" r="5" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1.3" />
            <circle cx="16" cy="19.5" r="4.5" fill="#F1F5F9" />
          </g>
        );
      case 'truffle_mushroom':
        return (
          <g>
            <ellipse cx="16" cy="17" rx="9" ry="7.5" fill="#5C3A21" stroke="#29170B" strokeWidth="1.5" />
            <circle cx="13" cy="15" r="1.4" fill="#A16207" />
            <circle cx="19" cy="18" r="1.6" fill="#A16207" />
            <circle cx="16" cy="13.5" r="1.1" fill="#D97706" />
          </g>
        );
      case 'hearty_omelet':
        return (
          <g>
            <ellipse cx="16" cy="17" rx="10.5" ry="6.5" fill="#FACC15" stroke="#B45309" strokeWidth="1.5" />
            <path d="M10 17 Q16 14 22 17" stroke="#16A34A" strokeWidth="2" fill="none" />
            <circle cx="14" cy="15" r="1.2" fill="#EF4444" />
          </g>
        );
      case 'warm_cheese_bread':
        return (
          <g>
            <path d="M7 19 C7 11, 25 11, 25 19 L24 24 H8 Z" fill="#D97706" stroke="#78350F" strokeWidth="1.5" />
            <path d="M11 14 L14 17 M16 13 L19 17 M20 14 L22 17" stroke="#FEF08A" strokeWidth="1.8" strokeLinecap="round" />
          </g>
        );
      case 'pet_bed_item':
        return (
          <g>
            <ellipse cx="16" cy="19" rx="10.5" ry="6" fill="#0D9488" stroke="#115E59" strokeWidth="1.5" />
            <ellipse cx="16" cy="19" rx="6.5" ry="3.4" fill="#F59E0B" />
          </g>
        );
      case 'pet_house_item':
      case 'chicken_coop_item':
      case 'animal_barn_item':
        return (
          <g>
            <polygon points="16,5 27,14 24,14 24,25 8,25 8,14 5,14" fill={itemId === 'animal_barn_item' ? '#B91C1C' : '#B45309'} stroke="#FEF3C7" strokeWidth="1.3" />
            <rect x="13" y="16" width="6" height="9" rx="1" fill="#1E293B" />
          </g>
        );
      case 'feeding_trough_item':
        return (
          <g>
            <rect x="6" y="14" width="20" height="8" rx="1.5" fill="#78350F" stroke="#451A03" strokeWidth="1.4" />
            <rect x="8" y="12" width="16" height="3.5" rx="1" fill="#EAB308" />
          </g>
        );
      case 'spring_turnip_seed':
      case 'sunberry_seed':
      case 'autumn_pumpkin_seed':
      case 'frostroot_seed': {
        const pouchCol =
          itemId === 'spring_turnip_seed'
            ? '#34D399'
            : itemId === 'sunberry_seed'
              ? '#F59E0B'
              : itemId === 'autumn_pumpkin_seed'
                ? '#F97316'
                : '#38BDF8';
        return (
          <g>
            <rect x="8" y="8" width="16" height="18" rx="3" fill="#78350F" stroke="#FDE68A" strokeWidth="1.3" />
            <circle cx="16" cy="17" r="4.5" fill={pouchCol} />
            <path d="M16 12 V9" stroke="#4ADE80" strokeWidth="1.8" strokeLinecap="round" />
          </g>
        );
      }
      case 'spring_turnip':
        return (
          <g>
            <path d="M16 12 C11 12, 9 17, 11 22 C13 25, 19 25, 21 22 C23 17, 21 12, 16 12 Z" fill="#F8FAFC" stroke="#C084FC" strokeWidth="1.8" />
            <path d="M16 12 L13 6 M16 12 L19 6" stroke="#22C55E" strokeWidth="2.2" strokeLinecap="round" />
          </g>
        );
      case 'sunberry':
        return (
          <g>
            <circle cx="13" cy="18" r="4.5" fill="#F59E0B" stroke="#B45309" strokeWidth="1.2" />
            <circle cx="20" cy="17" r="4.5" fill="#FACC15" stroke="#B45309" strokeWidth="1.2" />
            <path d="M16 12 L16 7 L20 9" stroke="#22C55E" strokeWidth="2" fill="none" strokeLinecap="round" />
          </g>
        );
      case 'autumn_pumpkin':
        return (
          <g>
            <ellipse cx="16" cy="18" rx="9.5" ry="7.5" fill="#EA580C" stroke="#7C2D12" strokeWidth="1.5" />
            <ellipse cx="16" cy="18" rx="4.5" ry="7.5" fill="#F97316" stroke="#7C2D12" strokeWidth="1.1" />
            <path d="M16 10 Q17 6 20 6" stroke="#65A30D" strokeWidth="2.4" fill="none" strokeLinecap="round" />
          </g>
        );
      case 'frostroot':
        return (
          <g>
            <polygon points="16,10 21,16 18,26 14,26 11,16" fill="#7DD3FC" stroke="#0284C7" strokeWidth="1.5" />
            <path d="M16 10 L13 5 M16 10 L19 5" stroke="#BAE6FD" strokeWidth="2" strokeLinecap="round" />
          </g>
        );
      case 'harvest_stew':
        return (
          <g>
            <path d="M7 15 H25 L23 24 H9 Z" fill="#9A3412" stroke="#FDE68A" strokeWidth="1.4" />
            <ellipse cx="16" cy="15" rx="8.5" ry="2.6" fill="#F59E0B" />
            <circle cx="13" cy="14.5" r="1.4" fill="#22C55E" />
            <circle cx="19" cy="15" r="1.4" fill="#FDE047" />
          </g>
        );
      case 'sunberry_tart':
        return (
          <g>
            <path d="M7 18 H25 L23 24 H9 Z" fill="#D97706" stroke="#78350F" strokeWidth="1.4" />
            <ellipse cx="16" cy="17" rx="8.5" ry="3.2" fill="#FACC15" stroke="#B45309" strokeWidth="1.2" />
            <circle cx="16" cy="16" r="2.2" fill="#F97316" />
          </g>
        );
      case 'winter_hearth_soup':
        return (
          <g>
            <path d="M7 15 H25 C24 23, 21 25, 16 25 C11 25, 8 23, 7 15 Z" fill="#0F766E" stroke="#99F6E4" strokeWidth="1.4" />
            <ellipse cx="16" cy="15" rx="8.8" ry="2.6" fill="#FDE68A" />
            <path d="M12 10 Q13 7 12 5 M16 10 Q17 6.5 16 4.5 M20 10 Q21 7 20 5" stroke="#E0F2FE" strokeWidth="1.4" fill="none" strokeLinecap="round" />
            <circle cx="13.5" cy="15" r="1.4" fill="#38BDF8" />
            <circle cx="18.5" cy="15.3" r="1.3" fill="#FB923C" />
          </g>
        );
      case 'summer_fruit_salad':
        return (
          <g>
            <path d="M6 16 H26 C24.5 23, 21 25, 16 25 C11 25, 7.5 23, 6 16 Z" fill="#F8FAFC" stroke="#38BDF8" strokeWidth="1.4" />
            <circle cx="12" cy="14" r="3" fill="#FACC15" stroke="#B45309" strokeWidth="1" />
            <circle cx="17" cy="13" r="3.1" fill="#FB923C" stroke="#B45309" strokeWidth="1" />
            <circle cx="20.5" cy="15" r="2.7" fill="#F59E0B" stroke="#B45309" strokeWidth="1" />
            <path d="M15 10 Q18 7 21 9 Q18 12 15 10 Z" fill="#10B981" />
          </g>
        );
      case 'spring_garden_medley':
        return (
          <g>
            <path d="M7 15 H25 C24 23, 21 25, 16 25 C11 25, 8 23, 7 15 Z" fill="#34D399" stroke="#065F46" strokeWidth="1.4" />
            <ellipse cx="16" cy="15" rx="8.6" ry="2.6" fill="#A7F3D0" />
            <circle cx="13.5" cy="14.8" r="1.8" fill="#FEF08A" />
            <circle cx="18.5" cy="15" r="1.6" fill="#F8FAFC" />
            <path d="M16 11 Q19 7 22 9" stroke="#10B981" strokeWidth="1.8" fill="none" strokeLinecap="round" />
          </g>
        );
      case 'autumn_pumpkin_soup':
        return (
          <g>
            <path d="M7 15 H25 C24 23, 21 25, 16 25 C11 25, 8 23, 7 15 Z" fill="#9A3412" stroke="#FDBA74" strokeWidth="1.4" />
            <ellipse cx="16" cy="15" rx="8.8" ry="2.7" fill="#F97316" />
            <path d="M11.5 15 Q16 13.3 20.5 15" stroke="#FEF3C7" strokeWidth="1.4" fill="none" />
            <path d="M14 10 Q15 7 14 5.5 M18 10 Q19 7 18 5.5" stroke="#FDE68A" strokeWidth="1.3" fill="none" strokeLinecap="round" />
          </g>
        );
      case 'garden_plot_item':
        return (
          <g>
            <rect x="6" y="16" width="20" height="8" rx="1.5" fill="#78350F" stroke="#451A03" strokeWidth="1.4" />
            <rect x="8" y="14" width="16" height="4" fill="#3F2A1D" />
            <path d="M12 14 V9 M16 14 V8 M20 14 V10" stroke="#4ADE80" strokeWidth="2" strokeLinecap="round" />
          </g>
        );
      case 'greenhouse_item':
        return (
          <g>
            <path d="M6 25 V14 Q16 5 26 14 V25 Z" fill="#7DD3FC" fillOpacity="0.45" stroke="#BAE6FD" strokeWidth="1.6" />
            <line x1="16" y1="9" x2="16" y2="25" stroke="#E2E8F0" strokeWidth="1.3" />
            <line x1="6" y1="16" x2="26" y2="16" stroke="#E2E8F0" strokeWidth="1.3" />
          </g>
        );
      case 'fishing_rod':
        return (
          <g fill="none">
            <path d="M6 26 Q14 14 25 6" stroke="#A16207" strokeWidth="2.6" strokeLinecap="round" />
            <path d="M25 6 L25 19" stroke="#E2E8F0" strokeWidth="1.2" />
            <circle cx="25" cy="21" r="2.2" fill="#38BDF8" stroke="#0284C7" strokeWidth="1.1" />
            <circle cx="11" cy="21" r="2.2" fill="#94A3B8" stroke="#475569" strokeWidth="1.1" />
          </g>
        );
      case 'emerald_herb_seed':
      case 'starfruit_melon_seed': {
        const sCol = itemId === 'emerald_herb_seed' ? '#10B981' : '#FACC15';
        return (
          <g>
            <rect x="8" y="8" width="16" height="18" rx="3" fill="#064E3B" stroke="#A7F3D0" strokeWidth="1.3" />
            <circle cx="16" cy="17" r="4.5" fill={sCol} />
            <path d="M16 12 V9" stroke="#6EE7B7" strokeWidth="1.8" strokeLinecap="round" />
          </g>
        );
      }
      case 'emerald_herb':
        return (
          <g>
            <path d="M16 25 Q10 18 9 9 Q15 11 16 18 Z" fill="#10B981" stroke="#047857" strokeWidth="1.3" />
            <path d="M16 25 Q22 18 23 9 Q17 11 16 18 Z" fill="#34D399" stroke="#047857" strokeWidth="1.3" />
            <path d="M16 25 V7" stroke="#6EE7B7" strokeWidth="1.6" strokeLinecap="round" />
          </g>
        );
      case 'starfruit_melon':
        return (
          <g>
            <polygon
              points="16,5 19.5,12 27,13 21.5,18.5 23,26 16,22.2 9,26 10.5,18.5 5,13 12.5,12"
              fill="#FACC15"
              stroke="#B45309"
              strokeWidth="1.4"
            />
          </g>
        );
      case 'raw_fish':
        return (
          <g>
            <ellipse cx="17" cy="16" rx="8.5" ry="5" fill="#38BDF8" stroke="#0369A1" strokeWidth="1.4" />
            <polygon points="9,16 4,11 4,21" fill="#0EA5E9" stroke="#0369A1" strokeWidth="1.3" />
            <circle cx="21.5" cy="15" r="1.4" fill="#0F172A" />
          </g>
        );
      case 'grilled_fish':
        return (
          <g>
            <ellipse cx="17" cy="16" rx="8.5" ry="5" fill="#D97706" stroke="#78350F" strokeWidth="1.4" />
            <polygon points="9,16 4,11 4,21" fill="#B45309" stroke="#78350F" strokeWidth="1.3" />
            <line x1="14" y1="12" x2="14" y2="20" stroke="#451A03" strokeWidth="1.4" />
            <line x1="18" y1="12" x2="18" y2="20" stroke="#451A03" strokeWidth="1.4" />
            <circle cx="21.5" cy="15" r="1.2" fill="#FEF3C7" />
          </g>
        );
      case 'shark_fin':
        return (
          <g>
            <path d="M7 25 Q11 8 24 5 Q20 15 23 25 Z" fill="#475569" stroke="#94A3B8" strokeWidth="1.5" />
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
    case 'pet_bed':
      return 'pet_bed_item';
    case 'pet_house':
      return 'pet_house_item';
    case 'chicken_coop':
      return 'chicken_coop_item';
    case 'animal_barn':
      return 'animal_barn_item';
    case 'feeding_trough':
      return 'feeding_trough_item';
    case 'garden_plot':
      return 'garden_plot_item';
    case 'greenhouse':
      return 'greenhouse_item';
    default:
      return 'stone';
  }
}
