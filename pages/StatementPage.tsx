import React, { useState, useEffect } from 'react';
import { supabase } from '../services/supabaseClient';
import { useAuth } from '../contexts/AuthContext';
import { useCompany } from '../contexts/CompanyContext';
import { Transaction } from '../types';

type FilterType = 'daily' | 'weekly' | 'monthly' | 'yearly' | 'all';

const StatementPage: React.FC = () => {
    const { user } = useAuth();
    const { selectedCompany } = useCompany();
    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const [allUsers, setAllUsers] = useState<any[]>([]);
    const [allProducts, setAllProducts] = useState<any[]>([]);
    const [balance, setBalance] = useState(0);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState<FilterType>('all');
    const [viewMode, setViewMode] = useState<'transactions' | 'analytics'>('transactions');
    const [selectedUserId, setSelectedUserId] = useState<string>('');
    const [selectedProductId, setSelectedProductId] = useState<string>('');
    const [isPrintMode, setIsPrintMode] = useState(false);

    const isAdmin = user?.role === 'admin' || user?.role === 'gestor';

    useEffect(() => {
        fetchData();
    }, [user, selectedCompany, filter, selectedUserId, selectedProductId]);

    const fetchData = async () => {
        if (!user || !selectedCompany) {
            setLoading(false);
            return;
        }

        setLoading(true);

        try {
            // 1. Fetch Balance (Scope to selected user if admin, otherwise current user)
            const targetBalanceUserId = (isAdmin && selectedUserId) ? selectedUserId : user.id;
            const { data: profile } = await supabase
                .from('profiles')
                .select('balance')
                .eq('id', targetBalanceUserId)
                .single();
            if (profile) setBalance(profile.balance || 0);
            else if (isAdmin && selectedUserId) setBalance(0); // Clear if user not found

            // 2. Fetch Users & Products for Filters (Admins only)
            if (isAdmin) {
                const { data: usersData } = await supabase
                    .from('profiles')
                    .select('id, full_name')
                    .eq('company_id', selectedCompany.id)
                    .order('full_name');
                if (usersData) setAllUsers(usersData);

                const { data: productsData } = await supabase
                    .from('products')
                    .select('id, name')
                    .eq('company_id', selectedCompany.id)
                    .order('name');
                if (productsData) setAllProducts(productsData);
            }

            // 3. Fetch Transactions with Managerial Filters
            let query = supabase
                .from('transactions')
                .select('*')
                .eq('company_id', selectedCompany.id);

            // Filter by user: If not admin, force current user. If admin and filter set, use filter.
            if (!isAdmin) {
                query = query.eq('user_id', user.id);
            } else if (selectedUserId) {
                query = query.eq('user_id', selectedUserId);
            }

            // Filter by product
            if (selectedProductId) {
                query = query.eq('product_id', selectedProductId);
            }

            query = query.order('created_at', { ascending: false });

            const now = new Date();
            if (filter === 'daily') {
                const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
                query = query.gte('created_at', startOfDay);
            } else if (filter === 'weekly') {
                const lastWeek = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();
                query = query.gte('created_at', lastWeek);
            } else if (filter === 'monthly') {
                const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
                query = query.gte('created_at', startOfMonth);
            } else if (filter === 'yearly') {
                const startOfYear = new Date(now.getFullYear(), 0, 1).toISOString();
                query = query.gte('created_at', startOfYear);
            }

            const { data: txs, error } = await query;
            if (error) throw error;

            if (txs) {
                console.log(`Fetched ${txs.length} transactions for user: ${selectedUserId || 'ALL'}`);
                setTransactions(txs as Transaction[]);
            }
        } catch (err) {
            console.error('Error fetching statement data:', err);
        } finally {
            setLoading(false);
        }
    };

    const getStats = () => {
        const totalCredits = transactions
            .filter(t => t.type === 'CREDIT')
            .reduce((acc, curr) => acc + curr.amount, 0);
        const totalDebits = transactions
            .filter(t => t.type === 'DEBIT')
            .reduce((acc, curr) => acc + Math.abs(curr.amount), 0);
        return { totalCredits, totalDebits };
    };

    const stats = getStats();

    return (
        <div className="p-6 max-w-6xl mx-auto">
            <header className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12">
                <div>
                    <h1 className="text-3xl font-bold text-slate-800 dark:text-zinc-100 italic tracking-tighter">Extrato TheraFinance</h1>
                    <p className="text-slate-500 text-sm">Controle de créditos e consumo no mercadinho interno.</p>
                </div>

                <div className="flex items-center gap-4">
                    <div className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 p-4 rounded-2xl flex items-center gap-4 shadow-sm">
                        <div className="size-10 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center">
                            <span className="material-symbols-outlined">account_balance_wallet</span>
                        </div>
                        <div>
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                                {isAdmin ? (selectedUserId ? 'Saldo do Cliente' : 'Saldo Global') : 'Seu Saldo'}
                            </p>
                            <p className="text-xl font-black text-emerald-600">R$ {balance.toFixed(2)}</p>
                        </div>
                    </div>
                </div>
            </header>

            {/* Content Tabs */}
            <div className={`grid grid-cols-1 lg:grid-cols-4 gap-6 mb-8 ${isPrintMode ? 'hidden' : ''}`}>
                <div className="lg:col-span-1 space-y-6">
                    {/* View Switcher */}
                    {isAdmin && (
                        <div className="flex bg-slate-100 dark:bg-zinc-800 p-1 rounded-2xl gap-1">
                            <button
                                onClick={() => setViewMode('transactions')}
                                className={`flex-1 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${viewMode === 'transactions' ? 'bg-white dark:bg-zinc-900 shadow-sm text-primary' : 'text-slate-400'}`}
                            >
                                Extrato
                            </button>
                            <button
                                onClick={() => setViewMode('analytics')}
                                className={`flex-1 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${viewMode === 'analytics' ? 'bg-white dark:bg-zinc-900 shadow-sm text-primary' : 'text-slate-400'}`}
                            >
                                Analytics
                            </button>
                        </div>
                    )}

                    <div className="bg-white dark:bg-zinc-900 border border-slate-100 dark:border-zinc-800 p-6 rounded-3xl shadow-sm">
                        <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">Filtrar Período</h3>
                        <div className="flex flex-col gap-2">
                            {(['daily', 'weekly', 'monthly', 'yearly', 'all'] as FilterType[]).map(f => (
                                <button
                                    key={f}
                                    onClick={() => setFilter(f)}
                                    className={`px-4 py-2 rounded-xl text-xs font-bold text-left transition-all ${filter === f ? 'bg-primary text-white' : 'hover:bg-slate-50 dark:hover:bg-zinc-800 text-slate-500'}`}
                                >
                                    {f === 'daily' ? 'Hoje' : f === 'weekly' ? 'Esta Semana' : f === 'monthly' ? 'Este Mês' : f === 'yearly' ? 'Este Ano' : 'Tudo'}
                                </button>
                            ))}
                        </div>

                        {isAdmin && (
                            <div className="mt-8 space-y-6 pt-6 border-t border-slate-50 dark:border-zinc-800">
                                <div>
                                    <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Filtrar Cliente</h3>
                                    <select
                                        value={selectedUserId}
                                        onChange={e => setSelectedUserId(e.target.value)}
                                        className="w-full bg-slate-50 dark:bg-zinc-800 border-none rounded-xl text-xs font-bold p-3 outline-none"
                                    >
                                        <option value="">Todos os Clientes</option>
                                        {allUsers.map(u => (
                                            <option key={u.id} value={u.id}>{u.full_name}</option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Filtrar Produto</h3>
                                    <select
                                        value={selectedProductId}
                                        onChange={e => setSelectedProductId(e.target.value)}
                                        className="w-full bg-slate-50 dark:bg-zinc-800 border-none rounded-xl text-xs font-bold p-3 outline-none"
                                    >
                                        <option value="">Todos os Itens</option>
                                        {allProducts.map(p => (
                                            <option key={p.id} value={p.id}>{p.name}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="bg-primary/5 border border-primary/10 p-6 rounded-3xl">
                        <h3 className="text-xs font-bold text-primary uppercase tracking-widest mb-4">Resumo do Período</h3>
                        <div className="space-y-4">
                            <div>
                                <p className="text-[10px] font-bold text-slate-400 uppercase">Total Entradas</p>
                                <p className="text-lg font-bold text-emerald-600">+ R$ {stats.totalCredits.toFixed(2)}</p>
                            </div>
                            <div className="pb-4 border-b border-primary/10">
                                <p className="text-[10px] font-bold text-slate-400 uppercase">Total Saídas</p>
                                <p className="text-lg font-bold text-red-500">- R$ {stats.totalDebits.toFixed(2)}</p>
                            </div>
                            <div>
                                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tight">Fluxo de Caixa</p>
                                <p className={`text-xl font-black ${(stats.totalCredits - stats.totalDebits) >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>
                                    R$ {(stats.totalCredits - stats.totalDebits).toFixed(2)}
                                </p>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="lg:col-span-3">
                    {viewMode === 'transactions' ? (
                        <div className="bg-white dark:bg-zinc-900 border border-slate-100 dark:border-zinc-800 rounded-3xl overflow-hidden shadow-sm min-h-[400px]">
                            <div className="p-6 border-b border-slate-50 dark:border-zinc-800 flex justify-between items-center bg-slate-50/50 dark:bg-zinc-800/30">
                                <h2 className="font-bold text-slate-700 dark:text-zinc-200">
                                    {isAdmin
                                        ? `Histórico: ${selectedUserId ? allUsers.find(u => u.id === selectedUserId)?.full_name : 'Todos os Clientes'}`
                                        : 'Seu Extrato Pessoal'}
                                </h2>
                                <button
                                    onClick={() => {
                                        setIsPrintMode(true);
                                        setTimeout(() => {
                                            window.print();
                                            setIsPrintMode(false);
                                        }, 500);
                                    }}
                                    className="text-[10px] font-black bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-lg px-3 py-1.5 hover:border-primary transition-all flex items-center gap-2"
                                >
                                    <span className="material-symbols-outlined text-sm">print</span>
                                    IMPRIMIR EXTRATO
                                </button>
                            </div>

                            {loading ? (
                                <div className="flex justify-center py-20">
                                    <div className="size-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin"></div>
                                </div>
                            ) : transactions.length === 0 ? (
                                <div className="py-20 text-center">
                                    <span className="material-symbols-outlined text-4xl text-slate-100 mb-2">history_toggle_off</span>
                                    <p className="text-slate-400 italic text-sm">Nenhuma transação encontrada.</p>
                                </div>
                            ) : (
                                <div className="divide-y divide-slate-50 dark:divide-zinc-800">
                                    {transactions.map(tx => (
                                        <div key={tx.id} className="p-6 flex items-center justify-between hover:bg-slate-50/50 dark:hover:bg-zinc-800/20 transition-all group">
                                            <div className="flex items-center gap-4">
                                                <div className={`size-12 rounded-2xl flex items-center justify-center transition-colors ${tx.type === 'CREDIT' ? 'bg-emerald-50 text-emerald-600 group-hover:bg-emerald-100' : 'bg-red-50 text-red-500 group-hover:bg-red-100'}`}>
                                                    <span className="material-symbols-outlined">{tx.type === 'CREDIT' ? 'add_card' : 'local_mall'}</span>
                                                </div>
                                                <div>
                                                    <p className="font-bold text-slate-800 dark:text-zinc-100">{tx.description}</p>
                                                    <p className="text-xs text-slate-400">{new Date(tx.created_at).toLocaleString()}</p>
                                                </div>
                                            </div>
                                            <div className="text-right">
                                                <p className={`text-lg font-black ${tx.type === 'CREDIT' ? 'text-emerald-600' : 'text-slate-800 dark:text-zinc-200'}`}>
                                                    {tx.type === 'CREDIT' ? '+' : '-'} R$ {Math.abs(tx.amount).toFixed(2)}
                                                </p>
                                                <p className="text-[10px] font-bold text-slate-300 uppercase">{tx.type}</p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    ) : (
                        <ABCAnalytics
                            transactions={transactions}
                            products={allProducts}
                            selectedUserId={selectedUserId}
                            allUsers={allUsers}
                        />
                    )}
                </div>
            </div>

            {/* Print Friendly View */}
            {isPrintMode && (
                <div className="fixed inset-0 bg-white z-[100] p-12 overflow-y-auto">
                    <div className="max-w-4xl mx-auto border p-12 rounded-lg">
                        <div className="flex justify-between items-start mb-12 pb-8 border-b">
                            <div>
                                <h1 className="text-2xl font-black italic tracking-tighter text-slate-900">{selectedCompany?.name || 'TheraSys'}</h1>
                                <p className="text-sm text-slate-500">Relatório de Extrato TheraFinance</p>
                            </div>
                            <div className="text-right">
                                <p className="text-xs font-bold text-slate-400">GERADO EM</p>
                                <p className="text-sm font-bold">{new Date().toLocaleString()}</p>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-8 mb-12">
                            <div className="bg-slate-50 p-6 rounded-2xl">
                                <p className="text-[10px] font-black text-slate-400 uppercase mb-1">Cliente / Escopo</p>
                                <p className="text-lg font-bold">{selectedUserId ? allUsers.find(u => u.id === selectedUserId)?.full_name : 'Todos os Clientes'}</p>
                            </div>
                            <div className="bg-slate-50 p-6 rounded-2xl">
                                <p className="text-[10px] font-black text-slate-400 uppercase mb-1">Período Selecionado</p>
                                <p className="text-lg font-bold capitalize">{filter === 'all' ? 'Todo o Histórico' : filter}</p>
                            </div>
                        </div>

                        <table className="w-full text-left">
                            <thead className="border-b-2 border-slate-900">
                                <tr>
                                    <th className="py-4 text-[10px] font-black uppercase text-slate-400">Data</th>
                                    <th className="py-4 text-[10px] font-black uppercase text-slate-400">Descrição</th>
                                    <th className="py-4 text-[10px] font-black uppercase text-slate-400 text-right">Valor</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y">
                                {transactions.map(tx => (
                                    <tr key={tx.id}>
                                        <td className="py-4 text-xs">{new Date(tx.created_at).toLocaleDateString()}</td>
                                        <td className="py-4 text-xs font-bold">{tx.description}</td>
                                        <td className={`py-4 text-xs font-bold text-right ${tx.type === 'CREDIT' ? 'text-emerald-600' : ''}`}>
                                            {tx.type === 'CREDIT' ? '+' : '-'} R$ {Math.abs(tx.amount).toFixed(2)}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>

                        <div className="mt-12 flex justify-end">
                            <div className="w-64 space-y-2 pt-6 border-t-2 border-slate-900">
                                <div className="flex justify-between text-xs">
                                    <span className="text-slate-400">Total Entradas:</span>
                                    <span className="font-bold text-emerald-600">+ R$ {stats.totalCredits.toFixed(2)}</span>
                                </div>
                                <div className="flex justify-between text-xs">
                                    <span className="text-slate-400">Total Saídas:</span>
                                    <span className="font-bold text-red-500">- R$ {stats.totalDebits.toFixed(2)}</span>
                                </div>
                                <div className="flex justify-between text-lg font-black pt-4 border-t border-slate-100">
                                    <span>Saldo Líquido:</span>
                                    <span>R$ {(stats.totalCredits - stats.totalDebits).toFixed(2)}</span>
                                </div>
                            </div>
                        </div>

                        <div className="mt-20 text-center text-[8px] text-slate-300 italic">
                            Documento gerado eletronicamente via TheraSys. Este documento não substitui o comprovante bancário original.
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

// ABC Analytics Component
const ABCAnalytics: React.FC<{
    transactions: Transaction[],
    products: any[],
    selectedUserId: string,
    allUsers: any[]
}> = ({ transactions, products, selectedUserId, allUsers }) => {
    // 1. Group by product_id and calculate revenue
    const productStats = transactions
        .filter(t => t.type === 'DEBIT' && t.product_id)
        .reduce((acc: any, t) => {
            acc[t.product_id!] = (acc[t.product_id!] || 0) + Math.abs(t.amount);
            return acc;
        }, {});

    const sortedData = Object.keys(productStats)
        .map(id => ({
            id,
            name: products.find(p => p.id === id)?.name || 'Desconhecido',
            revenue: productStats[id]
        }))
        .sort((a, b) => b.revenue - a.revenue);

    const totalRevenue = sortedData.reduce((acc, p) => acc + p.revenue, 0);
    let cumulativeRevenue = 0;

    const abcData = sortedData.map(p => {
        cumulativeRevenue += p.revenue;
        const percentage = (cumulativeRevenue / totalRevenue) * 100;
        let classification: 'A' | 'B' | 'C' = 'C';
        if (percentage <= 70) classification = 'A'; // 70-80% of revenue
        else if (percentage <= 90) classification = 'B'; // Next 15-20%

        return { ...p, classification };
    });

    return (
        <div className="bg-white dark:bg-zinc-900 border border-slate-100 dark:border-zinc-800 rounded-3xl overflow-hidden shadow-sm p-8">
            <h2 className="font-bold text-slate-700 dark:text-zinc-200 mb-6 flex items-center gap-2">
                <span className="material-symbols-outlined text-primary">analytics</span>
                Curva ABC: {selectedUserId ? allUsers.find(u => u.id === selectedUserId)?.full_name : 'Visão Geral'}
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
                <div className="bg-emerald-50 dark:bg-emerald-500/10 p-4 rounded-2xl border border-emerald-100 dark:border-emerald-500/20">
                    <p className="text-[10px] font-black text-emerald-600 uppercase mb-1">Classe A (Críticos)</p>
                    <p className="text-2xl font-black text-emerald-700">{abcData.filter(d => d.classification === 'A').length}</p>
                    <p className="text-[8px] text-emerald-500 font-bold">Geram ~70-80% da receita</p>
                </div>
                <div className="bg-amber-50 dark:bg-amber-500/10 p-4 rounded-2xl border border-amber-100 dark:border-amber-500/20">
                    <p className="text-[10px] font-black text-amber-600 uppercase mb-1">Classe B (Intermediários)</p>
                    <p className="text-2xl font-black text-amber-700">{abcData.filter(d => d.classification === 'B').length}</p>
                    <p className="text-[8px] text-amber-500 font-bold">Geram ~15-20% da receita</p>
                </div>
                <div className="bg-slate-50 dark:bg-slate-500/10 p-4 rounded-2xl border border-slate-100 dark:border-slate-500/20">
                    <p className="text-[10px] font-black text-slate-600 uppercase mb-1">Classe C (Base)</p>
                    <p className="text-2xl font-black text-slate-700">{abcData.filter(d => d.classification === 'C').length}</p>
                    <p className="text-[8px] text-slate-500 font-bold">Larga escala, baixa rentabilidade</p>
                </div>
            </div>

            <div className="space-y-4">
                {abcData.map(item => (
                    <div key={item.id} className="flex items-center justify-between p-4 bg-slate-50/50 dark:bg-zinc-800/50 rounded-2xl border border-transparent hover:border-slate-200 transition-all">
                        <div className="flex items-center gap-4">
                            <div className={`size-10 rounded-xl flex items-center justify-center font-black text-xs ${item.classification === 'A' ? 'bg-emerald-100 text-emerald-700' :
                                item.classification === 'B' ? 'bg-amber-100 text-amber-700' :
                                    'bg-slate-200 text-slate-600'
                                }`}>
                                {item.classification}
                            </div>
                            <div>
                                <p className="font-bold text-slate-800 dark:text-zinc-100 text-sm">{item.name}</p>
                                <p className="text-[10px] text-slate-400">Total Vendido: R$ {item.revenue.toFixed(2)}</p>
                            </div>
                        </div>
                        <div className="w-32 h-1.5 bg-slate-200 dark:bg-zinc-700 rounded-full overflow-hidden">
                            <div
                                className={`h-full transition-all duration-1000 ${item.classification === 'A' ? 'bg-emerald-500' :
                                    item.classification === 'B' ? 'bg-amber-500' :
                                        'bg-slate-400'
                                    }`}
                                style={{ width: `${(item.revenue / (abcData[0]?.revenue || 1)) * 100}%` }}
                            ></div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default StatementPage;
