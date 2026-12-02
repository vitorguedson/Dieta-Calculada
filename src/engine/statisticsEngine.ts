import { GoalType, WeightEntry } from '../types';

export interface WeightRegressionStats {
  hasEnoughData: boolean;
  slopePerDay: number;
  weeklyRateKg: number;
  intercept: number;
  rSquared: number;
  trendPoints: { dateKey: string; dayOffset: number; actualKg: number; trendKg: number }[];
  projected30dKg: number;
  goalVerdict: 'no_caminho' | 'atencao' | 'neutro';
  verdictTitle: string;
  verdictDescription: string;
}

function dateKeyToEpochDays(dateKey: string): number {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  return Math.floor(dt.getTime() / (1000 * 60 * 60 * 24));
}

export function calculateWeightLinearRegression(
  entries: WeightEntry[],
  goal: GoalType
): WeightRegressionStats {
  const sorted = [...entries].sort((a, b) => a.dateKey.localeCompare(b.dateKey));

  if (sorted.length < 2) {
    const baseWeight = sorted[0]?.weightKg ?? 0;
    return {
      hasEnoughData: false,
      slopePerDay: 0,
      weeklyRateKg: 0,
      intercept: baseWeight,
      rSquared: 0,
      trendPoints: sorted.map((e) => ({
        dateKey: e.dateKey,
        dayOffset: 0,
        actualKg: e.weightKg,
        trendKg: e.weightKg,
      })),
      projected30dKg: baseWeight,
      goalVerdict: 'neutro',
      verdictTitle: 'Registre ao menos 2 pesagens em dias diferentes',
      verdictDescription:
        'Com 2 ou mais registros de peso, calculamos a regressão linear para ignorar retenção hídrica pontual e mostrar sua tendência real em kg/semana.',
    };
  }

  const firstDay = dateKeyToEpochDays(sorted[0].dateKey);
  const xs = sorted.map((e) => dateKeyToEpochDays(e.dateKey) - firstDay);
  const ys = sorted.map((e) => e.weightKg);
  const n = sorted.length;

  const meanX = xs.reduce((a, b) => a + b, 0) / n;
  const meanY = ys.reduce((a, b) => a + b, 0) / n;

  let numerator = 0;
  let denominator = 0;
  for (let i = 0; i < n; i++) {
    const dx = xs[i] - meanX;
    numerator += dx * (ys[i] - meanY);
    denominator += dx * dx;
  }

  const slopePerDay = denominator > 0 ? numerator / denominator : 0;
  const intercept = meanY - slopePerDay * meanX;
  const weeklyRateKg = Number((slopePerDay * 7).toFixed(2));

  // Coefficient of determination (R²)
  let ssRes = 0;
  let ssTot = 0;
  const trendPoints = sorted.map((e, i) => {
    const predicted = intercept + slopePerDay * xs[i];
    ssRes += (ys[i] - predicted) ** 2;
    ssTot += (ys[i] - meanY) ** 2;
    return {
      dateKey: e.dateKey,
      dayOffset: xs[i],
      actualKg: e.weightKg,
      trendKg: Number(predicted.toFixed(2)),
    };
  });

  const rSquared = ssTot > 0 ? Number(Math.max(0, 1 - ssRes / ssTot).toFixed(2)) : 1;
  const lastDayOffset = xs[n - 1];
  const projected30dKg = Number((intercept + slopePerDay * (lastDayOffset + 30)).toFixed(1));

  // Evaluate pace against the active diet goal
  let goalVerdict: WeightRegressionStats['goalVerdict'] = 'neutro';
  let verdictTitle = 'Tendência estável';
  let verdictDescription = `Ritmo estatístico de ${weeklyRateKg >= 0 ? '+' : ''}${weeklyRateKg} kg/semana.`;

  if (goal === 'cut') {
    if (weeklyRateKg <= -0.2 && weeklyRateKg >= -0.85) {
      goalVerdict = 'no_caminho';
      verdictTitle = 'No caminho certo para Emagrecimento';
      verdictDescription = `Sua linha de tendência indica ${weeklyRateKg} kg/semana — ritmo saudável que preserva massa magra sem efeito sanfona.`;
    } else if (weeklyRateKg < -0.85) {
      goalVerdict = 'atencao';
      verdictTitle = 'Perda acelerada demais';
      verdictDescription = `Ritmo de ${weeklyRateKg} kg/semana está agressivo. Considere elevar +150 kcal para proteger músculo e energia.`;
    } else {
      goalVerdict = 'atencao';
      verdictTitle = 'Ritmo de perda ainda lento ou estável';
      verdictDescription = `Tendência atual de ${weeklyRateKg >= 0 ? '+' : ''}${weeklyRateKg} kg/semana. Verifique a constância no diário ou ajuste o déficit em -150 kcal.`;
    }
  } else if (goal === 'bulk') {
    if (weeklyRateKg >= 0.15 && weeklyRateKg <= 0.5) {
      goalVerdict = 'no_caminho';
      verdictTitle = 'Superávit Limpo no ritmo ideal';
      verdictDescription = `Tendência de +${weeklyRateKg} kg/semana favorece ganho de massa magra com mínimo acúmulo de gordura.`;
    } else if (weeklyRateKg > 0.5) {
      goalVerdict = 'atencao';
      verdictTitle = 'Ganho acima do ritmo limpo';
      verdictDescription = `Tendência de +${weeklyRateKg} kg/semana pode acumular gordura extra. Reduza levemente o superávit (~150 kcal).`;
    } else {
      goalVerdict = 'atencao';
      verdictTitle = 'Peso ainda não subiu na tendência';
      verdictDescription = `Ritmo de ${weeklyRateKg >= 0 ? '+' : ''}${weeklyRateKg} kg/semana. Aumente +150 a +200 kcal em carboidratos se quiser acelerar o ganho.`;
    }
  } else {
    if (Math.abs(weeklyRateKg) <= 0.25) {
      goalVerdict = 'no_caminho';
      verdictTitle = 'Estabilidade ideal na tendência';
      verdictDescription = `Oscilação real de apenas ${weeklyRateKg >= 0 ? '+' : ''}${weeklyRateKg} kg/semana — perfeito para ${goal === 'recomp' ? 'recomposição corporal' : 'manutenção & saúde'}.`;
    } else {
      goalVerdict = 'atencao';
      verdictTitle = 'Tendência saindo da estabilidade';
      verdictDescription = `Ritmo de ${weeklyRateKg >= 0 ? '+' : ''}${weeklyRateKg} kg/semana. Ajuste suas calorias diárias se desejar manter o peso estável.`;
    }
  }

  return {
    hasEnoughData: true,
    slopePerDay,
    weeklyRateKg,
    intercept,
    rSquared,
    trendPoints,
    projected30dKg,
    goalVerdict,
    verdictTitle,
    verdictDescription,
  };
}
