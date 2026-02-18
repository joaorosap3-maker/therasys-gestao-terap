import React, { createContext, useContext, useEffect, useState } from 'react';
import { User as SupabaseUser, Session } from '@supabase/supabase-js';
import { authService, supabase } from '../services/supabaseClient';
import { User } from '../types';

interface AuthContextType {
    user: User | null;
    supabaseUser: SupabaseUser | null;
    session: Session | null;
    loading: boolean;
    signIn: (email: string, password: string) => Promise<void>;
    signUp: (email: string, password: string, fullName: string, companyId?: string, role?: string) => Promise<void>;
    signOut: () => Promise<void>;
    refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [user, setUser] = useState<User | null>(null);
    const [supabaseUser, setSupabaseUser] = useState<SupabaseUser | null>(null);
    const [session, setSession] = useState<Session | null>(null);
    const [loading, setLoading] = useState(true);

    const fetchProfile = async (userId: string) => {
        try {
            const { data, error } = await supabase
                .from('profiles')
                .select('*')
                .eq('id', userId)
                .single();

            if (error) throw error;
            if (data) setUser(data as User);
        } catch (err) {
            console.error('Error fetching profile:', err);
            setUser(null);
        }
    };

    useEffect(() => {
        setLoading(true);

        // Safety timeout to prevent infinite spinner if Supabase hangs
        const timeout = setTimeout(() => {
            setLoading(false);
        }, 3000);

        // Check active session on mount
        authService.getSession().then((session) => {
            setSession(session);
            const currentSupabaseUser = session?.user ?? null;
            setSupabaseUser(currentSupabaseUser);
            if (currentSupabaseUser) {
                fetchProfile(currentSupabaseUser.id);
            }
            setLoading(false);
            clearTimeout(timeout);
        }).catch(() => {
            setLoading(false);
            clearTimeout(timeout);
        });

        // Listen for auth changes
        const { data: { subscription } } = authService.onAuthStateChange(async (_event, session) => {
            const currentSupabaseUser = session?.user ?? null;
            setSession(session);
            setSupabaseUser(currentSupabaseUser);

            if (currentSupabaseUser) {
                fetchProfile(currentSupabaseUser.id);
            } else {
                setUser(null);
            }

            setLoading(false);
            clearTimeout(timeout);
        });

        return () => subscription.unsubscribe();
    }, []);

    const signIn = async (email: string, password: string) => {
        const { session: s, user: u } = await authService.signIn(email, password);
        setSession(s);
        setSupabaseUser(u);
        setLoading(false); // Force bypass and enter dashboard immediately
        if (u) {
            fetchProfile(u.id);
        }
    };

    const signUp = async (email: string, password: string, fullName: string, companyId?: string, role?: string) => {
        const { user: u } = await authService.signUp(email, password, { full_name: fullName });
        if (u) {
            // Create profile
            const { error } = await supabase.from('profiles').insert([{
                id: u.id,
                full_name: fullName,
                role: role || 'leitor', // Use provided role or default
                balance: 0,
                company_id: companyId || null
            }]);
            if (error) throw error;

            // Log in automatically
            await signIn(email, password);
        }
    };

    const signOut = async () => {
        await authService.signOut();
        setSession(null);
        setUser(null);
    };

    const refreshProfile = async () => {
        if (supabaseUser) {
            await fetchProfile(supabaseUser.id);
        }
    };

    return (
        <AuthContext.Provider value={{
            user,
            supabaseUser,
            session,
            loading,
            signIn,
            signUp,
            signOut,
            refreshProfile
        }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};
