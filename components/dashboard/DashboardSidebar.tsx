
import React from 'react';
import { Link } from 'react-router-dom';
import { APP_IMAGES } from '../../constants';

const DashboardSidebar: React.FC = () => {
    return (
        <aside className="space-y-6">
            <div className="bg-zinc-900 text-white p-6 rounded-2xl shadow-xl space-y-6">
                <h3 className="text-xs font-bold text-primary uppercase tracking-widest flex items-center gap-2">
                    <span className="material-symbols-outlined text-sm">attach_file</span>
                    Anexos Recentes
                </h3>
                <div className="space-y-4">
                    {[
                        { name: 'Planta_Logística_Setor_A.pdf', type: 'PDF', pop: 'OPS-LOG-05' },
                        { name: 'Foto_Higiene_Passo_3.jpg', type: 'IMG', pop: 'ADM-001' },
                        { name: 'Tabela_Preços_2024.xlsx', type: 'XLS', pop: 'FIN-2024' },
                    ].map((file, i) => (
                        <div key={i} className="flex items-center gap-3 group cursor-pointer">
                            <div className="size-8 bg-white/5 rounded-lg flex items-center justify-center text-zinc-500 group-hover:text-primary group-hover:bg-primary/10 transition-all">
                                <span className="material-symbols-outlined text-lg">
                                    {file.type === 'PDF' ? 'picture_as_pdf' : file.type === 'IMG' ? 'image' : 'table_view'}
                                </span>
                            </div>
                            <div className="flex-1 overflow-hidden">
                                <p className="text-xs font-bold truncate group-hover:text-primary transition-colors">{file.name}</p>
                                <p className="text-[9px] text-zinc-500 uppercase font-bold tracking-tighter">Ref: {file.pop}</p>
                            </div>
                        </div>
                    ))}
                </div>
                <Link
                    to="/approvals/attachments"
                    className="block w-full py-2 border border-zinc-800 text-center text-[10px] font-bold text-zinc-500 uppercase hover:text-white hover:border-zinc-700 transition-all rounded-lg"
                >
                    Gerenciar Aprovações
                </Link>
            </div>

            <div className="bg-white dark:bg-zinc-900 p-6 rounded-2xl border border-primary/10 shadow-sm space-y-6">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                    <span className="material-symbols-outlined text-sm">analytics</span>
                    Desempenho da Unidade
                </h3>
                <div className="space-y-4">
                    <div className="space-y-1.5">
                        <div className="flex justify-between text-[10px] font-bold uppercase">
                            <span className="text-slate-500">Documentos Vigentes</span>
                            <span className="text-primary">82%</span>
                        </div>
                        <div className="w-full h-1.5 bg-slate-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                            <div className="bg-primary h-full w-[82%] rounded-full shadow-[0_0_10px_rgba(233,89,12,0.5)]"></div>
                        </div>
                    </div>
                    <div className="space-y-1.5">
                        <div className="flex justify-between text-[10px] font-bold uppercase">
                            <span className="text-slate-500">Treinamentos Realizados</span>
                            <span className="text-emerald-500">64%</span>
                        </div>
                        <div className="w-full h-1.5 bg-slate-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                            <div className="bg-emerald-500 h-full w-[64%] rounded-full"></div>
                        </div>
                    </div>
                </div>
            </div>

            <Link to="/editor/new" className="block p-4 bg-primary/5 border border-primary/20 rounded-2xl text-center group transition-all hover:bg-primary/10">
                <span className="material-symbols-outlined text-primary text-3xl mb-2 group-hover:scale-110 transition-transform">auto_awesome</span>
                <p className="text-sm font-bold text-primary">Usar Assistente TheraAI™</p>
                <p className="text-[10px] text-primary/60 mt-1 uppercase font-bold tracking-tighter">Gerar novo POP em segundos</p>
            </Link>
        </aside>
    );
};

export default DashboardSidebar;
