import React, { useState, useEffect } from 'react';
import { supabase } from '../services/supabaseClient';
import { useAuth } from '../contexts/AuthContext';
import { useCompany } from '../contexts/CompanyContext';
import { useParams, useNavigate } from 'react-router-dom';

const TheraFluxPage: React.FC = () => {
    const { user } = useAuth();
    const { selectedCompany } = useCompany();
    const { tab = 'schedule' } = useParams<{ tab: string }>();
    const navigate = useNavigate();

    const [loading, setLoading] = useState(true);
    const [residents, setResidents] = useState<any[]>([]);
    const [tasks, setTasks] = useState<any[]>([]);
    const [schedule, setSchedule] = useState<any[]>([]);
    const [weeklySchedule, setWeeklySchedule] = useState<any[]>([]);
    const [unlinkedProfiles, setUnlinkedProfiles] = useState<any[]>([]);

    // Modals
    const [isResidentModalOpen, setIsResidentModalOpen] = useState(false);
    const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
    const [isUpgradeModalOpen, setIsUpgradeModalOpen] = useState(false);
    const [limitType, setLimitType] = useState<'residentes' | 'usuarios'>('residentes');

    // Forms
    const [newResident, setNewResident] = useState({ profile_id: '', aptitudes: '', status: 'ativo' });
    const [newTask, setNewTask] = useState({ name: '', description: '', weight: 1, required_people: 1 });

    useEffect(() => {
        if (selectedCompany) {
            fetchData();
        }
    }, [selectedCompany, tab]);

    const fetchData = async () => {
        setLoading(true);
        try {
            // Fetch Residents
            const { data: rData } = await supabase
                .from('flux_residents')
                .select('*, profile:profiles(full_name)')
                .eq('company_id', selectedCompany?.id)
                .order('entry_date');
            if (rData) setResidents(rData);

            // Fetch Tasks
            const { data: tData } = await supabase
                .from('flux_tasks')
                .select('*')
                .eq('company_id', selectedCompany?.id);
            if (tData) setTasks(tData);

            // Fetch Current Schedule (simplified for now)
            const { data: sData } = await supabase
                .from('flux_schedules')
                .select('*, resident:flux_residents(profile:profiles(full_name)), task:flux_tasks(name)')
                .eq('company_id', selectedCompany?.id)
                .eq('date', new Date().toISOString().split('T')[0]);
            if (sData) setSchedule(sData);

            // Fetch Weekly Schedule
            const today = new Date();
            const sunday = new Date(today);
            sunday.setDate(today.getDate() - today.getDay());
            const saturday = new Date(sunday);
            saturday.setDate(sunday.getDate() + 6);

            const { data: wData } = await supabase
                .from('flux_schedules')
                .select('*, resident:flux_residents(profile:profiles(full_name)), task:flux_tasks(name)')
                .eq('company_id', selectedCompany?.id)
                .gte('date', sunday.toISOString().split('T')[0])
                .lte('date', saturday.toISOString().split('T')[0]);
            if (wData) setWeeklySchedule(wData);

            // Fetch Unlinked Profiles (profiles not yet in flux_residents)
            const { data: profiles } = await supabase
                .from('profiles')
                .select('id, full_name')
                .eq('company_id', selectedCompany?.id);

            if (profiles && rData) {
                const linkedIds = new Set(rData.map((r: any) => r.profile_id));
                setUnlinkedProfiles(profiles.filter(p => !linkedIds.has(p.id)));
            }

        } catch (err) {
            console.error('Error fetching TheraFlux data:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleSaveResident = async (e: React.FormEvent) => {
        e.preventDefault();

        // Check Limit
        const limit = selectedCompany?.subscription?.plano?.limite_residentes || 25;
        if (residents.length >= limit) {
            setLimitType('residentes');
            setIsUpgradeModalOpen(true);
            return;
        }

        try {
            const { error } = await supabase
                .from('flux_residents')
                .insert([{
                    ...newResident,
                    aptitudes: newResident.aptitudes.split(',').map(a => a.trim()).filter(a => a),
                    company_id: selectedCompany?.id
                }]);
            if (error) throw error;
            setIsResidentModalOpen(false);
            setNewResident({ profile_id: '', aptitudes: '', status: 'ativo' });
            fetchData();
        } catch (err: any) { alert('Erro: ' + err.message); }
    };

    const handleSaveTask = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            const { error } = await supabase
                .from('flux_tasks')
                .insert([{ ...newTask, company_id: selectedCompany?.id }]);
            if (error) throw error;
            setIsTaskModalOpen(false);
            setNewTask({ name: '', description: '', weight: 1, required_people: 1 });
            fetchData();
        } catch (err: any) { alert('Erro: ' + err.message); }
    };

    const generateSchedule = async (targetDate: string = new Date().toISOString().split('T')[0]) => {
        setLoading(true);
        try {
            // 1. Get eligible residents (Active & > 7 days)
            const sevenDaysAgo = new Date(targetDate);
            sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

            const eligibleResidents = residents.filter(r =>
                r.status === 'ativo' &&
                new Date(r.entry_date) <= sevenDaysAgo
            ).sort((a, b) => a.merit_points - b.merit_points); // Fair: less points first

            if (eligibleResidents.length === 0) {
                alert('Nenhum residente apto para escala na data selecionada.');
                return;
            }

            // 2. Clear target date's schedule
            await supabase.from('flux_schedules').delete().eq('company_id', selectedCompany?.id).eq('date', targetDate);

            // 3. Distribution algorithm with Aptitude check
            let residentIndex = 0;
            const newSchedules = [];
            const usedInDate = new Set();

            for (const task of tasks) {
                let assignedToTask = 0;
                // Try to find residents that match task name in aptitudes OR have no specific restrictions
                for (const resident of eligibleResidents) {
                    if (assignedToTask >= task.required_people) break;
                    if (usedInDate.has(resident.id)) continue;

                    // Simple matching: if empty aptitudes = can do everything. 
                    // If not empty, task name must be included.
                    const canDo = resident.aptitudes.length === 0 ||
                        resident.aptitudes.some((a: string) => task.name.toLowerCase().includes(a.toLowerCase()));

                    if (canDo) {
                        newSchedules.push({
                            company_id: selectedCompany?.id,
                            resident_id: resident.id,
                            task_id: task.id,
                            date: targetDate
                        });

                        // Update merit points
                        await supabase.rpc('increment_merit', {
                            resident_uuid: resident.id,
                            pts: task.weight
                        });

                        usedInDate.add(resident.id);
                        assignedToTask++;
                    }
                }
            }

            if (newSchedules.length > 0) {
                await supabase.from('flux_schedules').insert(newSchedules);
            }

            alert(`Escala para ${targetDate} gerada com sucesso!`);
            fetchData();
        } catch (err: any) {
            alert('Erro ao gerar escala: ' + err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleManualSwap = async (scheduleId: string) => {
        const reason = prompt('Motivo da troca manual:');
        if (!reason) return;

        try {
            const { error } = await supabase
                .from('flux_schedules')
                .update({ is_manual_swap: true, swap_reason: reason })
                .eq('id', scheduleId);
            if (error) throw error;
            fetchData();
        } catch (err: any) { alert(err.message); }
    };

    return (
        <div className="p-8 max-w-7xl mx-auto space-y-8 animate-in fade-in duration-500">
            {/* Header */}
            <header className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="space-y-1">
                    <div className="flex items-center gap-3">
                        <div className="size-10 bg-blue-100 text-blue-600 rounded-2xl flex items-center justify-center">
                            <span className="material-symbols-outlined text-2xl font-bold">auto_awesome_motion</span>
                        </div>
                        <h1 className="text-4xl font-display font-bold tracking-tight text-[#221610] dark:text-white">
                            TheraFlux™ <span className="text-blue-600 font-normal">Escalas Inteligentes</span>
                        </h1>
                    </div>
                    <p className="text-slate-500 dark:text-zinc-400 text-sm pl-13">
                        Gestão de tarefas, rotação meritocrática e controle de escala semanal.
                    </p>
                </div>

                <div className="flex gap-3">
                    <button
                        onClick={generateSchedule}
                        className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-sm shadow-lg shadow-blue-600/20 transition-all flex items-center gap-2"
                    >
                        <span className="material-symbols-outlined">magic_button</span>
                        Gerar Escala de Hoje
                    </button>
                </div>
            </header>

            {/* Stats Overview */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                {[
                    {
                        label: 'Residentes no Plano',
                        value: `${residents.filter(r => r.status === 'ativo').length} / ${selectedCompany?.subscription?.plano?.limite_residentes || 25}`,
                        icon: 'diversity_3',
                        color: 'text-blue-600',
                        isLimit: true
                    },
                    { label: 'Em Adaptação', value: residents.filter(r => r.status === 'adaptacao').length, icon: 'child_care', color: 'text-amber-600' },
                    { label: 'Tarefas Ativas', value: tasks.length, icon: 'checklist', color: 'text-emerald-600' },
                    { label: 'Escalados Hoje', value: schedule.length, icon: 'verified', color: 'text-purple-600' },
                ].map((stat, i) => (
                    <div key={i} className={`bg-white dark:bg-zinc-900 p-6 rounded-3xl border shadow-sm flex items-center gap-4 ${stat.isLimit && residents.filter(r => r.status === 'ativo').length >= (selectedCompany?.subscription?.plano?.limite_residentes || 25) * 0.9 ? 'border-amber-200 bg-amber-50/10' : 'border-slate-100 dark:border-zinc-800'}`}>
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
                    { id: 'schedule', label: 'Escala Diária', icon: 'calendar_view_day' },
                    { id: 'weekly', label: 'Escala Semanal', icon: 'calendar_view_week' },
                    { id: 'residents', label: 'Residentes', icon: 'group' },
                    { id: 'tasks', label: 'Tarefas', icon: 'fact_check' },
                ].map(t => (
                    <button
                        key={t.id}
                        onClick={() => navigate(`/theraflux/${t.id}`)}
                        className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-bold transition-all ${tab === t.id
                            ? 'bg-white dark:bg-zinc-700 text-blue-600 shadow-sm'
                            : 'text-slate-500 hover:text-slate-700 dark:text-zinc-400'
                            }`}
                    >
                        <span className="material-symbols-outlined text-lg">{t.icon}</span>
                        {t.label}
                    </button>
                ))}
            </div>

            {/* Content Area */}
            <div className="bg-white dark:bg-zinc-900 border border-slate-100 dark:border-zinc-800 rounded-3xl overflow-hidden shadow-sm p-8">
                {loading ? (
                    <div className="py-20 flex justify-center">
                        <div className="size-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin"></div>
                    </div>
                ) : (
                    <div className="space-y-6">
                        {tab === 'schedule' && (
                            <div className="space-y-6">
                                <div className="flex justify-between items-center">
                                    <div className="flex gap-2">
                                        <button
                                            onClick={() => generateSchedule(new Date().toISOString().split('T')[0])}
                                            className="px-4 py-2 bg-blue-50 text-blue-600 rounded-xl text-xs font-bold border border-blue-100 hover:bg-blue-100 transition-all"
                                        >
                                            Hoje
                                        </button>
                                        <button
                                            onClick={() => {
                                                const tomorrow = new Date();
                                                tomorrow.setDate(tomorrow.getDate() + 1);
                                                generateSchedule(tomorrow.toISOString().split('T')[0]);
                                            }}
                                            className="px-4 py-2 bg-slate-50 text-slate-600 rounded-xl text-xs font-bold border border-slate-100 hover:bg-slate-100 transition-all"
                                        >
                                            Amanhã
                                        </button>
                                    </div>
                                    <p className="text-sm font-bold text-slate-400">Escala de {new Date().toLocaleDateString()}</p>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                    {schedule.length === 0 ? (
                                        <div className="col-span-full py-20 text-center">
                                            <span className="material-symbols-outlined text-4xl text-slate-200 mb-2">event_busy</span>
                                            <p className="text-slate-400 text-sm italic">Nenhuma escala gerada para hoje.</p>
                                        </div>
                                    ) : (
                                        schedule.map(s => (
                                            <div key={s.id} className="p-5 bg-white dark:bg-zinc-800 rounded-3xl border border-slate-100 dark:border-zinc-700 shadow-sm group hover:border-blue-200 transition-all">
                                                <div className="flex justify-between items-start mb-4">
                                                    <div>
                                                        <p className="text-[10px] font-black text-blue-600 uppercase tracking-widest leading-none mb-1">{s.task?.name}</p>
                                                        <h4 className="font-bold text-slate-800 dark:text-zinc-100">{s.resident?.profile?.full_name}</h4>
                                                    </div>
                                                    <div className="flex gap-2">
                                                        {s.task?.name.toLowerCase().includes('lavanderia') && (
                                                            <button
                                                                onClick={() => navigate('/theralav/movements')}
                                                                className="size-8 bg-blue-50 text-blue-600 rounded-lg flex items-center justify-center hover:bg-blue-100 transition-all"
                                                                title="Registrar Trocas"
                                                            >
                                                                <span className="material-symbols-outlined text-sm">local_laundry_service</span>
                                                            </button>
                                                        )}
                                                        <button
                                                            onClick={() => handleManualSwap(s.id)}
                                                            className="size-8 bg-slate-50 text-slate-400 rounded-lg flex items-center justify-center hover:bg-amber-50 hover:text-amber-600 transition-all"
                                                            title="Troca Manual"
                                                        >
                                                            <span className="material-symbols-outlined text-sm">swap_horiz</span>
                                                        </button>
                                                    </div>
                                                </div>

                                                {s.is_manual_swap && (
                                                    <div className="mt-2 p-2 bg-amber-50 rounded-lg text-[9px] text-amber-700 font-bold border border-amber-100">
                                                        ⚠️ TROCA: {s.swap_reason}
                                                    </div>
                                                )}
                                            </div>
                                        ))
                                    )}
                                </div>
                            </div>
                        )}

                        {tab === 'residents' && (
                            <div className="space-y-6">
                                <div className="flex justify-between items-center">
                                    <h2 className="text-xl font-bold text-slate-800 dark:text-zinc-100 italic tracking-tighter">Corpo de Residentes</h2>
                                    <button
                                        onClick={() => setIsResidentModalOpen(true)}
                                        className="px-4 py-2 bg-slate-900 dark:bg-white dark:text-slate-900 text-white rounded-xl text-xs font-bold"
                                    >
                                        + Vincular Residente
                                    </button>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    {residents.map(r => (
                                        <div key={r.id} className="flex items-center justify-between p-6 bg-slate-50/50 dark:bg-zinc-800/20 border border-slate-100 dark:border-zinc-800 rounded-3xl group hover:border-blue-200 transition-all">
                                            <div className="flex items-center gap-3">
                                                <div className="size-12 bg-white dark:bg-zinc-800 rounded-2xl flex items-center justify-center font-bold text-blue-600 shadow-sm border border-slate-100 dark:border-zinc-700">
                                                    {r.profile?.full_name?.[0]}
                                                </div>
                                                <div>
                                                    <p className="font-bold text-sm text-slate-800 dark:text-zinc-100">{r.profile?.full_name}</p>
                                                    <div className="flex gap-2 items-center mt-1">
                                                        <span className={`px-2 py-0.5 rounded-full text-[8px] font-black uppercase ${r.status === 'ativo' ? 'bg-emerald-100 text-emerald-700' :
                                                            r.status === 'adaptacao' ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'
                                                            }`}>
                                                            {r.status}
                                                        </span>
                                                        <span className="text-[10px] text-slate-400 font-medium italic">Entrada: {new Date(r.entry_date).toLocaleDateString()}</span>
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="text-right">
                                                <p className="text-lg font-black text-blue-600">{r.merit_points} pts</p>
                                                <p className="text-[9px] text-slate-400 font-bold uppercase">Mérito</p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {tab === 'tasks' && (
                            <div className="space-y-6">
                                <div className="flex justify-between items-center">
                                    <h2 className="text-xl font-bold text-slate-800 dark:text-zinc-100 italic tracking-tighter">Postos e Tarefas</h2>
                                    <button
                                        onClick={() => setIsTaskModalOpen(true)}
                                        className="px-4 py-2 bg-slate-900 dark:bg-white dark:text-slate-900 text-white rounded-xl text-xs font-bold"
                                    >
                                        + Nova Tarefa
                                    </button>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                    {tasks.map(t => (
                                        <div key={t.id} className="p-6 bg-slate-50 dark:bg-zinc-800 border border-slate-100 dark:border-zinc-700 rounded-3xl space-y-4 hover:shadow-lg transition-all">
                                            <div className="flex justify-between items-start">
                                                <h3 className="font-bold text-slate-800 dark:text-zinc-100">{t.name}</h3>
                                                <span className="size-8 bg-white dark:bg-zinc-700 rounded-lg flex items-center justify-center text-blue-600 shadow-sm">
                                                    <span className="material-symbols-outlined text-sm">work</span>
                                                </span>
                                            </div>
                                            <p className="text-xs text-slate-500 h-8 line-clamp-2">{t.description}</p>
                                            <div className="flex flex-wrap gap-2 pt-2">
                                                <span className="px-2 py-1 bg-blue-50 text-blue-700 rounded-lg text-[10px] font-black uppercase border border-blue-100">Peso {t.weight}</span>
                                                <span className="px-2 py-1 bg-slate-100 text-slate-600 rounded-lg text-[10px] font-black uppercase border border-slate-100">{t.required_people} Pessoas</span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* Resident Modal */}
            {
                isResidentModalOpen && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-300">
                        <div className="bg-white dark:bg-zinc-900 w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden">
                            <div className="p-8 border-b border-slate-100 dark:border-zinc-800 flex justify-between items-center">
                                <h2 className="text-xl font-bold text-slate-800 dark:text-zinc-100">Vincular Residente ao Flux</h2>
                                <button onClick={() => setIsResidentModalOpen(false)} className="text-slate-400"><span className="material-symbols-outlined">close</span></button>
                            </div>
                            <form onSubmit={handleSaveResident} className="p-8 space-y-6">
                                <div className="space-y-2">
                                    <label className="text-xs font-black text-slate-400 uppercase tracking-widest">Selecionar Perfil</label>
                                    <select
                                        required
                                        className="w-full p-3 bg-slate-50 dark:bg-zinc-800 rounded-xl border-none text-sm font-bold"
                                        value={newResident.profile_id}
                                        onChange={e => setNewResident({ ...newResident, profile_id: e.target.value })}
                                    >
                                        <option value="">Selecione um usuário...</option>
                                        {unlinkedProfiles.map(p => <option key={p.id} value={p.id}>{p.full_name}</option>)}
                                    </select>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-xs font-black text-slate-400 uppercase tracking-widest">Aptidões (Separadas por vírgula)</label>
                                    <input
                                        placeholder="Ex: Cozinha, Limpeza Leve, Pesado"
                                        className="w-full p-3 bg-slate-50 dark:bg-zinc-800 rounded-xl border-none text-sm font-bold"
                                        value={newResident.aptitudes}
                                        onChange={e => setNewResident({ ...newResident, aptitudes: e.target.value })}
                                    />
                                </div>
                                <div className="grid grid-cols-2 gap-3">
                                    <button type="button" onClick={() => setIsResidentModalOpen(false)} className="py-4 bg-slate-100 rounded-2xl font-bold text-xs uppercase tracking-widest">Cancelar</button>
                                    <button type="submit" className="py-4 bg-blue-600 text-white rounded-2xl font-bold text-xs uppercase tracking-widest">Salvar</button>
                                </div>
                            </form>
                        </div>
                    </div>
                )
            }

            {/* Task Modal */}
            {
                isTaskModalOpen && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-300">
                        <div className="bg-white dark:bg-zinc-900 w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden">
                            <div className="p-8 border-b border-slate-100 dark:border-zinc-800 flex justify-between items-center">
                                <h2 className="text-xl font-bold text-slate-800 dark:text-zinc-100">Nova Tarefa Terapêutica</h2>
                                <button onClick={() => setIsTaskModalOpen(false)} className="text-slate-400"><span className="material-symbols-outlined">close</span></button>
                            </div>
                            <form onSubmit={handleSaveTask} className="p-8 space-y-6">
                                <div className="space-y-2">
                                    <label className="text-xs font-black text-slate-400 uppercase tracking-widest">Nome da Tarefa</label>
                                    <input required className="w-full p-3 bg-slate-50 dark:bg-zinc-800 rounded-xl border-none text-sm font-bold" value={newTask.name} onChange={e => setNewTask({ ...newTask, name: e.target.value })} />
                                </div>
                                <div className="grid grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <label className="text-xs font-black text-slate-400 uppercase tracking-widest">Peso (1-5)</label>
                                        <input type="number" min="1" max="5" className="w-full p-3 bg-slate-50 dark:bg-zinc-800 rounded-xl border-none text-sm font-bold" value={newTask.weight} onChange={e => setNewTask({ ...newTask, weight: parseInt(e.target.value) })} />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-xs font-black text-slate-400 uppercase tracking-widest">Pessoas Necessárias</label>
                                        <input type="number" min="1" className="w-full p-3 bg-slate-50 dark:bg-zinc-800 rounded-xl border-none text-sm font-bold" value={newTask.required_people} onChange={e => setNewTask({ ...newTask, required_people: parseInt(e.target.value) })} />
                                    </div>
                                </div>
                                <div className="grid grid-cols-2 gap-3">
                                    <button type="button" onClick={() => setIsTaskModalOpen(false)} className="py-4 bg-slate-100 rounded-2xl font-bold text-xs uppercase tracking-widest">Cancelar</button>
                                    <button type="submit" className="py-4 bg-blue-600 text-white rounded-2xl font-bold text-xs uppercase tracking-widest">Criar Tarefa</button>
                                </div>
                            </form>
                        </div>
                    </div>
                )
            }
            {/* Upgrade Modal */}
            {
                isUpgradeModalOpen && (
                    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md animate-in fade-in duration-300">
                        <div className="bg-white dark:bg-zinc-900 w-full max-w-md rounded-[2.5rem] shadow-2xl overflow-hidden border border-amber-100 dark:border-amber-900/30">
                            <div className="p-10 text-center space-y-6">
                                <div className="size-20 bg-amber-100 text-amber-600 rounded-3xl flex items-center justify-center mx-auto">
                                    <span className="material-symbols-outlined text-4xl">rocket_launch</span>
                                </div>
                                <div className="space-y-2">
                                    <h2 className="text-2xl font-display font-bold text-[#221610] dark:text-white">Limite do Plano Atingido</h2>
                                    <p className="text-slate-500 dark:text-zinc-400 text-sm leading-relaxed">
                                        Sua instituição atingiu o limite de {limitType} do plano <b>{selectedCompany?.subscription?.plano?.nome || 'Essencial'}</b>.
                                    </p>
                                </div>

                                <div className="bg-blue-50 dark:bg-blue-900/20 p-6 rounded-3xl border border-blue-100 dark:border-blue-800/30 text-left">
                                    <p className="text-[10px] font-black text-blue-600 uppercase tracking-widest mb-3">Recomendação:</p>
                                    <p className="text-sm font-bold text-blue-900 dark:text-blue-200 leading-tight">
                                        Faça o upgrade para o plano <b>Profissional</b> e libere até 60 residentes e +10 usuários ADM.
                                    </p>
                                </div>

                                <div className="grid grid-cols-1 gap-3 pt-2">
                                    <button
                                        onClick={() => alert('Direcionando para checkout...')}
                                        className="w-full py-4 bg-blue-600 text-white rounded-2xl font-bold text-sm shadow-xl shadow-blue-600/20 hover:scale-[1.02] transition-all"
                                    >
                                        Fazer Upgrade Agora
                                    </button>
                                    <button
                                        onClick={() => setIsUpgradeModalOpen(false)}
                                        className="w-full py-4 bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-400 rounded-2xl font-bold text-xs uppercase tracking-widest"
                                    >
                                        Talvez depois
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                )
            }
        </div >
    );
};

export default TheraFluxPage;
