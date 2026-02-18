import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '../services/supabaseClient';
import { Company } from '../types';
import { useAuth } from './AuthContext';

interface CompanyContextType {
    selectedCompany: Company | null;
    companies: Company[];
    loading: boolean;
    setSelectedCompany: (company: Company) => void;
    refreshCompanies: () => Promise<void>;
}

const CompanyContext = createContext<CompanyContextType | undefined>(undefined);

export const CompanyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const { user } = useAuth();
    const [companies, setCompanies] = useState<Company[]>([]);
    const [selectedCompany, setSelectedCompany] = useState<Company | null>(null);
    const [loading, setLoading] = useState(true);

    const fetchCompanies = async () => {
        setLoading(true);
        // Fetch companies with their active subscription, plan details, and allowed modules
        const { data, error } = await supabase
            .from('companies')
            .select(`
                *,
                subscription:assinaturas!companies_current_subscription_id_fkey (
                    *,
                    plano:planos (
                        *,
                        modulos:plano_modulos (
                            modulo_nome
                        )
                    )
                )
            `)
            .order('name');

        if (!error && data && data.length > 0) {
            // Flatten the modules array for easier use in the frontend
            const fetchedCompanies = data.map((company: any) => {
                const subscription = company.subscription;
                if (subscription && subscription.plano) {
                    subscription.plano.modulos = subscription.plano.modulos.map((m: any) => m.modulo_nome);
                }
                return company as Company;
            });

            setCompanies(fetchedCompanies);

            // Priority 1: Use user's company if available
            if (user?.company_id) {
                const myCompany = fetchedCompanies.find(c => c.id === user.company_id);
                if (myCompany) {
                    setSelectedCompany(myCompany);
                } else if (!selectedCompany) {
                    setSelectedCompany(fetchedCompanies[0]);
                }
            }
            // Priority 2: Select first company if none selected
            else if (!selectedCompany) {
                setSelectedCompany(fetchedCompanies[0]);
            }
        }
        setLoading(false);
    };

    useEffect(() => {
        fetchCompanies();
    }, [user?.company_id]);

    return (
        <CompanyContext.Provider value={{
            selectedCompany,
            companies,
            loading,
            setSelectedCompany,
            refreshCompanies: fetchCompanies
        }}>
            {children}
        </CompanyContext.Provider>
    );
};

export const useCompany = () => {
    const context = useContext(CompanyContext);
    if (context === undefined) {
        throw new Error('useCompany must be used within a CompanyProvider');
    }
    return context;
};
