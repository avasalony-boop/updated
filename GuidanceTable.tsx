
import React from 'react';
import type { GuidanceUpdate } from '../types.ts';
import { GuidanceCard } from './GuidanceCard.tsx';

interface GuidanceTableProps {
    guidance: GuidanceUpdate[];
    onToggleDigest: (id: string) => void;
    isSearchResult?: boolean;
}

export const GuidanceTable = ({ guidance, onToggleDigest, isSearchResult }: GuidanceTableProps) => {
    if (guidance.length === 0) {
        const message = isSearchResult
            ? "No relevant Attorney General guidance found for this search."
            : "No recent Attorney General guidance found.";
        return <div className="text-center text-slate-400 py-16">{message}</div>;
    }

    return (
        <div className="space-y-4 animate-fade-in">
            {guidance.map((item) => (
                <GuidanceCard
                    key={item.id} 
                    guidance={item} 
                    onToggleDigest={() => onToggleDigest(item.id)}
                />
            ))}
        </div>
    );
};
