
import React, { useState } from 'react';
import { Link } from 'react-router-dom';

interface Attachment {
  id: string;
  name: string;
  type: 'PDF' | 'IMG' | 'XLS' | 'MP4';
  popCode: string;
  requester: string;
  date: string;
  size: string;
  thumbnail?: string;
}

const AttachmentApprovalPage: React.FC = () => {
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved'>('pending');

  const pendingAttachments: Attachment[] = [
    { 
      id: '1', 
      name: 'Planta_Logística_Setor_A.pdf', 
      type: 'PDF', 
      popCode: 'OPS-LOG-05', 
      requester: 'Ricardo Silva', 
      date: 'Hoje, 10:30', 
      size: '4.2 MB' 
    },
    { 
      id: '2', 
      name: 'Fluxograma_Higiene_Maos.png', 
      type: 'IMG', 
      popCode: 'ADM-001', 
      requester: 'Ana Clara', 
      date: 'Ontem', 
      size: '1.5 MB',
      thumbnail: 'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&q=80&w=200'
    },
    { 
      id: '3', 
      name: 'Cronograma_Treinamento_2024.xlsx', 
      type: 'XLS', 
      popCode: 'RH-102', 
      requester: 'Arthur Mendes', 
      date: '12 Out', 
      size: '850 KB' 
    },
    { 
      id: '4', 
      name: 'Video_Demonstrativo_EPI.mp4', 
      type: 'MP4', 
      popCode: 'OPS-022', 
      requester: 'Dra. Helena', 
      date: '10 Out', 
      size: '45 MB' 
    },
  ];

  return (
    <div className="max-w-7xl mx-auto p-8 space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl font-display font-bold tracking-tight dark:text-white">Aprovação de Anexos</h1>
          <nav className="flex text-sm text-primary font-medium gap-2 items-center opacity-70">
            <span>Central de Revisões</span>
            <span className="material-symbols-outlined text-xs">chevron_right</span>
            <span>Fluxo de Mídia e Documentos</span>
          </nav>
        </div>

        <div className="flex items-center gap-2 bg-slate-100 dark:bg-zinc-900 p-1 rounded-xl border border-primary/5 h-fit">
          <button 
            onClick={() => setFilter('all')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${filter === 'all' ? 'bg-white dark:bg-zinc-800 shadow-sm text-primary' : 'text-slate-500 hover:text-primary'}`}
          >
            Todos
          </button>
          <button 
            onClick={() => setFilter('pending')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${filter === 'pending' ? 'bg-white dark:bg-zinc-800 shadow-sm text-primary' : 'text-slate-500 hover:text-primary'}`}
          >
            Pendentes ({pendingAttachments.length})
          </button>
        </div>
      </div>

      {/* Stats Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-zinc-900 p-6 rounded-2xl border border-primary/10 flex items-center gap-4">
          <div className="size-12 bg-amber-50 text-amber-500 rounded-xl flex items-center justify-center">
            <span className="material-symbols-outlined text-2xl">history_toggle_off</span>
          </div>
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Aguardando Revisão</p>
            <p className="text-2xl font-display font-bold text-slate-900 dark:text-white">14 Arquivos</p>
          </div>
        </div>
        <div className="bg-white dark:bg-zinc-900 p-6 rounded-2xl border border-primary/10 flex items-center gap-4">
          <div className="size-12 bg-emerald-50 text-emerald-500 rounded-xl flex items-center justify-center">
            <span className="material-symbols-outlined text-2xl">verified</span>
          </div>
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Aprovados Hoje</p>
            <p className="text-2xl font-display font-bold text-slate-900 dark:text-white">08 Arquivos</p>
          </div>
        </div>
        <div className="bg-primary text-white p-6 rounded-2xl shadow-xl shadow-primary/20 flex items-center gap-4">
          <div className="size-12 bg-white/20 rounded-xl flex items-center justify-center">
            <span className="material-symbols-outlined text-2xl">storage</span>
          </div>
          <div>
            <p className="text-[10px] font-bold opacity-70 uppercase tracking-widest">Armazenamento Usado</p>
            <p className="text-2xl font-display font-bold">1.2 GB / 5 GB</p>
          </div>
        </div>
      </div>

      {/* Attachments Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {pendingAttachments.map((att) => (
          <div key={att.id} className="bg-white dark:bg-zinc-900 rounded-2xl border border-primary/10 overflow-hidden shadow-sm hover:border-primary/30 transition-all group">
            {/* Preview Section */}
            <div className="aspect-video bg-slate-50 dark:bg-zinc-800 relative flex items-center justify-center overflow-hidden border-b border-primary/5">
              {att.thumbnail ? (
                <img src={att.thumbnail} alt={att.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
              ) : (
                <span className="material-symbols-outlined text-4xl text-slate-300">
                  {att.type === 'PDF' ? 'picture_as_pdf' : att.type === 'XLS' ? 'table_view' : 'video_library'}
                </span>
              )}
              <div className="absolute top-2 right-2">
                <span className={`text-[9px] font-bold px-2 py-0.5 rounded uppercase ${
                  att.type === 'PDF' ? 'bg-red-500 text-white' : 
                  att.type === 'XLS' ? 'bg-emerald-600 text-white' : 
                  'bg-primary text-white'
                }`}>
                  {att.type}
                </span>
              </div>
              <button className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white transition-opacity">
                <span className="material-symbols-outlined text-3xl">zoom_in</span>
              </button>
            </div>

            {/* Content Section */}
            <div className="p-4 space-y-4">
              <div>
                <h3 className="font-bold text-sm text-slate-900 dark:text-white truncate" title={att.name}>
                  {att.name}
                </h3>
                <div className="flex items-center justify-between mt-1">
                  <span className="text-[10px] font-mono text-primary font-bold">{att.popCode}</span>
                  <span className="text-[10px] text-slate-400 font-medium">{att.size}</span>
                </div>
              </div>

              <div className="flex items-center gap-3 py-2 border-y border-slate-50 dark:border-zinc-800">
                <div className="size-6 bg-slate-100 rounded-full flex items-center justify-center text-slate-400">
                  <span className="material-symbols-outlined text-xs">person</span>
                </div>
                <div className="flex-1">
                  <p className="text-[10px] font-bold text-slate-700 dark:text-zinc-300">{att.requester}</p>
                  <p className="text-[9px] text-slate-400">{att.date}</p>
                </div>
              </div>

              <div className="flex gap-2">
                <button className="flex-1 py-2 bg-emerald-500 hover:bg-emerald-600 text-white text-[10px] font-bold rounded-lg transition-all shadow-lg shadow-emerald-500/20">
                  Aprovar
                </button>
                <button className="px-3 py-2 bg-slate-50 dark:bg-zinc-800 text-slate-400 hover:text-red-500 rounded-lg transition-all">
                  <span className="material-symbols-outlined text-lg">close</span>
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Quick Tips */}
      <div className="bg-primary/5 border border-primary/10 rounded-2xl p-6 flex items-start gap-4">
        <div className="size-10 bg-primary/10 text-primary rounded-xl flex items-center justify-center shrink-0">
          <span className="material-symbols-outlined">lightbulb</span>
        </div>
        <div>
          <h4 className="text-sm font-bold text-primary uppercase tracking-tighter">Guia de Homologação de Mídia</h4>
          <p className="text-xs text-slate-600 dark:text-zinc-400 mt-1 leading-relaxed">
            Certifique-se de que todas as fotos de procedimentos clínicos preservem o anonimato do paciente (desfoque facial) e que os documentos PDF possuam a marca d'água de "Cópia Controlada" antes de serem aprovados para o ambiente de produção.
          </p>
        </div>
      </div>
    </div>
  );
};

export default AttachmentApprovalPage;
