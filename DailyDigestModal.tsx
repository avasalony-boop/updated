import React, { useState } from 'react';
import type { LawUpdate, LitigationUpdate, GuidanceUpdate, Source } from '../types.ts';
import { APP_BASE_URL } from '../constants.ts';

interface DailyDigestModalProps {
    isOpen: boolean;
    onClose: () => void;
    flaggedLaws: LawUpdate[];
    flaggedLitigation: LitigationUpdate[];
    flaggedGuidance: GuidanceUpdate[];
}

const generateHtmlBrief = (laws: LawUpdate[], litigation: LitigationUpdate[], guidance: GuidanceUpdate[]): string => {
    const styles = `
        <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #F8F7FA; color: #111827; margin: 0; padding: 0; }
            .container { max-width: 600px; margin: 20px auto; background-color: #FFFFFF; border: 1px solid #EDE9FE; border-radius: 8px; overflow: hidden; }
            .header { background-color: #6D28D9; color: #ffffff; padding: 20px; text-align: center; }
            .header h1 { margin: 0; font-size: 24px; }
            .content { padding: 20px; }
            .section-title { font-size: 20px; color: #6D28D9; border-bottom: 2px solid #EDE9FE; padding-bottom: 5px; margin-top: 20px; margin-bottom: 15px; }
            .item { margin-bottom: 20px; }
            .item-title { font-size: 16px; font-weight: bold; color: #111827; text-decoration: none; }
            .item-meta { font-size: 12px; color: #4B5563; margin: 5px 0; }
            .item-summary { font-size: 14px; color: #1F2937; line-height: 1.5; }
            .dive-deeper-btn { display: inline-block; background-color: #6D28D9; color: #ffffff; padding: 8px 12px; border-radius: 5px; text-decoration: none; font-size: 12px; font-weight: bold; }
        </style>
    `;

    const getDeepDiveUrl = (law: LawUpdate) => {
        const data = btoa(JSON.stringify(law));
        return `${APP_BASE_URL}?analyzeData=${encodeURIComponent(data)}&highlightId=${encodeURIComponent(law.id)}`;
    };

    const sourcesHtml = (sources: Source[] | undefined) => {
        if (!sources || sources.length === 0) return '';
        const links = sources.map(s => `<a href="${s.uri}" target="_blank" style="color: #6D28D9; text-decoration: underline;">${s.title || 'Source'}</a>`).join(', ');
        return `<p style="font-size: 12px; color: #4B5563; margin-top: 8px; margin-bottom: 5px;"><strong>Sources:</strong> ${links}</p>`;
    };


    const lawsHtml = laws.length > 0 ? `
        <h2 class="section-title">Legislative Updates</h2>
        ${laws.map(law => `
            <div class="item">
                <a href="${law.sourceURL}" target="_blank" class="item-title">${law.title}</a>
                <p class="item-meta"><strong>State:</strong> ${law.state} | <strong>Status:</strong> ${law.status} | <strong>Date:</strong> ${new Date(law.lastUpdated).toLocaleDateString()}</p>
                <p class="item-summary">${law.summary}</p>
                 ${sourcesHtml(law.sources)}
                <a href="${getDeepDiveUrl(law)}" target="_blank" class="dive-deeper-btn" style="margin-top: 5px;">Dive Deeper</a>
            </div>
        `).join('')}
    ` : '';

    const litigationHtml = litigation.length > 0 ? `
        <h2 class="section-title">Recent Litigation</h2>
        ${litigation.map(item => `
            <div class="item">
                <a href="${item.sourceURL}" target="_blank" class="item-title">${item.companyName}</a>
                 <p class="item-meta"><strong>Case:</strong> ${item.caseTitle} | <strong>Date:</strong> ${item.filingDate}</p>
                <p class="item-summary">${item.summary}</p>
                 ${sourcesHtml(item.sources)}
            </div>
        `).join('')}
    ` : '';

    const guidanceHtml = guidance.length > 0 ? `
        <h2 class="section-title">Attorney General Guidance</h2>
        ${guidance.map(item => {
            const sourceLink = item.sourceURL || (item.sources && item.sources.length > 0 ? item.sources[0].uri : '#');
            return `
            <div class="item">
                <a href="${sourceLink}" target="_blank" class="item-title">${item.title}</a>
                 <p class="item-meta"><strong>State:</strong> ${item.state} | <strong>Date:</strong> ${item.publishedDate}</p>
                <p class="item-summary">${item.summary}</p>
                 ${sourcesHtml(item.sources)}
            </div>
        `}).join('')}
    ` : '';

    return `
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            ${styles}
        </head>
        <body>
            <div class="container">
                <div class="header"><h1>EliseAI Watchtower Daily Brief</h1></div>
                <div class="content">${lawsHtml}${litigationHtml}${guidanceHtml}</div>
            </div>
        </body>
        </html>
    `;
};

