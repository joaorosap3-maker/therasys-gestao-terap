
import React from 'react';

interface CardProps {
    children: React.ReactNode;
    className?: string;
    padding?: 'none' | 'sm' | 'md' | 'lg';
}

const Card: React.FC<CardProps> = ({
    children,
    className = '',
    padding = 'md'
}) => {
    const paddings = {
        none: '',
        sm: 'p-3',
        md: 'p-4',
        lg: 'p-6',
    };

    return (
        <div className={`bg-white dark:bg-zinc-900 rounded-xl border border-primary/10 shadow-sm ${paddings[padding]} ${className}`}>
            {children}
        </div>
    );
};

export default Card;
