import React from 'react';
import type { LawUpdate } from '../types.ts';

interface UpdatesTableProps {
    updates: LawUpdate[];
    onAnalyze: (law: LawUpdate) => void;
    onToggleDigest: (id: string) => void;
    onDismiss: (id: string) => void;
    highlightedUpdateId?: string | null;
    isSearchResult?: boolean;
}

const getRelevanceDotClass = (relevance: string) => {
    switch (relevance) {
        case 'High': return 'bg-red-500';
        case 'Medium': return 'bg-yellow-500';
        case 'Low': return 'bg-blue-500';
        default: return 'bg-slate-500';
    }
};

export const UpdatesTable: React.FC<UpdatesTableProps> = ({ updates, onAnalyze, onToggleDigest, onDismiss, highlightedUpdateId, isSearchResult }) => {
     if (updates.length === 0) {
        const message = isSearchResult
            ? "No relevant legislative updates found for this search."
            : "No legislative updates found for today.";
        return <div className="text-center text-text-muted-helper py-16">{message}</div>;
    }

    return (
        <div className="bg-brand-secondary border border-card-border rounded-lg overflow-hidden animate-fade-in shadow-sm">
            <table className="min-w-full divide-y divide-card-border table-fixed">
                <thead className="bg-slate-50">
                    <tr>
                        <th scope="col" className="w-16 px-6 py-3 text-left text-xs font-medium text-text-muted-meta [font-variant-caps:small-caps] tracking-wider">Digest</th>
                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-text-muted-meta [font-variant-caps:small-caps] tracking-wider">Title</th>
                        <th scope="col" className="w-32 px-6 py-3 text-left text-xs font-medium text-text-muted-meta [font-variant-caps:small-caps] tracking-wider">State</th>
                        <th scope="col" className="w-40 px-6 py-3 text-left text-xs font-medium text-text-muted-meta [font-variant-caps:small-caps] tracking-wider">Status</th>
                        <th scope="col" className="w-40 px-6 py-3 text-left text-xs font-medium text-text-muted-meta [font-variant-caps:small-caps] tracking-wider">Relevance</th>
                        <th scope="col" className="w-48 px-6 py-3 text-right text-xs font-medium text-text-muted-meta [font-variant-caps:small-caps] tracking-wider">Actions</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-card-border">
                    {updates.map((law) => {
                        const isHighlighted = law.id === highlightedUpdateId;
                        return (
                        <tr key={law.id} className={`hover:bg-brand-accent-light/20 transition-all duration-300 ${isHighlighted ? 'bg-brand-accent-light/30 ring-2 ring-focus-ring' : ''}`}>
                            <td className="px-6 py-4 whitespace-nowrap text-sm align-middle">
                                <input
                                    type="checkbox"
                                    checked={!!law.isFlaggedForDigest}
                                    onChange={() => onToggleDigest(law.id)}
                                    className="h-5 w-5 rounded bg-brand-primary border-slate-300 text-brand-accent focus:ring-focus-ring cursor-pointer"
                                />
                            </td>
                            <td className="px-6 py-4 align-middle">
                                <div className="text-sm font-medium text-brand-text truncate">{law.title}</div>
                                <div className="text-xs text-text-muted-helper">{law.billId}</div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-text-muted-meta align-middle">{law.state}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-text-muted-meta align-middle">{law.status}</td>
                            <td className="px-6 py-4 whitespace-nowrap align-middle">
                                <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full text-xs font-medium bg-black/5 text-text-muted-meta">
                                    <span className={`w-2 h-2 rounded-full ${getRelevanceDotClass(law.relevanceScore)}`}></span>
                                    <span>{law.relevanceScore}</span>
                                </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-2 align-middle">
                                <button onClick={() => onAnalyze(law)} className="px-3 py-1.5 text-xs font-bold rounded-md bg-brand-accent text-white hover:bg-brand-accent-hover transition-colors">Analyze</button>
                                {!isSearchResult && <button onClick={() => onDismiss(law.id)} className="px-3 py-1.5 text-xs font-bold rounded-md bg-black/5 text-text-muted-meta hover:bg-black/10 transition-colors">Dismiss</button>}
                            </td>
                        </tr>
                    )})}
                </tbody>
            </table>
        </div>
    );
};