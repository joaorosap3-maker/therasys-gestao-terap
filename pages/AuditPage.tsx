import React, { useState } from 'react';
import { Link } from 'react-router-dom';

interface AuditEvent {
    id: string;
    timestamp: string;
    user: string;
    avatar: string;
    action: string;
    popId: string;
    popTitle: string;
    version?: string;
    changes?: string;
    type: 'create' | 'edit' | 'approve' | 'reject' | 'permission' | 'export';
}

const MOCK_EVENTS: AuditEvent[] = [
    {
        id: 'e1',
        timestamp: '2024-02-16 14:32:15',
        user: 'Dr. Maria Santos',
        avatar: 'MS',
        action: 'Aprovou',
        popId: 'POP-ADM-001',
        popTitle: 'Protocolo de Higienização de Equipamentos',
        version: 'v2.1',
        type: 'approve'
    },
    {
        id: 'e2',
        timestamp: '2024-02-16 13:15:42',
        user: 'João Silva',
        avatar: 'JS',
        action: 'Editou conteúdo',
        popId: 'POP-ADM-001',
        popTitle: 'Protocolo de Higienização de Equipamentos',
        version: 'v2.0',
        changes: 'Adicionou seção "Equipamentos de Proteção Individual"',
        type: 'edit'
    },
    {
        id: 'e3',
        timestamp: '2024-02-16 11:20:30',
        user: 'Admin Thera',
        avatar: 'AT',
        action: 'Concedeu permissão',
        popId: 'Sistema',
        popTitle: 'Papel "Revisor Técnico" para Dr. Maria Santos',
        type: 'permission'
    },
    {
        id: 'e4',
        timestamp: '2024-02-15 16:45:12',
        user: 'Carla Mendes',
        avatar: 'CM',
        action: 'Criou novo POP',
        popId: 'POP-QUAL-004',
        popTitle: 'Controle de Qualidade de Documentação',
        version: 'v1.0',
        type: 'create'
    },
    {
        id: 'e5',
        timestamp: '2024-02-15 15:12:08',
        user: 'Dr. Paulo Costa',
        avatar: 'PC',
        action: 'Rejeitou revisão',
        popId: 'POP-ADM-002',
        popTitle: 'Procedimento de Admissão de Residentes',
        version: 'v1.3',
        changes: 'Fundamentação técnica insuficiente na seção 3.2',
        type: 'reject'
    },
    {
        id: 'e6',
        timestamp: '2024-02-15 10:30:55',
        user: 'João Silva',
        avatar: 'JS',
        action: 'Exportou para PDF',
        popId: 'POP-ADM-001',
        popTitle: 'Protocolo de Higienização de Equipamentos',
        type: 'export'
    }
];

