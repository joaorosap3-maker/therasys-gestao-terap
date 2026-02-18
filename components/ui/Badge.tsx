
import React from 'react';

interface BadgeProps {
    children: React.ReactNode;
    variant?: 'primary' | 'success' | 'warning' | 'danger' | 'neutral';
    className?: string;
}

const Badge: React.FC<BadgeProps> = ({
    children,
    variant = 'neutral',
    className = ''
}) => {
    const baseStyles = "inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider";

    const variants = {
        primary: "bg-primary/10 text-primary",
        success: "bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400",
        warning: "bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400",
        danger: "bg-red-50 text-red-600 dark:bg-red-500/10 dark:text-red-400",
        neutral: "bg-slate-100 text-slate-500 dark:bg-zinc-800 dark:text-zinc-400",
    };

    return (
        <span className={`${baseStyles} ${variants[variant]} ${className}`}>
            {children}
        </span>
    );
};

export default Badge;
