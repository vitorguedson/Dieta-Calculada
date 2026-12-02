# Dieta Calculada — Nutrição Inteligente & Recomendação de Treino

Aplicativo web **PWA instalável** 100% focado em **Dieta e Contagem de Calorias**, com **recomendações do estilo de treino ideal** para cada objetivo (pronto para futura integração com um app de treino separado):

1. **Registro Inteligente de Refeições (4 modos)**:
   - **Foto do Prato por IA** (`gemini-4-hydrogen` via `@google/genai` Interactions API + validação **Zod**);
   - **Entrada por Texto Natural** (*"almocei 150g de frango, 4 colheres de arroz e 1 concha de feijão"*) via Gemini AI ou parser brasileiro TACO offline;
   - **Busca na Tabela TACO Brasileira** + **Leitor de Código de Barras** pela câmera integrado ao **Open Food Facts**;
   - **Pratos Favoritos ("Comer Novamente" em 1 clique)**.
2. **Dieta Calculada**: TMB (Mifflin-St Jeor), GET, ciclagem entre **Dia de Treino** e **Dia de Descanso**, macros (`g/kg`), fibras, hidratação e cardápio estruturado.
3. **Treino Ideal (Recomendação vinculada à Dieta)**: recomenda o estilo de treino, divisão semanal, protocolo de cardio, timing pré/pós-treino e exportação de contrato JSON para integrar com seu app de treinos.
4. **Evolução, Histórico & Backup JSON**: calendário multi-dias, gráficos de **Calorias vs. Meta (7/30 dias)**, média de macros, **Evolução do Peso Corporal** (recalculando a dieta automaticamente), validação completa com **Zod** e **Exportar/Importar Backup JSON**.

## Como rodar localmente

```bash
npm install
npm run dev
```
