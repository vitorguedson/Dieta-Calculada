import { DietPlan, ExerciseItem, TrainingPlan, UserProfile, WorkoutDay } from '../types';

function adaptExercise(
  gymName: string,
  homeName: string,
  location: UserProfile['workoutLocation'],
  muscleGroup: string,
  sets: string,
  reps: string,
  rest: string,
  tip: string
): ExerciseItem {
  return {
    name: location === 'home' ? homeName : gymName,
    muscleGroup,
    sets,
    reps,
    rest,
    tip,
  };
}

export function generateTrainingPlan(profile: UserProfile, diet: DietPlan): TrainingPlan {
  const { goal, trainingDaysPerWeek, experienceLevel, workoutLocation, weightKg } = profile;

  const expSetBonus = experienceLevel === 'advanced' ? 1 : 0;
  const baseSets = experienceLevel === 'beginner' ? '3' : experienceLevel === 'intermediate' ? '3-4' : '4';
  const compoundSets = `${3 + expSetBonus}`;

  const kcalPerMinStrength = Math.round((weightKg * 0.085));
  const kcalPerMinCardio = Math.round((weightKg * 0.13));

  const loc = workoutLocation;

  // Library of modular workout templates
  const upperPush: ExerciseItem[] = [
    adaptExercise('Supino reto com barra ou halteres', 'Flexão inclinada / com mochila', loc, 'Peito', compoundSets, goal === 'bulk' ? '6-10' : '8-12', '90s', 'Controle a descida por 2s e empurre firme.'),
    adaptExercise('Desenvolvimento com halteres', 'Flexão Pike / Desenvolvimento com elástico', loc, 'Ombros', baseSets, '8-12', '75s', 'Mantenha o abdômen travado sem arquear a lombar.'),
    adaptExercise('Crucifixo inclinado (máquina ou halter)', 'Flexão aberta lenta', loc, 'Peito Superior', baseSets, '10-15', '60s', 'Foque no alongamento controlado do peitoral.'),
    adaptExercise('Elevação lateral com halteres', 'Elevação lateral com garrafas/elástico', loc, 'Deltoide Lateral', baseSets, '12-15', '45s', 'Eleve até a linha dos ombros sem balançar o tronco.'),
    adaptExercise('Tríceps corda na polia', 'Mergulho no banco (tríceps)', loc, 'Tríceps', baseSets, '10-15', '60s', 'Cotovelos fixos ao lado do corpo.'),
  ];

  const upperPull: ExerciseItem[] = [
    adaptExercise('Puxada frente aberta na polia', 'Barra fixa ou remada australiana na mesa', loc, 'Dorsais', compoundSets, '8-12', '90s', 'Puxe pensando em levar os cotovelos para o quadril.'),
    adaptExercise('Remada curvada ou baixa articulada', 'Remada unilateral com mochila/halter', loc, 'Costas Médias', compoundSets, '8-12', '90s', 'Segure 1 segundo na contração escapular.'),
    adaptExercise('Face pull na polia', 'Crucifixo inverso com elástico/halter', loc, 'Posterior de Ombro', baseSets, '12-15', '60s', 'Essencial para postura e saúde dos ombros.'),
    adaptExercise('Rosca direta barra W ou halteres', 'Rosca direta com elástico ou mochila', loc, 'Bíceps', baseSets, '10-12', '60s', 'Sem impulso lombar; extensão completa.'),
    adaptExercise('Prancha abdominal isométrica', 'Prancha abdominal isométrica', loc, 'Core', '3', '45-60s', '45s', 'Glúteos contraídos e respiração ritmada.'),
  ];

  const lowerStrength: ExerciseItem[] = [
    adaptExercise('Agachamento livre ou hack machine', 'Agachamento búlgaro / com sobrecarga', loc, 'Quadríceps & Glúteos', compoundSets, goal === 'bulk' ? '6-10' : '8-12', '120s', 'Joelhos acompanhando a ponta dos pés, boa profundidade.'),
    adaptExercise('Stiff ou Levantamento Terra Romeno', 'Stiff unilateral com halter/mochila', loc, 'Posteriores & Glúteos', compoundSets, '8-12', '90s', 'Quadril para trás mantendo a coluna neutra.'),
    adaptExercise('Leg Press 45°', 'Afundo alternado (passada)', loc, 'Pernas Completo', baseSets, '10-12', '90s', 'Não trave os joelhos no topo do movimento.'),
    adaptExercise('Mesa flexora + Cadeira extensora', 'Ponte de glúteos unilateral + Agachamento sumô', loc, 'Isoladores', baseSets, '12-15', '60s', 'Cadência controlada para máximo estímulo metabólico.'),
    adaptExercise('Panturrilha em pé no degrau', 'Panturrilha unilateral no degrau', loc, 'Panturrilhas', '4', '12-18', '45s', 'Pausa de 1s no alongamento inferior.'),
  ];

  const fullBodyMix: ExerciseItem[] = [
    adaptExercise('Agachamento livre ou Goblet Squat', 'Agachamento Goblet / Búlgaro', loc, 'Inferiores', compoundSets, '8-12', '90s', 'Base de força para membros inferiores.'),
    adaptExercise('Supino reto com halteres', 'Flexão de braços controlada', loc, 'Peito & Tríceps', baseSets, '8-12', '75s', 'Amplitude completa e escapulas encaixadas.'),
    adaptExercise('Remada serrote com halter', 'Remada unilateral com mochila', loc, 'Costas & Bíceps', baseSets, '10-12', '75s', 'Estabilize o tronco e puxe com a dorsal.'),
    adaptExercise('Stiff com halteres', 'Stiff com mochila / Ponte de glúteo', loc, 'Cadeia Posterior', baseSets, '10-12', '75s', 'Sinta alongar os isquiotibiais.'),
    adaptExercise('Desenvolvimento + Prancha (Bi-set)', 'Flexão Pike + Prancha (Bi-set)', loc, 'Ombros & Core', '3', '12 + 45s', '60s', 'Mantém frequência cardíaca elevada.'),
  ];

  const metabolicCardio: ExerciseItem[] = [
    {
      name: loc === 'home' ? 'Circuito HIIT (Polichinelo + Mountain Climber + Agachamento)' : 'Esteira Inclinada / Bike (Zona 2 → Zona 4)',
      muscleGroup: 'Cardiorrespiratório',
      sets: '1',
      reps: goal === 'endurance' ? '35-45 min contínuo' : '25-30 min (intervalado)',
      rest: 'Ativo',
      tip: 'Controle a respiração; mantenha a zona cardíaca alvo sem perder técnica.',
    },
    {
      name: 'Core Dinâmico (Abdominal bicicleta + Prancha lateral)',
      muscleGroup: 'Abdômen & Estabilidade',
      sets: '3',
      reps: '16 reps + 35s cada lado',
      rest: '45s',
      tip: 'Estabilidade de tronco transfere força para todos os exercícios.',
    },
    {
      name: 'Mobilidade de quadril, torácica e tornozelos',
      muscleGroup: 'Mobilidade & Recuperação',
      sets: '2',
      reps: '8-10 min total',
      rest: 'Livre',
      tip: 'Previne lesões e melhora amplitude nos treinos pesados.',
    },
  ];

  // Goal-specific plan metadata
  let styleName = '';
  let badge = '';
  let methodology = '';
  let summary = '';
  let repRange = '';
  let restInterval = '';
  let intensityTarget = '';
  let cardioProtocol = '';
  let nutritionSynergy = '';

  switch (goal) {
    case 'cut':
      styleName = 'Força Metabólica + Cardio Estratégico';
      badge = 'Queima de Gordura';
      methodology = 'Preservação Muscular com Alta Densidade';
      summary =
        'Prioriza exercícios multiarticulares pesados para sinalizar retenção muscular em déficit calórico, combinados com cardio de Zona 2 e finalizadores metabólicos.';
      repRange = '8–12 reps (tensão mecânica) + 12–15 isoladores';
      restInterval = '60–90s (ritmo dinâmico)';
      intensityTarget = 'RPE 8 (2 reps na reserva)';
      cardioProtocol = '3–4x/sem · 25–30 min Zona 2 (caminhada inclinada ou bike) pós-treino';
      nutritionSynergy = `Nos dias de treino consuma até ${diet.trainingDayCalories} kcal concentrando carboidratos antes e depois da sessão; nos dias de descanso reduza para ${diet.restDayCalories} kcal mantendo ${diet.proteinG}g de proteína.`;
      break;
    case 'bulk':
      styleName = 'Hipertrofia Estruturada & Sobrecarga Progressiva';
      badge = 'Ganho de Massa';
      methodology = 'Volume Moderado-Alto + Progressão de Carga';
      summary =
        'Foco total em tensão mecânica, descansos adequados para levantar cargas maiores a cada semana e estímulo 2x/semana por grupo muscular.';
      repRange = '6–10 reps compostos · 10–14 reps acessórios';
      restInterval = '90–150s nos compostos · 60–75s isoladores';
      intensityTarget = 'RPE 8.5–9 (1–2 reps na reserva)';
      cardioProtocol = '2x/sem · 15–20 min leve (saúde cardiovascular sem roubar recuperação)';
      nutritionSynergy = `Seu superávit de ${diet.targetCalories} kcal (${diet.carbsG}g carbo) alimenta a progressão de carga. Garanta 35–45g de proteína até 2h após cada sessão pesada.`;
      break;
    case 'recomp':
      styleName = 'Recomposição Híbrida (Força + Condicionamento)';
      badge = 'Recomposição';
      methodology = 'Estímulo Hipertrófico + Gasto Calórico Inteligente';
      summary =
        'Equilibra sessões focadas em progressão de carga com blocos curtos de condicionamento para remodelar a proporção músculo/gordura.';
      repRange = '8–12 reps com cadência controlada';
      restInterval = '75–105s';
      intensityTarget = 'RPE 8–8.5 (progressão semanal)';
      cardioProtocol = '2–3x/sem · 20 min Zona 2 ou 12 min HIIT moderado';
      nutritionSynergy = `Ciclagem ativa: ${diet.trainingDayCalories} kcal em dias de força para construir músculo e ${diet.restDayCalories} kcal em dias off para favorecer lipólise.`;
      break;
    case 'endurance':
      styleName = 'Treino Híbrido (Resistência + Força Funcional)';
      badge = 'Performance';
      methodology = 'Capacidade Aeróbica + Economia de Movimento';
      summary =
        'Combina corridas/cardio estruturado (Zona 2 + Intervalados) com musculação de força-resistência para prevenir lesões e aumentar potência.';
      repRange = '10–15 reps + sessões de 35–45 min aeróbico';
      restInterval = '60s força · 1:1 intervalos aeróbicos';
      intensityTarget = 'Zona 2 (70%) + tiros Zona 4 (85-90%)';
      cardioProtocol = '3–4x/sem · 1 longo Zona 2 + 1–2 sessões intervaladas';
      nutritionSynergy = `Com ${diet.carbsG}g/dia de carboidratos, priorize carbo de fácil digestão 60 min antes dos treinos longos e reponha eletrólitos + ${diet.waterLiters}L de água/dia.`;
      break;
    case 'maintain':
    default:
      styleName = 'Força Funcional & Longevidade';
      badge = 'Equilíbrio';
      methodology = 'Constância Sustentável & Saúde Articular';
      summary =
        'Rotina eficiente de 45–55 min que mantém massa magra, postura, saúde cardiovascular e mobilidade sem gerar fadiga excessiva.';
      repRange = '8–12 reps com execução limpa';
      restInterval = '75–90s';
      intensityTarget = 'RPE 7.5–8 (sustentável)';
      cardioProtocol = '2–3x/sem · 20–25 min moderado ao ar livre ou bike';
      nutritionSynergy = `Dieta normocalórica de ${diet.targetCalories} kcal alinhada ao gasto semanal. Mantenha consistência nas ${diet.proteinG}g de proteína diárias.`;
      break;
  }

  // Build weekly split based on trainingDaysPerWeek (3, 4, 5, 6)
  let splitName = '';
  const days: WorkoutDay[] = [];

  const mkDay = (
    dayNumber: number,
    dayLabel: string,
    title: string,
    focus: string,
    type: WorkoutDay['type'],
    durationMin: number,
    exercises: ExerciseItem[],
    nutritionWindowTip: string
  ): WorkoutDay => ({
    id: `day-${dayNumber}`,
    dayNumber,
    dayLabel,
    title,
    focus,
    type,
    durationMin,
    estimatedKcalBurn:
      type === 'rest'
        ? 0
        : Math.round(durationMin * (type === 'cardio' ? kcalPerMinCardio : kcalPerMinStrength)),
    exercises,
    nutritionWindowTip,
  });

  if (trainingDaysPerWeek <= 3) {
    splitName = 'Full Body 3x (ABC)';
    days.push(
      mkDay(1, 'Segunda', 'Full Body A — Força Base', 'Corpo todo com ênfase em agachamento e empurrar', 'strength', 55, fullBodyMix, 'Refeição pré-treino com carbo complexo 90 min antes.'),
      mkDay(2, 'Terça', 'Descanso Ativo & Caminhada', 'Recuperação muscular + 7.000 a 10.000 passos', 'rest', 0, [], `Dia off: mire ~${diet.restDayCalories} kcal com foco em proteína e fibras.`),
      mkDay(3, 'Quarta', 'Full Body B — Puxada & Posterior', 'Costas, posteriores, glúteos e core', 'strength', 55, [...upperPull.slice(0, 3), ...lowerStrength.slice(1, 3)], 'Garanta 35g+ de proteína no pós-treino.'),
      mkDay(4, 'Quinta', 'Descanso Ativo / Mobilidade', 'Alongamento leve e hidratação', 'rest', 0, [], `Dia off: priorize vegetais, gorduras boas e ${diet.waterLiters}L de água.`),
      mkDay(5, 'Sexta', 'Full Body C — Metabólico + Cardio', 'Força completa + bloco aeróbico final', 'hybrid', 60, [...upperPush.slice(0, 3), lowerStrength[0], metabolicCardio[0]], `Dia de maior gasto: use o teto de ${diet.trainingDayCalories} kcal.`),
      mkDay(6, 'Sábado', 'Cardio Recreativo / Lazer', 'Atividade leve ao ar livre (opcional)', 'cardio', 30, metabolicCardio.slice(0, 2), 'Mantenha proteínas batidas mesmo no fim de semana.'),
      mkDay(7, 'Domingo', 'Recuperação Total', 'Sono, organização das marmitas e descanso', 'rest', 0, [], 'Planeje as refeições da semana para manter a aderência.')
    );
  } else if (trainingDaysPerWeek === 4) {
    splitName = 'Upper / Lower (Superior & Inferior 2x)';
    days.push(
      mkDay(1, 'Segunda', 'Superior A — Força & Peito/Costas', 'Peitoral, dorsais, ombros e braços', 'strength', 55, [...upperPush.slice(0, 3), ...upperPull.slice(0, 2)], `Dia de treino: ${diet.trainingDayCalories} kcal com carbo no pré/pós.`),
      mkDay(2, 'Terça', 'Inferior A — Quadríceps & Glúteos', 'Agachamento, leg press, posteriores e panturrilha', 'strength', 60, lowerStrength, 'Treino de pernas demanda mais glicogênio — não pule o carbo!'),
      mkDay(3, 'Quarta', 'Recuperação Ativa / Cardio Leve', 'Zona 2 leve ou descanso ativo', 'rest', 0, [], `Dia off: reduza levemente carbos (~${diet.restDayCalories} kcal).`),
      mkDay(4, 'Quinta', 'Superior B — Hipertrofia & Postura', 'Puxadas, ombros laterais, braços e core', 'strength', 55, upperPull, 'Foque em proteína distribuída em 4 refeições.'),
      mkDay(5, 'Sexta', 'Inferior B + Condicionamento', 'Cadeia posterior + bloco metabólico', 'hybrid', 60, [...lowerStrength.slice(1, 4), metabolicCardio[0]], 'Pós-treino caprichado para recuperar membros inferiores.'),
      mkDay(6, 'Sábado', 'Cardio Zona 2 (Opcional)', 'Caminhada inclinada, bike ou corrida leve', 'cardio', 30, metabolicCardio.slice(0, 2), 'Hidratação reforçada + proteína em dia.'),
      mkDay(7, 'Domingo', 'Descanso Total', 'Regeneração do sistema nervoso central', 'rest', 0, [], `Meta equilibrada de ${diet.restDayCalories} kcal.`)
    );
  } else if (trainingDaysPerWeek === 5) {
    splitName = goal === 'endurance' ? 'Híbrido 5x (3 Força + 2 Cardio)' : 'Upper / Lower + PPL (5x)';
    days.push(
      mkDay(1, 'Segunda', 'Push — Peito, Ombros & Tríceps', 'Movimentos de empurrar com progressão', 'strength', 55, upperPush, `Carbo moderado-alto pré-treino (${diet.trainingDayCalories} kcal).`),
      mkDay(2, 'Terça', 'Pull — Costas, Posteriores & Bíceps', 'Dorsais, trapézio, bíceps e core', 'strength', 55, upperPull, 'Priorize 35–40g de proteína após a sessão.'),
      mkDay(3, 'Quarta', 'Legs — Pernas Completo', 'Quadríceps, posteriores, glúteos e panturrilha', 'strength', 60, lowerStrength, 'Maior demanda calórica da semana — capriche nos carbos complexos.'),
      mkDay(4, 'Quinta', 'Cardio Estruturado & Core', 'Zona 2 / Intervalado + mobilidade', 'cardio', 40, metabolicCardio, 'Carboidrato leve pré-cardio + eletrólitos.'),
      mkDay(5, 'Sexta', 'Upper Completo — Volume & Pump', 'Superior equilibrado (empurrar + puxar)', 'strength', 55, [...upperPush.slice(0, 2), ...upperPull.slice(0, 2), upperPush[3]], 'Combine proteína magra e carbo no almoço/pós-treino.'),
      mkDay(6, 'Sábado', 'Descanso Ativo', 'Passos diários e alongamento', 'rest', 0, [], `Dia off: mire ${diet.restDayCalories} kcal mantendo ${diet.proteinG}g de proteína.`),
      mkDay(7, 'Domingo', 'Recuperação Total', 'Descanso e preparo semanal', 'rest', 0, [], 'Sono e hidratação para começar a semana no pico.')
    );
  } else {
    splitName = 'Push / Pull / Legs 2x (6 dias)';
    days.push(
      mkDay(1, 'Segunda', 'Push A — Força', 'Peito, ombros e tríceps', 'strength', 55, upperPush, `Meta de dia de treino: ${diet.trainingDayCalories} kcal.`),
      mkDay(2, 'Terça', 'Pull A — Densidade', 'Costas, bíceps e core', 'strength', 55, upperPull, 'Mantenha boa ingestão hídrica e proteína constante.'),
      mkDay(3, 'Quarta', 'Legs A — Força Base', 'Quadríceps, posteriores e panturrilha', 'strength', 60, lowerStrength, 'Reforce carboidratos no almoço e pós-treino.'),
      mkDay(4, 'Quinta', 'Push B — Hipertrofia', 'Ênfase em peitoral superior e deltoide lateral', 'strength', 55, upperPush, 'Proteína rápida no pós-treino acelera recuperação para o dia 5.'),
      mkDay(5, 'Sexta', 'Pull B + Cardio Metabólico', 'Dorsais + 20 min Zona 2', 'hybrid', 60, [...upperPull.slice(0, 4), metabolicCardio[0]], 'Atenção à reposição de sódio e água.'),
      mkDay(6, 'Sábado', 'Legs B & Core', 'Posterior, glúteos e estabilidade', 'strength', 55, [...lowerStrength.slice(1), metabolicCardio[1]], 'Aproveite o gasto maior para uma refeição mais robusta e limpa.'),
      mkDay(7, 'Domingo', 'Descanso Total', 'Recuperação completa obrigatória', 'rest', 0, [], `Dia off: ${diet.restDayCalories} kcal e foco em sono reparador.`)
    );
  }

  const weeklyBurnEstimate = days.reduce((acc, d) => acc + d.estimatedKcalBurn, 0);

  return {
    styleName,
    badge,
    splitName,
    methodology,
    summary,
    repRange,
    restInterval,
    intensityTarget,
    cardioProtocol,
    weeklyBurnEstimate,
    nutritionSynergy,
    days,
  };
}
