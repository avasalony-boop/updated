

import React, { useState } from 'react';
import type { LawUpdate, AnalysisResult, KeyExcerpt } from '../types.ts';
import { SourceList } from './SourceList.tsx';

interface AnalysisModalProps {
    law: LawUpdate;
    analysis: AnalysisResult | null;
    isLoading: boolean;
    error: string | null;
    onClose: () => void;
}

const Section: React.FC<{ title: string; children: React.ReactNode; defaultOpen?: boolean }> = ({ title, children, defaultOpen = false }) => {
    const [isOpen, setIsOpen] = useState(defaultOpen);
    const contentId = `analysis-section-${title.replace(/\s+/g, '-')}`;

    return (
        <div className="border-b border-card-border last:border-b-0">
            <button
                className="w-full flex justify-between items-center py-4 text-left"
                onClick={() => setIsOpen(!isOpen)}
                aria-expanded={isOpen}
                aria-controls={contentId}
            >
                <h3 className="text-lg font-semibold text-brand-accent">{title}</h3>
                <svg xmlns="http://www.w3.org/2000/svg" className={`h-5 w-5 text-brand-accent transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
                </svg>
            </button>
            {isOpen && (
                <div id={contentId} className="pb-4 animate-fade-in" style={{ animationDuration: '300ms' }}>
                    <div className="text-text-muted-meta text-sm leading-relaxed prose prose-sm max-w-none prose-p:text-text-muted-meta prose-li:text-text-muted-meta prose-strong:text-brand-text"
                         dangerouslySetInnerHTML={{ __html: typeof children === 'string' ? children.replace(/\n/g, '<br />') : '' }}>
                        {typeof children !== 'string' ? children : null}
                    </div>
                </div>
            )}
        </div>
    );
};

const KeyExcerpts: React.FC<{ excerpts: KeyExcerpt[] }> = ({ excerpts }) => (
    <div className="bg-brand-primary/50 p-4 rounded-lg border border-card-border h-fit">
        <h3 className="text-lg font-semibold text-brand-accent mb-4">Key Textual Excerpts</h3>
        <div className="space-y-4">
            {excerpts.map((excerpt, index) => (
                <div key={index} className="animate-fade-in" style={{ animationDelay: `${index * 100}ms` }}>
                    <blockquote className="border-l-4 border-brand-accent pl-4">
                        <p className="text-brand-text italic">"{excerpt.quote}"</p>
                        {excerpt.section && <cite className="text-xs text-text-muted-meta not-italic block mt-1">Source: {excerpt.section}</cite>}
                    </blockquote>
                </div>
            ))}
        </div>
    </div>
);

export const AnalysisModal: React.FC<AnalysisModalProps> = ({ law, analysis, isLoading, error, onClose }) => {

    React.useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                onClose();
            }
        };
        document.addEventListener('keydown', handleKeyDown);
        return () => {
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [onClose]);

    return (
        <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex justify-center items-center p-4"
            aria-modal="true"
            role="dialog"
            aria-labelledby="analysis-modal-title"
            onClick={onClose}
        >
            <div
                className="bg-brand-secondary border border-card-border rounded-lg shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col animate-fade-in"
                onClick={e => e.stopPropagation()}
                role="document"
            >
                <header className="flex justify-between items-start p-6 border-b border-card-border">
                    <div>
                        <div id="analysis-modal-title" className="flex items-center gap-3">
                            <h2 className="text-xl font-bold text-brand-text">
                                Intelligence Briefing: {law.title}
                            </h2>
                            {analysis?.isVerified && (
                                <span
                                    className="flex-shrink-0 flex items-center gap-1 bg-green-100 text-green-800 text-xs font-medium px-2.5 py-1 rounded-full"
                                    title="This analysis has been automatically verified to match the selected bill."
                                >
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                                    </svg>
                                    Verified
                                </span>
                            )}
                        </div>
                        <p className="text-sm text-text-muted-meta font-mono mt-1">{law.state} - {law.billId}</p>
                    </div>
                    <button onClick={onClose} className="text-text-muted-meta hover:text-brand-text flex-shrink-0 ml-4" aria-label="Close analysis">
                        <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                    </button>
                </header>

                <main className="p-6 overflow-y-auto bg-brand-primary">
                    {isLoading && (
                        <div className="text-center py-10">
                            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-brand-accent mx-auto"></div>
                            <p className="mt-4 text-lg text-text-muted-meta">Generating multi-disciplinary analysis...</p>
                            <p className="text-sm text-text-muted-helper">This may take a moment as we consult the bill's full text.</p>
                        </div>
                    )}
                    {error && (
                        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-center" role="alert">
                            <strong className="font-bold">Analysis Error:</strong>
                            <span className="block sm:inline ml-2">{error}</span>
                        </div>
                    )}
                    {analysis && (
                        <>
                            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                                <div className="lg:col-span-2 space-y-2 bg-brand-secondary p-6 rounded-lg border border-card-border">
                                    <Section title="Executive Summary" defaultOpen={true}>{analysis.executiveSummary}</Section>
                                    <Section title="Policy & Legislative Context">{analysis.policyAndLegislativeContext}</Section>
                                    <Section title="Specific Legal Analysis">{analysis.specificLegalAnalysis}</Section>
                                </div>
                                <div className="lg:col-span-1 space-y-6">
                                    {analysis.keyTextualExcerpts?.length > 0 && <KeyExcerpts excerpts={analysis.keyTextualExcerpts} />}
                                </div>
                            </div>
                             {law.sources && law.sources.length > 0 && (
                                <div className="bg-brand-secondary p-4 rounded-lg border border-card-border mt-6">
                                    <SourceList sources={law.sources} />
                                </div>
                            )}
                        </>
                    )}
                </main>

                <footer className="flex justify-end items-center p-4 border-t border-card-border mt-auto bg-brand-secondary rounded-b-lg">
                    <a href={law.sourceURL} target="_blank" rel="noopener noreferrer" className="flex items-center px-4 py-2 text-sm font-medium rounded-md transition-colors bg-white border border-card-border text-text-muted-meta hover:bg-slate-100 hover:text-brand-text">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-2" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M12.586 4.586a2 2 0 112.828 2.828l-3 3a2 2 0 01-2.828 0l-1.5-1.5a2 2 0 112.828-2.828l1.5 1.5 3-3zM7 4a2 2 0 00-2.828 2.828l3 3a2 2 0 002.828 0l1.5-1.5a2 2 0 10-2.828-2.828l-1.5 1.5-3-3z" clipRule="evenodd" /></svg>
                        View Primary Source
                    </a>
                </footer>
            </div>
        </div>
    );
};