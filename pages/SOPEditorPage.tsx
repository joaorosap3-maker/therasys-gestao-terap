
import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { generateSOPDraft } from '../services/geminiService';
import FormSection from '../components/FormSection';
import { useCompany } from '../contexts/CompanyContext';
import { PlanType } from '../types';

interface POPSections {
  objetivo: string;
  responsabilidades: string;
  procedimento: string;
  discrepancias: string;
  referencias: string;
}

const SECTOR_PREFIX_MAP: Record<string, string> = {
  'Administrativo': 'ADM',
  'Enfermagem': 'ENF',
  'Operações Clínicas': 'OPE',
  'Financeiro': 'FIN',
  'Qualidade': 'QUAL'
};

const SOPEditorPage: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const { selectedCompany } = useCompany();
  const [prompt, setPrompt] = useState('');
  const [title, setTitle] = useState('');
  const [sector, setSector] = useState('Administrativo');
  const [code, setCode] = useState('');
  const [sections, setSections] = useState<POPSections>({
    objetivo: '',
    responsabilidades: '',
    procedimento: '',
    discrepancias: '',
    referencias: ''
  });
  const [isLoading, setIsLoading] = useState(false);
  const [isAiMode, setIsAiMode] = useState(id === 'new');
  const [loadingMsg, setLoadingMsg] = useState('Analisando contexto...');

  const loadingMessages = [
    'Analisando diretrizes...',
    'Estruturando objetivos técnicos...',
    'Definindo responsabilidades...',
    'Redigindo passo a passo...',
    'Finalizando rascunho editorial...'
  ];

  // Generate POP code when sector changes
  useEffect(() => {
    if (sector) {
      generatePOPCode(sector);
    }
  }, [sector]);

  const generatePOPCode = (selectedSector: string) => {
    const prefix = SECTOR_PREFIX_MAP[selectedSector];
    // Mock: get last number for sector (will come from backend)
    const lastNumber = 12; // TODO: fetch from API
    const nextNumber = (lastNumber + 1).toString().padStart(3, '0');
    setCode(`POP-${prefix}-${nextNumber}`);
  };

  useEffect(() => {
    let interval: number;
    if (isLoading) {
      let i = 0;
      interval = window.setInterval(() => {
        setLoadingMsg(loadingMessages[i % loadingMessages.length]);
        i++;
      }, 2000);
    }
    return () => clearInterval(interval);
  }, [isLoading]);

  const handleGenerate = async () => {
    if (!prompt) return;
    setIsLoading(true);
    try {
      const enhancedPrompt = `
Crie um POP (Procedimento Operacional Padrão) completo para: ${prompt}

IMPORTANTE: Estruture a resposta EXATAMENTE nestas 5 seções separadas por "---SECTION---":

TÍTULO: [título conciso e profissional]
---SECTION---
OBJETIVO: [descreva o propósito e aplicabilidade deste procedimento]
---SECTION---
RESPONSABILIDADES: [liste quem executa cada etapa e suas responsabilidades]
---SECTION---
PROCEDIMENTO: [descreva o passo a passo detalhado do procedimento]
---SECTION---
DISCREPÂNCIAS: [como identificar e tratar não conformidades]
---SECTION---
REFERÊNCIAS: [normas, legislações e documentos relacionados]
      `;

      const result = await generateSOPDraft(enhancedPrompt, selectedCompany);

      // Parse AI response into sections
      const content = result.content;
      const sectionParts = content.split('---SECTION---');

      if (sectionParts.length >= 5) {
        setTitle(result.title);
        setSections({
          objetivo: sectionParts[0]?.trim() || '',
          responsabilidades: sectionParts[1]?.trim() || '',
          procedimento: sectionParts[2]?.trim() || '',
          discrepancias: sectionParts[3]?.trim() || '',
          referencias: sectionParts[4]?.trim() || ''
        });
      } else {
        // Fallback: put all content in procedure section
        setSections({
          objetivo: '',
          responsabilidades: '',
          procedimento: content,
          discrepancias: '',
          referencias: ''
        });
      }

      setIsAiMode(false);
    } catch (err) {
      console.error(err);
      alert("Houve um erro ao conectar com o Assistente TheraAI. Verifique sua conexão e tente novamente.");
    } finally {
      setIsLoading(false);
    }
  };

  const updateSection = (key: keyof POPSections, value: string) => {
    setSections(prev => ({ ...prev, [key]: value }));
  };

  if (isAiMode) {
    return (
      <div className="max-w-4xl mx-auto p-12 flex flex-col items-center justify-center min-h-[calc(100vh-64px)] text-center">
        <div className="mb-8 p-4 bg-primary/5 rounded-full">
          <span className="material-symbols-outlined text-primary text-4xl animate-pulse">auto_awesome</span>
        </div>
        <h1 className="text-4xl font-display font-bold mb-4 tracking-tight">Criação Assistida por IA</h1>
        <p className="text-slate-500 mb-12 text-lg max-w-xl">
          Nossa inteligência editorial ajuda a estruturar procedimentos complexos em segundos, garantindo conformidade e clareza.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full">
          <button
            onClick={() => setIsAiMode(false)}
            className="group flex flex-col p-8 bg-white dark:bg-zinc-900 border border-primary/10 rounded-2xl hover:border-primary transition-all text-left shadow-sm"
          >
            <div className="size-12 bg-slate-100 dark:bg-zinc-800 rounded-xl flex items-center justify-center mb-6 group-hover:bg-primary/10 group-hover:text-primary transition-colors">
              <span className="material-symbols-outlined">edit_note</span>
            </div>
            <h3 className="text-xl font-bold mb-2">Editor Manual</h3>
            <p className="text-sm text-slate-400 mb-6">Comece um documento em branco com controle total sobre cada palavra.</p>
            <div className="mt-auto w-full py-3 border border-primary/20 rounded-lg font-bold text-center text-sm text-primary group-hover:bg-primary group-hover:text-white transition-all">
              Criar sem Assistência
            </div>
          </button>

          <div className="group flex flex-col p-8 bg-white dark:bg-zinc-900 border border-primary/10 rounded-2xl hover:border-primary transition-all text-left relative overflow-hidden shadow-sm">
            <span className="absolute top-4 right-4 text-[10px] font-bold bg-primary text-white px-2 py-0.5 rounded uppercase tracking-tighter">TheraAI™</span>
            <div className="size-12 bg-primary/10 text-primary rounded-xl flex items-center justify-center mb-6">
              <span className="material-symbols-outlined">bolt</span>
            </div>
            <h3 className="text-xl font-bold mb-2">Assistente IA</h3>
            <p className="text-sm text-slate-400 mb-6">Descreva brevemente o procedimento e nós estruturamos o rascunho.</p>

            {selectedCompany?.plan === 'MANUAL' ? (
              <div className="flex-1 flex flex-col items-center justify-center p-6 bg-slate-50 dark:bg-zinc-800/30 rounded-xl border border-dashed border-slate-200 dark:border-zinc-700">
                <span className="material-symbols-outlined text-slate-300 text-4xl mb-3">lock</span>
                <p className="text-sm font-bold text-slate-500 mb-1">IA Não Disponível</p>
                <p className="text-[10px] text-slate-400 text-center">Sua empresa está no Plano Manual. Faça o upgrade para liberar o TheraAI™.</p>
              </div>
            ) : (
              <>
                <textarea
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  className="w-full rounded-xl border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-800/50 text-sm p-4 mb-4 focus:ring-primary focus:border-primary transition-all"
                  placeholder="Ex: Protocolo de higienização de mãos para equipe de enfermagem..."
                  rows={3}
                  disabled={isLoading}
                />

                <button
                  onClick={handleGenerate}
                  disabled={isLoading || !prompt}
                  className="w-full bg-primary text-white py-3 rounded-lg font-bold text-sm shadow-lg shadow-primary/20 flex items-center justify-center gap-3 disabled:opacity-50 transition-all active:scale-[0.98]"
                >
                  {isLoading ? (
                    <>
                      <span className="animate-spin material-symbols-outlined text-lg">sync</span>
                      <span>{loadingMsg}</span>
                    </>
                  ) : (
                    <>
                      <span className="material-symbols-outlined text-lg">magic_button</span>
                      <span>Gerar Estrutura Profissional</span>
                    </>
                  )}
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
      <header className="px-6 py-4 border-b border-primary/10 flex items-center justify-between bg-white dark:bg-zinc-900 sticky top-0 z-10">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate(-1)} className="text-slate-400 hover:text-primary transition-colors">
            <span className="material-symbols-outlined">arrow_back</span>
          </button>
          <div className="flex flex-col">
            <input
              className="text-2xl font-display font-bold border-none p-0 focus:ring-0 placeholder:text-slate-300 bg-transparent"
              placeholder="Título do Procedimento..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <div className="flex items-center gap-2 text-[10px] font-mono font-bold text-primary tracking-widest uppercase">
              {code} • RASCUNHO EDITORIAL
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button className="px-4 py-2 border border-primary/20 text-slate-500 hover:bg-slate-50 rounded-lg font-bold text-sm transition-all">Salvar rascunho</button>
          <button className="px-5 py-2 bg-primary text-white rounded-lg font-bold text-sm shadow-lg shadow-primary/20 flex items-center gap-2 hover:bg-primary-dark transition-all">
            <span>Enviar para Revisão</span>
            <span className="material-symbols-outlined text-lg">verified_user</span>
          </button>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        <main className="flex-1 overflow-y-auto p-8 bg-slate-50 dark:bg-zinc-950">
          <div className="max-w-4xl mx-auto space-y-6">
            <FormSection
              number="1"
              title="Objetivo"
              description="Defina o propósito e a aplicabilidade deste procedimento operacional."
              value={sections.objetivo}
              onChange={(value) => updateSection('objetivo', value)}
              placeholder="Ex: Este POP tem como objetivo estabelecer diretrizes para..."
            />

            <FormSection
              number="2"
              title="Responsabilidades"
              description="Liste quem executa cada etapa e suas responsabilidades específicas."
              value={sections.responsabilidades}
              onChange={(value) => updateSection('responsabilidades', value)}
              placeholder="Ex: Equipe de Enfermagem: Executar o procedimento conforme descrito..."
            />

            <FormSection
              number="3"
              title="Procedimento Operacional"
              description="Descreva o passo a passo detalhado do procedimento."
              value={sections.procedimento}
              onChange={(value) => updateSection('procedimento', value)}
              placeholder="Ex: 1. Realizar higienização das mãos\n2. Preparar o material necessário..."
            />

            <FormSection
              number="4"
              title="Tratamento de Discrepâncias"
              description="Como identificar, registrar e tratar não conformidades."
              value={sections.discrepancias}
              onChange={(value) => updateSection('discrepancias', value)}
              placeholder="Ex: Caso seja identificada qualquer não conformidade, o responsável deve..."
            />

            <FormSection
              number="5"
              title="Referências e Anexos"
              description="Normas, legislações e documentos técnicos relacionados."
              value={sections.referencias}
              onChange={(value) => updateSection('referencias', value)}
              placeholder="Ex: - RDC ANVISA nº 63/2011\n- Manual de Boas Práticas..."
            />
          </div>
        </main>

        <aside className="w-80 border-l border-primary/10 p-6 bg-white dark:bg-zinc-900 space-y-8 overflow-y-auto hidden xl:block">
          <div>
            <h3 className="text-xs font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-widest mb-4 flex items-center gap-2">
              <span className="material-symbols-outlined text-sm">tune</span>
              Propriedades
            </h3>
            <div className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase">Setor Responsável</label>
                <select
                  value={sector}
                  onChange={(e) => setSector(e.target.value)}
                  className="w-full rounded-lg border-slate-200 dark:border-zinc-800 dark:bg-zinc-800 text-sm focus:ring-primary focus:border-primary"
                >
                  <option>Administrativo</option>
                  <option>Enfermagem</option>
                  <option>Operações Clínicas</option>
                  <option>Financeiro</option>
                  <option>Qualidade</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase">Código do POP</label>
                <input
                  type="text"
                  value={code}
                  disabled
                  className="w-full rounded-lg border-slate-200 dark:border-zinc-800 dark:bg-zinc-800 text-sm font-mono font-bold text-primary cursor-not-allowed opacity-75"
                />
                <p className="text-[9px] text-slate-400 mt-1">Gerado automaticamente</p>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase">Revisão Sugerida</label>
                <input type="date" className="w-full rounded-lg border-slate-200 dark:border-zinc-800 dark:bg-zinc-800 text-sm focus:ring-primary focus:border-primary" defaultValue="2024-12-10" />
              </div>
            </div>
          </div>

          <div className="p-4 bg-primary/5 rounded-xl border border-primary/10">
            <div className="flex items-center gap-2 mb-2 text-primary">
              <span className="material-symbols-outlined text-sm">info</span>
              <span className="text-xs font-bold uppercase tracking-tighter">Dica do TheraAI</span>
            </div>
            <p className="text-[11px] leading-relaxed text-slate-600 dark:text-zinc-400">
              Documentos gerados por IA devem ser revisados por um responsável técnico antes da homologação final conforme a RDC vigente.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-widest mb-4 flex items-center gap-2">
              <span className="material-symbols-outlined text-sm">history</span>
              Linha do Tempo
            </h3>
            <div className="space-y-6 pl-4 border-l border-slate-200 dark:border-zinc-800">
              <div className="relative">
                <div className="absolute -left-[21px] top-1.5 w-2.5 h-2.5 rounded-full bg-primary"></div>
                <p className="text-xs font-bold">Rascunho atual</p>
                <p className="text-[10px] text-slate-500">Agora • Editando</p>
              </div>
              <div className="relative">
                <div className="absolute -left-[21px] top-1.5 w-2.5 h-2.5 rounded-full bg-slate-300 dark:bg-zinc-700"></div>
                <p className="text-xs font-bold">Geração TheraAI</p>
                <p className="text-[10px] text-slate-500">Há poucos segundos</p>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};

export default SOPEditorPage;
