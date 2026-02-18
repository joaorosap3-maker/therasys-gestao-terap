
import React, { useState } from 'react';
import { Link } from 'react-router-dom';

const AIKnowledgeSettingsPage: React.FC = () => {
  const [isSearchEnabled, setIsSearchEnabled] = useState(true);
  const [editorialTone, setEditorialTone] = useState<'expert' | 'layman'>('expert');

  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  // State for external links
  const [links, setLinks] = useState([
    { id: 1, url: 'anvisa.gov.br/legis/resolucoes/2024' }
  ]);
  const [newLink, setNewLink] = useState('');

  const handleAddLink = () => {
    if (!newLink) return;
    // Simple validation
    if (!newLink.includes('.')) {
      alert('Por favor, insira uma URL válida.');
      return;
    }

    setLinks([...links, { id: Date.now(), url: newLink.replace(/^https?:\/\//, '') }]);
    setNewLink('');
  };

  const handleDeleteLink = (id: number) => {
    setLinks(links.filter(link => link.id !== id));
  };

  // Simulate file indexing
  const [knowledgeSources, setKnowledgeSources] = useState([
    { id: 1, name: 'Manual_Boas_Praticas_Clinicas.pdf', type: 'PDF', size: '2.4 MB', date: '12 Out 2023', status: 'Indexado' },
    { id: 2, name: 'RDC_Anvisa_50_2002.pdf', type: 'PDF', size: '1.1 MB', date: '05 Nov 2023', status: 'Indexado' },
    { id: 3, name: 'Diretrizes_Internas_V12.docx', type: 'DOCX', size: '450 KB', date: 'Hoje', status: 'Processando' },
  ]);

  // Simulate file indexing
  React.useEffect(() => {
    const processingFiles = knowledgeSources.filter(f => f.status === 'Processando');

    if (processingFiles.length > 0) {
      const timers = processingFiles.map(file => {
        return setTimeout(() => {
          setKnowledgeSources(prev => prev.map(p =>
            p.id === file.id ? { ...p, status: 'Indexado' } : p
          ));
          // Simulate a success toast or notification here if we had a toast system
          // console.log(`File ${file.name} indexed successfully`);
        }, 3000 + Math.random() * 2000); // Random delay between 3-5 seconds
      });

      return () => timers.forEach(timer => clearTimeout(timer));
    }
  }, [knowledgeSources]);

  const handleDeleteDocument = (id: number) => {
    if (window.confirm('Tem certeza que deseja remover este documento da base de conhecimento?')) {
      setKnowledgeSources(prev => prev.filter(doc => doc.id !== id));
    }
  };

  const handlePrintDocument = (docName: string) => {
    window.alert(`Enviando ${docName} para impressão...`);
  };

  const handleViewDocument = (docName: string) => {
    window.alert(`Abrindo visualização de ${docName}...`);
  };

  const handleFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;

    const newDocs = Array.from(files).map((file, index) => ({
      id: Date.now() + index,
      name: file.name,
      type: file.name.split('.').pop()?.toUpperCase() || 'FILE',
      size: `${(file.size / (1024 * 1024)).toFixed(1)} MB`,
      date: 'Hoje',
      status: 'Processando'
    }));

    setKnowledgeSources(prev => [...newDocs, ...prev]);
  };

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const onDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    handleFiles(e.dataTransfer.files);
  };

  return (
    <div className="max-w-6xl mx-auto p-8 space-y-8 animate-in fade-in duration-500">
      <div className="flex items-end justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl font-display font-bold tracking-tight dark:text-white">Base de Conhecimento IA</h1>
          <nav className="flex text-sm text-primary font-medium gap-2 items-center opacity-70 mb-2">
            <span>Configurações</span>
            <span className="material-symbols-outlined text-xs">chevron_right</span>
            <span>Inteligência Artificial</span>
          </nav>
          <p className="text-slate-500 dark:text-zinc-400 max-w-2xl text-sm leading-relaxed">
            Carregue os regulamentos internos, normas e documentos da sua empresa. Nossa IA utilizará esses dados para gerar POPs em total conformidade com suas regras e a legislação vigente.
          </p>
        </div>
        <div className="flex gap-3">
          <Link
            to="/settings/permissions"
            className="px-4 py-2 text-sm font-bold text-slate-500 hover:text-primary transition-colors flex items-center gap-2"
          >
            <span className="material-symbols-outlined text-lg">admin_panel_settings</span>
            Permissões
          </Link>
          <button
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-2 bg-primary hover:bg-primary-dark text-white px-5 py-2.5 rounded-lg shadow-lg shadow-primary/20 transition-all text-sm font-bold"
          >
            <span className="material-symbols-outlined">upload_file</span>
            <span>Subir Documento</span>
          </button>
          <input
            type="file"
            ref={fileInputRef}
            className="hidden"
            multiple
            onChange={(e) => handleFiles(e.target.files)}
            accept=".pdf,.docx,.txt"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Content Area */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white dark:bg-zinc-900 border border-primary/10 rounded-2xl overflow-hidden shadow-sm">
            <div className="p-6 border-b border-slate-50 dark:border-zinc-800 flex items-center justify-between">
              <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span className="material-symbols-outlined text-primary">article</span>
                Corpus de Documentos
              </h3>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{knowledgeSources.length} Arquivos</span>
            </div>

            <div className="divide-y divide-slate-50 dark:divide-zinc-800">
              {knowledgeSources.map((source) => (
                <div key={source.id} className="p-4 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-zinc-800/50 transition-colors group">
                  <div className="flex items-center gap-4">
                    <div className={`size-10 rounded-lg flex items-center justify-center ${source.status === 'Processando' ? 'bg-amber-100 text-amber-600 animate-pulse' : 'bg-slate-100 dark:bg-zinc-800 text-slate-400'}`}>
                      <span className="material-symbols-outlined">
                        {source.type === 'PDF' ? 'picture_as_pdf' : 'description'}
                      </span>
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-700 dark:text-zinc-200">{source.name}</h4>
                      <p className="text-[10px] text-slate-400 uppercase font-medium">{source.size} • {source.date}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-6">
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${source.status === 'Indexado' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                      {source.status}
                    </span>
                    <button
                      onClick={() => handleViewDocument(source.name)}
                      className="opacity-0 group-hover:opacity-100 p-2 text-slate-400 hover:text-primary transition-all"
                      title="Visualizar"
                    >
                      <span className="material-symbols-outlined text-lg">visibility</span>
                    </button>
                    <button
                      onClick={() => handlePrintDocument(source.name)}
                      className="opacity-0 group-hover:opacity-100 p-2 text-slate-400 hover:text-primary transition-all"
                      title="Imprimir"
                    >
                      <span className="material-symbols-outlined text-lg">print</span>
                    </button>
                    <button
                      onClick={() => handleDeleteDocument(source.id)}
                      className="opacity-0 group-hover:opacity-100 p-2 text-slate-400 hover:text-red-500 transition-all"
                      title="Excluir"
                    >
                      <span className="material-symbols-outlined text-lg">delete</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div
              onDragOver={onDragOver}
              onDragLeave={onDragLeave}
              onDrop={onDrop}
              className={`p-8 border-t border-dashed transition-colors flex flex-col items-center justify-center text-center ${isDragging
                ? 'bg-primary/10 border-primary border-2'
                : 'border-slate-100 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-900'
                }`}
            >
              <div className={`size-16 rounded-2xl shadow-sm flex items-center justify-center mb-4 transition-transform ${isDragging ? 'scale-110 bg-primary text-white' : 'bg-white dark:bg-zinc-800 text-primary'}`}>
                <span className="material-symbols-outlined text-3xl">add_to_drive</span>
              </div>
              <p className="text-sm font-bold text-slate-600 dark:text-zinc-300">
                {isDragging ? 'Solte os arquivos aqui' : 'Arraste novos manuais para cá'}
              </p>
              <p className="text-xs text-slate-400 mt-1 max-w-xs">PDF, DOCX ou TXT até 50MB. A TheraAI aprenderá automaticamente o conteúdo.</p>
            </div>
          </div>

          <div className="bg-white dark:bg-zinc-900 border border-primary/10 rounded-2xl p-6 shadow-sm">
            <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-6">
              <span className="material-symbols-outlined text-primary">language</span>
              Fontes de Grounding Externo (Links)
            </h3>
            <div className="flex gap-2 mb-6">
              <input
                type="text"
                placeholder="https://www.gov.br/anvisa/..."
                className="flex-1 rounded-xl border-slate-200 dark:border-zinc-800 dark:bg-zinc-800 text-sm focus:ring-primary focus:border-primary"
                value={newLink}
                onChange={(e) => setNewLink(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAddLink()}
              />
              <button
                onClick={handleAddLink}
                className="bg-primary text-white px-4 py-2 rounded-xl text-sm font-bold hover:bg-primary-dark transition-all"
              >
                Conectar Fonte
              </button>
            </div>
            <div className="space-y-2">
              {links.map(link => (
                <div key={link.id} className="flex items-center justify-between p-3 rounded-xl bg-primary/5 border border-primary/10">
                  <div className="flex items-center gap-3">
                    <span className="material-symbols-outlined text-primary text-sm">link</span>
                    <span className="text-xs font-medium text-primary underline truncate max-w-sm">{link.url}</span>
                  </div>
                  <button
                    onClick={() => handleDeleteLink(link.id)}
                    className="text-primary hover:text-red-500 transition-colors"
                  >
                    <span className="material-symbols-outlined text-sm">close</span>
                  </button>
                </div>
              ))}
              {links.length === 0 && (
                <p className="text-xs text-slate-400 italic text-center py-2">Nenhuma fonte externa conectada.</p>
              )}
            </div>
          </div>
        </div>

        {/* Sidebar Settings */}
        <div className="space-y-6">
          <div className="bg-zinc-900 text-white p-6 rounded-2xl shadow-xl space-y-6 relative overflow-hidden">
            <div className="absolute top-0 right-0 p-8 opacity-10">
              <span className="material-symbols-outlined text-9xl">smart_toy</span>
            </div>

            <div className="relative z-10">
              <h3 className="text-xs font-bold text-primary uppercase tracking-widest mb-4">Status da TheraAI™</h3>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-zinc-400">Modelo Atual</span>
                  <span className="text-sm font-mono font-bold bg-primary/20 text-primary px-2 py-0.5 rounded">Gemini 3 Flash</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-zinc-400">Indexação Própria</span>
                  <span className="text-sm font-bold text-emerald-400 flex items-center gap-1">
                    <span className="size-1.5 bg-emerald-400 rounded-full animate-ping"></span>
                    Ativo
                  </span>
                </div>
                <div className="pt-4 border-t border-zinc-800">
                  <div className="flex justify-between mb-2">
                    <span className="text-xs text-zinc-500 uppercase font-bold tracking-tighter">Memória de Contexto</span>
                    <span className="text-xs text-zinc-300">62%</span>
                  </div>
                  <div className="w-full bg-zinc-800 h-1.5 rounded-full overflow-hidden">
                    <div className="bg-primary h-full w-[62%]" />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-zinc-900 border border-primary/10 p-6 rounded-2xl shadow-sm space-y-6">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
              <span className="material-symbols-outlined text-sm">settings_suggest</span>
              Configurações de Geração
            </h3>

            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold">Google Search Grounding</p>
                  <p className="text-[10px] text-slate-400 leading-tight pr-4">Permite que a IA busque fatos recentes na web para complementar os manuais internos.</p>
                </div>
                <button
                  onClick={() => setIsSearchEnabled(!isSearchEnabled)}
                  className={`w-12 h-6 rounded-full transition-colors relative ${isSearchEnabled ? 'bg-primary' : 'bg-slate-200'}`}
                >
                  <div className={`absolute top-1 size-4 bg-white rounded-full transition-all ${isSearchEnabled ? 'left-7' : 'left-1'}`} />
                </button>
              </div>

              <div className="space-y-2">
                <p className="text-sm font-bold">Tom Editorial</p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => setEditorialTone('expert')}
                    className={`py-2 text-[10px] font-bold border rounded-lg transition-all ${editorialTone === 'expert'
                      ? 'border-primary text-primary bg-primary/5'
                      : 'border-slate-200 text-slate-400 hover:border-primary hover:text-primary'
                      }`}
                  >
                    Rigoroso/Expert
                  </button>
                  <button
                    onClick={() => setEditorialTone('layman')}
                    className={`py-2 text-[10px] font-bold border rounded-lg transition-all ${editorialTone === 'layman'
                      ? 'border-primary text-primary bg-primary/5'
                      : 'border-slate-200 text-slate-400 hover:border-primary hover:text-primary'
                      }`}
                  >
                    Informativo/Leigo
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="p-4 bg-amber-50 rounded-xl border border-amber-100 flex gap-3">
            <span className="material-symbols-outlined text-amber-500">warning</span>
            <p className="text-[11px] leading-relaxed text-amber-800 font-medium">
              Arquivos confidenciais de pacientes **nunca** devem ser subidos para a base de conhecimento. Use apenas manuais e protocolos organizacionais.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AIKnowledgeSettingsPage;
