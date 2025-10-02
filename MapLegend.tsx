
import React from 'react';

const LegendItem = ({ color, label }: { color: string; label: string }) => (
    <div className="flex items-center space-x-2">
        <div className="w-4 h-4 rounded-sm border border-slate-300" style={{ backgroundColor: color }}></div>
        <span className="text-xs text-text-muted-meta">{label}</span>
    </div>
);

export const MapLegend: React.FC = () => {
    const gradientColors = ['#EDE9FE', '#C4B5FD', '#A78BFA', '#8B5CF6', '#7C3AED', '#6D28D9'];

    return (
        <div className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
            <span className="text-sm font-bold text-brand-text mr-2">Regulatory Complexity Score:</span>
            <div className="flex items-center space-x-2">
                <span className="text-xs text-text-muted-meta">Low</span>
                <div className="flex items-center">
                    {gradientColors.map((color, i) => (
                        <div key={i} className="w-5 h-5" style={{ backgroundColor: color }}></div>
                    ))}
                </div>
                <span className="text-xs text-text-muted-meta">High</span>
            </div>
            <div className="w-px h-4 bg-slate-300 mx-2"></div>
            <LegendItem color="#E5E7EB" label="Has Other Updates" />
            <LegendItem color="#F3F4F6" label="No Updates" />
        </div>
    );
};
