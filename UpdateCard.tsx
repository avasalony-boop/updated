import React from 'react';
import type { LawUpdate } from '../types.ts';

const getRelevanceDotClass = (relevance: 'High' | 'Medium' | 'Low' | string) => {
    switch (relevance) {
        case 'High': return 'bg-red-500';
        case 'Medium': return 'bg-yellow-500';
        case 'Low': return 'bg-blue-500';
        default: return 'bg-slate-500';
    }
};

export const UpdateCard: React.FC<{
    law: LawUpdate;
    onAnalyze: (law: LawUpdate) => void;
    onToggleDigest: (id: string) => void;
    onDismiss: (id: string) => void;
    highlightedUpdateId?: string | null;
}> = ({ law, onAnalyze, onToggleDigest, onDismiss, highlightedUpdateId }) => {
    const isHighlighted = law.id === highlightedUpdateId;
    const formattedDate = new Date(law.lastUpdated + 'T00:00:00Z').toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
    });

    return (
        <div className={`relative bg-brand-secondary border border-card-border rounded-lg p-6 flex flex-col justify-between transition-all duration-300 hover:bg-brand-primary hover:border-brand-accent-light shadow-sm hover:shadow-md ${isHighlighted ? 'ring-2 ring-focus-ring' : ''}`}>
            <div className="absolute top-4 right-4 z-10">
                <input
                    type="checkbox"
                    checked={!!law.isFlaggedForDigest}
                    onChange={() => onToggleDigest(law.id)}
                    className="h-5 w-5 rounded bg-brand-primary border-slate-300 text-brand-accent focus:ring-focus-ring cursor-pointer"
                    aria-label="Flag for daily digest"
                />
            </div>

            <div>
                <h4 className="text-xl font-bold text-brand-text max-w-[55ch] pr-10">{law.title}</h4>
                
                <div className="flex justify-between items-center mt-2 text-xs text-text-muted-meta font-mono">
                    <div className="flex items-center flex-wrap gap-x-2">
                        <span>{law.state}</span>
                        <span className="text-slate-400">•</span>
                        <span>{law.impactAreas?.[0] || 'General'}</span>
                        <span className="text-slate-400">•</span>
                        <span>{law.billId}</span>
                    </div>
                    <div className="flex items-center flex-shrink-0 ml-4">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 mr-1.5 text-slate-400" viewBox="0 0 20 20" fill="currentColor">
                            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.414-1.415L11 9.586V6z" clipRule="evenodd" />
                        </svg>
                        <span>Updated {formattedDate}</span>
                    </div>
                </div>

                <p className="text-sm text-text-muted-helper leading-relaxed line-clamp-3 mt-3">{law.summary}</p>
            </div>

            <div className="mt-4 pt-4 border-t border-card-border flex justify-between items-center">
                <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full text-xs font-medium bg-black/5 text-text-muted-meta">
                    <span className={`w-2 h-2 rounded-full ${getRelevanceDotClass(law.relevanceScore)}`}></span>
                    <span>{law.relevanceScore} Relevance</span>
                </div>
                <div className="flex items-center space-x-2">
                    <button onClick={() => onAnalyze(law)} aria-label={`Analyze ${law.title}`} className="px-3 py-1.5 text-xs font-bold rounded-md bg-brand-accent text-white hover:bg-brand-accent-hover transition-colors focus:outline-none focus:ring-2 focus:ring-focus-ring">Analyze</button>
                    <button onClick={() => onDismiss(law.id)} aria-label={`Dismiss ${law.title}`} className="px-3 py-1.5 text-xs font-bold rounded-md bg-black/5 text-text-muted-meta hover:bg-black/10 transition-colors focus:outline-none focus:ring-2 focus:ring-text-muted-meta">Dismiss</button>
                </div>
            </div>
        </div>
    );
};