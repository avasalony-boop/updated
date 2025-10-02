import React from 'react';
import type { GuidanceUpdate } from '../types.ts';

const getRelevanceDotClass = (relevance: 'High' | 'Medium' | 'Low' | string) => {
    switch (relevance) {
        case 'High': return 'bg-red-500';
        case 'Medium': return 'bg-yellow-500';
        case 'Low': return 'bg-blue-500';
        default: return 'bg-slate-500';
    }
};

interface GuidanceCardProps {
    guidance: GuidanceUpdate;
    onToggleDigest: () => void;
}

export const GuidanceCard: React.FC<GuidanceCardProps> = ({ guidance, onToggleDigest }) => {
    const sourceLink = guidance.sourceURL || (guidance.sources && guidance.sources.length > 0 ? guidance.sources[0].uri : '#');
    const formattedDate = new Date(guidance.publishedDate + 'T00:00:00Z').toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
    });
    
    return (
        <div className="relative bg-brand-secondary border border-card-border rounded-lg p-6 flex flex-col justify-between transition-all duration-300 hover:bg-brand-primary hover:border-brand-accent-light shadow-sm hover:shadow-md">
             <div className="absolute top-4 right-4 z-10">
                 <input
                    type="checkbox"
                    checked={!!guidance.isFlaggedForDigest}
                    onChange={onToggleDigest}
                    onClick={(e) => e.stopPropagation()}
                    className="h-5 w-5 rounded bg-brand-primary border-slate-300 text-brand-accent focus:ring-focus-ring cursor-pointer"
                    aria-label="Flag for daily digest"
                />
            </div>

            <div>
                <h4 className="text-xl font-bold text-brand-text max-w-[55ch] pr-10">{guidance.title}</h4>
                <div className="flex justify-between items-center mt-2 text-xs text-text-muted-meta font-mono">
                    <div className="flex items-center flex-wrap gap-x-2">
                        <span>{guidance.state}</span>
                        <span className="text-slate-400">•</span>
                        <span>{guidance.issuingBody}</span>
                    </div>
                    <div className="flex items-center flex-shrink-0 ml-4">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 mr-1.5 text-slate-400" viewBox="0 0 20 20" fill="currentColor">
                           <path fillRule="evenodd" d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z" clipRule="evenodd" />
                        </svg>
                        <span>Published {formattedDate}</span>
                    </div>
                </div>
                <p className="text-sm text-text-muted-helper leading-relaxed line-clamp-3 mt-3">{guidance.summary}</p>
            </div>
            
            <div className="mt-4 pt-4 border-t border-card-border flex justify-between items-center">
                 <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full text-xs font-medium bg-black/5 text-text-muted-meta">
                    <span className={`w-2 h-2 rounded-full ${getRelevanceDotClass(guidance.relevanceScore)}`}></span>
                    <span>{guidance.relevanceScore} Relevance</span>
                </div>
                 <a 
                    href={sourceLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`View source for ${guidance.title}`}
                    className="text-xs px-3 py-1.5 font-bold rounded-md bg-black/5 text-text-muted-meta hover:bg-black/10 transition-colors focus:outline-none focus:ring-2 focus:ring-text-muted-meta"
                >
                    View Source
                </a>
            </div>
        </div>
    );
};