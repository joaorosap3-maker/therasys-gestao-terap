import React, { useState, useEffect } from 'react';
import { supabase } from '../services/supabaseClient';
import { useAuth } from '../contexts/AuthContext';
import { useCompany } from '../contexts/CompanyContext';
import { useParams, useNavigate } from 'react-router-dom';

// Using Any for now since types are not yet updated in types.ts
interface Belonging {
    id: string;
    owner: { full_name: string };
    type: string;
    description: string;
    quantity: number;
    condition: string;
    status: string;
    location: { name: string };
    created_at: string;
}

const TheraSafePage: React.FC = () => {
    const { user } = useAuth();
    const { selectedCompany } = useCompany();
    const { tab = 'items' } = useParams<{ tab: string }>();
    const navigate = useNavigate();

    const [loading, setLoading] = useState(true);
    const [belongings, setBelongings] = useState<Belonging[]>([]);
    const [movements, setMovements] = useState<any[]>([]);
    const [users, setUsers] = useState<any[]>([]);
    const [locations, setLocations] = useState<any[]>([]);
    const [isModalOpen, setIsModalOpen] = useState(false);

    // Form State
    const [newBelonging, setNewBelonging] = useState({
        owner_id: '',
        type: '',
        description: '',
        quantity: 1,
        condition: 'usado',
        location_id: ''
    });

    useEffect(() => {
        if (selectedCompany) {
            fetchData();
        }
    }, [selectedCompany, tab]);

    const fetchData = async () => {
        setLoading(true);
        try {
            if (tab === 'items' || tab === 'movements') {
                const { data: bData, error: bError } = await supabase
                    .from('belongings')
                    .select(`
                        *,
                        owner:profiles!belongings_owner_id_fkey(full_name),
                        location:belongings_locations(name)
                    `)
                    .eq('company_id', selectedCompany?.id)
                    .order('created_at', { ascending: false });

                if (bError) console.error('Error fetching belongings:', bError);
                if (bData) setBelongings(bData as any[]);
            }

            if (tab === 'movements') {
                const { data: mData, error: mError } = await supabase
                    .from('belongings_movements')
                    .select(`
                        *,
                        belonging:belongings(type, owner:profiles!belongings_owner_id_fkey(full_name)),
                        performer:profiles(full_name)
                    `)
                    .eq('company_id', selectedCompany?.id)
                    .order('created_at', { ascending: false });

                if (mError) {
                    console.error('Error fetching movements:', mError);
                    // Fallback
                    const { data: mData2 } = await supabase
                        .from('belongings_movements')
                        .select(`
                            *,
                            belonging:belongings(type, owner:profiles(full_name)),
                            performer:profiles(full_name)
                        `)
                        .eq('company_id', selectedCompany?.id)
                        .order('created_at', { ascending: false });
                    if (mData2) setMovements(mData2);
                } else if (mData) {
                    setMovements(mData);
                }
            }

            // Always fetch users and locations for the modal
            const { data: uData } = await supabase
                .from('profiles')
                .select('id, full_name')
                .eq('company_id', selectedCompany?.id)
                .order('full_name');
            if (uData) setUsers(uData);

            const { data: lData } = await supabase
                .from('belongings_locations')
                .select('id, name')
                .eq('company_id', selectedCompany?.id)
                .order('name');
            if (lData) setLocations(lData);

        } catch (err) {
            console.error('Error fetching SafeTrack data:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newBelonging.location_id) {
            alert('A seleção da Gaveta/Local Físico é obrigatória!');
            return;
        }

        try {
            // 1. Insert Belonging
            const { data: bData, error: bError } = await supabase
                .from('belongings')
                .insert([{
                    ...newBelonging,
                    company_id: selectedCompany?.id,
                    receiver_id: user?.id,
                    status: 'guardado'
                }])
                .select()
                .single();

            if (bError) throw bError;

            // 2. Log Movement (Entry)
            if (bData) {
                const { error: mError } = await supabase
                    .from('belongings_movements')
                    .insert([{
                        belonging_id: bData.id,
                        company_id: selectedCompany?.id,
                        type: 'entrada',
                        performer_id: user?.id,
                        reason: 'Entrada inicial no cofre.'
                    }]);

                if (mError) console.error('Erro ao gerar log de movimento:', mError);
            }

            alert('Item guardado com sucesso!');
            setIsModalOpen(false);
            setNewBelonging({
                owner_id: '',
                type: '',
                description: '',
                quantity: 1,
                condition: 'usado',
                location_id: ''
            });
            fetchData();
        } catch (err: any) {
            alert('Erro ao salvar item: ' + err.message);
        }
    };

    const handleMovementAction = async (belongingId: string, type: 'saida_temporaria' | 'devolucao' | 'entrada_retorno') => {
        const confirmMsg = type === 'saida_temporaria'
            ? 'Confirmar retirada temporária do item?'
            : type === 'entrada_retorno'
                ? 'Confirmar retorno do item ao cofre?'
                : 'Confirmar devolução definitiva do item ao proprietário?';

        if (!confirmMsg) return; // Support for prompt-less calls if needed, but here we always want confirm
        if (!window.confirm(confirmMsg)) return;

        try {
            let newStatus = '';
            let reason = '';

            switch (type) {
                case 'saida_temporaria':
                    newStatus = 'retirado_temporariamente';
                    reason = 'Retirada temporária para uso.';
                    break;
                case 'entrada_retorno':
                    newStatus = 'guardado';
                    reason = 'Item retornou ao cofre após retirada temporária.';
                    break;
                case 'devolucao':
                    newStatus = 'devolvido';
                    reason = 'Devolução final e encerramento da custódia.';
                    break;
            }

            // 1. Update belonging status
            const { error: bError } = await supabase
                .from('belongings')
                .update({ status: newStatus })
                .eq('id', belongingId);

            if (bError) throw bError;

            // 2. Log movement
            let dbType = 'entrada';
            if (type === 'saida_temporaria') dbType = 'retirada';
            if (type === 'devolucao') dbType = 'devolucao';

            const { error: mError } = await supabase
                .from('belongings_movements')
                .insert([{
                    belonging_id: belongingId,
                    company_id: selectedCompany?.id,
                    type: dbType,
                    performer_id: user?.id,
                    reason: reason
                }]);

            if (mError) throw mError;

            alert(`Operação realizada com sucesso!`);
            fetchData();
        } catch (err: any) {
            alert('Erro ao processar movimento: ' + err.message);
        }
    };

    const handleAddLocation = async () => {
        const name = prompt('Nome da Gaveta / Local (ex: Gaveta 01, Armário A):');
        if (!name) return;

        try {
            const { error } = await supabase.from('belongings_locations').insert([{
                name,
                company_id: selectedCompany?.id
            }]);
            if (error) throw error;
            fetchData();
        } catch (err: any) {
            alert('Erro ao criar local: ' + err.message);
        }
    };

    const handleEditLocation = async (id: string, currentName: string) => {
        const newName = prompt('Novo nome para o local:', currentName);
        if (!newName || newName === currentName) return;

        try {
            const { error } = await supabase
                .from('belongings_locations')
                .update({ name: newName })
                .eq('id', id);

            if (error) throw error;
            fetchData();
        } catch (err: any) {
            alert('Erro ao editar local: ' + err.message);
        }
    };

    const handleDeleteLocation = async (id: string, itemsCount: number) => {
        if (itemsCount > 0) {
            alert('Não é possível excluir um local que possui itens guardados!');
            return;
        }

        if (!window.confirm('Tem certeza que deseja excluir esta gaveta/local?')) return;

        try {
            const { error } = await supabase
                .from('belongings_locations')
                .delete()
                .eq('id', id);

            if (error) throw error;
            fetchData();
        } catch (err: any) {
            alert('Erro ao excluir local: ' + err.message);
        }
    };

    return (
        <div className="p-8 max-w-7xl mx-auto space-y-8 animate-in fade-in duration-500">
            {/* Header */}
            <header className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="space-y-1">
                    <div className="flex items-center gap-3">
                        <div className="size-10 bg-orange-100 text-orange-600 rounded-2xl flex items-center justify-center">
                            <span className="material-symbols-outlined text-2xl font-bold">vpn_key</span>
                        </div>
                        <h1 className="text-4xl font-display font-bold tracking-tight text-[#221610] dark:text-white">
                            TheraSafe™ <span className="text-orange-600 font-normal">Cofre Digital</span>
                        </h1>
                    </div>
                    <p className="text-slate-500 dark:text-zinc-400 text-sm pl-13">
                        Controle de pertences, custódia de valores e gestão de depósitos.
                    </p>
                </div>

                <button
                    onClick={() => setIsModalOpen(true)}
                    className="px-6 py-3 bg-orange-600 hover:bg-orange-700 text-white rounded-xl font-bold text-sm shadow-lg shadow-orange-600/20 transition-all flex items-center gap-2"
                >
                    <span className="material-symbols-outlined">add</span>
                    Novo Item no Cofre
                </button>
            </header>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                {[
                    { label: 'Itens em Custódia', value: belongings.filter(b => b.status === 'guardado').length, icon: 'inventory_2', color: 'text-blue-600' },
                    { label: 'Movimentações Hoje', value: movements.length, icon: 'auto_stories', color: 'text-emerald-600' },
                    { label: 'Capacidade Ocupada', value: `${locations.length > 0 ? ((belongings.length / (locations.length * 5)) * 100).toFixed(0) : 0}%`, icon: 'database', color: 'text-purple-600' },
                    { label: 'Pendentes Devolução', value: belongings.filter(b => b.status === 'retirado_temporariamente').length, icon: 'warning', color: 'text-amber-600' },
                ].map((stat, i) => (
                    <div key={i} className="bg-white dark:bg-zinc-900 p-6 rounded-3xl border border-slate-100 dark:border-zinc-800 shadow-sm flex items-center gap-4">
                        <div className={`size-12 rounded-2xl bg-slate-50 dark:bg-zinc-800 flex items-center justify-center ${stat.color}`}>
                            <span className="material-symbols-outlined">{stat.icon}</span>
                        </div>
                        <div>
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{stat.label}</p>
                            <p className="text-2xl font-black text-slate-800 dark:text-zinc-100">{stat.value}</p>
                        </div>
                    </div>
                ))}
            </div>

            {/* Tab Navigation */}
            <div className="flex gap-2 p-1 bg-slate-100 dark:bg-zinc-800/50 rounded-2xl w-fit">
                {[
                    { id: 'items', label: 'Itens Guardados', icon: 'inventory' },
                    { id: 'movements', label: 'Movimentações', icon: 'history' },
                    { id: 'locations', label: 'Locais Físicos', icon: 'meeting_room' },
                ].map(t => (
                    <button
                        key={t.id}
                        onClick={() => navigate(`/therasafe/${t.id}`)}
                        className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-bold transition-all ${tab === t.id
                            ? 'bg-white dark:bg-zinc-700 text-orange-600 shadow-sm'
                            : 'text-slate-500 hover:text-slate-700 dark:text-zinc-400'
                            }`}
                    >
                        <span className="material-symbols-outlined text-lg">{t.icon}</span>
                        {t.label}
                    </button>
                ))}
            </div>

            {/* Content Area */}
            <div className="bg-white dark:bg-zinc-900 border border-slate-100 dark:border-zinc-800 rounded-3xl overflow-hidden shadow-sm">
                {loading ? (
                    <div className="py-20 flex justify-center">
                        <div className="size-8 border-4 border-orange-200 border-t-orange-600 rounded-full animate-spin"></div>
                    </div>
                ) : (
                    <>
                        {tab === 'items' && (
                            <div className="overflow-x-auto">
                                <table className="w-full text-left border-collapse">
                                    <thead>
                                        <tr className="text-[10px] font-black uppercase text-slate-400 tracking-widest border-b border-slate-100 dark:border-zinc-800">
                                            <th className="p-6">Proprietário</th>
                                            <th className="p-6">Item / Tipo</th>
                                            <th className="p-6">Local / Gaveta</th>
                                            <th className="p-6">Estado</th>
                                            <th className="p-6">Status</th>
                                            <th className="p-6 text-right">Ações</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-50 dark:divide-zinc-800">
                                        {belongings.length === 0 ? (
                                            <tr>
                                                <td colSpan={6} className="py-20 text-center">
                                                    <p className="text-slate-400 text-sm italic">Nenhum item encontrado.</p>
                                                </td>
                                            </tr>
                                        ) : (
                                            belongings.map(item => (
                                                <tr key={item.id} className="hover:bg-slate-50/50 dark:hover:bg-zinc-800/20 transition-all">
                                                    <td className="p-6">
                                                        <p className="font-bold text-sm text-slate-800 dark:text-zinc-100">{item.owner?.full_name}</p>
                                                        <p className="text-[10px] text-slate-400">Desde {new Date(item.created_at).toLocaleDateString()}</p>
                                                    </td>
                                                    <td className="p-6">
                                                        <p className="font-bold text-sm text-slate-800 dark:text-zinc-100 capitalize">{item.type}</p>
                                                        <p className="text-xs text-slate-400">{item.description}</p>
                                                    </td>
                                                    <td className="p-6">
                                                        <div className="flex items-center gap-2">
                                                            <span className="material-symbols-outlined text-sm text-orange-600">meeting_room</span>
                                                            <span className="text-xs font-bold text-slate-600 dark:text-zinc-300">{item.location?.name || 'Não atribuído'}</span>
                                                        </div>
                                                    </td>
                                                    <td className="p-6">
                                                        <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase ${item.condition === 'novo' ? 'bg-emerald-100 text-emerald-700' :
                                                            item.condition === 'usado' ? 'bg-blue-100 text-blue-700' : 'bg-red-100 text-red-700'
                                                            }`}>
                                                            {item.condition}
                                                        </span>
                                                    </td>
                                                    <td className="p-6">
                                                        <div className="flex items-center gap-1.5">
                                                            <span className={`size-2 rounded-full ${item.status === 'guardado' ? 'bg-emerald-500' :
                                                                item.status === 'retirado_temporariamente' ? 'bg-amber-500' : 'bg-slate-300'
                                                                }`}></span>
                                                            <span className="text-[10px] font-bold text-slate-500 uppercase">{item.status.replace(/_/g, ' ')}</span>
                                                        </div>
                                                    </td>
                                                    <td className="p-6">
                                                        <div className="flex items-center justify-end gap-2">
                                                            {item.status === 'guardado' && (
                                                                <button
                                                                    onClick={() => handleMovementAction(item.id, 'saida_temporaria')}
                                                                    className="size-9 flex items-center justify-center bg-amber-50 text-amber-600 rounded-xl hover:bg-amber-100 transition-all border border-amber-100"
                                                                    title="Retirada Temporária"
                                                                >
                                                                    <span className="material-symbols-outlined text-xl">pan_tool</span>
                                                                </button>
                                                            )}
                                                            {item.status === 'retirado_temporariamente' && (
                                                                <button
                                                                    onClick={() => handleMovementAction(item.id, 'entrada_retorno')}
                                                                    className="size-9 flex items-center justify-center bg-blue-50 text-blue-600 rounded-xl hover:bg-blue-100 transition-all border border-blue-100"
                                                                    title="Retornar ao Cofre"
                                                                >
                                                                    <span className="material-symbols-outlined text-xl">login</span>
                                                                </button>
                                                            )}
                                                            {(item.status === 'guardado' || item.status === 'retirado_temporariamente') && (
                                                                <button
                                                                    onClick={() => handleMovementAction(item.id, 'devolucao')}
                                                                    className="size-9 flex items-center justify-center bg-emerald-50 text-emerald-600 rounded-xl hover:bg-emerald-100 transition-all border border-emerald-100"
                                                                    title="Devolução Definitiva"
                                                                >
                                                                    <span className="material-symbols-outlined text-xl">logout</span>
                                                                </button>
                                                            )}
                                                            <button
                                                                onClick={() => navigate('/therasafe/movements')}
                                                                className="size-9 flex items-center justify-center bg-slate-50 text-slate-500 rounded-xl hover:bg-slate-100 transition-all border border-slate-100"
                                                                title="Ver Histórico"
                                                            >
                                                                <span className="material-symbols-outlined text-xl">history</span>
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        )}

                        {tab === 'movements' && (
                            <div className="overflow-x-auto">
                                <table className="w-full text-left border-collapse">
                                    <thead>
                                        <tr className="text-[10px] font-black uppercase text-slate-400 tracking-widest border-b border-slate-100 dark:border-zinc-800">
                                            <th className="p-6">Data/Hora</th>
                                            <th className="p-6">Item / Dono</th>
                                            <th className="p-6">Tipo</th>
                                            <th className="p-6">Responsável</th>
                                            <th className="p-6 text-right">Observação</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-50 dark:divide-zinc-800">
                                        {movements.length === 0 ? (
                                            <tr>
                                                <td colSpan={5} className="py-20 text-center">
                                                    <p className="text-slate-400 text-sm italic">Nenhuma movimentação registrada.</p>
                                                </td>
                                            </tr>
                                        ) : (
                                            movements.map(m => (
                                                <tr key={m.id} className="hover:bg-slate-50/50 dark:hover:bg-zinc-800/20 transition-all">
                                                    <td className="p-6 text-xs font-bold text-slate-500">
                                                        {new Date(m.created_at).toLocaleString()}
                                                    </td>
                                                    <td className="p-6">
                                                        <p className="font-bold text-sm text-slate-800 dark:text-zinc-100">{m.belonging?.type}</p>
                                                        <p className="text-[10px] text-slate-400">{m.belonging?.owner?.full_name}</p>
                                                    </td>
                                                    <td className="p-6">
                                                        <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase ${m.type === 'entrada' ? 'bg-emerald-100 text-emerald-700' :
                                                            m.type === 'retirada' ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-700'
                                                            }`}>
                                                            {m.type === 'retirada' ? 'RETIRADA TEMP.' : m.type?.replace(/_/g, ' ')}
                                                        </span>
                                                    </td>
                                                    <td className="p-6 text-sm font-medium text-slate-600 dark:text-zinc-300">
                                                        {m.performer?.full_name}
                                                    </td>
                                                    <td className="p-6 text-right text-xs text-slate-400 italic">
                                                        {m.reason || '-'}
                                                    </td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        )}

                        {tab === 'locations' && (
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 p-8">
                                {locations.length === 0 ? (
                                    <div className="col-span-full py-20 text-center text-slate-400 italic text-sm">Nenhum local cadastrado.</div>
                                ) : (
                                    locations.map(l => {
                                        const itemsInLoc = belongings.filter(b => b.location?.name === l.name && b.status === 'guardado').length;
                                        return (
                                            <div key={l.id} className="p-6 bg-slate-50 dark:bg-zinc-800/50 rounded-3xl border border-slate-100 dark:border-zinc-800 space-y-4 group relative">
                                                <div className="flex justify-between items-start">
                                                    <div className="size-10 bg-white dark:bg-zinc-800 rounded-xl flex items-center justify-center text-orange-600 shadow-sm">
                                                        <span className="material-symbols-outlined">meeting_room</span>
                                                    </div>
                                                    <div className="flex flex-col items-end gap-2">
                                                        <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase ${itemsInLoc > 0 ? 'bg-orange-100 text-orange-700' : 'bg-slate-100 text-slate-500'}`}>
                                                            {itemsInLoc} Itens
                                                        </span>
                                                        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-all">
                                                            <button
                                                                onClick={() => handleEditLocation(l.id, l.name)}
                                                                className="size-7 flex items-center justify-center bg-white dark:bg-zinc-700 text-slate-400 hover:text-blue-600 rounded-lg shadow-sm border border-slate-100 dark:border-zinc-600"
                                                                title="Editar"
                                                            >
                                                                <span className="material-symbols-outlined text-base">edit</span>
                                                            </button>
                                                            <button
                                                                onClick={() => handleDeleteLocation(l.id, itemsInLoc)}
                                                                className="size-7 flex items-center justify-center bg-white dark:bg-zinc-700 text-slate-400 hover:text-red-600 rounded-lg shadow-sm border border-slate-100 dark:border-zinc-600"
                                                                title="Excluir"
                                                            >
                                                                <span className="material-symbols-outlined text-base">delete</span>
                                                            </button>
                                                        </div>
                                                    </div>
                                                </div>
                                                <div>
                                                    <h3 className="font-bold text-slate-800 dark:text-zinc-100">{l.name}</h3>
                                                    <p className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">Local Geométrico / Gaveta</p>
                                                </div>
                                            </div>
                                        );
                                    })
                                )}
                            </div>
                        )}
                    </>
                )}
            </div>

            {/* New Item Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-300">
                    <div className="bg-white dark:bg-zinc-900 w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300">
                        <div className="p-8 border-b border-slate-100 dark:border-zinc-800 flex justify-between items-center">
                            <h2 className="text-xl font-bold text-slate-800 dark:text-zinc-100 italic tracking-tighter">Guardar Novo Item</h2>
                            <button onClick={() => setIsModalOpen(false)} className="size-8 rounded-full hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-400 transition-all flex items-center justify-center">
                                <span className="material-symbols-outlined">close</span>
                            </button>
                        </div>

                        <form onSubmit={handleSave} className="p-8 space-y-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <label className="text-xs font-black text-slate-400 uppercase tracking-widest">Proprietário</label>
                                    <select
                                        required
                                        className="w-full p-3 bg-slate-50 dark:bg-zinc-800 rounded-xl border-none text-sm font-bold focus:ring-2 focus:ring-orange-500/20 transition-all"
                                        value={newBelonging.owner_id}
                                        onChange={e => setNewBelonging({ ...newBelonging, owner_id: e.target.value })}
                                    >
                                        <option value="">Selecione o Usuário</option>
                                        {users.map(u => (
                                            <option key={u.id} value={u.id}>{u.full_name}</option>
                                        ))}
                                    </select>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-xs font-black text-slate-400 uppercase tracking-widest">Tipo do Item</label>
                                    <input
                                        placeholder="Ex: Celular, Carteira..."
                                        required
                                        className="w-full p-3 bg-slate-50 dark:bg-zinc-800 rounded-xl border-none text-sm font-bold focus:ring-2 focus:ring-orange-500/20 transition-all"
                                        value={newBelonging.type}
                                        onChange={e => setNewBelonging({ ...newBelonging, type: e.target.value })}
                                    />
                                </div>
                            </div>

                            <div className="space-y-2">
                                <label className="text-xs font-black text-slate-400 uppercase tracking-widest">Descrição / Observações</label>
                                <textarea
                                    placeholder="Ex: iPhone 13 azul com capa preta..."
                                    className="w-full p-3 bg-slate-50 dark:bg-zinc-800 rounded-xl border-none text-sm font-bold h-24 focus:ring-2 focus:ring-orange-500/20 transition-all"
                                    value={newBelonging.description}
                                    onChange={e => setNewBelonging({ ...newBelonging, description: e.target.value })}
                                />
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <div className="flex justify-between items-center">
                                        <label className="text-xs font-black text-slate-400 uppercase tracking-widest">Gaveta / Local Físico *</label>
                                        <button
                                            type="button"
                                            onClick={handleAddLocation}
                                            className="text-[9px] font-bold text-orange-600 uppercase hover:underline"
                                        >
                                            + Novo Local
                                        </button>
                                    </div>
                                    <select
                                        required
                                        className="w-full p-3 bg-orange-50/50 dark:bg-orange-600/10 rounded-xl border-2 border-orange-100 dark:border-orange-600/20 text-sm font-bold focus:ring-2 focus:ring-orange-500/20 transition-all"
                                        value={newBelonging.location_id}
                                        onChange={e => setNewBelonging({ ...newBelonging, location_id: e.target.value })}
                                    >
                                        <option value="">Selecione o Local</option>
                                        {locations.map(l => (
                                            <option key={l.id} value={l.id}>{l.name}</option>
                                        ))}
                                    </select>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-xs font-black text-slate-400 uppercase tracking-widest">Estado de Conservação</label>
                                    <select
                                        className="w-full p-3 bg-slate-50 dark:bg-zinc-800 rounded-xl border-none text-sm font-bold focus:ring-2 focus:ring-orange-500/20 transition-all"
                                        value={newBelonging.condition}
                                        onChange={e => setNewBelonging({ ...newBelonging, condition: e.target.value })}
                                    >
                                        <option value="novo">Novo</option>
                                        <option value="usado">Usado</option>
                                        <option value="danificado">Danificado</option>
                                    </select>
                                </div>
                            </div>

                            <div className="pt-4 flex gap-3">
                                <button
                                    type="button"
                                    onClick={() => setIsModalOpen(false)}
                                    className="flex-1 py-4 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-2xl font-bold text-xs transition-all uppercase tracking-widest"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    className="flex-1 py-4 bg-orange-600 hover:bg-orange-700 text-white rounded-2xl font-bold text-xs shadow-xl shadow-orange-600/20 transition-all uppercase tracking-widest"
                                >
                                    Confirmar Entrada
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default TheraSafePage;
