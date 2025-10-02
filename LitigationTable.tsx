
import React from 'react';
import type { LitigationUpdate } from '../types.ts';
import { LitigationCard } from './LitigationCard.tsx';

interface LitigationTableProps {
    litigation: LitigationUpdate[];
    onToggleDigest: (id: string) => void;
    onShowDetails: (item: LitigationUpdate) => void;
    isSearchResult?: boolean;
}

export const LitigationTable = ({ litigation, onToggleDigest, onShowDetails, isSearchResult }: LitigationTableProps) => {
    if (litigation.length === 0) {
        const message = isSearchResult 
            ? "No relevant litigation found for this search."
            : "No recent litigation updates found.";
        return <div className="text-center text-slate-400 py-16">{message}</div>;
    }

    return (
        <div className="space-y-4 animate-fade-in">
            {litigation.map((item) => (
                <LitigationCard 
                    key={item.id} 
                    litigation={item} 
                    onToggleDigest={() => onToggleDigest(item.id)}
                    onShowDetails={() => onShowDetails(item)}
                />
            ))}
        </div>
    );
};
