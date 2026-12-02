# Dieta Calculada — Foto, Texto, Nutrição, Treino & Evolução

Aplicativo web **PWA instalável** que une **3 vertentes conectadas** com ferramentas inspiradas nos melhores projetos open-source de fitness:

1. **Vertente 1 — Registro Inteligente de Refeições (4 modos)**:
   - **Foto do Prato por IA** (`gemini-4-hydrogen` via `@google/genai` Interactions API + validação **Zod**);
   - **Entrada por Texto Natural** (*"almocei 150g de frango, 4 colheres de arroz e 1 concha de feijão"*) usando Gemini AI ou parser brasileiro TACO offline;
   - **Busca na Tabela TACO Brasileira** + **Leitor de Código de Barras** pela câmera integrado ao **Open Food Facts**;
   - **Pratos Favoritos ("Comer Novamente" em 1 clique)**.
2. **Vertente 2 — Dieta Calculada**: TMB (Mifflin-St Jeor), GET, ciclagem entre **Dia de Treino** e **Dia de Descanso**, macros (`g/kg`), fibras, hidratação e cardápio estruturado.
3. **Vertente 3 — Estilo de Treino + Progressão de Carga (kg)**: divisão semanal automática por objetivo e frequência + checklist interativo por série para anotar carga (kg), repetições, volume e recordes pessoais (PRs).
4. **Evolução, Histórico & Backup JSON**: navegação por datas no calendário, gráficos de **Calorias vs. Meta (7/30 dias)**, **Evolução do Peso Corporal** (recalculando a dieta automaticamente), validação completa com **Zod** e **Exportar/Importar Backup JSON**.

## Como rodar localmente

```bash
npm install
npm run dev
```
