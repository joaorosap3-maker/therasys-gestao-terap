import React, { useState, useEffect } from 'react';
import { supabase } from '../services/supabaseClient';
import { useAuth } from '../contexts/AuthContext';
import { useCompany } from '../contexts/CompanyContext';
import { useParams, useNavigate } from 'react-router-dom';

const TheraStockPage: React.FC = () => {
    const { user } = useAuth();
    const { selectedCompany } = useCompany();
    const { tab: urlTab } = useParams<{ tab: string }>();
    const navigate = useNavigate();
    const tab = urlTab || 'dashboard';

    const [loading, setLoading] = useState(true);
    const [items, setItems] = useState<any[]>([]);
    const [lots, setLots] = useState<any[]>([]);
    const [movements, setMovements] = useState<any[]>([]);
    const [loans, setLoans] = useState<any[]>([]);
    const [assets, setAssets] = useState<any[]>([]);
    const [donations, setDonations] = useState<any[]>([]);
    const [profiles, setProfiles] = useState<any[]>([]);

    // Modals
    const [isItemModalOpen, setIsItemModalOpen] = useState(false);
    const [isMovementModalOpen, setIsMovementModalOpen] = useState(false);
    const [isLoanModalOpen, setIsLoanModalOpen] = useState(false);
    const [isAssetModalOpen, setIsAssetModalOpen] = useState(false);
    const [isDonationModalOpen, setIsDonationModalOpen] = useState(false);

    // Form states
    const [newItem, setNewItem] = useState({ name: '', description: '', category: 'SUPRIMENTO', unit: 'UNID', min_quantity: 0, is_asset: false, is_consumable: true });
    const [newMovement, setNewMovement] = useState({ item_id: '', type: 'ENTRADA', quantity: 0, reason: '', lot_id: '' });
    const [newLoan, setNewLoan] = useState({ item_id: '', borrower_id: '', expected_return_at: '', condition_before: '' });
    const [newAsset, setNewAsset] = useState({ item_id: '', tag_number: '', serial_number: '', location: '', acquisition_date: '', acquisition_value: 0 });

    useEffect(() => {
        if (selectedCompany) fetchData();
    }, [selectedCompany]);

    const fetchData = async () => {
        setLoading(true);
        try {
            const [
                { data: itemsData },
                { data: lotsData },
                { data: movementsData },
                { data: loansData },
                { data: assetsData },
                { data: donationsData },
                { data: profilesData }
            ] = await Promise.all([
                supabase.from('stock_items').select('*').eq('company_id', selectedCompany?.id).order('name'),
                supabase.from('stock_lots').select('*, item:stock_items(name)').order('expiry_date'),
                supabase.from('stock_movements').select('*, item:stock_items(name), profile:profiles(full_name)').eq('company_id', selectedCompany?.id).order('created_at', { ascending: false }).limit(50),
                supabase.from('stock_loans').select('*, item:stock_items(name), borrower:profiles(full_name)').eq('company_id', selectedCompany?.id).order('loaned_at', { ascending: false }),
                supabase.from('stock_assets').select('*, item:stock_items(name)').eq('company_id', selectedCompany?.id).order('tag_number'),
                supabase.from('stock_donations').select('*, movement:stock_movements(quantity, item:stock_items(name))').eq('company_id', selectedCompany?.id).order('received_at', { ascending: false }),
                supabase.from('profiles').select('id, full_name').eq('company_id', selectedCompany?.id)
            ]);

            if (itemsData) setItems(itemsData);
            if (lotsData) setLots(lotsData);
            if (movementsData) setMovements(movementsData);
            if (loansData) setLoans(loansData);
            if (assetsData) setAssets(assetsData);
            if (donationsData) setDonations(donationsData);
            if (profilesData) setProfiles(profilesData);
        } catch (err) {
            console.error('Error fetching stock data:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleAddItem = async () => {
        if (!newItem.name) return;
        const { error } = await supabase.from('stock_items').insert([{ ...newItem, company_id: selectedCompany?.id }]);
        if (!error) {
            setIsItemModalOpen(false);
            fetchData();
        }
    };

    const handleAddMovement = async () => {
        if (!newMovement.item_id || newMovement.quantity <= 0) return;
        const { error } = await supabase.from('stock_movements').insert([{
            ...newMovement,
            company_id: selectedCompany?.id,
            created_by: user?.id
        }]);
        if (!error) {
            setIsMovementModalOpen(false);
            fetchData();
        }
    };

    const handleReturnLoan = async (loanId: string) => {
        const condition = prompt('Condição na devolução:');
        if (condition === null) return;

        const { error } = await supabase.from('stock_loans').update({
            returned_at: new Date().toISOString(),
            condition_after: condition,
            status: 'DEVOLVIDO'
        }).eq('id', loanId);

        if (!error) fetchData();
    };

    if (loading) return <div className="p-20 text-center animate-pulse text-slate-400">Carregando almoxarifado...</div>;

    const stats = [
        { label: 'Total de Itens', value: items.length, icon: 'inventory_2', color: 'blue' },
        { label: 'Estoque Baixo', value: items.filter(i => i.current_quantity <= i.min_quantity).length, icon: 'warning', color: 'amber' },
        { label: 'Empréstimos Ativos', value: loans.filter(l => l.status === 'ABERTO').length, icon: 'hand_gesture', color: 'indigo' },
        { label: 'Valor Patrimonial', value: `R$ ${assets.reduce((acc, curr) => acc + (Number(curr.acquisition_value) || 0), 0).toFixed(2)}`, icon: 'payments', color: 'emerald' },
    ];

    return (
        <div className="p-8 max-w-7xl mx-auto space-y-8 animate-in fade-in duration-500">
            {/* Header */}
            <header className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-6 border-b border-slate-100 dark:border-zinc-800">
                <div className="space-y-1">
                    <div className="flex items-center gap-3">
                        <div className="size-10 bg-emerald-100 text-emerald-600 rounded-2xl flex items-center justify-center">
                            <span className="material-symbols-outlined text-2xl font-bold">inventory_2</span>
                        </div>
                        <h1 className="text-4xl font-display font-bold tracking-tight text-[#221610] dark:text-white">
                            TheraStock™ <span className="text-emerald-600 font-normal text-2xl">Gestão Física</span>
                        </h1>
                    </div>
                </div>

                <div className="flex items-center gap-3 bg-slate-50 dark:bg-zinc-800/50 p-1.5 rounded-2xl border border-slate-100 dark:border-zinc-800">
                    {['dashboard', 'items', 'movements', 'loans', 'assets', 'donations'].map((t) => (
                        <button
                            key={t}
                            onClick={() => navigate(`/therastock/${t}`)}
                            className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all ${tab === t
                                ? 'bg-white dark:bg-zinc-800 text-primary shadow-sm border border-slate-100 dark:border-zinc-700'
                                : 'text-slate-400 hover:text-slate-600'
                                }`}
                        >
                            {t === 'dashboard' ? 'Início' :
                                t === 'items' ? 'Itens' :
                                    t === 'movements' ? 'Movimentos' :
                                        t === 'loans' ? 'Empréstimos' :
                                            t === 'assets' ? 'Patrimônio' : 'Doações'}
                        </button>
                    ))}
                </div>
            </header>

            {/* Content Tabs */}
            {tab === 'dashboard' && (
                <div className="space-y-8">
                    {/* Stats Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                        {stats.map((s, i) => (
                            <div key={i} className="bg-white dark:bg-zinc-900 p-6 rounded-3xl border border-slate-100 dark:border-zinc-800 shadow-sm flex items-center gap-4 hover:scale-[1.02] transition-transform">
                                <div className={`size-12 rounded-2xl flex items-center justify-center bg-${s.color}-50 text-${s.color}-600`}>
                                    <span className="material-symbols-outlined text-2xl">{s.icon}</span>
                                </div>
                                <div className="min-w-0">
                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-tighter leading-none mb-1">{s.label}</p>
                                    <p className="text-2xl font-black text-slate-800 dark:text-zinc-100 truncate">{s.value}</p>
                                </div>
                            </div>
                        ))}
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                        {/* Stock Alerts */}
                        <div className="bg-white dark:bg-zinc-900 rounded-[32px] border border-slate-100 dark:border-zinc-800 overflow-hidden">
                            <div className="p-6 border-b border-slate-50 dark:border-zinc-800 flex justify-between items-center bg-slate-50/50">
                                <h3 className="font-bold text-slate-800 dark:text-zinc-200 flex items-center gap-2">
                                    <span className="material-symbols-outlined text-amber-500">warning</span> Alertas de Reposição
                                </h3>
                            </div>
                            <div className="p-4 space-y-3">
                                {items.filter(i => i.current_quantity <= i.min_quantity).length === 0 ? (
                                    <p className="text-center py-10 text-slate-400 text-sm italic">Tudo em dia com o estoque.</p>
                                ) : (
                                    items.filter(i => i.current_quantity <= i.min_quantity).map(i => (
                                        <div key={i.id} className="flex justify-between items-center p-3 bg-amber-50/30 dark:bg-amber-500/5 rounded-2xl border border-amber-100/50">
                                            <div>
                                                <p className="font-bold text-slate-800 dark:text-zinc-200 text-sm uppercase">{i.name}</p>
                                                <p className="text-[10px] text-amber-600 font-bold uppercase">Crítico: {i.current_quantity} / {i.min_quantity} {i.unit}</p>
                                            </div>
                                            <button
                                                onClick={() => {
                                                    setNewMovement({ ...newMovement, item_id: i.id, type: 'ENTRADA' });
                                                    setIsMovementModalOpen(true);
                                                }}
                                                className="px-4 py-2 bg-white dark:bg-zinc-800 text-amber-600 rounded-xl text-[10px] font-black uppercase shadow-sm border border-amber-100"
                                            >
                                                Comprar / Entrada
                                            </button>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>

                        {/* Recent Movements */}
                        <div className="bg-white dark:bg-zinc-900 rounded-[32px] border border-slate-100 dark:border-zinc-800 overflow-hidden">
                            <div className="p-6 border-b border-slate-50 dark:border-zinc-800 flex justify-between items-center bg-slate-50/50">
                                <h3 className="font-bold text-slate-800 dark:text-zinc-200 flex items-center gap-2">
                                    <span className="material-symbols-outlined text-blue-500">history</span> Últimas Movimentações
                                </h3>
                                <button onClick={() => navigate('/therastock/movements')} className="text-[10px] font-black text-primary px-3 py-1 bg-primary/5 rounded-full hover:bg-primary/10 transition-colors uppercase">Ver Tudo</button>
                            </div>
                            <div className="p-4 space-y-3">
                                {movements.slice(0, 5).map(m => (
                                    <div key={m.id} className="flex items-center gap-3 p-3 hover:bg-slate-50 dark:hover:bg-zinc-800/50 rounded-2xl transition-all border border-transparent hover:border-slate-100">
                                        <div className={`size-10 rounded-xl flex items-center justify-center shrink-0 ${m.type === 'ENTRADA' ? 'bg-emerald-50 text-emerald-600' :
                                            m.type === 'SAIDA' ? 'bg-red-50 text-red-600' : 'bg-blue-50 text-blue-600'
                                            }`}>
                                            <span className="material-symbols-outlined text-lg">{m.type === 'ENTRADA' ? 'arrow_downward' : 'arrow_upward'}</span>
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <div className="flex justify-between items-start">
                                                <p className="text-sm font-bold text-slate-800 dark:text-zinc-200 truncate uppercase tracking-tighter">{m.item?.name}</p>
                                                <p className="text-[10px] font-black text-slate-400">{new Date(m.created_at).toLocaleDateString()}</p>
                                            </div>
                                            <p className="text-[10px] text-slate-500 font-medium">
                                                {m.type} • {m.quantity} {m.item?.unit} • Por {m.profile?.full_name}
                                            </p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {tab === 'items' && (
                <div className="space-y-6">
                    <div className="flex justify-between items-center">
                        <h2 className="text-2xl font-black text-slate-800 dark:text-zinc-100 uppercase tracking-tighter">Catálogo de Itens</h2>
                        <button
                            onClick={() => setIsItemModalOpen(true)}
                            className="bg-primary hover:bg-primary/90 text-white px-6 py-3 rounded-2xl flex items-center gap-2 text-sm font-black transition-all shadow-lg active:scale-95 uppercase tracking-widest"
                        >
                            <span className="material-symbols-outlined">add</span> Novo Item
                        </button>
                    </div>

                    <div className="bg-white dark:bg-zinc-900 rounded-[40px] border border-slate-100 dark:border-zinc-800 shadow-sm overflow-hidden">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="bg-slate-50/50 dark:bg-zinc-800/50">
                                    <th className="p-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Item / Categoria</th>
                                    <th className="p-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Saldo Atual</th>
                                    <th className="p-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Segurança (Mín.)</th>
                                    <th className="p-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Status</th>
                                    <th className="p-6 text-right text-[10px] font-black text-slate-400 uppercase tracking-widest">Ações</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-50 dark:divide-zinc-800">
                                {items.map(i => (
                                    <tr key={i.id} className="group hover:bg-slate-50/50 dark:hover:bg-zinc-800/30 transition-colors">
                                        <td className="p-6">
                                            <div className="flex items-center gap-4">
                                                <div className="size-12 bg-slate-50 dark:bg-zinc-800 rounded-2xl flex items-center justify-center text-slate-400 group-hover:bg-white transition-colors">
                                                    <span className="material-symbols-outlined text-xl">
                                                        {i.category === 'ALIMENTO' ? 'restaurant' :
                                                            i.category === 'FERRAMENTA' ? 'construction' :
                                                                i.category === 'HIGIENE' ? 'soap' : 'package_2'}
                                                    </span>
                                                </div>
                                                <div>
                                                    <p className="font-bold text-slate-800 dark:text-zinc-200 uppercase tracking-tighter">{i.name}</p>
                                                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">{i.category}</p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="p-6">
                                            <div className="flex items-center gap-2">
                                                <span className={`text-lg font-black ${i.current_quantity <= i.min_quantity ? 'text-amber-600' : 'text-slate-800 dark:text-zinc-100'}`}>
                                                    {i.current_quantity}
                                                </span>
                                                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{i.unit}</span>
                                            </div>
                                        </td>
                                        <td className="p-6">
                                            <p className="text-sm font-bold text-slate-400">{i.min_quantity} {i.unit}</p>
                                        </td>
                                        <td className="p-6">
                                            <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest border ${i.current_quantity === 0 ? 'bg-red-50 text-red-600 border-red-100' :
                                                i.current_quantity <= i.min_quantity ? 'bg-amber-50 text-amber-600 border-amber-100' :
                                                    'bg-emerald-50 text-emerald-600 border-emerald-100'
                                                }`}>
                                                {i.current_quantity === 0 ? 'Zerado' :
                                                    i.current_quantity <= i.min_quantity ? 'Crítico' : 'Estável'}
                                            </span>
                                        </td>
                                        <td className="p-6 text-right">
                                            <div className="flex justify-end gap-2">
                                                <button
                                                    onClick={() => {
                                                        setNewMovement({ ...newMovement, item_id: i.id, type: 'ENTRADA' });
                                                        setIsMovementModalOpen(true);
                                                    }}
                                                    className="size-9 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center hover:bg-emerald-100 transition-colors border border-emerald-100" title="Entrada"
                                                >
                                                    <span className="material-symbols-outlined text-lg">add</span>
                                                </button>
                                                <button
                                                    onClick={() => {
                                                        setNewMovement({ ...newMovement, item_id: i.id, type: 'SAIDA' });
                                                        setIsMovementModalOpen(true);
                                                    }}
                                                    className="size-9 bg-red-50 text-red-600 rounded-xl flex items-center justify-center hover:bg-red-100 transition-colors border border-red-100" title="Saída"
                                                >
                                                    <span className="material-symbols-outlined text-lg">remove</span>
                                                </button>
                                                {i.category === 'FERRAMENTA' && (
                                                    <button
                                                        onClick={() => {
                                                            setNewLoan({ ...newLoan, item_id: i.id });
                                                            setIsLoanModalOpen(true);
                                                        }}
                                                        className="size-9 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center hover:bg-indigo-100 transition-colors border border-indigo-100" title="Emprestar"
                                                    >
                                                        <span className="material-symbols-outlined text-lg">hand_gesture</span>
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {tab === 'loans' && (
                <div className="space-y-6">
                    <div className="flex justify-between items-center">
                        <h2 className="text-2xl font-black text-slate-800 dark:text-zinc-100 uppercase tracking-tighter">Empréstimos de Ferramentas</h2>
                        <button
                            onClick={() => setIsLoanModalOpen(true)}
                            className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3 rounded-2xl flex items-center gap-2 text-sm font-black transition-all shadow-lg active:scale-95 uppercase tracking-widest"
                        >
                            <span className="material-symbols-outlined">handshake</span> Novo Empréstimo
                        </button>
                    </div>

                    <div className="bg-white dark:bg-zinc-900 rounded-[40px] border border-slate-100 dark:border-zinc-800 shadow-sm overflow-hidden">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="bg-slate-50/50 dark:bg-zinc-800/50">
                                    <th className="p-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Ferramenta / Quem</th>
                                    <th className="p-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Retirada em</th>
                                    <th className="p-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Previsão Devolução</th>
                                    <th className="p-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Status</th>
                                    <th className="p-6 text-right text-[10px] font-black text-slate-400 uppercase tracking-widest">Ações</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-50 dark:divide-zinc-800">
                                {loans.length === 0 ? (
                                    <tr><td colSpan={5} className="p-20 text-center text-slate-400 italic">Nenhum empréstimo registrado.</td></tr>
                                ) : (
                                    loans.map(l => (
                                        <tr key={l.id} className="group hover:bg-slate-50/50 dark:hover:bg-zinc-800/30 transition-colors">
                                            <td className="p-6">
                                                <div className="flex items-center gap-4">
                                                    <div className="size-11 bg-slate-50 dark:bg-zinc-800 rounded-2xl flex items-center justify-center text-indigo-600">
                                                        <span className="material-symbols-outlined">construction</span>
                                                    </div>
                                                    <div>
                                                        <p className="font-bold text-slate-800 dark:text-zinc-200 uppercase tracking-tighter">{l.item?.name}</p>
                                                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">{l.borrower?.full_name}</p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="p-6 text-sm font-medium text-slate-500">
                                                {new Date(l.loaned_at).toLocaleDateString()} {new Date(l.loaned_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                            </td>
                                            <td className="p-6 text-sm font-medium text-slate-500">
                                                {l.expected_return_at ? new Date(l.expected_return_at).toLocaleDateString() : '---'}
                                            </td>
                                            <td className="p-6">
                                                <span className={`px-3 py-1 rounded-full text-[9px] font-bold uppercase tracking-widest border ${l.status === 'ABERTO' ? 'bg-amber-50 text-amber-600 border-amber-100' :
                                                    l.status === 'DEVOLVIDO' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' :
                                                        'bg-red-50 text-red-600 border-red-100'
                                                    }`}>
                                                    {l.status}
                                                </span>
                                            </td>
                                            <td className="p-6 text-right">
                                                {l.status === 'ABERTO' && (
                                                    <button
                                                        onClick={() => handleReturnLoan(l.id)}
                                                        className="px-4 py-2 bg-emerald-50 text-emerald-600 rounded-xl text-[10px] font-black uppercase shadow-sm border border-emerald-100 hover:bg-emerald-100 transition-all"
                                                    >
                                                        Receber Devolução
                                                    </button>
                                                )}
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {tab === 'assets' && (
                <div className="space-y-6">
                    <div className="flex justify-between items-center">
                        <h2 className="text-2xl font-black text-slate-800 dark:text-zinc-100 uppercase tracking-tighter">Gestão de Patrimônio</h2>
                        <button
                            onClick={() => setIsAssetModalOpen(true)}
                            className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-2xl flex items-center gap-2 text-sm font-black transition-all shadow-lg active:scale-95 uppercase tracking-widest"
                        >
                            <span className="material-symbols-outlined">qr_code_2</span> Novo Tombamento
                        </button>
                    </div>

                    <div className="bg-white dark:bg-zinc-900 rounded-[40px] border border-slate-100 dark:border-zinc-800 shadow-sm overflow-hidden">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="bg-slate-50/50 dark:bg-zinc-800/50">
                                    <th className="p-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Nº Tombo / Item</th>
                                    <th className="p-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Localização</th>
                                    <th className="p-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Aquisicao</th>
                                    <th className="p-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Status</th>
                                    <th className="p-6 text-right text-[10px] font-black text-slate-400 uppercase tracking-widest">Ações</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-50 dark:divide-zinc-800">
                                {assets.length === 0 ? (
                                    <tr><td colSpan={5} className="p-20 text-center text-slate-400 italic">Nenhum bem patrimonial registrado.</td></tr>
                                ) : (
                                    assets.map(a => (
                                        <tr key={a.id} className="group hover:bg-slate-50/50 dark:hover:bg-zinc-800/30 transition-colors">
                                            <td className="p-6">
                                                <div className="flex items-center gap-4">
                                                    <div className="size-11 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center font-black text-xs">
                                                        #{a.tag_number}
                                                    </div>
                                                    <div>
                                                        <p className="font-bold text-slate-800 dark:text-zinc-200 uppercase tracking-tighter">{a.item?.name}</p>
                                                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">S/N: {a.serial_number || '---'}</p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="p-6 text-sm font-bold text-slate-500 uppercase">{a.location || '---'}</td>
                                            <td className="p-6">
                                                <p className="text-sm font-black text-slate-800 dark:text-zinc-200">{a.acquisition_value ? `R$ ${a.acquisition_value.toFixed(2)}` : '---'}</p>
                                                <p className="text-[10px] text-slate-400 font-bold">{a.acquisition_date ? new Date(a.acquisition_date).toLocaleDateString() : '---'}</p>
                                            </td>
                                            <td className="p-6">
                                                <span className={`px-3 py-1 rounded-full text-[9px] font-bold uppercase tracking-widest border ${a.status === 'ATIVO' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' :
                                                        a.status === 'MANUTENCAO' ? 'bg-amber-50 text-amber-600 border-amber-100' :
                                                            'bg-red-50 text-red-600 border-red-100'
                                                    }`}>
                                                    {a.status}
                                                </span>
                                            </td>
                                            <td className="p-6 text-right">
                                                <button className="size-8 text-slate-400 hover:text-primary transition-colors">
                                                    <span className="material-symbols-outlined text-lg">edit</span>
                                                </button>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {tab === 'movements' && (
                <div className="space-y-6">
                    <div className="flex justify-between items-center">
                        <h2 className="text-2xl font-black text-slate-800 dark:text-zinc-100 uppercase tracking-tighter">Histórico de Movimentações</h2>
                        <button
                            onClick={() => setIsMovementModalOpen(true)}
                            className="bg-slate-800 hover:bg-slate-900 text-white px-6 py-3 rounded-2xl flex items-center gap-2 text-sm font-black transition-all shadow-lg active:scale-95 uppercase tracking-widest"
                        >
                            <span className="material-symbols-outlined">sync_alt</span> Ajuste de Estoque
                        </button>
                    </div>

                    <div className="bg-white dark:bg-zinc-900 rounded-[40px] border border-slate-100 dark:border-zinc-800 shadow-sm overflow-hidden">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="bg-slate-50/50 dark:bg-zinc-800/50">
                                    <th className="p-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Data / Hora</th>
                                    <th className="p-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Operação / Item</th>
                                    <th className="p-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Qtd.</th>
                                    <th className="p-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Motivo / Responsável</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-50 dark:divide-zinc-800">
                                {movements.map(m => (
                                    <tr key={m.id} className="group hover:bg-slate-50/50 dark:hover:bg-zinc-800/30 transition-colors">
                                        <td className="p-6">
                                            <p className="text-xs font-bold text-slate-800 dark:text-zinc-200">{new Date(m.created_at).toLocaleDateString()}</p>
                                            <p className="text-[10px] text-slate-400 font-bold">{new Date(m.created_at).toLocaleTimeString()}</p>
                                        </td>
                                        <td className="p-6">
                                            <div className="flex items-center gap-3">
                                                <div className={`size-8 rounded-lg flex items-center justify-center ${m.type === 'ENTRADA' ? 'bg-emerald-50 text-emerald-600' :
                                                        m.type === 'SAIDA' ? 'bg-red-50 text-red-600' : 'bg-blue-50 text-blue-600'
                                                    }`}>
                                                    <span className="material-symbols-outlined text-sm">{m.type === 'ENTRADA' ? 'add' : 'remove'}</span>
                                                </div>
                                                <div>
                                                    <p className="text-sm font-black text-slate-800 dark:text-zinc-200 uppercase tracking-tighter">{m.item?.name}</p>
                                                    <p className="text-[9px] font-black uppercase text-slate-400">{m.type}</p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="p-6">
                                            <p className={`text-sm font-black ${m.type === 'ENTRADA' ? 'text-emerald-600' : 'text-red-500'}`}>
                                                {m.type === 'ENTRADA' ? '+' : '-'}{m.quantity}
                                            </p>
                                        </td>
                                        <td className="p-6">
                                            <p className="text-xs text-slate-600 dark:text-zinc-400 font-medium">{m.reason || 'Sem observação'}</p>
                                            <p className="text-[10px] font-black text-primary uppercase mt-1">{m.profile?.full_name}</p>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {tab === 'donations' && (
                <div className="space-y-6">
                    <div className="flex justify-between items-center">
                        <h2 className="text-2xl font-black text-slate-800 dark:text-zinc-100 uppercase tracking-tighter">Registro de Doações</h2>
                        <button
                            onClick={() => setIsDonationModalOpen(true)}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-3 rounded-2xl flex items-center gap-2 text-sm font-black transition-all shadow-lg active:scale-95 uppercase tracking-widest"
                        >
                            <span className="material-symbols-outlined">volunteer_activism</span> Registrar Doação
                        </button>
                    </div>

                    <div className="bg-white dark:bg-zinc-900 rounded-[40px] border border-slate-100 dark:border-zinc-800 shadow-sm overflow-hidden">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="bg-slate-50/50 dark:bg-zinc-800/50">
                                    <th className="p-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Doador</th>
                                    <th className="p-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Item / Quantidade</th>
                                    <th className="p-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Data</th>
                                    <th className="p-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Descrição</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-50 dark:divide-zinc-800">
                                {donations.length === 0 ? (
                                    <tr><td colSpan={4} className="p-20 text-center text-slate-400 italic">Nenhuma doação registrada.</td></tr>
                                ) : (
                                    donations.map(d => (
                                        <tr key={d.id} className="group hover:bg-slate-50/50 dark:hover:bg-zinc-800/30 transition-colors">
                                            <td className="p-6">
                                                <p className="font-bold text-slate-800 dark:text-zinc-200 uppercase tracking-tighter">{d.donor_name || 'Anônimo'}</p>
                                                <p className="text-[10px] text-slate-400 font-bold">{d.donor_contact || 'Sem contato'}</p>
                                            </td>
                                            <td className="p-6">
                                                <p className="text-sm font-black text-emerald-600">+{d.movement?.quantity} {d.movement?.item?.name}</p>
                                            </td>
                                            <td className="p-6 text-xs font-bold text-slate-500">
                                                {new Date(d.received_at).toLocaleDateString()}
                                            </td>
                                            <td className="p-6 text-xs text-slate-500 italic max-w-xs">{d.description || '---'}</td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* Modals Implementations */}
            {isItemModalOpen && (
                <div className="fixed inset-0 bg-slate-900/40 dark:bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
                    <div className="bg-white dark:bg-zinc-900 w-full max-w-lg rounded-[40px] shadow-2xl border border-slate-100 dark:border-zinc-800 p-8 space-y-6 animate-in zoom-in-95 duration-200">
                        <header className="flex justify-between items-center">
                            <h2 className="text-2xl font-black text-slate-800 dark:text-zinc-100 uppercase tracking-tighter">Novo Item no Catálogo</h2>
                            <button onClick={() => setIsItemModalOpen(false)} className="size-10 bg-slate-50 rounded-full flex items-center justify-center text-slate-400 hover:text-red-500 transition-colors"><span className="material-symbols-outlined">close</span></button>
                        </header>

                        <div className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div className="col-span-2 space-y-1.5">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Nome do Item</label>
                                    <input
                                        type="text"
                                        value={newItem.name}
                                        onChange={e => setNewItem({ ...newItem, name: e.target.value })}
                                        className="w-full bg-slate-50 dark:bg-zinc-800/50 border border-slate-100 dark:border-zinc-800 rounded-2xl p-4 text-sm focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                                        placeholder="Ex: Arroz Tipo 1, Martelo 2kg..."
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Categoria</label>
                                    <select
                                        value={newItem.category}
                                        onChange={e => setNewItem({ ...newItem, category: e.target.value })}
                                        className="w-full bg-slate-50 dark:bg-zinc-800/50 border border-slate-100 dark:border-zinc-800 rounded-2xl p-4 text-sm outline-none"
                                    >
                                        <option value="SUPRIMENTO">Suprimento</option>
                                        <option value="FERRAMENTA">Ferramenta</option>
                                        <option value="PATRIMONIO">Patrimônio</option>
                                        <option value="ALIMENTO">Alimento</option>
                                        <option value="HIGIENE">Higiene</option>
                                        <option value="ESCRITORIO">Escritório</option>
                                        <option value="OUTROS">Outros</option>
                                    </select>
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Unid. Medida</label>
                                    <input
                                        type="text"
                                        value={newItem.unit}
                                        onChange={e => setNewItem({ ...newItem, unit: e.target.value })}
                                        className="w-full bg-slate-50 dark:bg-zinc-800/50 border border-slate-100 dark:border-zinc-800 rounded-2xl p-4 text-sm outline-none"
                                        placeholder="Ex: KG, UNID, L..."
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Estoque Mínimo</label>
                                    <input
                                        type="number"
                                        value={newItem.min_quantity}
                                        onChange={e => setNewItem({ ...newItem, min_quantity: Number(e.target.value) })}
                                        className="w-full bg-slate-50 dark:bg-zinc-800/50 border border-slate-100 dark:border-zinc-800 rounded-2xl p-4 text-sm outline-none"
                                    />
                                </div>
                                <div className="flex items-center gap-2 pt-6">
                                    <input
                                        type="checkbox"
                                        checked={newItem.is_asset}
                                        onChange={e => setNewItem({ ...newItem, is_asset: e.target.checked })}
                                        className="size-5 rounded-lg accent-primary"
                                    />
                                    <span className="text-xs font-bold text-slate-600 uppercase tracking-tighter">É Patrimônio?</span>
                                </div>
                            </div>
                            <button
                                onClick={handleAddItem}
                                className="w-full bg-primary py-4 rounded-2xl text-white text-sm font-black uppercase tracking-widest shadow-lg hover:shadow-primary/20 transition-all active:scale-[0.98]"
                            >
                                Salvar Item
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {isMovementModalOpen && (
                <div className="fixed inset-0 bg-slate-900/40 dark:bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
                    <div className="bg-white dark:bg-zinc-900 w-full max-w-lg rounded-[40px] shadow-2xl border border-slate-100 dark:border-zinc-800 p-8 space-y-6 animate-in zoom-in-95 duration-200">
                        <header className="flex justify-between items-center">
                            <h2 className="text-2xl font-black text-slate-800 dark:text-zinc-100 uppercase tracking-tighter">
                                {newMovement.type === 'ENTRADA' ? 'Entrada de Mercadoria' : 'Saída / Baixa'}
                            </h2>
                            <button onClick={() => setIsMovementModalOpen(false)} className="size-10 bg-slate-50 rounded-full flex items-center justify-center text-slate-400"><span className="material-symbols-outlined">close</span></button>
                        </header>

                        <div className="space-y-4">
                            <div className="space-y-1.5">
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Item Selecionado</label>
                                <select
                                    value={newMovement.item_id}
                                    onChange={e => setNewMovement({ ...newMovement, item_id: e.target.value })}
                                    className="w-full bg-slate-50 dark:bg-zinc-800/50 border border-slate-100 dark:border-zinc-800 rounded-2xl p-4 text-sm outline-none"
                                    disabled={!!newMovement.item_id && items.find(i => i.id === newMovement.item_id)}
                                >
                                    <option value="">Selecione um item...</option>
                                    {items.map(i => <option key={i.id} value={i.id}>{i.name} (Atual: {i.current_quantity} {i.unit})</option>)}
                                </select>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-1.5">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Quantidade</label>
                                    <input
                                        type="number"
                                        value={newMovement.quantity}
                                        onChange={e => setNewMovement({ ...newMovement, quantity: Number(e.target.value) })}
                                        className="w-full bg-slate-50 dark:bg-zinc-800/50 border border-slate-100 dark:border-zinc-800 rounded-2xl p-4 text-sm outline-none"
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Motivo / DOC</label>
                                    <input
                                        type="text"
                                        value={newMovement.reason}
                                        onChange={e => setNewMovement({ ...newMovement, reason: e.target.value })}
                                        className="w-full bg-slate-50 dark:bg-zinc-800/50 border border-slate-100 dark:border-zinc-800 rounded-2xl p-4 text-sm outline-none"
                                        placeholder="NF, Requisição..."
                                    />
                                </div>
                            </div>
                            <button
                                onClick={handleAddMovement}
                                className={`w-full py-4 rounded-2xl text-white text-sm font-black uppercase tracking-widest shadow-lg transition-all active:scale-[0.98] ${newMovement.type === 'ENTRADA' ? 'bg-emerald-600 shadow-emerald-200' : 'bg-red-600 shadow-red-200'
                                    }`}
                            >
                                Confirmar {newMovement.type === 'ENTRADA' ? 'Entrada' : 'Saída'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {isLoanModalOpen && (
                <div className="fixed inset-0 bg-slate-900/40 dark:bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
                    <div className="bg-white dark:bg-zinc-900 w-full max-w-lg rounded-[40px] shadow-2xl border border-slate-100 dark:border-zinc-800 p-8 space-y-6 animate-in zoom-in-95 duration-200">
                        <header className="flex justify-between items-center">
                            <h2 className="text-2xl font-black text-slate-800 dark:text-zinc-100 uppercase tracking-tighter">Empréstimo de Ferramenta</h2>
                            <button onClick={() => setIsLoanModalOpen(false)} className="size-10 bg-slate-50 rounded-full flex items-center justify-center text-slate-400"><span className="material-symbols-outlined">close</span></button>
                        </header>

                        <div className="space-y-4">
                            <div className="space-y-1.5">
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Ferramenta</label>
                                <select
                                    value={newLoan.item_id}
                                    onChange={e => setNewLoan({ ...newLoan, item_id: e.target.value })}
                                    className="w-full bg-slate-50 dark:bg-zinc-800/50 border border-slate-100 dark:border-zinc-800 rounded-2xl p-4 text-sm outline-none"
                                >
                                    <option value="">Selecione...</option>
                                    {items.filter(i => i.category === 'FERRAMENTA').map(i => <option key={i.id} value={i.id}>{i.name} (Saldo: {i.current_quantity})</option>)}
                                </select>
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Retirado por</label>
                                <select
                                    value={newLoan.borrower_id}
                                    onChange={e => setNewLoan({ ...newLoan, borrower_id: e.target.value })}
                                    className="w-full bg-slate-50 dark:bg-zinc-800/50 border border-slate-100 dark:border-zinc-800 rounded-2xl p-4 text-sm outline-none"
                                >
                                    <option value="">Selecione Usuário...</option>
                                    {profiles.map(p => <option key={p.id} value={p.id}>{p.full_name}</option>)}
                                </select>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-1.5">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Previsão Devolução</label>
                                    <input
                                        type="date"
                                        value={newLoan.expected_return_at}
                                        onChange={e => setNewLoan({ ...newLoan, expected_return_at: e.target.value })}
                                        className="w-full bg-slate-50 dark:bg-zinc-800/50 border border-slate-100 dark:border-zinc-800 rounded-2xl p-4 text-sm outline-none"
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Estado da Ferramenta</label>
                                    <input
                                        type="text"
                                        value={newLoan.condition_before}
                                        onChange={e => setNewLoan({ ...newLoan, condition_before: e.target.value })}
                                        className="w-full bg-slate-50 dark:bg-zinc-800/50 border border-slate-100 dark:border-zinc-800 rounded-2xl p-4 text-sm outline-none"
                                        placeholder="Ex: Novo, Usado..."
                                    />
                                </div>
                            </div>
                            <button
                                onClick={async () => {
                                    if (!newLoan.item_id || !newLoan.borrower_id) return;
                                    const { error } = await supabase.from('stock_loans').insert([{ ...newLoan, company_id: selectedCompany?.id }]);
                                    if (!error) {
                                        setIsLoanModalOpen(false);
                                        fetchData();
                                    }
                                }}
                                className="w-full bg-indigo-600 py-4 rounded-2xl text-white text-sm font-black uppercase tracking-widest shadow-lg active:scale-[0.98]"
                            >
                                Registrar Empréstimo
                            </button>
                        </div>
                    </div>
                </div>
            )}
            {isAssetModalOpen && (
                <div className="fixed inset-0 bg-slate-900/40 dark:bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
                    <div className="bg-white dark:bg-zinc-900 w-full max-w-lg rounded-[40px] shadow-2xl border border-slate-100 dark:border-zinc-800 p-8 space-y-6 animate-in zoom-in-95 duration-200">
                        <header className="flex justify-between items-center">
                            <h2 className="text-2xl font-black text-slate-800 dark:text-zinc-100 uppercase tracking-tighter">Novo Tombamento Patrimonial</h2>
                            <button onClick={() => setIsAssetModalOpen(false)} className="size-10 bg-slate-50 rounded-full flex items-center justify-center text-slate-400"><span className="material-symbols-outlined">close</span></button>
                        </header>

                        <div className="space-y-4">
                            <div className="space-y-1.5">
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Vincular ao Item do Catálogo</label>
                                <select
                                    value={newAsset.item_id}
                                    onChange={e => setNewAsset({ ...newAsset, item_id: e.target.value })}
                                    className="w-full bg-slate-50 dark:bg-zinc-800/50 border border-slate-100 dark:border-zinc-800 rounded-2xl p-4 text-sm outline-none"
                                >
                                    <option value="">Selecione...</option>
                                    {items.filter(i => i.is_asset).map(i => <option key={i.id} value={i.id}>{i.name}</option>)}
                                </select>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-1.5">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Nº Tombo (Etiqueta)</label>
                                    <input
                                        type="text"
                                        value={newAsset.tag_number}
                                        onChange={e => setNewAsset({ ...newAsset, tag_number: e.target.value })}
                                        className="w-full bg-slate-50 dark:bg-zinc-800/50 border border-slate-100 dark:border-zinc-800 rounded-2xl p-4 text-sm outline-none"
                                        placeholder="Ex: PAT-001"
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Nº Serial / Chassi</label>
                                    <input
                                        type="text"
                                        value={newAsset.serial_number}
                                        onChange={e => setNewAsset({ ...newAsset, serial_number: e.target.value })}
                                        className="w-full bg-slate-50 dark:bg-zinc-800/50 border border-slate-100 dark:border-zinc-800 rounded-2xl p-4 text-sm outline-none"
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Localização Física</label>
                                    <input
                                        type="text"
                                        value={newAsset.location}
                                        onChange={e => setNewAsset({ ...newAsset, location: e.target.value })}
                                        className="w-full bg-slate-50 dark:bg-zinc-800/50 border border-slate-100 dark:border-zinc-800 rounded-2xl p-4 text-sm outline-none"
                                        placeholder="Ex: Sala de Reunião"
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Valor de Aquisição</label>
                                    <input
                                        type="number"
                                        value={newAsset.acquisition_value}
                                        onChange={e => setNewAsset({ ...newAsset, acquisition_value: Number(e.target.value) })}
                                        className="w-full bg-slate-50 dark:bg-zinc-800/50 border border-slate-100 dark:border-zinc-800 rounded-2xl p-4 text-sm outline-none"
                                    />
                                </div>
                            </div>
                            <button
                                onClick={async () => {
                                    if (!newAsset.item_id || !newAsset.tag_number) return;
                                    const { error } = await supabase.from('stock_assets').insert([{ ...newAsset, company_id: selectedCompany?.id }]);
                                    if (!error) {
                                        setIsAssetModalOpen(false);
                                        fetchData();
                                    }
                                }}
                                className="w-full bg-blue-600 py-4 rounded-2xl text-white text-sm font-black uppercase tracking-widest shadow-lg active:scale-[0.98]"
                            >
                                Salvar Patrimônio
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {isDonationModalOpen && (
                <div className="fixed inset-0 bg-slate-900/40 dark:bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
                    <div className="bg-white dark:bg-zinc-900 w-full max-w-lg rounded-[40px] shadow-2xl border border-slate-100 dark:border-zinc-800 p-8 space-y-6 animate-in zoom-in-95 duration-200">
                        <header className="flex justify-between items-center">
                            <h2 className="text-2xl font-black text-slate-800 dark:text-zinc-100 uppercase tracking-tighter">Registrar Nova Doação</h2>
                            <button onClick={() => setIsDonationModalOpen(false)} className="size-10 bg-slate-50 rounded-full flex items-center justify-center text-slate-400"><span className="material-symbols-outlined">close</span></button>
                        </header>

                        <div className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-1.5">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Doador (Nome)</label>
                                    <input
                                        type="text"
                                        id="donor_name"
                                        className="w-full bg-slate-50 dark:bg-zinc-800/50 border border-slate-100 dark:border-zinc-800 rounded-2xl p-4 text-sm outline-none"
                                        placeholder="Ex: João Silva"
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Contato</label>
                                    <input
                                        type="text"
                                        id="donor_contact"
                                        className="w-full bg-slate-50 dark:bg-zinc-800/50 border border-slate-100 dark:border-zinc-800 rounded-2xl p-4 text-sm outline-none"
                                    />
                                </div>
                                <div className="col-span-2 space-y-1.5">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Item Doado</label>
                                    <select
                                        id="donation_item_id"
                                        className="w-full bg-slate-50 dark:bg-zinc-800/50 border border-slate-100 dark:border-zinc-800 rounded-2xl p-4 text-sm outline-none"
                                    >
                                        <option value="">Selecione do catálogo...</option>
                                        {items.map(i => <option key={i.id} value={i.id}>{i.name}</option>)}
                                    </select>
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Quantidade</label>
                                    <input
                                        type="number"
                                        id="donation_qty"
                                        className="w-full bg-slate-50 dark:bg-zinc-800/50 border border-slate-100 dark:border-zinc-800 rounded-2xl p-4 text-sm outline-none"
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Observação</label>
                                    <input
                                        type="text"
                                        id="donation_obs"
                                        className="w-full bg-slate-50 dark:bg-zinc-800/50 border border-slate-100 dark:border-zinc-800 rounded-2xl p-4 text-sm outline-none"
                                    />
                                </div>
                            </div>
                            <button
                                onClick={async () => {
                                    const donor = (document.getElementById('donor_name') as HTMLInputElement).value;
                                    const contact = (document.getElementById('donor_contact') as HTMLInputElement).value;
                                    const itemId = (document.getElementById('donation_item_id') as HTMLSelectElement).value;
                                    const qty = Number((document.getElementById('donation_qty') as HTMLInputElement).value);
                                    const obs = (document.getElementById('donation_obs') as HTMLInputElement).value;

                                    if (!itemId || qty <= 0) return;

                                    // 1. Create movement
                                    const { data: mData, error: mError } = await supabase.from('stock_movements').insert([{
                                        item_id: itemId,
                                        type: 'DOACAO',
                                        quantity: qty,
                                        reason: `Doação recebida de ${donor}`,
                                        company_id: selectedCompany?.id,
                                        created_by: user?.id
                                    }]).select().single();

                                    if (!mError && mData) {
                                        // 2. Create donation record
                                        await supabase.from('stock_donations').insert([{
                                            company_id: selectedCompany?.id,
                                            donor_name: donor,
                                            donor_contact: contact,
                                            description: obs,
                                            movement_id: mData.id
                                        }]);

                                        setIsDonationModalOpen(false);
                                        fetchData();
                                    }
                                }}
                                className="w-full bg-emerald-600 py-4 rounded-2xl text-white text-sm font-black uppercase tracking-widest shadow-lg active:scale-[0.98]"
                            >
                                Finalizar Doação
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default TheraStockPage;
