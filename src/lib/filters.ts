import type { FilterId } from '@/types/photobooth';

export interface FilterConfig {
  id: FilterId;
  label: string;
  cssFilter: string;
  tintColor?: string;
  tintAlpha?: number;
  swatchClass: string;
}

export const FILTERS: FilterConfig[] = [
  {
    id: 'fresh',
    label: 'Fresh',
    cssFilter: 'brightness(1.04) contrast(1.02) saturate(1.08)',
    swatchClass: 'bg-gradient-to-br from-amber-100 to-rose-100',
  },
  {
    id: 'flash',
    label: 'Flash',
    cssFilter: 'brightness(1.12) contrast(1.16) saturate(1.05)',
    tintColor: 'rgba(255, 250, 240, 0.08)',
    tintAlpha: 0.08,
    swatchClass: 'bg-gradient-to-br from-white to-amber-50',
  },
  {
    id: 'film',
    label: 'Film',
    cssFilter: 'contrast(1.08) saturate(0.88) sepia(0.16) brightness(0.98)',
    tintColor: 'rgba(245, 210, 165, 0.12)',
    tintAlpha: 0.12,
    swatchClass: 'bg-gradient-to-br from-amber-200 to-stone-300',
  },
  {
    id: 'rosy',
    label: 'Rosy',
    cssFilter: 'brightness(1.05) contrast(1.03) saturate(1.14) hue-rotate(-6deg)',
    tintColor: 'rgba(255, 107, 129, 0.13)',
    tintAlpha: 0.13,
    swatchClass: 'bg-gradient-to-br from-rose-200 to-pink-300',
  },
  {
    id: 'mono',
    label: 'Mono',
    cssFilter: 'grayscale(1) contrast(1.15) brightness(1.03)',
    swatchClass: 'bg-gradient-to-br from-neutral-200 to-neutral-700',
  },
];

export function getFilterConfig(id: FilterId): FilterConfig {
  return FILTERS.find((f) => f.id === id) ?? FILTERS[0];
}
