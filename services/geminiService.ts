
import { GoogleGenAI, Type } from "@google/genai";
import { Company } from "../types";

export async function generateSOPDraft(prompt: string, company?: Company | null) {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY;

  // FALLBACK MOCK for testing without API Key
  if (!apiKey) {
    console.warn("TheraAI: VITE_GEMINI_API_KEY não encontrada. Usando gerador mock estruturado.");
    await new Promise(resolve => setTimeout(resolve, 3000)); // Simula latência

    return {
      title: `POP: ${prompt.split(' ').slice(0, 3).join(' ')}...`,
      code: "POP-MOCK-001",
      content: `OBJETIVO: Padronizar o processo de ${prompt} garantindo segurança e conformidade técnica.
---SECTION---
RESPONSABILIDADES: Operador: Execução direta; Gestor: Supervisão e conferência documental.
---SECTION---
PROCEDIMENTO: 1. Higienizar mãos; 2. Preparar material; 3. Executar ${prompt} conforme rascunho.
---SECTION---
DISCREPÂNCIAS: Em caso de falha, interromper processo e notificar o RT imediatamente.
---SECTION---
REFERÊNCIAS: Manual de Boas Práticas TheraSys™; Gestão de Qualidade Interna.`
    };
  }

  const ai = new GoogleGenAI({ apiKey });

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      // ... rest of the code remains the same

      contents: `Você é um consultor especializado em Gestão de Qualidade em Saúde. 
      ${company ? `Contexto da Empresa:
      - Nome: ${company.name}
      - Indústria: ${company.industry} (Foque em leis e normas específicas deste setor no Brasil)
      - Missão/Valores: ${company.mission || 'Não especificado'}
      ` : ''}
      Gere um rascunho técnico de Procedimento Operacional Padrão (POP) em Português para o tema: ${prompt}.
      O documento deve ser rigoroso, profissional e seguir as melhores práticas do setor indicado.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: {
              type: Type.STRING,
              description: "Um título formal para o procedimento (ex: Protocolo de Higienização de Instrumentais)."
            },
            code: {
              type: Type.STRING,
              description: "Um código identificador sugerido seguindo o padrão SETOR-NUMERO (ex: ENF-042)."
            },
            content: {
              type: Type.STRING,
              description: "O conteúdo completo do POP em formato Markdown, incluindo Objetivo, Materiais Necessários, Responsabilidades e Descrição do Passo a Passo."
            }
          },
          required: ["title", "code", "content"],
        }
      },
    });

    const result = response.text;
    if (!result) throw new Error("Resposta vazia da IA");

    return JSON.parse(result.trim());
  } catch (error) {
    console.error("Gemini API Error:", error);
    throw error;
  }
}
