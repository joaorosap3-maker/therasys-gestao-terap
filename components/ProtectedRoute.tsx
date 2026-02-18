import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

interface ProtectedRouteProps {
    children: React.ReactNode;
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children }) => {
    const { supabaseUser, loading } = useAuth();

    if (loading) {
        return (
            <div className="flex items-center justify-center h-screen w-full bg-slate-50 dark:bg-zinc-950">
                <div className="flex flex-col items-center gap-6">
                    <div className="size-12 border-4 border-primary/20 border-t-primary rounded-full animate-spin"></div>
                    <div className="text-center">
                        <p className="text-sm font-black text-primary uppercase tracking-widest animate-pulse">Sincronizando TheraSys 360°</p>
                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-tighter mt-1">Garantindo integridade dos dados...</p>
                    </div>
                </div>
            </div>
        );
    }

    if (!supabaseUser) {
        return <Navigate to="/login" replace />;
    }

    return <>{children}</>;
};

export default ProtectedRoute;
