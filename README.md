# Dieta Calculada — Foto do Prato, Dieta & Treino Integrados

Aplicativo web completo que une **3 vertentes conectadas** para alcançar diferentes objetivos físicos (Emagrecimento, Recomposição Corporal, Hipertrofia, Manutenção e Resistência):

1. **Vertente 1 — Foto do Prato → Calorias & Macros**: envie ou fotografe seu prato para identificar alimentos, porções, calorias e macros usando **Gemini Vision AI** (`gemini-4-hydrogen` via `@google/genai` Interactions API), com ajuste fino de gramagem e registro direto no diário do dia. Inclui 3 pratos reais de demonstração para teste imediato em 1 clique.
2. **Vertente 2 — Dieta Calculada**: calcula TMB (Mifflin-St Jeor), Gasto Energético Total (GET), meta calórica, ciclagem entre **Dia de Treino** e **Dia de Descanso**, distribuição de proteínas/carboidratos/gorduras, fibras, hidratação e sugestão estruturada de refeições.
3. **Vertente 3 — Estilo de Treino por Objetivo**: gera automaticamente a metodologia, divisão semanal (Full Body, Upper/Lower, PPL), repetições, descanso, protocolo de cardio, exercícios adaptáveis (Academia, Casa ou Híbrido) e dicas de sinergia nutricional para cada dia.

## Como rodar localmente

```bash
npm install
npm run dev
```

## Ativar reconhecimento real de fotos com Gemini AI

Você pode configurar sua chave gratuita do Google AI Studio de duas formas:
- Clicando no botão **Configurar Gemini AI** dentro do aplicativo (salva apenas no seu navegador); ou
- Criando um arquivo `.env` na raiz com:
  ```env
  VITE_GEMINI_API_KEY=sua_chave_aqui
  ```

Sem chave configurada, o aplicativo funciona normalmente em **Modo Demonstração** com os pratos de exemplo e edição manual completa.
