import React, { useState, useEffect } from 'react';
import { supabase } from '../services/supabaseClient';
import { Company, IndustryType, PlanType } from '../types';

const CompanyPage: React.FC = () => {
    const [companies, setCompanies] = useState<Company[]>([]);
    const [loading, setLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingCompany, setEditingCompany] = useState<Partial<Company> | null>(null);

    const INDUSTRIES: IndustryType[] = ['ESCOLA', 'HOSPITAL', 'CLINICA', 'CLINICA_VETERINARIA', 'CT', 'OUTROS'];

    useEffect(() => {
        fetchCompanies();
    }, []);

    const fetchCompanies = async () => {
        setLoading(true);
        const { data, error } = await supabase
            .from('companies')
            .select('*')
            .order('name');

        if (!error && data) {
            setCompanies(data as Company[]);
        }
        setLoading(false);
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingCompany?.name || !editingCompany?.industry) return;

        const payload = {
            name: editingCompany.name,
            industry: editingCompany.industry,
            plan: editingCompany.plan || 'MANUAL',
            mission: editingCompany.mission,
            vision: editingCompany.vision,
            values: editingCompany.values,
        };

        try {
            if (editingCompany.id) {
                await supabase.from('companies').update(payload).eq('id', editingCompany.id);
            } else {
                const { data, error } = await supabase.from('companies').insert([payload]).select().single();
                if (!error && data) {
                    // Automatically link the creator to this new company
                    const { data: { user: authUser } } = await supabase.auth.getUser();
                    if (authUser) {
                        await supabase.from('profiles').update({ company_id: data.id }).eq('id', authUser.id);
                        // Force a reload or refresh context if needed
                        window.location.reload();
                    }
                }
            }

            setIsModalOpen(false);
            setEditingCompany(null);
            fetchCompanies();
        } catch (err) {
            console.error('Error saving company:', err);
        }
    };

    return (
        <div className="p-6 max-w-6xl mx-auto">
            <div className="flex justify-between items-center mb-8">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800 dark:text-zinc-100 italic tracking-tight">Gestão de Empresas</h1>
                    <p className="text-slate-500 text-sm">Cadastre e configure o contexto para cada cliente SaaS.</p>
                </div>
                <button
                    onClick={() => { setEditingCompany({ industry: 'OUTROS', plan: 'MANUAL' }); setIsModalOpen(true); }}
                    className="bg-primary text-white px-4 py-2 rounded-lg font-bold flex items-center gap-2 hover:bg-primary/90 transition-all shadow-lg shadow-primary/20"
                >
                    <span className="material-symbols-outlined">add_business</span>
                    Nova Empresa
                </button>
            </div>

            {loading ? (
                <div className="flex justify-center py-20">
                    <div className="size-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin"></div>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {companies.map(company => (
                        <div key={company.id} className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl p-5 hover:shadow-xl transition-all group overflow-hidden relative">
                            <div className="absolute top-0 right-0 p-4 opacity-0 group-hover:opacity-100 transition-opacity">
                                <button
                                    onClick={() => { setEditingCompany(company); setIsModalOpen(true); }}
                                    className="size-8 bg-slate-100 dark:bg-zinc-800 text-slate-600 rounded-full flex items-center justify-center hover:bg-primary hover:text-white transition-colors"
                                >
                                    <span className="material-symbols-outlined text-sm">edit</span>
                                </button>
                            </div>

                            <div className="flex items-center gap-4 mb-4">
                                <div className="size-12 bg-primary/10 text-primary rounded-xl flex items-center justify-center">
                                    <span className="material-symbols-outlined text-2xl">business</span>
                                </div>
                                <div>
                                    <h3 className="font-bold text-slate-800 dark:text-zinc-200">{company.name}</h3>
                                    <span className="text-[10px] font-bold px-2 py-0.5 bg-slate-100 dark:bg-zinc-800 rounded-full text-slate-500 uppercase tracking-wider italic">
                                        {company.industry}
                                    </span>
                                </div>
                            </div>

                            <div className="space-y-3">
                                <div className="flex items-center justify-between text-xs">
                                    <span className="text-slate-400">Plano</span>
                                    <span className={`font-bold ${company.plan === 'IA_ASSISTIDA' ? 'text-orange-500' : 'text-slate-500'}`}>
                                        {company.plan === 'IA_ASSISTIDA' ? 'IA Assistida' : 'Manual'}
                                    </span>
                                </div>
                                {company.mission && (
                                    <p className="text-xs text-slate-500 line-clamp-2 italic">"{company.mission}"</p>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-3xl w-full max-w-2xl overflow-hidden shadow-2xl animate-in fade-in zoom-in duration-200">
                        <div className="p-6 border-b border-slate-100 dark:border-zinc-800 flex justify-between items-center">
                            <h2 className="text-xl font-bold italic text-slate-800 dark:text-zinc-100">
                                {editingCompany?.id ? 'Editar Empresa' : 'Nova Empresa'}
                            </h2>
                            <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                                <span className="material-symbols-outlined">close</span>
                            </button>
                        </div>

                        <form onSubmit={handleSave} className="p-6 space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-1">
                                    <label className="text-xs font-bold text-slate-500 uppercase ml-1">Nome da Empresa</label>
                                    <input
                                        required
                                        value={editingCompany?.name || ''}
                                        onChange={e => setEditingCompany(prev => ({ ...prev, name: e.target.value }))}
                                        className="w-full bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl px-4 py-2.5 outline-none focus:border-primary transition-all"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-xs font-bold text-slate-500 uppercase ml-1">Segmento (Contexto IA)</label>
                                    <select
                                        value={editingCompany?.industry || 'OUTROS'}
                                        onChange={e => setEditingCompany(prev => ({ ...prev, industry: e.target.value as IndustryType }))}
                                        className="w-full bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl px-4 py-2.5 outline-none focus:border-primary transition-all"
                                    >
                                        {INDUSTRIES.map(ind => <option key={ind} value={ind}>{ind}</option>)}
                                    </select>
                                </div>
                            </div>

                            <div className="space-y-1">
                                <label className="text-xs font-bold text-slate-500 uppercase ml-1">Plano</label>
                                <div className="grid grid-cols-2 gap-4">
                                    {(['MANUAL', 'IA_ASSISTIDA'] as PlanType[]).map(p => (
                                        <button
                                            key={p}
                                            type="button"
                                            onClick={() => setEditingCompany(prev => ({ ...prev, plan: p }))}
                                            className={`p-3 rounded-xl border-2 transition-all font-bold text-sm ${editingCompany?.plan === p
                                                ? 'border-primary bg-primary/5 text-primary'
                                                : 'border-slate-100 dark:border-zinc-800 text-slate-400'
                                                }`}
                                        >
                                            {p === 'IA_ASSISTIDA' ? 'Inteligência Artificial' : 'Plano Manual'}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="space-y-1">
                                <label className="text-xs font-bold text-slate-500 uppercase ml-1">Missão e Valores (Para IA)</label>
                                <textarea
                                    rows={3}
                                    value={editingCompany?.mission || ''}
                                    onChange={e => setEditingCompany(prev => ({ ...prev, mission: e.target.value }))}
                                    placeholder="Ex: Oferecer educação de excelência focada em tecnologia..."
                                    className="w-full bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl px-4 py-2.5 outline-none focus:border-primary transition-all"
                                />
                            </div>

                            <div className="flex justify-end gap-3 mt-8">
                                <button
                                    type="button"
                                    onClick={() => setIsModalOpen(false)}
                                    className="px-6 py-2.5 font-bold text-slate-500 hover:text-slate-700 transition-colors"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    className="px-8 py-2.5 bg-primary text-white rounded-xl font-bold hover:shadow-lg hover:shadow-primary/20 transition-all"
                                >
                                    Salvar Alterações
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default CompanyPage;
