import React, { useState } from 'react';
import type { LitigationUpdate } from '../types.ts';
import { SourceList } from './SourceList.tsx';

interface ArchivedLitigationItemProps {
    item: LitigationUpdate;
    onShowDetails: (item: LitigationUpdate) => void;
}

export const ArchivedLitigationItem: React.FC<ArchivedLitigationItemProps> = ({ item, onShowDetails }) => {
    const [isExpanded, setIsExpanded] = useState(false);
    const contentId = `archive-litigation-${item.id}`;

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
                    <h4 className="font-bold text-brand-text">{item.companyName}</h4>
                    <p className="text-xs font-mono text-text-muted-meta">{item.caseTitle} | Status: {item.status}</p>
                </div>
                <button className="text-brand-accent ml-4 flex-shrink-0" aria-label={isExpanded ? 'Collapse section' : 'Expand section'}>
                    <svg xmlns="http://www.w3.org/2000/svg" className={`h-5 w-5 transition-transform duration-300 ${isExpanded ? 'rotate-180' : ''}`} viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
                    </svg>
                </button>
            </div>
            {isExpanded && (
                <div id={contentId} className="mt-3 pt-3 border-t border-card-border animate-fade-in">
                    <p className="text-sm text-text-muted-helper mb-3">{item.summary}</p>
                     <div className="flex items-center space-x-2">
                         <a 
                            href={item.sourceURL} 
                            target="_blank" 
                            rel="noopener noreferrer" 
                            className="text-xs text-brand-accent hover:underline"
                        >
                            View Source
                        </a>
                        <div className="w-px h-3 bg-card-border"></div>
                         <button 
                            onClick={(e) => {
                                e.stopPropagation();
                                onShowDetails(item);
                            }}
                            className="text-xs text-brand-accent hover:underline"
                        >
                            Show Details
                        </button>
                    </div>
                    {item.sources && item.sources.length > 0 && <SourceList sources={item.sources} />}
                </div>
            )}
        </div>
    );
};