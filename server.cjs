var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// server.ts
var import_express = __toESM(require("express"), 1);
var import_path = __toESM(require("path"), 1);
var import_vite = require("vite");
var import_genai = require("@google/genai");
var import_dotenv = __toESM(require("dotenv"), 1);
import_dotenv.default.config();
var app = (0, import_express.default)();
var PORT = 3e3;
app.use(import_express.default.json());
var ai = new import_genai.GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build"
    }
  }
});
app.post("/api/gemini/suggest", async (req, res) => {
  try {
    const { budgetData, language = "pt" } = req.body;
    if (!budgetData) {
      return res.status(400).json({ error: "budgetData is required" });
    }
    const prompt = `
Voc\xEA \xE9 um consultor financeiro residencial experiente em Mo\xE7ambique e pa\xEDses lus\xF3fonos.
Analise os seguintes dados financeiros de despesas e receitas mensais e anuais da resid\xEAncia do usu\xE1rio.

Dados Financeiros Recebidos:
${JSON.stringify(budgetData, null, 2)}

Por favor, fa\xE7a uma an\xE1lise detalhada e gere:
1. Um diagn\xF3stico r\xE1pido de onde a maior parte do dinheiro est\xE1 sendo gasta (ex: Alimenta\xE7\xE3o, Transporte, D\xEDvidas, etc.).
2. Sugest\xF5es pr\xE1ticas, amig\xE1veis e realistas de gastos espec\xEDficos que podem ser evitados ou otimizados (ex: otimiza\xE7\xE3o de contas de \xE1gua/luz, pacotes de TV/comunica\xE7\xE3o Zap/GoTV, gerenciamento de d\xEDvidas recorrentes).
3. Conselhos sobre as formas de pagamento: como otimizar o uso de e-Mola, pagamentos banc\xE1rios e levantamentos no ATM.
4. Uma recomenda\xE7\xE3o sobre o remanescente e reserva de emerg\xEAncia para manter as finan\xE7as saud\xE1veis.

Responda em portugu\xEAs simples, profissional, acolhedor e formatado em Markdown limpo (use t\xEDtulos, marcadores e negrito de forma elegante). Evite usar jarg\xF5es excessivos.
`;
    let responseText = "";
    try {
      const response = await ai.models.generateContent({
        model: "gemini-3.6-flash",
        contents: prompt
      });
      responseText = response.text || "";
    } catch (modelErr) {
      console.warn("Primary model error, attempting fallback gemini-flash-latest:", modelErr?.message || modelErr);
      try {
        const fallbackResponse = await ai.models.generateContent({
          model: "gemini-flash-latest",
          contents: prompt
        });
        responseText = fallbackResponse.text || "";
      } catch (quotaErr) {
        console.warn("API quota/rate limit reached. Generating smart offline financial analysis fallback.");
        const incomeTotal = (budgetData.incomes || []).reduce((s, i) => s + (Number(i.amount) || 0), 0);
        const groceryTotal = (budgetData.groceryList || []).reduce((s, g) => s + (Number(g.estimatedPrice) || 0), 0);
        responseText = `### \u{1F4A1} An\xE1lise e Dicas de Gest\xE3o Financeira (${budgetData.monthIndex !== void 0 ? "M\xEAs Ativo" : "Residencial"})

> *Aviso: A quota tempor\xE1ria da API de IA foi atingida. Abaixo est\xE1 a sua an\xE1lise local automatizada baseada nas suas despesas cadastradas:*

#### 1. \u{1F4CA} Otimiza\xE7\xE3o de Compras e Alimenta\xE7\xE3o
- **Feira & Supermercado**: O or\xE7amento atual estimou **${groceryTotal.toLocaleString("pt-MZ")} MT** para produtos de consumo alimentar.
- **Recomenda\xE7\xE3o**: Privilegie comprar gr\xE3os (feij\xE3o), batata e hortali\xE7as diretamente no **Mercado Waresta** e carnes no **Talho**, evitando compras de hortali\xE7as em supermercados de grande porte onde a margem de lucro \xE9 mais elevada.

#### 2. \u{1F4B3} Canais de Pagamento (ATM / e-Mola / Banco)
- **Minimizar Custos de Transa\xE7\xE3o**: Mantenha o valor das propinas e despesas recorrentes fijas em conta banc\xE1ria (transfer\xEAncia direta) para evitar taxas de levantamento de grandes quantias em numer\xE1rio.
- **e-Mola**: Utilize e-Mola primariamente para despesas r\xE1pidas de bairro, recargas de energia (CREDELEC) e pequenas compras de mercearia.

#### 3. \u{1F6E1}\uFE0F Reserva de Emerg\xEAncia
- Mantenha sempre no m\xEDnimo 10% a 15% do seu rendimento total guardado em conta de poupan\xE7a/banco antes de efetuar despesas discricion\xE1rias.`;
      }
    }
    res.json({ suggestion: responseText });
  } catch (error) {
    console.error("Erro na rota Gemini:", error);
    res.status(500).json({ error: "Erro ao gerar recomenda\xE7\xF5es com a IA. " + (error?.message || "") });
  }
});
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await (0, import_vite.createServer)({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distPath = import_path.default.join(process.cwd(), "dist");
    app.use(import_express.default.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(import_path.default.join(distPath, "index.html"));
    });
  }
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}
startServer();
//# sourceMappingURL=server.cjs.map
