
import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { POPS } from '../constants';
import { POPStatus } from '../types';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import DashboardSidebar from '../components/dashboard/DashboardSidebar'; // Using as template or similar logic

const POPAttachmentsPage: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const pop = POPS.find(p => p.id === id);

    // Mock data for files
    const [files, setFiles] = useState([
        { id: 1, name: 'Checklist_Conferencia.pdf', type: 'PDF', date: '15 Out 2024, 14:30', status: 'PENDENTE', size: '1.2 MB' },
        { id: 2, name: 'Planilha_Fluxo_Caixa.xlsx', type: 'XLSX', date: '15 Out 2024, 14:32', status: 'APROVADO', size: '3.0 MB' },
    ]);

    if (!pop) return <div className="p-8">POP não encontrado</div>;

    return (
        <div className="max-w-7xl mx-auto p-8 space-y-8 animate-in fade-in duration-500">
            {/* Header */}
            <div>
                <nav className="flex text-sm text-primary font-medium gap-2 items-center opacity-70 mb-2">
                    <span>Início</span>
                    <span className="material-symbols-outlined text-xs">chevron_right</span>
                    <span>Procedimentos Operacionais</span>
                    <span className="material-symbols-outlined text-xs">chevron_right</span>
                    <span>Anexos</span>
                </nav>
                <h1 className="text-3xl font-display font-bold tracking-tight dark:text-white">
                    Anexos do POP: {pop.title}
                </h1>
                <p className="text-slate-500 dark:text-zinc-400 mt-2 max-w-3xl">
                    Gerencie os documentos, planilhas e formulários de suporte para este procedimento operacional padrão.
                </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-8">
                {/* Main Content */}
                <div className="space-y-8">

                    {/* Upload Zone */}
                    <div className="border-2 border-dashed border-primary/20 bg-primary/5 rounded-3xl p-10 flex flex-col items-center justify-center text-center hover:bg-primary/10 transition-colors cursor-pointer group">
                        <div className="size-16 bg-white dark:bg-zinc-800 rounded-2xl shadow-sm flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                            <span className="material-symbols-outlined text-3xl text-primary">cloud_upload</span>
                        </div>
                        <h3 className="text-lg font-bold text-slate-900 dark:text-white">Upload de Arquivos</h3>
                        <p className="text-sm text-slate-500 mt-1 mb-6">Arraste e solte arquivos aqui ou clique para selecionar<br />documentos (PDF, XLSX, DOCX até 10MB)</p>
                        <Button variant="secondary" className="bg-white dark:bg-zinc-800 border-primary/20 text-primary hover:bg-white">
                            Selecionar Arquivos
                        </Button>
                    </div>

                    {/* Files List */}
                    <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-slate-100 dark:border-zinc-800 shadow-sm overflow-hidden">
                        <div className="p-6 border-b border-slate-50 dark:border-zinc-800 flex justify-between items-center bg-slate-50/50 dark:bg-zinc-900/50">
                            <h3 className="font-display font-bold text-slate-800 dark:text-white">Arquivos Anexados</h3>
                            <Badge variant="warning" className="bg-amber-100 text-amber-700">{files.length} Itens</Badge>
                        </div>

                        <div className="divide-y divide-slate-50 dark:divide-zinc-800">
                            <div className="grid grid-cols-[60px_2fr_2fr_120px_100px_80px] gap-4 px-6 py-3 bg-slate-50 dark:bg-zinc-800/50 text-[10px] font-bold uppercase text-slate-400 tracking-wider">
                                <div>Tipo</div>
                                <div>Nome do Arquivo</div>
                                <div>Data de Upload</div>
                                <div>Status</div>
                                <div>Tamanho</div>
                                <div className="text-right">Ações</div>
                            </div>

                            {files.map(file => (
                                <div key={file.id} className="grid grid-cols-[60px_2fr_2fr_120px_100px_80px] gap-4 px-6 py-4 items-center hover:bg-slate-50 dark:hover:bg-zinc-800/30 transition-colors group">
                                    <div>
                                        <div className={`size-10 rounded-lg flex items-center justify-center ${file.type === 'PDF' ? 'bg-red-50 text-red-500' : 'bg-emerald-50 text-emerald-500'
                                            }`}>
                                            <span className="material-symbols-outlined text-xl">
                                                {file.type === 'PDF' ? 'picture_as_pdf' : 'table_view'}
                                            </span>
                                        </div>
                                    </div>
                                    <div>
                                        <p className="text-sm font-bold text-slate-700 dark:text-zinc-200">{file.name}</p>
                                        <p className="text-[10px] text-slate-400 mt-0.5">Documento de suporte</p>
                                    </div>
                                    <div className="text-xs text-slate-500 font-medium">
                                        {file.date}
                                    </div>
                                    <div>
                                        <Badge variant={file.status === 'APROVADO' ? 'success' : 'warning'}>
                                            {file.status}
                                        </Badge>
                                    </div>
                                    <div className="text-xs text-slate-500 font-mono">
                                        {file.size}
                                    </div>
                                    <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                        <button className="text-slate-400 hover:text-primary transition-colors">
                                            <span className="material-symbols-outlined text-lg">download</span>
                                        </button>
                                        <button className="text-slate-400 hover:text-red-500 transition-colors">
                                            <span className="material-symbols-outlined text-lg">delete</span>
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Sidebar */}
                <aside className="space-y-6">
                    {/* Info Card */}
                    <Card className="space-y-4">
                        <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                            <span className="material-symbols-outlined text-amber-500 text-sm">info</span>
                            Informações do POP
                        </h3>
                        <div className="space-y-3">
                            <div className="flex justify-between items-center text-xs">
                                <span className="text-slate-500">Código:</span>
                                <span className="font-mono font-bold text-slate-700 dark:text-zinc-300">{pop.code}</span>
                            </div>
                            <div className="flex justify-between items-center text-xs">
                                <span className="text-slate-500">Versão:</span>
                                <span className="font-mono font-bold text-slate-700 dark:text-zinc-300">{pop.version}</span>
                            </div>
                            <div className="flex justify-between items-center text-xs">
                                <span className="text-slate-500">Status:</span>
                                <Badge variant={pop.status === POPStatus.VIGENTE ? 'success' : pop.status === POPStatus.PENDENTE ? 'warning' : 'danger'}>
                                    {pop.status === POPStatus.VIGENTE ? 'VIGENTE' : 'PENDENTE'}
                                </Badge>
                            </div>
                        </div>
                    </Card>

                    {/* Actions Card */}
                    <Card className="space-y-4">
                        <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                            <span className="material-symbols-outlined text-primary text-sm">fact_check</span>
                            Ações de Aprovação
                        </h3>
                        <div className="space-y-2">
                            <Button className="w-full justify-center bg-emerald-500 hover:bg-emerald-600 text-white" icon="check">
                                Aprovar Todos
                            </Button>
                            <Button variant="danger" className="w-full justify-center bg-red-50 text-red-500 hover:bg-red-100 border-red-100" icon="close">
                                Rejeitar Selecionados
                            </Button>
                        </div>
                    </Card>

                    {/* Storage Summary */}
                    <Card className="space-y-4">
                        <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2">
                            <span className="material-symbols-outlined text-primary text-sm">analytics</span>
                            Resumo de Documentos
                        </h3>
                        <div className="space-y-2 text-xs">
                            <div className="flex justify-between">
                                <span className="text-slate-500">Total de arquivos:</span>
                                <span className="font-bold text-slate-800 dark:text-zinc-200">2</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-slate-500">Espaço utilizado:</span>
                                <span className="font-bold text-slate-800 dark:text-zinc-200">4.2 MB</span>
                            </div>
                        </div>
                        <div className="space-y-1">
                            <div className="flex justify-between text-[10px] font-bold uppercase">
                                <span className="text-slate-500">Armazenamento</span>
                                <span className="text-primary">42%</span>
                            </div>
                            <div className="w-full h-1.5 bg-slate-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                                <div className="bg-primary h-full w-[42%] rounded-full"></div>
                            </div>
                        </div>
                    </Card>

                    <Button className="w-full" onClick={() => navigate(-1)}>
                        Salvar Alterações
                    </Button>

                    <button
                        onClick={() => navigate(-1)}
                        className="w-full flex items-center justify-center gap-2 p-3 rounded-lg text-xs font-bold text-slate-500 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-all"
                    >
                        <span className="material-symbols-outlined text-lg">arrow_back</span>
                        Voltar para o POP
                    </button>
                </aside>
            </div>
        </div>
    );
};

export default POPAttachmentsPage;
