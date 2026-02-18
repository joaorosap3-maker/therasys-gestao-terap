
import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import { useAuth } from '../contexts/AuthContext';
import { useCompany } from '../contexts/CompanyContext';
import { supabase } from '../services/supabaseClient';
import { POPS } from '../constants';
import { POPStatus } from '../types';

const GeneralDashboardPage: React.FC = () => {
    const { user } = useAuth();
    const { selectedCompany } = useCompany();
    const navigate = useNavigate();
    const [balance, setBalance] = useState<number>(0);
    const [recentTransactions, setRecentTransactions] = useState<any[]>([]);
    const [stats, setStats] = useState({
        totalPops: POPS.length,
        pendingPops: POPS.filter(p => p.status === POPStatus.PENDENTE).length,
        expiredPops: POPS.filter(p => p.status === POPStatus.VENCIDO).length
    });

    useEffect(() => {
        if (user) {
            fetchUserData();
        }
    }, [user, selectedCompany]);

    const fetchUserData = async () => {
        if (!user || !selectedCompany) return;

        try {
            // Fetch user balance and transactions
            const { data: profile } = await supabase
                .from('profiles')
                .select('balance')
                .eq('id', user.id)
                .single();
            if (profile) setBalance(profile.balance);

            const { data: txs } = await supabase
                .from('transactions')
                .select('*')
                .eq('user_id', user.id)
                .order('created_at', { ascending: false })
                .limit(3);
            if (txs) setRecentTransactions(txs);
        } catch (err) {
            console.error('Error fetching dashboard data:', err);
        }
    };

    const QUICK_ACTIONS = [
        { label: 'Novo Protocolo', icon: 'add_circle', path: '/editor/new', color: 'bg-primary' },
        { label: 'Comprar Lanches', icon: 'shopping_cart', path: '/marketplace', color: 'bg-emerald-500' },
        { label: 'Auditar Agora', icon: 'history_edu', path: '/audit', color: 'bg-amber-500' },
        { label: 'Cofre Digital', icon: 'vpn_key', path: '/therasafe', color: 'bg-orange-600' },
    ];

    return (
        <div className="max-w-7xl mx-auto p-4 md:p-8 space-y-8 animate-in fade-in duration-500">
            {/* Hero Section */}
            <div className="bg-gradient-to-br from-primary via-primary-dark to-slate-900 rounded-[2rem] p-8 md:p-12 text-white shadow-2xl shadow-primary/20 relative overflow-hidden group">
                <div className="absolute top-0 right-0 size-64 bg-white/5 rounded-full -mr-32 -mt-32 blur-3xl group-hover:bg-white/10 transition-all duration-700"></div>

                <div className="relative z-10 flex flex-col md:flex-row justify-between items-center gap-8">
                    <div className="space-y-4 text-center md:text-left">
                        <div>
                            <p className="text-primary-light text-sm font-bold uppercase tracking-widest mb-2 opacity-80">Bem-vindo de volta,</p>
                            <h1 className="text-4xl md:text-5xl font-display font-black tracking-tight leading-none">
                                {user?.full_name || 'Gestor Thera'}
                            </h1>
                        </div>
                        <p className="text-white/60 text-lg max-w-md leading-relaxed">
                            Seu painel de controle centralizado para conformidade, financeira e gestão da <span className="text-white font-bold">{selectedCompany?.name}</span>.
                        </p>
                    </div>

                    <div className="flex flex-col items-center md:items-end gap-2">
                        <div className="bg-white/10 backdrop-blur-md border border-white/10 px-6 py-4 rounded-3xl text-right">
                            <p className="text-[10px] font-black uppercase tracking-tighter opacity-60 mb-1">Seu Saldo no Mercadinho</p>
                            <p className="text-3xl font-display font-black tracking-tighter text-emerald-400">R$ {balance.toFixed(2)}</p>
                        </div>
                        <Link to="/marketplace/statement" className="text-xs font-bold text-white/40 hover:text-white transition-colors underline underline-offset-4">
                            Ver extrato detalhado
                        </Link>
                    </div>
                </div>
            </div>

            {/* Quick Actions Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {QUICK_ACTIONS.map(action => (
                    <button
                        key={action.label}
                        onClick={() => navigate(action.path)}
                        className="group bg-white dark:bg-zinc-900 border border-slate-100 dark:border-zinc-800 p-6 rounded-3xl flex flex-col items-center gap-4 hover:border-primary transition-all hover:shadow-xl hover:shadow-primary/5 active:scale-95"
                    >
                        <div className={`size-14 ${action.color} text-white rounded-2xl flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform`}>
                            <span className="material-symbols-outlined text-2xl">{action.icon}</span>
                        </div>
                        <span className="text-xs font-bold text-slate-700 dark:text-zinc-300 uppercase tracking-tighter">{action.label}</span>
                    </button>
                ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* POPs Overview Card */}
                <Card className="lg:col-span-2 p-8 space-y-8 !rounded-[2.5rem]">
                    <div className="flex items-center justify-between">
                        <div>
                            <h2 className="text-2xl font-display font-black italic text-slate-800 dark:text-zinc-100 tracking-tight leading-none">Gestão de Conformidade</h2>
                            <p className="text-xs text-slate-400 mt-2 font-medium">Status atual da sua biblioteca de POPs</p>
                        </div>
                        <Button variant="ghost" onClick={() => navigate('/dashboard')}>
                            Ver Tudo
                        </Button>
                    </div>

                    <div className="grid grid-cols-3 gap-6">
                        <div className="p-6 bg-slate-50 dark:bg-zinc-950/50 rounded-3xl border border-slate-100 dark:border-zinc-800 flex flex-col items-center text-center">
                            <p className="text-3xl font-display font-black text-slate-900 dark:text-white mb-1">{stats.totalPops}</p>
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Documentos</p>
                        </div>
                        <div className="p-6 bg-amber-50 dark:bg-amber-500/5 rounded-3xl border border-amber-100 dark:border-amber-500/10 flex flex-col items-center text-center">
                            <p className="text-3xl font-display font-black text-amber-500 mb-1">{stats.pendingPops}</p>
                            <p className="text-[10px] font-bold text-amber-500/70 uppercase tracking-widest">Pendentes</p>
                        </div>
                        <div className="p-6 bg-red-50 dark:bg-red-500/5 rounded-3xl border border-red-100 dark:border-red-500/10 flex flex-col items-center text-center">
                            <p className="text-3xl font-display font-black text-red-500 mb-1">{stats.expiredPops}</p>
                            <p className="text-[10px] font-bold text-red-500/70 uppercase tracking-widest">Vencidos</p>
                        </div>
                    </div>

                    <div className="space-y-4">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Protocolos Recentes</p>
                        <div className="space-y-2">
                            {POPS.slice(0, 3).map(pop => (
                                <Link
                                    key={pop.id}
                                    to={`/pop/${pop.id}`}
                                    className="flex items-center justify-between p-4 bg-white dark:bg-transparent border border-slate-100 dark:border-zinc-800 rounded-2xl hover:border-primary transition-all group"
                                >
                                    <div className="flex items-center gap-4">
                                        <div className="size-10 bg-slate-50 dark:bg-zinc-800 rounded-xl flex items-center justify-center text-slate-400 group-hover:text-primary transition-colors">
                                            <span className="material-symbols-outlined text-sm">description</span>
                                        </div>
                                        <div>
                                            <p className="text-sm font-bold text-slate-800 dark:text-zinc-200">{pop.title}</p>
                                            <p className="text-[10px] text-slate-400 font-mono tracking-tighter uppercase">{pop.code} • v{pop.version}</p>
                                        </div>
                                    </div>
                                    <Badge variant={pop.status === POPStatus.VIGENTE ? 'success' : 'warning'}>
                                        {pop.status}
                                    </Badge>
                                </Link>
                            ))}
                        </div>
                    </div>
                </Card>

                {/* Marketplace Summary Card */}
                <Card className="p-8 space-y-8 !rounded-[2.5rem] flex flex-col">
                    <div className="flex flex-col gap-1">
                        <h2 className="text-2xl font-display font-black italic text-slate-800 dark:text-zinc-100 tracking-tight leading-none">Mercadinho</h2>
                        <p className="text-xs text-slate-400 mt-2 font-medium">Suas atividades financeiras</p>
                    </div>

                    <div className="flex-1 space-y-6">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Últimas Atividades</p>

                        <div className="space-y-4">
                            {recentTransactions.map((tx, idx) => (
                                <div key={tx.id || idx} className="flex items-center gap-4 group">
                                    <div className={`size-10 rounded-full flex items-center justify-center shrink-0 ${tx.type === 'DEBIT' ? 'bg-red-50 text-red-500' : 'bg-emerald-50 text-emerald-500'
                                        }`}>
                                        <span className="material-symbols-outlined text-lg">
                                            {tx.type === 'DEBIT' ? 'shopping_cart' : 'payments'}
                                        </span>
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p className="text-xs font-bold text-slate-700 dark:text-zinc-300 truncate tracking-tight uppercase leading-none mb-1">
                                            {tx.description}
                                        </p>
                                        <p className="text-[9px] text-slate-400 font-medium">
                                            {new Date(tx.created_at).toLocaleDateString()}
                                        </p>
                                    </div>
                                    <p className={`text-xs font-black tracking-tight ${tx.type === 'DEBIT' ? 'text-red-500' : 'text-emerald-500'
                                        }`}>
                                        {tx.type === 'DEBIT' ? '-' : '+'} R$ {tx.amount.toFixed(2)}
                                    </p>
                                </div>
                            ))}

                            {recentTransactions.length === 0 && (
                                <div className="text-center py-12 opacity-30">
                                    <span className="material-symbols-outlined text-4xl mb-2">history</span>
                                    <p className="text-xs font-bold uppercase tracking-widest">Nenhuma atividade recente</p>
                                </div>
                            )}
                        </div>
                    </div>

                    <Button
                        variant="emerald"
                        fullWidth
                        size="lg"
                        className="rounded-2xl"
                        onClick={() => navigate('/marketplace')}
                    >
                        Fazer Compras
                    </Button>
                </Card>

                {/* TheraSafe Summary Card [NEW] */}
                <Card className="p-8 space-y-8 !rounded-[2.5rem] flex flex-col border-orange-100 dark:border-orange-900/20 bg-gradient-to-b from-white to-orange-50/30 dark:from-zinc-900 dark:to-orange-900/5">
                    <div className="flex flex-col gap-1">
                        <h2 className="text-2xl font-display font-black italic text-slate-800 dark:text-zinc-100 tracking-tight leading-none">TheraSafe™</h2>
                        <p className="text-xs text-slate-400 mt-2 font-medium">Custódia de Pertences</p>
                    </div>

                    <div className="flex-1 flex flex-col items-center justify-center text-center space-y-4 py-6">
                        <div className="size-20 bg-orange-100 dark:bg-orange-600/20 text-orange-600 rounded-full flex items-center justify-center shadow-inner">
                            <span className="material-symbols-outlined text-4xl font-bold">vpn_key</span>
                        </div>
                        <div>
                            <p className="text-2xl font-black text-slate-800 dark:text-zinc-100">Cofre Ativo</p>
                            <p className="text-xs text-slate-400 max-w-[180px]">Gestão de eletrônicos, documentos e valores sob custódia.</p>
                        </div>
                    </div>

                    <Button
                        variant="ghost"
                        fullWidth
                        size="lg"
                        className="rounded-2xl border-orange-200 text-orange-600 hover:bg-orange-50"
                        onClick={() => navigate('/therasafe')}
                    >
                        Abrir Cofre
                    </Button>
                </Card>
            </div>
        </div>
    );
};

export default GeneralDashboardPage;
