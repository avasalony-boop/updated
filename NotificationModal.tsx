import React from 'react';
import type { LawUpdate, LitigationUpdate, GuidanceUpdate } from '../types.ts';

interface NotificationModalProps {
    isOpen: boolean;
    onClose: () => void;
    unseenLaws: LawUpdate[];
    unseenLitigation: LitigationUpdate[];
    unseenGuidance: GuidanceUpdate[];
    onNotificationClick: (item: LawUpdate | LitigationUpdate | GuidanceUpdate, type: 'law' | 'litigation' | 'guidance') => void;
    onMarkAllAsSeen: () => void;
}

interface NotificationItemProps {
    item: LawUpdate | LitigationUpdate | GuidanceUpdate;
    type: 'law' | 'litigation' | 'guidance';
    onClick: () => void;
}

const NotificationItem: React.FC<NotificationItemProps> = ({ item, type, onClick }) => {
    let title = '';
    let subtitle = '';

    if (type === 'law') {
        const law = item as LawUpdate;
        title = law.title;
        subtitle = `${law.state} - ${law.billId}`;
    } else if (type === 'litigation') {
        const litigation = item as LitigationUpdate;
        title = litigation.companyName;
        subtitle = litigation.caseTitle;
    } else {
        const guidance = item as GuidanceUpdate;
        title = guidance.title;
        subtitle = `${guidance.state} - ${guidance.issuingBody}`;
    }

    return (
        <button
            onClick={onClick}
            className="w-full text-left p-3 rounded-lg hover:bg-brand-accent-light/30 transition-colors flex items-center space-x-4"
        >
            <div className="flex-shrink-0 w-2 h-2 rounded-full bg-blue-500"></div>
            <div className="flex-grow">
                <p className="font-semibold text-brand-text text-sm">{title}</p>
                <p className="text-text-muted-meta text-xs">{subtitle}</p>
            </div>
             <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-slate-400 flex-shrink-0" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
            </svg>
        </button>
    );
};


export const NotificationModal: React.FC<NotificationModalProps> = ({ isOpen, onClose, unseenLaws, unseenLitigation, unseenGuidance, onNotificationClick, onMarkAllAsSeen }) => {
    if (!isOpen) return null;

    const hasItems = unseenLaws.length > 0 || unseenLitigation.length > 0 || unseenGuidance.length > 0;

    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex justify-center items-center p-4" onClick={onClose}>
            <div className="bg-brand-secondary border border-card-border rounded-lg shadow-2xl w-full max-w-lg max-h-[90vh] flex flex-col animate-fade-in" onClick={e => e.stopPropagation()}>
                <header className="flex justify-between items-center p-4 border-b border-card-border">
                    <h2 className="text-lg font-bold text-brand-text">Notifications</h2>
                    <div className="flex items-center space-x-2">
                         {hasItems && (
                            <button onClick={onMarkAllAsSeen} className="text-xs text-brand-accent hover:underline">
                                Mark all as read
                            </button>
                        )}
                        <button onClick={onClose} className="text-text-muted-meta hover:text-brand-text" aria-label="Close notifications">
                            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                        </button>
                    </div>
                </header>

                <main className="p-2 overflow-y-auto">
                    {!hasItems ? (
                        <div className="text-center text-text-muted-meta py-16">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 mx-auto text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                            </svg>
                            <p className="mt-4 font-semibold">You're all caught up!</p>
                            <p className="text-sm">We'll notify you when new updates arrive.</p>
                        </div>
                    ) : (
                       <div className="space-y-2">
                           {unseenLaws.length > 0 && (
                               <div>
                                   <h3 className="px-3 py-1 text-xs font-bold text-text-muted-meta uppercase tracking-wider">Legislative Updates</h3>
                                   {unseenLaws.map(item => <NotificationItem key={item.id} item={item} type="law" onClick={() => onNotificationClick(item, 'law')} />)}
                               </div>
                           )}
                           {unseenLitigation.length > 0 && (
                               <div>
                                   <h3 className="px-3 py-1 text-xs font-bold text-text-muted-meta uppercase tracking-wider">Litigation</h3>
                                   {unseenLitigation.map(item => <NotificationItem key={item.id} item={item} type="litigation" onClick={() => onNotificationClick(item, 'litigation')} />)}
                               </div>
                           )}
                           {unseenGuidance.length > 0 && (
                                <div>
                                   <h3 className="px-3 py-1 text-xs font-bold text-text-muted-meta uppercase tracking-wider">AG Guidance</h3>
                                   {unseenGuidance.map(item => <NotificationItem key={item.id} item={item} type="guidance" onClick={() => onNotificationClick(item, 'guidance')} />)}
                               </div>
                           )}
                       </div>
                    )}
                </main>
            </div>
        </div>
    );
};