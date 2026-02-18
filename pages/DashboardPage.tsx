
import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { SECTORS, POPS } from '../constants';
import { POPStatus, Sector, POP } from '../types';
import DashboardSidebar from '../components/dashboard/DashboardSidebar';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';

const DashboardPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'sectors' | 'reviews'>('sectors');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedSectors, setExpandedSectors] = useState<Set<string>>(new Set(['1', '2', '3']));

  const pendingReviews = POPS.filter(p => p.status === POPStatus.PENDENTE);
  const totalPops = POPS.length;
  const expiredPops = POPS.filter(p => p.status === POPStatus.VENCIDO).length;

  const toggleSector = (id: string) => {
    const next = new Set(expandedSectors);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setExpandedSectors(next);
  };

  // Helper to get all POPs for a sector and its sub-sectors
  const getPopsForSectorBranch = (sectorId: string): POP[] => {
    const subSectors = SECTORS.filter(s => s.parentId === sectorId).map(s => s.id);
    return POPS.filter(p => p.sectorId === sectorId || subSectors.includes(p.sectorId));
  };

  const filteredParentSectors = useMemo(() => {
    const parents = SECTORS.filter(s => !s.parentId);
    if (!searchQuery) return parents;

    return parents.filter(p => {
      const branchPops = getPopsForSectorBranch(p.id);
      const subSectors = SECTORS.filter(s => s.parentId === p.id);
      const matchesName = p.name.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesSub = subSectors.some(s => s.name.toLowerCase().includes(searchQuery.toLowerCase()));
      const matchesPops = branchPops.some(pop => pop.title.toLowerCase().includes(searchQuery.toLowerCase()));
      return matchesName || matchesSub || matchesPops;
    });
  }, [searchQuery]);

  return (
    <div className="max-w-7xl mx-auto p-8 space-y-8 animate-in fade-in duration-500">
      {/* Header & Stats */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl font-display font-bold tracking-tight dark:text-white">Painel de Gestão de POPs</h1>
          <nav className="flex text-sm text-primary font-medium gap-2 items-center opacity-70">
            <span>TheraSys</span>
            <span className="material-symbols-outlined text-xs">chevron_right</span>
            <span>Dashboard Hierárquico</span>
          </nav>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 flex-1 max-w-2xl">
          <Card className="flex flex-col justify-center">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter mb-1">Total POPs</p>
            <p className="text-2xl font-display font-bold text-slate-900 dark:text-white">{totalPops}</p>
          </Card>
          <Card className="flex flex-col justify-center">
            <p className="text-[10px] font-bold text-amber-500 uppercase tracking-tighter mb-1">Em Revisão</p>
            <p className="text-2xl font-display font-bold text-amber-500">{pendingReviews.length}</p>
          </Card>
          <Card className="flex flex-col justify-center">
            <p className="text-[10px] font-bold text-red-500 uppercase tracking-tighter mb-1">Vencidos</p>
            <p className="text-2xl font-display font-bold text-red-500">{expiredPops}</p>
          </Card>
          <div className="bg-primary text-white p-4 rounded-xl shadow-lg shadow-primary/20">
            <p className="text-[10px] font-bold opacity-80 uppercase tracking-tighter mb-1">Anexos Ativos</p>
            <p className="text-2xl font-display font-bold">128</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-8">
        {/* Main Content Area */}
        <div className="space-y-6">
          {/* Controls */}
          <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
            <div className="flex items-center gap-1 bg-slate-100 dark:bg-zinc-900 p-1 rounded-xl w-fit border border-primary/5">
              <button
                onClick={() => setActiveTab('sectors')}
                className={`px-6 py-2.5 rounded-lg text-sm font-bold transition-all flex items-center gap-2 ${activeTab === 'sectors' ? 'bg-white dark:bg-zinc-800 shadow-sm text-primary' : 'text-slate-500 hover:text-primary'}`}
              >
                <span className="material-symbols-outlined text-lg">account_tree</span>
                Hierarquia
              </button>
              <button
                onClick={() => setActiveTab('reviews')}
                className={`px-6 py-2.5 rounded-lg text-sm font-bold transition-all flex items-center gap-2 ${activeTab === 'reviews' ? 'bg-white dark:bg-zinc-800 shadow-sm text-primary' : 'text-slate-500 hover:text-primary'}`}
              >
                <span className="material-symbols-outlined text-lg">history_edu</span>
                Fluxo de Trabalho
                {pendingReviews.length > 0 && (
                  <span className="bg-primary text-white text-[10px] size-5 rounded-full flex items-center justify-center animate-pulse">
                    {pendingReviews.length}
                  </span>
                )}
              </button>
            </div>

            <div className="w-full sm:w-64 relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 material-symbols-outlined text-slate-400 text-sm">search</span>
              <input
                type="text"
                placeholder="Filtrar árvore..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-white dark:bg-zinc-900 border border-primary/10 rounded-xl text-sm focus:ring-primary focus:border-primary"
              />
            </div>
          </div>

          {activeTab === 'sectors' ? (
            <div className="space-y-4">
              {filteredParentSectors.map(sector => {
                const isExpanded = expandedSectors.has(sector.id);
                const branchPops = getPopsForSectorBranch(sector.id);
                const subSectors = SECTORS.filter(s => s.parentId === sector.id);

                return (
                  <div key={sector.id} className="bg-white dark:bg-zinc-900 rounded-2xl border border-primary/10 overflow-hidden shadow-sm transition-all">
                    {/* Parent Sector Header */}
                    <div
                      onClick={() => toggleSector(sector.id)}
                      className="p-4 flex items-center gap-4 cursor-pointer hover:bg-primary/5 transition-colors"
                    >
                      <span className={`material-symbols-outlined text-slate-400 transition-transform ${isExpanded ? 'rotate-90' : ''}`}>chevron_right</span>
                      <div className="size-10 bg-primary/10 text-primary rounded-xl flex items-center justify-center">
                        <span className="material-symbols-outlined">{isExpanded ? 'folder_open' : 'folder'}</span>
                      </div>
                      <div className="flex-1">
                        <h3 className="font-display font-bold text-slate-900 dark:text-white leading-none">{sector.name}</h3>
                        <p className="text-[10px] font-mono font-bold text-slate-400 uppercase mt-1">{sector.acronym}</p>
                      </div>
                      <div className="flex items-center gap-4">
                        <Badge variant="neutral">
                          {branchPops.length} Documentos
                        </Badge>
                        <Link to="/editor/new" onClick={(e) => e.stopPropagation()} className="p-2 text-primary hover:bg-primary/10 rounded-lg">
                          <span className="material-symbols-outlined text-lg">add_circle</span>
                        </Link>
                      </div>
                    </div>

                    {/* Sub-hierarchy (if expanded) */}
                    {isExpanded && (
                      <div className="border-t border-primary/5 bg-slate-50/30 dark:bg-zinc-950/20 pb-2">
                        {subSectors.map(sub => {
                          const subPops = POPS.filter(p => p.sectorId === sub.id);
                          return (
                            <div key={sub.id} className="ml-8 border-l border-slate-200 dark:border-zinc-800 mt-2">
                              <div className="flex items-center gap-2 px-6 py-2">
                                <span className="material-symbols-outlined text-slate-300 text-sm">subdirectory_arrow_right</span>
                                <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">{sub.name}</span>
                                <Badge variant="neutral" className="ml-auto">
                                  {subPops.length}
                                </Badge>
                              </div>

                              <div className="ml-6 mr-4 space-y-1 mb-4">
                                {subPops.map(pop => (
                                  <Link
                                    key={pop.id}
                                    to={`/pop/${pop.id}`}
                                    className="group flex items-center gap-4 p-3 rounded-xl hover:bg-white dark:hover:bg-zinc-900 border border-transparent hover:border-primary/10 hover:shadow-sm transition-all"
                                  >
                                    <div className={`w-2 h-2 rounded-full shrink-0 ${pop.status === POPStatus.VIGENTE ? 'bg-emerald-500' :
                                      pop.status === POPStatus.PENDENTE ? 'bg-amber-500' : 'bg-red-500'
                                      }`}></div>
                                    <span className="font-mono text-[10px] text-slate-400 shrink-0 w-20">{pop.code}</span>
                                    <span className="flex-1 font-bold text-sm text-slate-700 dark:text-zinc-300 group-hover:text-primary transition-colors">{pop.title}</span>

                                    <div className="flex items-center gap-3 opacity-0 group-hover:opacity-100 transition-opacity">
                                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">v{pop.version}</span>
                                      <span className="material-symbols-outlined text-slate-400 hover:text-primary text-lg">visibility</span>
                                    </div>
                                  </Link>
                                ))}
                                {subPops.length === 0 && (
                                  <div className="px-10 py-2 text-[10px] text-slate-400 italic">Nenhum protocolo cadastrado.</div>
                                )}
                              </div>
                            </div>
                          );
                        })}

                        {/* POPs belonging directly to parent (if any) */}
                        {POPS.filter(p => p.sectorId === sector.id).map(pop => (
                          <Link
                            key={pop.id}
                            to={`/pop/${pop.id}`}
                            className="mx-8 group flex items-center gap-4 p-3 rounded-xl hover:bg-white dark:hover:bg-zinc-900 border border-transparent hover:border-primary/10 hover:shadow-sm transition-all"
                          >
                            <div className={`w-2 h-2 rounded-full shrink-0 ${pop.status === POPStatus.VIGENTE ? 'bg-emerald-500' :
                              pop.status === POPStatus.PENDENTE ? 'bg-amber-500' : 'bg-red-500'
                              }`}></div>
                            <span className="font-mono text-[10px] text-slate-400 shrink-0 w-20">{pop.code}</span>
                            <span className="flex-1 font-bold text-sm text-slate-700 dark:text-zinc-300 group-hover:text-primary transition-colors">{pop.title}</span>
                            <span className="material-symbols-outlined opacity-0 group-hover:opacity-100 text-slate-400 text-lg transition-opacity">visibility</span>
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="space-y-4">
              {pendingReviews.length > 0 ? (
                pendingReviews.map(pop => (
                  <div key={pop.id} className="bg-white dark:bg-zinc-900 border border-amber-100 dark:border-amber-900/30 rounded-2xl p-5 flex items-center justify-between shadow-sm hover:shadow-md transition-shadow">
                    <div className="flex items-center gap-5">
                      <div className="size-12 bg-amber-50 dark:bg-amber-900/10 text-amber-500 rounded-xl flex items-center justify-center">
                        <span className="material-symbols-outlined text-2xl">pending_actions</span>
                      </div>
                      <div>
                        <h4 className="font-bold text-slate-900 dark:text-white">{pop.title}</h4>
                        <div className="flex items-center gap-3 mt-1">
                          <Badge variant="warning">{pop.code}</Badge>
                          <span className="text-[10px] text-slate-400 font-medium tracking-tight">Solicitado em {pop.lastUpdate}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Link
                        to={`/pop/${pop.id}`}
                        className="px-4 py-2 text-xs font-bold text-slate-500 hover:bg-slate-50 dark:hover:bg-zinc-800 rounded-lg transition-colors"
                      >
                        Visualizar
                      </Link>
                      <Link
                        to={`/pop/${pop.id}`}
                        className="px-4 py-2 bg-primary text-white text-xs font-bold rounded-lg shadow-lg shadow-primary/20 hover:bg-primary-dark transition-all"
                      >
                        Aprovar Agora
                      </Link>
                    </div>
                  </div>
                ))
              ) : (
                <div className="py-20 flex flex-col items-center justify-center text-slate-400 bg-white dark:bg-zinc-900 border border-dashed border-slate-200 dark:border-zinc-800 rounded-3xl">
                  <span className="material-symbols-outlined text-5xl mb-4 opacity-20">verified</span>
                  <p className="font-display font-medium">Todos os documentos estão em dia!</p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Sidebar Widgets */}
        <DashboardSidebar />
      </div>
    </div>
  );
};

export default DashboardPage;
