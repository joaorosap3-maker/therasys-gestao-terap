import React from 'react';

interface FormSectionProps {
    number: string;
    title: string;
    description?: string;
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
}

const FormSection: React.FC<FormSectionProps> = ({
    number,
    title,
    description,
    value,
    onChange,
    placeholder
}) => {
    return (
        <div className="space-y-3 p-6 bg-white dark:bg-zinc-900 rounded-xl border border-slate-200 dark:border-zinc-800 hover:border-primary/30 transition-all">
            <div className="flex items-start gap-4">
                <div className="size-8 bg-primary/10 text-primary rounded-lg flex items-center justify-center shrink-0 font-bold text-sm">
                    {number}
                </div>
                <div className="flex-1">
                    <h3 className="text-lg font-bold text-slate-800 dark:text-zinc-200 mb-1">{title}</h3>
                    {description && (
                        <p className="text-xs text-slate-400 dark:text-zinc-500 mb-3">{description}</p>
                    )}
                    <textarea
                        value={value}
                        onChange={(e) => onChange(e.target.value)}
                        placeholder={placeholder || `Digite o conteúdo de ${title.toLowerCase()}...`}
                        className="w-full min-h-[120px] border border-slate-200 dark:border-zinc-700 rounded-lg p-4 text-sm bg-slate-50 dark:bg-zinc-800/50 focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all resize-none font-serif leading-relaxed"
                        rows={4}
                    />
                </div>
            </div>
        </div>
    );
};

export default FormSection;
