
import React from 'react';
import type { Source } from '../types.ts';

interface SourceListProps {
    sources: Source[];
}

export const SourceList: React.FC<SourceListProps> = ({ sources }) => {
    if (!sources || sources.length === 0) {
        return null;
    }

    return (
        <div className="mt-6 border-t border-dashed border-card-border pt-4">
            <h3 className="text-base font-semibold text-brand-text mb-3">Data Sources</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-2">
                {sources.map((source, index) => (
                    <a
                        key={index}
                        href={source.uri}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-brand-accent hover:underline truncate transition-colors"
                        title={source.uri}
                    >
                        {source.title || source.uri}
                    </a>
                ))}
            </div>
        </div>
    );
};