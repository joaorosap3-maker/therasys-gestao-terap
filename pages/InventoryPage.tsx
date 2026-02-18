import React, { useState, useEffect } from 'react';
import { supabase } from '../services/supabaseClient';
import { useCompany } from '../contexts/CompanyContext';
import { useAuth } from '../contexts/AuthContext';
import { Product } from '../types';

const InventoryPage: React.FC = () => {
    const { selectedCompany } = useCompany();
    const { user } = useAuth();
    const [products, setProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isCreditModalOpen, setIsCreditModalOpen] = useState(false);
    const [editingProduct, setEditingProduct] = useState<Partial<Product> | null>(null);
    const [users, setUsers] = useState<{ id: string, name: string, balance: number }[]>([]);
    const [creditData, setCreditData] = useState({ userId: '', amount: 0 });

    useEffect(() => {
        fetchProducts();
        fetchUsers();
    }, [selectedCompany]);

    const fetchUsers = async () => {
        try {
            const { data, error } = await supabase
                .from('profiles')
                .select('id, full_name, balance')
                .order('full_name');

            if (error) throw error;
            if (data) {
                const formattedUsers = data.map(u => ({
                    id: u.id,
                    name: u.full_name,
                    balance: u.balance
                }));
                setUsers(formattedUsers);
            }
        } catch (err) {
            console.error('Error fetching users:', err);
        }
    };

    const fetchProducts = async () => {
        if (!selectedCompany) {
            setLoading(false);
            return;
        }
        setLoading(true);
        try {
            const { data, error } = await supabase
                .from('products')
                .select('*')
                .eq('company_id', selectedCompany.id)
                .order('name');

            if (error) throw error;
            setProducts((data as Product[]) || []);
        } catch (err) {
            console.error('Error fetching products:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingProduct?.name || !selectedCompany) {
            alert('Atenção: Você precisa selecionar uma organização no menu lateral (ou cadastrar uma em Administração > Empresas) antes de salvar produtos.');
            return;
        }

        const payload = {
            name: editingProduct.name,
            price: Number(editingProduct.price) || 0,
            stock: Number(editingProduct.stock) || 0,
            category: editingProduct.category || 'Geral',
            image: editingProduct.image || '',
            company_id: selectedCompany.id
        };

        try {
            if (editingProduct.id) {
                const { error } = await supabase.from('products').update(payload).eq('id', editingProduct.id);
                if (error) throw error;
            } else {
                const { error } = await supabase.from('products').insert([payload]);
                if (error) throw error;
            }

            setIsModalOpen(false);
            setEditingProduct(null);
            fetchProducts();
            alert('Produto salvo com sucesso!');
        } catch (err: any) {
            console.error('Save error detailed:', err);
            const msg = err.message || 'Erro desconhecido';
            alert(`Erro ao salvar produto: ${msg}. \n\nDetalhes de Diagnóstico:\n- Seu Cargo: ${user?.role}\n- Empresa Selecionada: ${selectedCompany?.id}\n- Sua Empresa: ${user?.company_id}\n\nSe o cargo não for Admin/Gestor, você não tem permissão.`);
        }
    };

    const handleDelete = async (id: string) => {
        if (!confirm('Tem certeza que deseja excluir este produto?')) return;
        await supabase.from('products').delete().eq('id', id);
        fetchProducts();
    };

    const handleAddCredit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!creditData.userId || !creditData.amount || !selectedCompany) return;

        const targetUser = users.find(u => u.id === creditData.userId);
        if (!targetUser) return;

        try {
            // 1. Update Profile Balance
            const { error: balanceError } = await supabase
                .from('profiles')
                .update({ balance: (targetUser.balance || 0) + creditData.amount })
                .eq('id', creditData.userId);

            if (balanceError) throw balanceError;

            // 2. Record Transaction
            await supabase.from('transactions').insert([{
                user_id: creditData.userId,
                company_id: selectedCompany.id,
                amount: creditData.amount,
                type: 'CREDIT',
                description: 'Recarga administrativa de saldo',
            }]);

            alert('Crédito adicionado com sucesso!');
            setIsCreditModalOpen(false);
            setCreditData({ userId: '', amount: 0 });
            fetchUsers();
        } catch (err) {
            console.error(err);
            alert('Erro ao adicionar crédito.');
        }
    };

    return (
        <div className="p-6 max-w-6xl mx-auto">
            <div className="flex justify-between items-center mb-8">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800 dark:text-zinc-100 italic tracking-tight">Gestão de Estoque</h1>
                    <p className="text-slate-500 text-sm">Gerencie os produtos disponíveis no mercadinho da empresa.</p>
                </div>
                <button
                    onClick={() => { setEditingProduct({ price: 0, stock: 0 }); setIsModalOpen(true); }}
                    className="bg-primary text-white px-4 py-2 rounded-lg font-bold flex items-center gap-2 hover:bg-primary/90 transition-all shadow-lg shadow-primary/20"
                >
                    <span className="material-symbols-outlined">add_box</span>
                    Novo Produto
                </button>
            </div>

            {/* Quick Balance Actions */}
            <div className="bg-emerald-50 dark:bg-emerald-500/5 border border-emerald-100 dark:border-emerald-500/10 p-6 rounded-3xl mb-8 flex flex-col md:flex-row items-center justify-between gap-6">
                <div className="flex items-center gap-4">
                    <div className="size-12 bg-emerald-500 text-white rounded-2xl flex items-center justify-center shadow-lg shadow-emerald-500/20">
                        <span className="material-symbols-outlined">payments</span>
                    </div>
                    <div>
                        <h3 className="text-lg font-bold text-emerald-800 dark:text-emerald-400 italic">Gestão Financeira</h3>
                        <p className="text-xs text-emerald-600/70">Adicione créditos e gerencie saldos dos alunos/equipe.</p>
                    </div>
                </div>
                <button
                    onClick={() => setIsCreditModalOpen(true)}
                    className="flex items-center gap-2 bg-white dark:bg-zinc-900 text-emerald-600 dark:text-emerald-400 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest border border-emerald-100 dark:border-emerald-500/20 hover:bg-emerald-500 hover:text-white transition-all shadow-sm"
                >
                    <span className="material-symbols-outlined text-sm">add_card</span>
                    Adicionar Crédito ao Usuário
                </button>
            </div>

            {loading ? (
                <div className="flex justify-center py-20">
                    <div className="size-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin"></div>
                </div>
            ) : (
                <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-2xl overflow-hidden shadow-sm">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-slate-50 dark:bg-zinc-800/50 text-[10px] font-bold text-slate-400 uppercase tracking-widest border-b border-slate-200 dark:border-zinc-800">
                                <th className="px-6 py-4">Produto</th>
                                <th className="px-6 py-4">Preço</th>
                                <th className="px-6 py-4">Estoque</th>
                                <th className="px-6 py-4 text-right">Ações</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                            {products.length === 0 ? (
                                <tr>
                                    <td colSpan={4} className="px-6 py-12 text-center text-slate-400 italic">Nenhum produto cadastrado para esta empresa.</td>
                                </tr>
                            ) : (
                                products.map(product => (
                                    <tr key={product.id} className="hover:bg-slate-50/50 dark:hover:bg-zinc-800/30 transition-colors">
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-3">
                                                {product.image ? (
                                                    <img src={product.image} className="size-10 rounded-lg object-cover bg-slate-100" alt="" />
                                                ) : (
                                                    <div className="size-10 bg-slate-100 dark:bg-zinc-800 rounded-lg flex items-center justify-center text-slate-400">
                                                        <span className="material-symbols-outlined">image</span>
                                                    </div>
                                                )}
                                                <span className="font-bold text-slate-700 dark:text-zinc-200">{product.name}</span>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-sm font-bold text-emerald-600">R$ {product.price.toFixed(2)}</td>
                                        <td className="px-6 py-4">
                                            <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${product.stock <= 5 ? 'bg-red-100 text-red-600' : 'bg-blue-100 text-blue-600'}`}>
                                                {product.stock} unidades
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <div className="flex items-center justify-end gap-2">
                                                <button
                                                    onClick={() => { setEditingProduct(product); setIsModalOpen(true); }}
                                                    className="size-8 text-slate-400 hover:text-primary transition-colors"
                                                >
                                                    <span className="material-symbols-outlined text-sm">edit</span>
                                                </button>
                                                <button
                                                    onClick={() => handleDelete(product.id)}
                                                    className="size-8 text-slate-400 hover:text-red-500 transition-colors"
                                                >
                                                    <span className="material-symbols-outlined text-sm">delete</span>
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

            {/* Credit Modal */}
            {isCreditModalOpen && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-3xl w-full max-w-sm overflow-hidden shadow-2xl animate-in fade-in zoom-in duration-200">
                        <div className="p-6 border-b border-slate-100 dark:border-zinc-800 flex justify-between items-center">
                            <h2 className="text-xl font-bold italic text-slate-800 dark:text-zinc-100">Adicionar Saldo</h2>
                            <button onClick={() => setIsCreditModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                                <span className="material-symbols-outlined">close</span>
                            </button>
                        </div>
                        <form onSubmit={handleAddCredit} className="p-6 space-y-4">
                            <div className="space-y-1">
                                <label className="text-xs font-bold text-slate-500 uppercase ml-1">Selecionar Aluno/Usuário</label>
                                <select
                                    required
                                    value={creditData.userId}
                                    onChange={e => setCreditData(prev => ({ ...prev, userId: e.target.value }))}
                                    className="w-full bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl px-4 py-2.5 outline-none focus:border-primary transition-all text-sm"
                                >
                                    <option value="">Selecione...</option>
                                    {users.map(u => (
                                        <option key={u.id} value={u.id}>{u.name} (Saldo: R$ {u.balance?.toFixed(2) || '0.00'})</option>
                                    ))}
                                </select>
                            </div>
                            <div className="space-y-1">
                                <label className="text-xs font-bold text-slate-500 uppercase ml-1">Valor do Depósito (R$)</label>
                                <input
                                    type="number"
                                    step="0.01"
                                    required
                                    value={creditData.amount || ''}
                                    onChange={e => setCreditData(prev => ({ ...prev, amount: Number(e.target.value) }))}
                                    className="w-full bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl px-4 py-2.5 outline-none focus:border-primary transition-all font-bold text-emerald-600"
                                    placeholder="0.00"
                                />
                            </div>
                            <button
                                type="submit"
                                className="w-full mt-4 py-3 bg-emerald-600 text-white rounded-xl font-bold hover:shadow-lg hover:shadow-emerald-600/20 transition-all"
                            >
                                Confirmar Depósito
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {/* Product Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-3xl w-full max-w-lg overflow-hidden shadow-2xl animate-in fade-in zoom-in duration-200">
                        <div className="p-6 border-b border-slate-100 dark:border-zinc-800 flex justify-between items-center">
                            <h2 className="text-xl font-bold italic text-slate-800 dark:text-zinc-100">
                                {editingProduct?.id ? 'Editar Produto' : 'Novo Produto'}
                            </h2>
                            <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                                <span className="material-symbols-outlined">close</span>
                            </button>
                        </div>

                        <form onSubmit={handleSave} className="p-6 space-y-4">
                            <div className="space-y-1">
                                <label className="text-xs font-bold text-slate-500 uppercase ml-1">Nome do Produto</label>
                                <input
                                    required
                                    value={editingProduct?.name || ''}
                                    onChange={e => setEditingProduct(prev => ({ ...prev, name: e.target.value }))}
                                    className="w-full bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl px-4 py-2.5 outline-none focus:border-primary transition-all"
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-1">
                                    <label className="text-xs font-bold text-slate-500 uppercase ml-1">Preço (R$)</label>
                                    <input
                                        type="number"
                                        step="0.01"
                                        required
                                        className="w-full bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-2xl px-4 py-3 text-sm font-bold focus:border-primary outline-none transition-all"
                                        value={editingProduct?.price || ''}
                                        onChange={e => setEditingProduct(prev => prev ? { ...prev, price: parseFloat(e.target.value) } : null)}
                                    />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-xs font-bold text-slate-500 uppercase ml-1">Estoque Inicial</label>
                                    <input
                                        type="number"
                                        required
                                        value={editingProduct?.stock || ''}
                                        onChange={e => setEditingProduct(prev => ({ ...prev, stock: Number(e.target.value) }))}
                                        className="w-full bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl px-4 py-2.5 outline-none focus:border-primary transition-all"
                                    />
                                </div>
                                <div className="md:col-span-2">
                                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 ml-1">Categoria</label>
                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                                        {['Bomboniere', 'Serviços', 'Logística', 'Higiene', 'Outros'].map(cat => (
                                            <button
                                                key={cat}
                                                type="button"
                                                onClick={() => setEditingProduct(prev => prev ? { ...prev, category: cat } : null)}
                                                className={`px-3 py-2 rounded-xl text-[10px] font-bold uppercase tracking-tighter border transition-all ${editingProduct?.category === cat
                                                    ? 'bg-primary text-white border-primary'
                                                    : 'bg-white dark:bg-zinc-900 border-slate-200 dark:border-zinc-800 text-slate-500'
                                                    }`}
                                            >
                                                {cat}
                                            </button>
                                        ))}
                                    </div>
                                    <input
                                        type="text"
                                        placeholder="Ou digite uma nova categoria..."
                                        className="w-full mt-2 bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-2xl px-4 py-3 text-sm font-bold focus:border-primary outline-none transition-all"
                                        value={!['Bomboniere', 'Serviços', 'Logística', 'Higiene', 'Outros'].includes(editingProduct?.category || '') ? editingProduct?.category || '' : ''}
                                        onChange={e => setEditingProduct(prev => prev ? { ...prev, category: e.target.value } : null)}
                                    />
                                </div>
                                <div className="md:col-span-2">
                                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 ml-1">URL da Imagem (Opcional)</label>
                                    <input
                                        type="url"
                                        value={editingProduct?.image || ''}
                                        onChange={e => setEditingProduct(prev => prev ? { ...prev, image: e.target.value } : null)}
                                        className="w-full bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-xl px-4 py-2.5 outline-none focus:border-primary transition-all underline text-blue-500"
                                    />
                                </div>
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
                                    Salvar Produto
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default InventoryPage;
