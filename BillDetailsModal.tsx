import React from 'react';
import type { LawUpdate } from '../types.ts';

interface BillDetailsModalProps {
    bill: LawUpdate;
    onClose: () => void;
    onTrack: (bill: { billId: string; state: string, title: string }) => void;
}

export const BillDetailsModal: React.FC<BillDetailsModalProps> = ({ bill, onClose, onTrack }) => {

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

    const handleTrackClick = () => {
        onTrack({ billId: bill.billId, state: bill.state, title: bill.title });
    };

    return (
        <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex justify-center items-center p-4"
            onClick={onClose}
            role="dialog"
            aria-modal="true"
        >
            <div
                className="bg-brand-secondary border border-card-border rounded-lg shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col animate-fade-in"
                onClick={e => e.stopPropagation()}
            >
                <header className="flex justify-between items-start p-6 border-b border-card-border">
                    <div>
                        <h2 className="text-xl font-bold text-brand-text">{bill.title}</h2>
                        <p className="text-sm text-text-muted-meta font-mono">{bill.state} - {bill.billId}</p>
                    </div>
                     <button onClick={onClose} className="text-text-muted-meta hover:text-brand-text flex-shrink-0 ml-4" aria-label="Close details">
                        <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                    </button>
                </header>

                <main className="p-6 overflow-y-auto bg-brand-primary">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm font-mono mb-6 bg-brand-secondary p-4 rounded-md border border-card-border">
                        <div><span className="text-brand-accent">Status:</span> <span className="text-brand-text">{bill.status}</span></div>
                        <div><span className="text-brand-accent">Last Updated:</span> <span className="text-brand-text">{new Date(bill.lastUpdated).toLocaleDateString()}</span></div>
                    </div>

                    <h3 className="text-lg font-semibold text-brand-accent mb-3">Summary</h3>
                    <div className="text-text-muted-meta text-sm leading-relaxed prose prose-sm prose-p:text-text-muted-meta">
                       <p>{bill.summary}</p>
                    </div>
                </main>
                
                 <footer className="flex justify-between items-center p-4 border-t border-card-border mt-auto bg-brand-secondary rounded-b-lg">
                    <a
                        href={bill.sourceURL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center px-4 py-2 text-sm font-medium rounded-md transition-colors bg-white border border-card-border text-text-muted-meta hover:bg-slate-100 hover:text-brand-text"
                    >
                         <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-2" viewBox="0 0 20 20" fill="currentColor">
                           <path fillRule="evenodd" d="M12.586 4.586a2 2 0 112.828 2.828l-3 3a2 2 0 01-2.828 0l-1.5-1.5a2 2 0 112.828-2.828l1.5 1.5 3-3zM7 4a2 2 0 00-2.828 2.828l3 3a2 2 0 002.828 0l1.5-1.5a2 2 0 10-2.828-2.828l-1.5 1.5-3-3z" clipRule="evenodd" />
                        </svg>
                        View Source
                    </a>
                    <button
                        onClick={handleTrackClick}
                        className="px-4 py-2 text-sm font-bold rounded-lg transition-transform transform hover:scale-105 bg-brand-accent text-white hover:bg-brand-accent-hover shadow-lg shadow-purple-500/20"
                    >
                        Track this Bill
                    </button>
                </footer>
            </div>
        </div>
    );
};