export const DailyDigestModal: React.FC<DailyDigestModalProps> = ({ isOpen, onClose, flaggedLaws, flaggedLitigation, flaggedGuidance }) => {
    const [copyStatus, setCopyStatus] = useState<'idle' | 'copied'>('idle');

    if (!isOpen) return null;

    const htmlContent = generateHtmlBrief(flaggedLaws, flaggedLitigation, flaggedGuidance);
    const hasItems = flaggedLaws.length > 0 || flaggedLitigation.length > 0 || flaggedGuidance.length > 0;

    const copyToClipboard = async () => {
        try {
            const blob = new Blob([htmlContent], { type: 'text/html' });
            const clipboardItem = new ClipboardItem({ 'text/html': blob });
            await navigator.clipboard.write([clipboardItem]);
            setCopyStatus('copied');
            setTimeout(() => setCopyStatus('idle'), 2000);
        } catch (err) {
            console.error('Failed to copy HTML: ', err);
            alert('Failed to copy. Please try again or use the plain text option.');
        }
    };

    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex justify-center items-center p-4" onClick={onClose}>
            <div className="bg-brand-secondary border border-card-border rounded-lg shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col animate-fade-in" onClick={e => e.stopPropagation()}>
                <header className="flex justify-between items-center p-6 border-b border-card-border">
                    <h2 className="text-xl font-bold text-brand-text">Daily Digest Briefing</h2>
                    <button onClick={onClose} className="text-text-muted-meta hover:text-brand-text" aria-label="Close digest">
                        <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                    </button>
                </header>

                <main className="p-6 overflow-y-auto bg-brand-primary">
                    {!hasItems ? (
                        <div className="text-center text-text-muted-meta py-10">
                            <p>No items have been flagged for the daily digest.</p>
                            <p className="text-sm mt-2">Go to the 'Updates' or 'Litigation' tabs to select items.</p>
                        </div>
                    ) : (
                        <div>
                             <div className="bg-brand-accent/10 p-4 rounded-md border border-brand-accent/20 mb-4">
                                <h3 className="font-bold text-brand-accent">Instructions</h3>
                                <p className="text-sm text-brand-accent/80 mt-1">For a professionally formatted email, click "Copy Brief to Clipboard" and paste it into a new email message in your client (e.g., Gmail, Outlook).</p>
                            </div>
                            <div className="w-full h-80 border border-card-border rounded-lg overflow-hidden">
                                <iframe srcDoc={htmlContent} className="w-full h-full border-0" title="Email Preview" />
                            </div>
                        </div>
                    )}
                </main>

                <footer className="flex justify-end items-center p-4 border-t border-card-border bg-brand-secondary">
                    <button
                        onClick={copyToClipboard}
                        disabled={!hasItems || copyStatus === 'copied'}
                        className="px-6 py-2 text-sm font-medium rounded-md transition-colors bg-brand-accent text-white hover:bg-brand-accent-hover disabled:bg-slate-400 disabled:cursor-not-allowed"
                    >
                        {copyStatus === 'copied' ? 'Copied to Clipboard!' : 'Copy Brief to Clipboard'}
                    </button>
                </footer>
            </div>
        </div>
    );
};