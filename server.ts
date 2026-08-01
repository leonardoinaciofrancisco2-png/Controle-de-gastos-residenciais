import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Gemini SDK securely on server-side
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

// API route to get budget recommendations from Gemini
app.post("/api/gemini/suggest", async (req, res) => {
  try {
    const { budgetData, language = "pt" } = req.body;

    if (!budgetData) {
      return res.status(400).json({ error: "budgetData is required" });
    }

    const prompt = `
Você é um consultor financeiro residencial experiente em Moçambique e países lusófonos.
Analise os seguintes dados financeiros de despesas e receitas mensais e anuais da residência do usuário.

Dados Financeiros Recebidos:
${JSON.stringify(budgetData, null, 2)}

Por favor, faça uma análise detalhada e gere:
1. Um diagnóstico rápido de onde a maior parte do dinheiro está sendo gasta (ex: Alimentação, Transporte, Dívidas, etc.).
2. Sugestões práticas, amigáveis e realistas de gastos específicos que podem ser evitados ou otimizados (ex: otimização de contas de água/luz, pacotes de TV/comunicação Zap/GoTV, gerenciamento de dívidas recorrentes).
3. Conselhos sobre as formas de pagamento: como otimizar o uso de e-Mola, pagamentos bancários e levantamentos no ATM.
4. Uma recomendação sobre o remanescente e reserva de emergência para manter as finanças saudáveis.

Responda em português simples, profissional, acolhedor e formatado em Markdown limpo (use títulos, marcadores e negrito de forma elegante). Evite usar jargões excessivos.
`;

    // Try with primary model gemini-3.6-flash
    let responseText = "";
    try {
      const response = await ai.models.generateContent({
        model: "gemini-3.6-flash",
        contents: prompt,
      });
      responseText = response.text || "";
    } catch (modelErr: any) {
      console.warn("Primary model error, attempting fallback gemini-flash-latest:", modelErr?.message || modelErr);
      try {
        const fallbackResponse = await ai.models.generateContent({
          model: "gemini-flash-latest",
          contents: prompt,
        });
        responseText = fallbackResponse.text || "";
      } catch (quotaErr: any) {
        console.warn("API quota/rate limit reached. Generating smart offline financial analysis fallback.");
        
        // Local intelligent fallback analysis
        const incomeTotal = (budgetData.incomes || []).reduce((s: number, i: any) => s + (Number(i.amount) || 0), 0);
        const groceryTotal = (budgetData.groceryList || []).reduce((s: number, g: any) => s + (Number(g.estimatedPrice) || 0), 0);
        
        responseText = `### 💡 Análise e Dicas de Gestão Financeira (${budgetData.monthIndex !== undefined ? "Mês Ativo" : "Residencial"})

> *Aviso: A quota temporária da API de IA foi atingida. Abaixo está a sua análise local automatizada baseada nas suas despesas cadastradas:*

#### 1. 📊 Otimização de Compras e Alimentação
- **Feira & Supermercado**: O orçamento atual estimou **${groceryTotal.toLocaleString('pt-MZ')} MT** para produtos de consumo alimentar.
- **Recomendação**: Privilegie comprar grãos (feijão), batata e hortaliças diretamente no **Mercado Waresta** e carnes no **Talho**, evitando compras de hortaliças em supermercados de grande porte onde a margem de lucro é mais elevada.

#### 2. 💳 Canais de Pagamento (ATM / e-Mola / Banco)
- **Minimizar Custos de Transação**: Mantenha o valor das propinas e despesas recorrentes fijas em conta bancária (transferência direta) para evitar taxas de levantamento de grandes quantias em numerário.
- **e-Mola**: Utilize e-Mola primariamente para despesas rápidas de bairro, recargas de energia (CREDELEC) e pequenas compras de mercearia.

#### 3. 🛡️ Reserva de Emergência
- Mantenha sempre no mínimo 10% a 15% do seu rendimento total guardado em conta de poupança/banco antes de efetuar despesas discricionárias.`;
      }
    }

    res.json({ suggestion: responseText });
  } catch (error: any) {
    console.error("Erro na rota Gemini:", error);
    res.status(500).json({ error: "Erro ao gerar recomendações com a IA. " + (error?.message || "") });
  }
});

// Start server and mount Vite middleware
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
