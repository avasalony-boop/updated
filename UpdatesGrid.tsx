
import React from 'react';
import type { LawUpdate } from '../types.ts';
import { UpdateCard } from './UpdateCard.tsx';

interface UpdatesGridProps {
    updates: LawUpdate[];
    onAnalyze: (law: LawUpdate) => void;
    onToggleDigest: (id: string) => void;
    onDismiss: (id: string) => void;
    highlightedUpdateId?: string | null;
    isSearchResult?: boolean;
}

export const UpdatesGrid: React.FC<UpdatesGridProps> = ({ updates, onAnalyze, onToggleDigest, onDismiss, highlightedUpdateId, isSearchResult }) => {
    if (updates.length === 0) {
        const message = isSearchResult 
            ? "No relevant legislative updates found for this search."
            : "No legislative updates found for today.";
        return <div className="text-center text-text-muted-helper py-16">{message}</div>;
    }
    
    return (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 animate-fade-in">
            {updates.map((update) => (
                <UpdateCard 
                    key={update.id} 
                    law={update} 
                    onAnalyze={onAnalyze}
                    onToggleDigest={onToggleDigest} 
                    onDismiss={onDismiss}
                    highlightedUpdateId={highlightedUpdateId}
                />
            ))}
        </div>
    );
};