const AuditPage: React.FC = () => {
    const [searchTerm, setSearchTerm] = useState('');
    const [filterType, setFilterType] = useState<string>('all');
    const [dateRange, setDateRange] = useState<string>('7days');

    const getEventIcon = (type: string) => {
        switch (type) {
            case 'create': return 'add_circle';
            case 'edit': return 'edit_document';
            case 'approve': return 'check_circle';
            case 'reject': return 'cancel';
            case 'permission': return 'shield_lock';
            case 'export': return 'download';
            default: return 'history';
        }
    };

    const getEventColor = (type: string) => {
        switch (type) {
            case 'create': return 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 border-blue-200';
            case 'edit': return 'bg-amber-50 dark:bg-amber-900/20 text-amber-600 border-amber-200';
            case 'approve': return 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 border-emerald-200';
            case 'reject': return 'bg-red-50 dark:bg-red-900/20 text-red-600 border-red-200';
            case 'permission': return 'bg-purple-50 dark:bg-purple-900/20 text-purple-600 border-purple-200';
            case 'export': return 'bg-slate-50 dark:bg-slate-900/20 text-slate-600 border-slate-200';
            default: return 'bg-slate-50 dark:bg-slate-900/20 text-slate-600 border-slate-200';
        }
    };

    const filteredEvents = MOCK_EVENTS.filter(event => {
        const matchesSearch = event.popTitle.toLowerCase().includes(searchTerm.toLowerCase()) ||
            event.user.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesType = filterType === 'all' || event.type === filterType;
        return matchesSearch && matchesType;
    });

    return (
        <div className="max-w-7xl mx-auto p-8 space-y-8 animate-in fade-in duration-500">
            {/* Header */}
            <div className="space-y-4">
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-4xl font-display font-bold tracking-tight text-[#221610] dark:text-white">Auditoria de POPs</h1>
                        <p className="text-slate-500 dark:text-zinc-400 mt-2 max-w-2xl text-sm leading-relaxed">
                            Rastreamento completo de todas as ações e modificações nos documentos. Todos os eventos são registrados com timestamp e usuário responsável.
                        </p>
                    </div>
                    <button className="flex items-center gap-2 px-5 py-3 bg-primary hover:bg-primary-dark text-white rounded-xl shadow-lg shadow-primary/20 transition-all text-sm font-bold">
                        <span className="material-symbols-outlined text-lg">download</span>
                        Exportar Relatório
                    </button>
                </div>

                {/* Filters Bar */}
                <div className="flex flex-col md:flex-row gap-4 bg-white dark:bg-zinc-900 p-6 rounded-xl border border-primary/10 shadow-sm">
                    {/* Search */}
                    <div className="flex-1 flex items-center bg-slate-50 dark:bg-zinc-800 rounded-lg px-4 py-3 border border-slate-200 dark:border-zinc-700">
                        <span className="material-symbols-outlined text-slate-400 text-lg">search</span>
                        <input
                            type="text"
                            placeholder="Buscar por POP, usuário ou ação..."
                            className="bg-transparent border-none focus:ring-0 text-sm w-full placeholder:text-slate-400 ml-2"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>

                    {/* Type Filter */}
                    <select
                        value={filterType}
                        onChange={(e) => setFilterType(e.target.value)}
                        className="px-4 py-3 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg text-sm font-bold text-slate-600 dark:text-zinc-300 focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    >
                        <option value="all">Todas as Ações</option>
                        <option value="create">Criação</option>
                        <option value="edit">Edição</option>
                        <option value="approve">Aprovação</option>
                        <option value="reject">Rejeição</option>
                        <option value="permission">Permissões</option>
                        <option value="export">Exportações</option>
                    </select>

                    {/* Date Range */}
                    <select
                        value={dateRange}
                        onChange={(e) => setDateRange(e.target.value)}
                        className="px-4 py-3 bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 rounded-lg text-sm font-bold text-slate-600 dark:text-zinc-300 focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    >
                        <option value="24h">Últimas 24h</option>
                        <option value="7days">Últimos 7 dias</option>
                        <option value="30days">Últimos 30 dias</option>
                        <option value="all">Todo o período</option>
                    </select>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {[
                        { label: 'Total de Eventos', value: '156', icon: 'history', color: 'text-primary' },
                        { label: 'Aprovações', value: '42', icon: 'check_circle', color: 'text-emerald-600' },
                        { label: 'Edições', value: '89', icon: 'edit_document', color: 'text-amber-600' },
                        { label: 'Exportações', value: '25', icon: 'download', color: 'text-slate-600' }
                    ].map((stat, i) => (
                        <div key={i} className="bg-white dark:bg-zinc-900 border border-primary/10 rounded-xl p-4 shadow-sm">
                            <div className="flex items-center justify-between mb-2">
                                <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">{stat.label}</span>
                                <span className={`material-symbols-outlined text-lg ${stat.color}`}>{stat.icon}</span>
                            </div>
                            <p className="text-2xl font-black text-slate-800 dark:text-zinc-200">{stat.value}</p>
                        </div>
                    ))}
                </div>
            </div>

            {/* Timeline */}
            <div className="bg-white dark:bg-zinc-900 border border-primary/10 rounded-2xl shadow-sm overflow-hidden">
                <div className="p-6 border-b border-primary/10 bg-slate-50/50 dark:bg-zinc-950/30">
                    <div className="flex items-center justify-between">
                        <h2 className="text-sm font-black text-slate-700 dark:text-zinc-300 uppercase tracking-wider">Timeline de Eventos</h2>
                        <span className="text-xs text-slate-400 font-medium">{filteredEvents.length} eventos encontrados</span>
                    </div>
                </div>

                <div className="divide-y divide-slate-100 dark:divide-zinc-800">
                    {filteredEvents.map(event => (
                        <div key={event.id} className="p-6 hover:bg-slate-50 dark:hover:bg-zinc-800/30 transition-colors group">
                            <div className="flex gap-6">
                                {/* Avatar */}
                                <div className="shrink-0">
                                    <div className="size-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold text-sm border-2 border-primary/20">
                                        {event.avatar}
                                    </div>
                                </div>

                                {/* Content */}
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-start justify-between gap-4 mb-2">
                                        <div>
                                            <p className="text-sm font-bold text-slate-800 dark:text-zinc-200">
                                                {event.user} <span className="font-normal text-slate-500">{event.action}</span>
                                            </p>
                                            <p className="text-xs text-slate-400 mt-0.5 flex items-center gap-1.5">
                                                <span className="material-symbols-outlined text-xs">schedule</span>
                                                {event.timestamp}
                                            </p>
                                        </div>
                                        <div className={`shrink-0 px-3 py-1.5 rounded-lg border flex items-center gap-1.5 ${getEventColor(event.type)}`}>
                                            <span className="material-symbols-outlined text-sm">{getEventIcon(event.type)}</span>
                                            <span className="text-xs font-bold capitalize">{event.type === 'create' ? 'Criação' : event.type === 'edit' ? 'Edição' : event.type === 'approve' ? 'Aprovação' : event.type === 'reject' ? 'Rejeição' : event.type === 'permission' ? 'Permissão' : 'Exportação'}</span>
                                        </div>
                                    </div>

                                    <div className="bg-slate-50 dark:bg-zinc-800/50 p-4 rounded-xl border border-slate-100 dark:border-zinc-700/50">
                                        <div className="flex items-start justify-between gap-4">
                                            <div className="flex-1">
                                                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Documento</p>
                                                <p className="text-sm font-bold text-slate-800 dark:text-zinc-200">{event.popId}</p>
                                                <p className="text-xs text-slate-500 mt-0.5">{event.popTitle}</p>
                                                {event.version && (
                                                    <span className="inline-block mt-2 text-[10px] font-bold bg-primary/10 text-primary px-2 py-0.5 rounded-full">
                                                        {event.version}
                                                    </span>
                                                )}
                                            </div>
                                            <button className="opacity-0 group-hover:opacity-100 transition-opacity px-3 py-1.5 text-xs font-bold text-primary hover:bg-primary/5 rounded-lg border border-primary/10">
                                                Ver Detalhes
                                            </button>
                                        </div>
                                        {event.changes && (
                                            <div className="mt-3 pt-3 border-t border-slate-200 dark:border-zinc-700">
                                                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Alterações</p>
                                                <p className="text-xs text-slate-600 dark:text-zinc-400">{event.changes}</p>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}

                    {filteredEvents.length === 0 && (
                        <div className="py-20 flex flex-col items-center justify-center text-slate-400">
                            <span className="material-symbols-outlined text-5xl mb-4 opacity-20">search_off</span>
                            <p className="font-display font-medium">Nenhum evento encontrado com os filtros aplicados</p>
                        </div>
                    )}
                </div>
            </div>

            {/* Info Banner */}
            <div className="p-6 bg-primary/5 rounded-2xl border border-primary/10 flex items-start gap-4">
                <div className="size-10 bg-primary/10 text-primary rounded-xl flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined">info</span>
                </div>
                <div>
                    <h4 className="text-sm font-bold text-primary uppercase tracking-tighter">Conformidade Regulatória</h4>
                    <p className="text-xs text-slate-600 dark:text-zinc-400 mt-1 leading-relaxed">
                        Todos os eventos são preservados permanentemente e protegidos contra modificação. O registro de auditoria está em conformidade com as diretrizes de rastreabilidade documental exigidas por órgãos reguladores de saúde.
                    </p>
                </div>
            </div>
        </div>
    );
};

export default AuditPage;
