import { FoodItem } from '../types';
import { fetchWithTimeout } from '../utils/fetchWithTimeout';

export interface OpenFoodProduct {
  code: string;
  name: string;
  brand: string;
  imageUrl?: string;
  servingGrams: number;
  servingLabel: string;
  kcalPer100g: number;
  proteinPer100g: number;
  carbsPer100g: number;
  fatPer100g: number;
  fiberPer100g: number;
  sodiumMgPer100g: number;
  sugarPer100g: number;
  novaGroup?: 1 | 2 | 3 | 4;
}

// Helpful Brazilian sample barcodes for instant testing without a physical package
export const SAMPLE_BARCODES: { code: string; label: string }[] = [
  { code: '7891000100103', label: 'Leite Condensado / Neston BR' },
  { code: '7894900011517', label: 'Bebida / Produto BR (EAN)' },
  { code: '7891025101604', label: 'Iogurte Danone / YoPRO' },
  { code: '7896005800027', label: 'Aveia Quaker' },
];

function parseServingGrams(servingSize?: string): number {
  if (!servingSize) return 100;
  const match = servingSize.match(/(\d+(?:[.,]\d+)?)\s*(g|ml)/i);
  if (!match) return 100;
  const parsed = Number(match[1].replace(',', '.'));
  return Number.isFinite(parsed) && parsed > 0 && parsed <= 1000 ? Math.round(parsed) : 100;
}

export async function lookupOpenFoodFactsBarcode(barcode: string): Promise<OpenFoodProduct> {
  const cleanCode = barcode.replace(/\D/g, '');
  if (cleanCode.length < 8) {
    throw new Error('Código de barras inválido. Digite um EAN com 8 a 14 dígitos.');
  }

  const url = `https://world.openfoodfacts.org/api/v2/product/${cleanCode}.json?fields=code,product_name,product_name_pt,brands,image_small_url,serving_size,nova_group,nutriments`;
  const res = await fetchWithTimeout(url, {}, 12000);
  if (!res.ok) {
    throw new Error('Não foi possível consultar o Open Food Facts agora.');
  }

  const data = (await res.json()) as {
    status: number;
    product?: {
      code?: string;
      product_name?: string;
      product_name_pt?: string;
      brands?: string;
      image_small_url?: string;
      serving_size?: string;
      nova_group?: number;
      nutriments?: Record<string, number | undefined>;
    };
  };

  if (data.status !== 1 || !data.product) {
    throw new Error(`Produto com código ${cleanCode} não encontrado no Open Food Facts.`);
  }

  const p = data.product;
  const n = p.nutriments || {};
  const kcal =
    Number(n['energy-kcal_100g']) ||
    (n['energy-kj_100g'] ? Math.round(Number(n['energy-kj_100g']) / 4.184) : 0);
  const protein = Number(n['proteins_100g']) || 0;
  const carbs = Number(n['carbohydrates_100g']) || 0;
  const fat = Number(n['fat_100g']) || 0;
  const fiber = Number(n['fiber_100g']) || 0;
  const sugar = Number(n['sugars_100g']) || 0;
  const sodiumG = Number(n['sodium_100g']) || (n['salt_100g'] ? Number(n['salt_100g']) * 0.4 : 0);
  const novaRaw = Number(p.nova_group);
  const novaGroup =
    novaRaw === 1 || novaRaw === 2 || novaRaw === 3 || novaRaw === 4 ? novaRaw : undefined;
  const servingGrams = parseServingGrams(p.serving_size);

  return {
    code: p.code || cleanCode,
    name: p.product_name_pt || p.product_name || `Produto ${cleanCode}`,
    brand: p.brands || 'Open Food Facts',
    imageUrl: p.image_small_url,
    servingGrams,
    servingLabel: p.serving_size || `${servingGrams}g`,
    kcalPer100g: Math.round(kcal),
    proteinPer100g: Number(protein.toFixed(1)),
    carbsPer100g: Number(carbs.toFixed(1)),
    fatPer100g: Number(fat.toFixed(1)),
    fiberPer100g: Number(fiber.toFixed(1)),
    sodiumMgPer100g: Math.round(sodiumG * 1000),
    sugarPer100g: Number(sugar.toFixed(1)),
    novaGroup,
  };
}

export function openFoodProductToFoodItem(product: OpenFoodProduct, grams?: number): FoodItem {
  const portionGrams = Math.max(1, Math.round(grams || product.servingGrams || 100));
  const factor = portionGrams / 100;
  return {
    id: `off-${product.code}-${Date.now()}`,
    name: product.brand ? `${product.name} (${product.brand})` : product.name,
    portionLabel: `${portionGrams}g · EAN ${product.code}`,
    portionGrams,
    calories: Math.round(product.kcalPer100g * factor),
    proteinG: Number((product.proteinPer100g * factor).toFixed(1)),
    carbsG: Number((product.carbsPer100g * factor).toFixed(1)),
    fatG: Number((product.fatPer100g * factor).toFixed(1)),
    fiberG: Number((product.fiberPer100g * factor).toFixed(1)),
    sodiumMg: Math.round(product.sodiumMgPer100g * factor),
    sugarG: Number((product.sugarPer100g * factor).toFixed(1)),
    novaGroup: product.novaGroup,
    confidence: 1,
  };
}
