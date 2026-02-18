import React, { useState, useEffect } from 'react';
import { supabase } from '../services/supabaseClient';
import { useAuth } from '../contexts/AuthContext';
import { useCompany } from '../contexts/CompanyContext';
import { useParams, useNavigate } from 'react-router-dom';

const TheraLavPage: React.FC = () => {
    const { user } = useAuth();
    const { selectedCompany } = useCompany();
    const { tab: urlTab } = useParams<{ tab: string }>();
    const navigate = useNavigate();
    const tab = urlTab || 'dashboard';

    const [loading, setLoading] = useState(true);

    // Data states
    const [items, setItems] = useState<any[]>([]);
    const [kits, setKits] = useState<any[]>([]);
    const [movements, setMovements] = useState<any[]>([]);
    const [profiles, setProfiles] = useState<any[]>([]);

    // UI states
    const [isItemModalOpen, setIsItemModalOpen] = useState(false);
    const [isKitModalOpen, setIsKitModalOpen] = useState(false);
    const [isMovementModalOpen, setIsMovementModalOpen] = useState(false);
    const [selectedResident, setSelectedResident] = useState<any>(null);

    // Form states
    const [newItem, setNewItem] = useState({ name: '', type: 'UNIFORME', is_collective: false });
    const [newMovement, setNewMovement] = useState({ resident_id: '', item_id: '', type: 'TROCA', quantity: 1, observation: '' });

    useEffect(() => {
        if (selectedCompany) fetchData();
    }, [selectedCompany]);

    const fetchData = async () => {
        setLoading(true);
        try {
            const [
                { data: itemsData },
                { data: kitsData },
                { data: movementsData },
                { data: profilesData }
            ] = await Promise.all([
                supabase.from('laundry_items').select('*').eq('company_id', selectedCompany?.id).order('name'),
                supabase.from('laundry_kits').select('*, items:laundry_kit_items(*, item:laundry_items(*)), resident:profiles(full_name)').eq('company_id', selectedCompany?.id),
                supabase.from('laundry_movements').select('*, item:laundry_items(*), resident:profiles(full_name), author:profiles!laundry_movements_created_by_fkey(full_name)').eq('company_id', selectedCompany?.id).order('created_at', { ascending: false }).limit(50),
                supabase.from('profiles').select('id, full_name, role').eq('company_id', selectedCompany?.id).order('full_name')
            ]);

            if (itemsData) setItems(itemsData);
            if (kitsData) setKits(kitsData);
            if (movementsData) setMovements(movementsData);
            if (profilesData) setProfiles(profilesData);
        } catch (err) {
            console.error('Error fetching laundry data:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleAddItem = async () => {
        if (!newItem.name) return;
        const { error } = await supabase.from('laundry_items').insert([{ ...newItem, company_id: selectedCompany?.id }]);
        if (!error) {
            setIsItemModalOpen(false);
            setNewItem({ name: '', type: 'UNIFORME', is_collective: false });
            fetchData();
        }
    };

    const handleRegisterMovement = async () => {
        if (!newMovement.item_id || !newMovement.resident_id) return;
        const { error } = await supabase.from('laundry_movements').insert([{
            ...newMovement,
            company_id: selectedCompany?.id,
            created_by: user?.id
        }]);
        if (!error) {
            setIsMovementModalOpen(false);
            setNewMovement({ resident_id: '', item_id: '', type: 'TROCA', quantity: 1, observation: '' });
            fetchData();
        }
    };

    const handleUpdateKitItem = async (residentId: string, itemId: string, change: number) => {
        try {
            // Find or create kit
            let kit = kits.find(k => k.resident_id === residentId);
            if (!kit) {
                const { data: newKit, error: kitErr } = await supabase
                    .from('laundry_kits')
                    .insert([{ company_id: selectedCompany?.id, resident_id: residentId, name: `Kit ${selectedResident?.full_name}` }])
                    .select()
                    .single();

                if (kitErr) throw kitErr;
                kit = newKit;
            }

            const currentItem = kit.items?.find((ki: any) => ki.item_id === itemId);
            const newQty = Math.max(0, (currentItem?.quantity || 0) + change);

            if (newQty === 0 && currentItem) {
                await supabase.from('laundry_kit_items').delete().eq('id', currentItem.id);
            } else if (currentItem) {
                await supabase.from('laundry_kit_items').update({ quantity: newQty }).eq('id', currentItem.id);
            } else if (newQty > 0) {
                await supabase.from('laundry_kit_items').insert([{ kit_id: kit.id, item_id: itemId, quantity: newQty }]);
            }

            fetchData();
        } catch (err) {
            console.error('Error updating kit:', err);
        }
    };

    if (loading) return (
        <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
            <div className="size-12 border-4 border-blue-600/20 border-t-blue-600 rounded-full animate-spin"></div>
            <p className="text-slate-400 font-black uppercase text-[10px] tracking-widest">Carregando TheraLav™...</p>
        </div>
    );

    const stats = [
        { label: 'Kits Individuais', value: kits.length, icon: 'inventory_2', color: 'blue' },
        { label: 'Trocas Hoje', value: movements.filter(m => new Date(m.created_at).toDateString() === new Date().toDateString()).length, icon: 'sync_alt', color: 'indigo' },
        { label: 'Índice de Perdas', value: movements.filter(m => m.type === 'PERDA').length, icon: 'heart_broken', color: 'red' },
        { label: 'Itens Coletivos', value: items.filter(i => i.is_collective).length, icon: 'group', color: 'emerald' },
    ];

    return (
        <div className="p-8 max-w-7xl mx-auto space-y-8 animate-in fade-in duration-500">
            {/* Header */}
            <header className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b border-slate-100 dark:border-zinc-800">
                <div className="space-y-1">
                    <div className="flex items-center gap-3">
                        <div className="size-10 bg-blue-100 text-blue-600 rounded-2xl flex items-center justify-center">
                            <span className="material-symbols-outlined text-2xl font-bold">checkroom</span>
                        </div>
                        <h1 className="text-4xl font-display font-bold tracking-tight text-[#221610] dark:text-white">
                            TheraLav™ <span className="text-blue-600 font-normal text-2xl">Lavanderia Inteligente</span>
                        </h1>
                    </div>
                    <p className="text-slate-500 dark:text-zinc-400 text-sm pl-13">Controle de enxoval, kits individuais e rastreabilidade de trocas.</p>
                </div>

                <div className="flex items-center gap-3 bg-slate-50 dark:bg-zinc-800/50 p-1.5 rounded-2xl border border-slate-100 dark:border-zinc-800">
                    {['dashboard', 'residents', 'items', 'movements'].map((t) => (
                        <button
                            key={t}
                            onClick={() => navigate(`/theralav/${t}`)}
                            className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all ${tab === t
                                ? 'bg-white dark:bg-zinc-800 text-primary shadow-sm border border-slate-100 dark:border-zinc-700'
                                : 'text-slate-400 hover:text-slate-600'
                                }`}
                        >
                            {t === 'dashboard' ? 'Início' : t === 'residents' ? 'Residentes' : t === 'items' ? 'Peças' : 'Movimentos'}
                        </button>
                    ))}
                </div>
            </header>

            {/* Dashboard */}
            {tab === 'dashboard' && (
                <div className="space-y-8">
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                        {stats.map((s, i) => (
                            <div key={i} className="bg-white dark:bg-zinc-900 p-6 rounded-3xl border border-slate-100 dark:border-zinc-800 shadow-sm flex items-center gap-4 hover:scale-[1.02] transition-transform">
                                <div className={`size-12 rounded-2xl flex items-center justify-center bg-${s.color}-50 text-${s.color}-600`}>
                                    <span className="material-symbols-outlined text-2xl">{s.icon}</span>
                                </div>
                                <div>
                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-tighter leading-none mb-1">{s.label}</p>
                                    <p className="text-2xl font-black text-slate-800 dark:text-zinc-100">{s.value}</p>
                                </div>
                            </div>
                        ))}
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                        {/* Recent Movements Summary */}
                        <div className="bg-white dark:bg-zinc-900 rounded-[32px] border border-slate-100 dark:border-zinc-800 overflow-hidden">
                            <div className="p-6 border-b border-slate-50 dark:border-zinc-800 flex justify-between items-center bg-slate-50/50">
                                <h3 className="font-bold text-slate-800 dark:text-zinc-200 flex items-center gap-2">
                                    <span className="material-symbols-outlined text-blue-500">history</span> Últimas Operações
                                </h3>
                                <button onClick={() => navigate('/theralav/movements')} className="text-[10px] font-black text-primary uppercase">Ver Tudo</button>
                            </div>
                            <div className="p-4 space-y-3">
                                {movements.slice(0, 5).map(m => (
                                    <div key={m.id} className="flex items-center gap-3 p-3 hover:bg-slate-50 dark:hover:bg-zinc-800/50 rounded-2xl transition-all border border-transparent hover:border-slate-100">
                                        <div className={`size-10 rounded-xl flex items-center justify-center shrink-0 ${m.type === 'TROCA' ? 'bg-indigo-50 text-indigo-600' :
                                                m.type === 'ENTREGA' ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'
                                            }`}>
                                            <span className="material-symbols-outlined text-lg">{m.type === 'TROCA' ? 'sync' : m.type === 'ENTREGA' ? 'assignment_turned_in' : 'warning'}</span>
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <div className="flex justify-between items-start">
                                                <p className="text-sm font-bold text-slate-800 dark:text-zinc-200 uppercase tracking-tighter truncate max-w-[150px]">{m.resident?.full_name}</p>
                                                <p className="text-[10px] font-black text-slate-400">{new Date(m.created_at).toLocaleDateString()}</p>
                                            </div>
                                            <p className="text-[10px] text-slate-500 font-medium">
                                                {m.type} de {m.item?.name} • Por {m.author?.full_name}
                                            </p>
                                        </div>
                                    </div>
                                ))}
                                {movements.length === 0 && <p className="text-center py-10 text-slate-400 italic text-sm">Nenhuma movimentação registrada.</p>}
                            </div>
                        </div>

                        {/* Quick Actions / Pendencies */}
                        <div className="bg-white dark:bg-zinc-900 rounded-[32px] border border-slate-100 dark:border-zinc-800 overflow-hidden">
                            <div className="p-6 border-b border-slate-50 dark:border-zinc-800 flex justify-between items-center bg-slate-50/50">
                                <h3 className="font-bold text-slate-800 dark:text-zinc-200 flex items-center gap-2">
                                    <span className="material-symbols-outlined text-emerald-500">flash_on</span> Ações Rápidas
                                </h3>
                            </div>
                            <div className="p-8 flex flex-col items-center justify-center text-center space-y-4">
                                <div className="size-16 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center mb-2">
                                    <span className="material-symbols-outlined text-3xl">local_laundry_service</span>
                                </div>
                                <h4 className="text-lg font-black text-slate-800 dark:text-zinc-100 tracking-tighter uppercase">Escala de Lavanderia</h4>
                                <p className="text-sm text-slate-500 max-w-xs">Registre trocas e entregas de kits rapidamente para os residentes do seu setor.</p>
                                <button
                                    onClick={() => setIsMovementModalOpen(true)}
                                    className="px-8 py-3 bg-blue-600 text-white rounded-2xl text-xs font-black uppercase tracking-widest shadow-lg shadow-blue-200"
                                >
                                    Nova Operação
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Residents / Kits */}
            {tab === 'residents' && (
                <div className="space-y-6">
                    <div className="flex justify-between items-center">
                        <h2 className="text-2xl font-black text-slate-800 dark:text-zinc-100 uppercase tracking-tighter">Enxoval por Residente</h2>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {profiles.filter(p => !['ADMIN', 'GUEST'].includes(p.role)).map(p => {
                            const kit = kits.find(k => k.resident_id === p.id);
                            return (
                                <div key={p.id} className="bg-white dark:bg-zinc-900 rounded-[32px] border border-slate-100 dark:border-zinc-800 p-6 flex flex-col justify-between hover:border-blue-100 transition-all group">
                                    <div className="space-y-4">
                                        <div className="flex items-center gap-4">
                                            <div className="size-12 bg-slate-50 dark:bg-zinc-800 rounded-2xl flex items-center justify-center font-black text-slate-400 group-hover:text-blue-500 transition-colors">
                                                {p.full_name?.substring(0, 2).toUpperCase()}
                                            </div>
                                            <div>
                                                <p className="font-bold text-slate-800 dark:text-zinc-100 uppercase tracking-tighter leading-tight">{p.full_name}</p>
                                                <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full uppercase ${kit ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-400'}`}>
                                                    {kit ? 'Kit Entregue' : 'Sem Kit'}
                                                </span>
                                            </div>
                                        </div>

                                        {kit && (
                                            <div className="space-y-2">
                                                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Itens no Enxoval:</p>
                                                <div className="flex flex-wrap gap-1.5">
                                                    {kit.items?.map((ki: any) => (
                                                        <span key={ki.id} className="px-2 py-1 bg-slate-50 dark:bg-zinc-800 rounded-lg text-[10px] font-bold text-slate-600">
                                                            {ki.quantity}x {ki.item?.name}
                                                        </span>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                    </div>

                                    <div className="flex gap-2 mt-6">
                                        <button
                                            onClick={() => {
                                                setSelectedResident(p);
                                                setIsKitModalOpen(true);
                                            }}
                                            className="flex-1 py-2 bg-slate-50 hover:bg-slate-100 text-slate-500 rounded-xl text-[10px] font-black uppercase tracking-widest transition-colors"
                                        >
                                            {kit ? 'Gerenciar Kit' : 'Entregar Kit'}
                                        </button>
                                        <button
                                            onClick={() => {
                                                setNewMovement({ ...newMovement, resident_id: p.id });
                                                setIsMovementModalOpen(true);
                                            }}
                                            className="px-4 py-2 bg-blue-50 hover:bg-blue-100 text-blue-600 rounded-xl text-[10px] font-black uppercase tracking-widest transition-colors"
                                        >
                                            Troca
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* Laundry Items Catalog */}
            {tab === 'items' && (
                <div className="space-y-6">
                    <div className="flex justify-between items-center">
                        <h2 className="text-2xl font-black text-slate-800 dark:text-zinc-100 uppercase tracking-tighter">Catálogo de Peças</h2>
                        <button
                            onClick={() => setIsItemModalOpen(true)}
                            className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-2xl flex items-center gap-2 text-sm font-black transition-all shadow-lg active:scale-95 uppercase tracking-widest"
                        >
                            <span className="material-symbols-outlined text-lg">add</span> Nova Peça
                        </button>
                    </div>

                    <div className="bg-white dark:bg-zinc-900 rounded-[40px] border border-slate-100 dark:border-zinc-800 shadow-sm overflow-hidden text-sm">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="bg-slate-50/50 dark:bg-zinc-800/50">
                                    <th className="p-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Peça / ID</th>
                                    <th className="p-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Tipo</th>
                                    <th className="p-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Categoria</th>
                                    <th className="p-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Status</th>
                                    <th className="p-6 text-right text-[10px] font-black text-slate-400 uppercase tracking-widest">Ações</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-50 dark:divide-zinc-800">
                                {items.map(i => (
                                    <tr key={i.id} className="group hover:bg-slate-50/50 dark:hover:bg-zinc-800/30 transition-colors">
                                        <td className="p-6">
                                            <div className="flex items-center gap-4">
                                                <div className="size-10 bg-slate-100 dark:bg-zinc-800 rounded-xl flex items-center justify-center text-blue-500">
                                                    <span className="material-symbols-outlined text-lg">{i.is_collective ? 'group' : 'person'}</span>
                                                </div>
                                                <div>
                                                    <p className="font-bold text-slate-800 dark:text-zinc-100 uppercase tracking-tighter">{i.name}</p>
                                                    <p className="text-[9px] text-slate-400 font-bold">ID: {i.id.substring(0, 8)}</p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="p-6 font-bold text-slate-500 tracking-tighter text-xs uppercase">{i.type.replace('_', ' ')}</td>
                                        <td className="p-6">
                                            <span className={`px-2 py-0.5 rounded-md text-[9px] font-bold uppercase ${i.is_collective ? 'bg-indigo-50 text-indigo-600' : 'bg-blue-50 text-blue-600'}`}>
                                                {i.is_collective ? 'Coletiva' : 'Individual'}
                                            </span>
                                        </td>
                                        <td className="p-6">
                                            <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase ${i.is_active ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'}`}>
                                                {i.is_active ? 'Ativo' : 'Inativo'}
                                            </span>
                                        </td>
                                        <td className="p-6 text-right space-x-2">
                                            <button className="size-8 text-slate-400 hover:text-blue-500 transition-colors">
                                                <span className="material-symbols-outlined text-lg">edit</span>
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* Movements History */}
            {tab === 'movements' && (
                <div className="space-y-6">
                    <div className="flex justify-between items-center">
                        <h2 className="text-2xl font-black text-slate-800 dark:text-zinc-100 uppercase tracking-tighter">Histórico de Movimentações</h2>
                        <button
                            onClick={() => setIsMovementModalOpen(true)}
                            className="bg-primary hover:bg-primary/90 text-white px-6 py-3 rounded-2xl flex items-center gap-2 text-sm font-black transition-all shadow-lg active:scale-95 uppercase tracking-widest"
                        >
                            <span className="material-symbols-outlined text-lg">sync_alt</span> Nova Operação
                        </button>
                    </div>

                    <div className="bg-white dark:bg-zinc-900 rounded-[40px] border border-slate-100 dark:border-zinc-800 shadow-sm overflow-hidden text-sm">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="bg-slate-50/50 dark:bg-zinc-800/50">
                                    <th className="p-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Data / Hora</th>
                                    <th className="p-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Residente</th>
                                    <th className="p-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Item / Operação</th>
                                    <th className="p-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Responsável</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-50 dark:divide-zinc-800">
                                {movements.map(m => (
                                    <tr key={m.id} className="group hover:bg-slate-50/50 dark:hover:bg-zinc-800/30 transition-colors">
                                        <td className="p-6 whitespace-nowrap">
                                            <p className="font-bold text-slate-800 dark:text-zinc-100">{new Date(m.created_at).toLocaleDateString()}</p>
                                            <p className="text-[9px] text-slate-400 font-bold uppercase">{new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                                        </td>
                                        <td className="p-6 group-hover:bg-slate-50 transition-colors">
                                            <p className="font-bold text-blue-600 uppercase tracking-tighter truncate max-w-[150px]">{m.resident?.full_name}</p>
                                        </td>
                                        <td className="p-6">
                                            <div className="flex items-center gap-3">
                                                <div className={`size-8 rounded-lg flex items-center justify-center ${m.type === 'TROCA' ? 'bg-indigo-50 text-indigo-600' :
                                                        m.type === 'ENTREGA' ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'
                                                    }`}>
                                                    <span className="material-symbols-outlined text-sm">{m.type === 'TROCA' ? 'sync' : 'done_all'}</span>
                                                </div>
                                                <div>
                                                    <p className="font-black text-slate-800 dark:text-zinc-100 uppercase tracking-tighter">{m.item?.name}</p>
                                                    <p className="text-[9px] font-black uppercase text-slate-400 leading-none">{m.type} • {m.quantity} UNID</p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="p-6">
                                            <p className="text-xs font-bold text-slate-500">{m.author?.full_name}</p>
                                            <p className="text-[9px] text-slate-400 italic truncate max-w-[150px]">{m.observation || 'Sem obs.'}</p>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* MODALS */}
            {isItemModalOpen && (
                <div className="fixed inset-0 bg-slate-900/40 dark:bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
                    <div className="bg-white dark:bg-zinc-900 w-full max-w-md rounded-[40px] shadow-2xl border border-slate-100 dark:border-zinc-800 p-8 space-y-6 animate-in zoom-in-95 duration-200">
                        <header className="flex justify-between items-center">
                            <h2 className="text-2xl font-black text-slate-800 dark:text-zinc-100 uppercase tracking-tighter">Nova Peça de Enxoval</h2>
                            <button onClick={() => setIsItemModalOpen(false)} className="size-10 bg-slate-50 rounded-full flex items-center justify-center text-slate-400 hover:text-red-500 transition-colors"><span className="material-symbols-outlined">close</span></button>
                        </header>

                        <div className="space-y-4">
                            <div className="space-y-1.5">
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Nome da Peça</label>
                                <input
                                    type="text"
                                    value={newItem.name}
                                    onChange={e => setNewItem({ ...newItem, name: e.target.value })}
                                    className="w-full bg-slate-50 dark:bg-zinc-800/50 border border-slate-100 dark:border-zinc-800 rounded-2xl p-4 text-sm outline-none"
                                    placeholder="Ex: Camiseta TheraSys Azul"
                                />
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Tipo de Item</label>
                                <select
                                    value={newItem.type}
                                    onChange={e => setNewItem({ ...newItem, type: e.target.value })}
                                    className="w-full bg-slate-50 dark:bg-zinc-800/50 border border-slate-100 dark:border-zinc-800 rounded-2xl p-4 text-sm outline-none"
                                >
                                    <option value="UNIFORME">Uniforme</option>
                                    <option value="ROUPA_CAMA">Roupa de Cama</option>
                                    <option value="TOALHA">Toalha</option>
                                    <option value="PESSOAL">Pessoal / Íntima</option>
                                </select>
                            </div>
                            <div className="flex items-center gap-2 pt-2">
                                <input
                                    type="checkbox"
                                    checked={newItem.is_collective}
                                    onChange={e => setNewItem({ ...newItem, is_collective: e.target.checked })}
                                    className="size-5 rounded-lg accent-blue-600"
                                />
                                <span className="text-xs font-bold text-slate-600 uppercase tracking-tighter">Peça Coletiva (Institucional)?</span>
                            </div>

                            <button
                                onClick={handleAddItem}
                                className="w-full bg-blue-600 py-4 rounded-2xl text-white text-sm font-black uppercase tracking-widest shadow-lg shadow-blue-100 active:scale-[0.98] transition-all"
                            >
                                Salvar Peça
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {isMovementModalOpen && (
                <div className="fixed inset-0 bg-slate-900/40 dark:bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
                    <div className="bg-white dark:bg-zinc-900 w-full max-w-lg rounded-[40px] shadow-2xl border border-slate-100 dark:border-zinc-800 p-8 space-y-6 animate-in zoom-in-95 duration-200">
                        <header className="flex justify-between items-center">
                            <h2 className="text-2xl font-black text-slate-800 dark:text-zinc-100 uppercase tracking-tighter">Registrar Operação</h2>
                            <button onClick={() => setIsMovementModalOpen(false)} className="size-10 bg-slate-50 rounded-full flex items-center justify-center text-slate-400"><span className="material-symbols-outlined">close</span></button>
                        </header>

                        <div className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div className="col-span-2 space-y-1.5">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Residente</label>
                                    <select
                                        value={newMovement.resident_id}
                                        onChange={e => setNewMovement({ ...newMovement, resident_id: e.target.value })}
                                        className="w-full bg-slate-50 dark:bg-zinc-800/50 border border-slate-100 dark:border-zinc-800 rounded-2xl p-4 text-sm outline-none"
                                    >
                                        <option value="">Selecione o residente...</option>
                                        {profiles.filter(p => !['ADMIN', 'GUEST'].includes(p.role)).map(p => <option key={p.id} value={p.id}>{p.full_name}</option>)}
                                    </select>
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Operação</label>
                                    <select
                                        value={newMovement.type}
                                        onChange={e => setNewMovement({ ...newMovement, type: e.target.value })}
                                        className="w-full bg-slate-50 dark:bg-zinc-800/50 border border-slate-100 dark:border-zinc-800 rounded-2xl p-4 text-sm outline-none"
                                    >
                                        <option value="TROCA">Troca Suja / Limpa</option>
                                        <option value="ENTREGA">Entrega Inicial</option>
                                        <option value="DANO">Registro de Dano</option>
                                        <option value="PERDA">Registro de Perda</option>
                                    </select>
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Peça</label>
                                    <select
                                        value={newMovement.item_id}
                                        onChange={e => setNewMovement({ ...newMovement, item_id: e.target.value })}
                                        className="w-full bg-slate-50 dark:bg-zinc-800/50 border border-slate-100 dark:border-zinc-800 rounded-2xl p-4 text-sm outline-none"
                                    >
                                        <option value="">Selecione a peça...</option>
                                        {items.map(i => <option key={i.id} value={i.id}>{i.name}</option>)}
                                    </select>
                                </div>
                                <div className="col-span-2 space-y-1.5">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Observação / Justificativa</label>
                                    <textarea
                                        value={newMovement.observation}
                                        onChange={e => setNewMovement({ ...newMovement, observation: e.target.value })}
                                        className="w-full bg-slate-50 dark:bg-zinc-800/50 border border-slate-100 dark:border-zinc-800 rounded-2xl p-4 text-sm outline-none h-24 resize-none"
                                        placeholder="Descreva o motivo ou detalhes da operação..."
                                    />
                                </div>
                            </div>

                            <button
                                onClick={handleRegisterMovement}
                                className="w-full bg-slate-800 py-4 rounded-2xl text-white text-sm font-black uppercase tracking-widest shadow-lg active:scale-[0.98] transition-all"
                            >
                                Confirmar Operação
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {isKitModalOpen && (
                <div className="fixed inset-0 bg-slate-900/40 dark:bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
                    <div className="bg-white dark:bg-zinc-900 w-full max-w-lg rounded-[40px] shadow-2xl border border-slate-100 dark:border-zinc-800 p-8 space-y-6 animate-in zoom-in-95 duration-200">
                        <header className="flex justify-between items-center">
                            <h2 className="text-2xl font-black text-slate-800 dark:text-zinc-100 uppercase tracking-tighter truncate max-w-[300px]">Kit: {selectedResident?.full_name}</h2>
                            <button onClick={() => setIsKitModalOpen(false)} className="size-10 bg-slate-50 rounded-full flex items-center justify-center text-slate-400 hover:text-red-500 transition-colors"><span className="material-symbols-outlined">close</span></button>
                        </header>

                        <div className="space-y-6">
                            <div className="bg-blue-50 dark:bg-blue-500/5 p-6 rounded-3xl border border-blue-100 dark:border-blue-500/10 mb-4">
                                <p className="text-sm text-blue-800 dark:text-blue-300 font-medium leading-relaxed"> Defina itens institucionais sob responsabilidade deste residente. </p>
                            </div>

                            <div className="space-y-4 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                                {items.map(i => {
                                    const kit = kits.find(k => k.resident_id === selectedResident?.id);
                                    const currentQty = kit?.items?.find((ki: any) => ki.item_id === i.id)?.quantity || 0;

                                    return (
                                        <div key={i.id} className="flex items-center justify-between p-4 bg-slate-50 dark:bg-zinc-800/50 rounded-2xl border border-slate-100 dark:border-zinc-800">
                                            <div>
                                                <p className="font-bold text-slate-800 dark:text-zinc-100 uppercase text-xs tracking-tighter">{i.name}</p>
                                                <p className="text-[10px] text-slate-400 font-black uppercase">{i.type}</p>
                                            </div>
                                            <div className="flex items-center gap-3">
                                                <button
                                                    className="size-8 bg-white text-slate-400 rounded-lg flex items-center justify-center border border-slate-200 hover:text-red-500 transition-colors"
                                                    onClick={() => handleUpdateKitItem(selectedResident.id, i.id, -1)}
                                                >
                                                    <span className="material-symbols-outlined text-sm">remove</span>
                                                </button>
                                                <span className="w-6 text-center font-black text-sm text-slate-800 dark:text-zinc-100 font-mono">{currentQty}</span>
                                                <button
                                                    className="size-8 bg-blue-600 text-white rounded-lg flex items-center justify-center border border-blue-700 hover:bg-blue-700 transition-colors"
                                                    onClick={() => handleUpdateKitItem(selectedResident.id, i.id, 1)}
                                                >
                                                    <span className="material-symbols-outlined text-sm">add</span>
                                                </button>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>

                            <button
                                onClick={() => setIsKitModalOpen(false)}
                                className="w-full bg-blue-600 py-4 rounded-2xl text-white text-sm font-black uppercase tracking-widest shadow-lg active:scale-[0.98] transition-all"
                            >
                                Concluir Edição
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default TheraLavPage;
