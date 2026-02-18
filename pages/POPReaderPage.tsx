
import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { POPS, APP_IMAGES } from '../constants';
import { POPStatus } from '../types';

const POPReaderPage: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const pop = POPS.find(p => p.id === id);

  if (!pop) return <div className="p-10">POP não encontrado.</div>;

  return (
    <div className="max-w-7xl mx-auto p-8">
      {/* Header Banner */}
      <div className="mb-8 p-4 bg-emerald-50 border border-emerald-100 rounded flex items-center justify-center gap-2 text-emerald-800 text-sm font-semibold">
        <span className="material-symbols-outlined">check_circle</span>
        <span>VIGENTE — Este documento é a versão oficial aprovada e deve ser seguido rigorosamente.</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-8">
        <article className="bg-white dark:bg-background-dark/30 border border-primary/10 rounded-sm shadow-sm p-16 font-serif">
          <header className="mb-12 pb-8 border-b border-slate-100">
            <div className="flex items-center justify-between mb-6">
              <span className="font-mono text-xs font-bold text-primary bg-primary/5 px-2 py-1 rounded tracking-widest">{pop.code}</span>
              <span className="text-[10px] text-slate-400 font-sans uppercase font-bold tracking-widest">Atualizado em {pop.lastUpdate}</span>
            </div>
            <h1 className="text-4xl font-display font-bold text-slate-900 leading-tight mb-4">{pop.title}</h1>
            <div className="flex items-center gap-4 font-sans">
              <span className="text-xs font-bold bg-primary/10 text-primary px-3 py-1 rounded-full uppercase">Financeiro</span>
              <span className="text-xs font-bold text-slate-400">Versão {pop.version}</span>
            </div>
          </header>

          <div className="prose prose-slate prose-lg max-w-none prose-headings:font-display prose-headings:font-bold">
            <h2>1. Objetivo</h2>
            <p>Este procedimento estabelece as diretrizes para o fechamento diário de caixa, garantindo a integridade financeira das operações, a correta conciliação de valores e a prevenção de perdas.</p>

            <h2>2. Responsabilidades</h2>
            <ul>
              <li><strong>Operador de Caixa:</strong> Responsável pela contagem física e emissão do relatório preliminar.</li>
              <li><strong>Supervisor de Turno:</strong> Responsável pela validação da contagem.</li>
              <li><strong>Gerente Financeiro:</strong> Responsável pela aprovação final.</li>
            </ul>

            <blockquote className="border-l-4 border-primary bg-primary/5 p-4 italic rounded-r">
              Jamais misture o fundo de troco (fixo) com o faturamento do dia.
            </blockquote>

            <h2>3. Procedimento</h2>
            <p>Antes de iniciar o fechamento no sistema, o operador deve organizar todos os comprovantes. A contagem deve ser realizada em local seguro, longe do fluxo de clientes.</p>
          </div>
        </article>

        <aside className="space-y-6 sticky top-24 h-fit">
          <div className="bg-white p-6 rounded-xl border border-primary/10 shadow-sm space-y-4">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4 flex items-center gap-2">
              <span className="material-symbols-outlined text-sm">manage_accounts</span>
              Ações de Gestão
            </h3>
            <button className="w-full bg-primary hover:bg-primary-dark text-white py-3 rounded-lg font-bold text-sm shadow-lg shadow-primary/20 flex items-center justify-center gap-2 transition-all">
              <span className="material-symbols-outlined">check_circle</span>
              <span>Aprovar Versão</span>
            </button>
            <Link
              to={`/pop/${id}/attachments`}
              className="flex items-center justify-center gap-2 w-full px-3 py-3 bg-primary/10 text-primary text-sm font-bold rounded-lg hover:bg-primary/20 transition-all"
              title="Gerenciar Anexos"
            >
              <span className="material-symbols-outlined text-lg">attach_file</span>
              Anexos
            </Link>
            <button className="w-full border border-red-200 text-red-600 hover:bg-red-50 py-3 rounded-lg font-bold text-sm flex items-center justify-center gap-2 transition-all">
              <span className="material-symbols-outlined">cancel</span>
              <span>Rejeitar</span>
            </button>
          </div>

          <div className="bg-white p-6 rounded-xl border border-primary/10 shadow-sm space-y-4">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">Neste Documento</h3>
            <nav className="space-y-1">
              {['1. Objetivo', '2. Responsabilidades', '3. Procedimento', '4. Anexos'].map((item, idx) => (
                <a key={idx} href="#" className="block py-1.5 px-3 -mx-3 rounded text-sm font-medium hover:bg-primary/5 hover:text-primary transition-all">
                  {item}
                </a>
              ))}
            </nav>
          </div>

          <div className="flex gap-4">
            <button className="flex-1 flex flex-col items-center gap-1 p-3 bg-white border border-primary/10 rounded-lg hover:border-primary transition-all group">
              <span className="material-symbols-outlined text-slate-400 group-hover:text-primary">picture_as_pdf</span>
              <span className="text-[10px] font-bold text-slate-400 uppercase">Exportar</span>
            </button>
            <button className="flex-1 flex flex-col items-center gap-1 p-3 bg-white border border-primary/10 rounded-lg hover:border-primary transition-all group">
              <span className="material-symbols-outlined text-slate-400 group-hover:text-primary">print</span>
              <span className="text-[10px] font-bold text-slate-400 uppercase">Imprimir</span>
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
};

export default POPReaderPage;
