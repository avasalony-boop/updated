import React from 'react';

type Layout = 'grid' | 'table';

interface ViewModeToggleProps {
    layout: Layout;
    setLayout: (layout: Layout) => void;
}

interface IconButtonProps {
    isActive: boolean;
    onClick: () => void;
    ariaLabel: string;
    children: React.ReactNode;
}

const IconButton: React.FC<IconButtonProps> = ({ isActive, onClick, ariaLabel, children }) => {
    return (
        <button
            onClick={onClick}
            aria-label={ariaLabel}
            aria-pressed={isActive}
            className={`p-2 rounded-md transition-colors duration-200 ${
                isActive 
                ? 'bg-brand-accent text-white' 
                : 'text-text-muted-meta hover:bg-black/5 hover:text-brand-text'
            }`}
        >
            {children}
        </button>
    );
};

export const ViewModeToggle: React.FC<ViewModeToggleProps> = ({ layout, setLayout }) => {
    return (
        <div className="flex items-center bg-slate-100 p-1 rounded-lg border border-card-border">
            <IconButton
                isActive={layout === 'grid'}
                onClick={() => setLayout('grid')}
                ariaLabel="Switch to grid view"
            >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                </svg>
            </IconButton>
            <IconButton
                isActive={layout === 'table'}
                onClick={() => setLayout('table')}
                ariaLabel="Switch to table view"
            >
                 <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                </svg>
            </IconButton>
        </div>
    );
};