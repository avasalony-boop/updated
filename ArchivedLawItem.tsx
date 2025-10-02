
import React, { useState } from 'react';
import type { LawUpdate, LawCategory, LawStatus } from '../types.ts';
import { SourceList } from './SourceList.tsx';

const getStatusPillClass = (status: LawStatus | string) => {
    switch (status) {
        case 'in_effect': return 'bg-green-100 text-green-800';
        case 'enacted_not_effective': return 'bg-blue-100 text-blue-800';
        case 'in_review': return 'bg-yellow-100 text-yellow-800';
        default: return 'bg-slate-100 text-slate-800';
    }
};

const getCategoryPillClass = (category: LawCategory | string) => {
    switch (category) {
        case 'ai': return 'bg-purple-100 text-purple-800';
        case 'privacy': return 'bg-indigo-100 text-indigo-800';
        case 'health_privacy': return 'bg-red-100 text-red-800';
        case 'telemarketing': return 'bg-sky-100 text-sky-800';
        case 'opt_out': return 'bg-gray-100 text-gray-800';
        default: return 'bg-slate-100 text-slate-800';
    }
}

export const ArchivedLawItem: React.FC<{ law: LawUpdate, onShowDetails: (law: LawUpdate) => void }> = ({ law, onShowDetails }) => {
    const [isExpanded, setIsExpanded] = useState(false);
    const contentId = `archive-content-${law.id}`;

    return (
        <div className={`bg-brand-secondary border border-card-border rounded-lg p-4 transition-all duration-300`}>
            <div 
                className="flex justify-between items-start cursor-pointer" 
                onClick={() => setIsExpanded(!isExpanded)}
                role="button"
                aria-expanded={isExpanded}
                aria-controls={contentId}
            >
                <div>
                    <h4 className="font-bold text-brand-text">{law.title}</h4>
                    <p className="text-xs font-mono text-text-muted-meta mt-1">{law.billId} | Last Updated: {law.lastUpdated}</p>
                </div>
                <button className="text-brand-accent ml-4 flex-shrink-0" aria-label={isExpanded ? 'Collapse section' : 'Expand section'}>
                    <svg xmlns="http://www.w3.org/2000/svg" className={`h-5 w-5 transition-transform duration-300 ${isExpanded ? 'rotate-180' : ''}`} viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
                    </svg>
                </button>
            </div>
            {isExpanded && (
                <div id={contentId} className="mt-3 pt-3 border-t border-card-border animate-fade-in">
                    <div className="flex items-center gap-2 mb-3">
                        <span className={`inline-block px-2 py-0.5 text-xs font-medium rounded-full ${getStatusPillClass(law.status)}`}>
                            { (law.status as string).replace(/_/g, ' ') }
                        </span>
                         <span className={`inline-block px-2 py-0.5 text-xs font-medium rounded-full ${getCategoryPillClass(law.category)}`}>
                            {law.category.replace(/_/g, ' ')}
                        </span>
                    </div>

                    <p className="text-sm text-text-muted-helper mb-3">{law.summary}</p>
                    <div className="flex items-center space-x-2">
                         <a 
                            href={law.sourceURL} 
                            target="_blank" 
                            rel="noopener noreferrer" 
                            className="text-xs text-brand-accent hover:underline"
                        >
                            View Source
                        </a>
                        <div className="w-px h-3 bg-card-border"></div>
                         <button 
                            onClick={(e) => {
                                e.stopPropagation(); // Prevent card from collapsing
                                onShowDetails(law);
                            }}
                            className="text-xs text-brand-accent hover:underline"
                        >
                            Show Analysis
                        </button>
                    </div>
                    {law.sources && law.sources.length > 0 && <SourceList sources={law.sources} />}
                </div>
            )}
        </div>
    );
};
