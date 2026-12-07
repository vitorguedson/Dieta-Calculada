import { HabitId } from '../types';

export interface HabitDefinition {
  id: HabitId;
  label: string;
  shortLabel: string;
  description: string;
}

export const DAILY_HABITS_CATALOG: HabitDefinition[] = [
  {
    id: 'good_sleep',
    label: 'Sono Reparador (7h+)',
    shortLabel: 'Sono 7h+',
    description: 'Dormiu bem para manter saciedade e energia estáveis',
  },
  {
    id: 'no_ultraprocessed',
    label: 'Zero Ultraprocessados',
    shortLabel: 'Zero NOVA 4',
    description: 'Dia focado em comida de verdade (TACO NOVA 1–2)',
  },
  {
    id: 'supplement',
    label: 'Suplementação em Dia',
    shortLabel: 'Suplemento',
    description: 'Creatina, vitaminas ou suplemento planejado tomado',
  },
  {
    id: 'mindful_caffeine',
    label: 'Cafeína Controlada',
    shortLabel: 'Cafeína OK',
    description: 'Consumo moderado e sem atrapalhar o sono noturno',
  },
];
