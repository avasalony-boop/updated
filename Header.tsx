import React, { useState, useEffect, useRef } from 'react';

type View = 'updates' | 'litigation' | 'guidance' | 'map' | 'settings';

interface HeaderProps {
    currentView: View;
    setView: (view: View) => void;
    onOpenDigest: () => void;
    onRefresh: () => void;
    onForceRefresh72h: () => void;
    isRefreshing: boolean;
    notificationCount: number;
    onOpenNotifications: () => void;
}

const NavButton = ({ label, isActive, onClick }: {
    label: string;
    isActive: boolean;
    onClick: () => void;
}) => (
    <button
        onClick={onClick}
        className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${
            isActive
                ? 'bg-brand-accent text-white'
                : 'text-text-muted-meta hover:bg-brand-accent-light/30 hover:text-brand-text'
        }`}
    >
        {label}
    </button>
);

export const Header = ({ currentView, setView, onOpenDigest, onRefresh, onForceRefresh72h, isRefreshing, notificationCount, onOpenNotifications }: HeaderProps) => {
    const [isRefreshMenuOpen, setIsRefreshMenuOpen] = useState(false);
    const refreshMenuRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (refreshMenuRef.current && !refreshMenuRef.current.contains(event.target as Node)) {
                setIsRefreshMenuOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, []);

    return (
        <header className="bg-brand-primary/80 border-b border-card-border sticky top-0 z-40 backdrop-blur-sm">
            <nav className="container mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex items-center justify-between h-16">
                    <div className="flex items-center space-x-6">
                        <div className="flex items-center">
                            <span className="font-bold text-xl text-brand-text">EliseAI</span>
                            <span className="ml-2 text-xs font-mono bg-brand-accent/10 text-brand-accent px-2 py-0.5 rounded">
                                Legal Intel
                            </span>
                        </div>
                        <div className="flex items-center space-x-2">
                            <NavButton label="Updates" isActive={currentView === 'updates'} onClick={() => setView('updates')} />
                            <NavButton label="Litigation" isActive={currentView === 'litigation'} onClick={() => setView('litigation')} />
                            <NavButton label="AG Guidance" isActive={currentView === 'guidance'} onClick={() => setView('guidance')} />
                            <NavButton label="Map View" isActive={currentView === 'map'} onClick={() => setView('map')} />
                        </div>
                    </div>

                    <div className="flex items-center space-x-3">
                        <div className="relative" ref={refreshMenuRef}>
                            <button
                                onClick={() => setIsRefreshMenuOpen(prev => !prev)}
                                disabled={isRefreshing}
                                className="flex items-center px-3 py-2 text-xs font-medium rounded-md transition-colors text-text-muted-meta bg-brand-secondary border border-card-border hover:bg-slate-100 hover:border-slate-300 disabled:opacity-50 disabled:cursor-wait"
                                aria-haspopup="true"
                                aria-expanded={isRefreshMenuOpen}
                            >
                                {isRefreshing ? (
                                    <svg className="animate-spin h-4 w-4 mr-2" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                    </svg>
                                ) : (
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h5M20 20v-5h-5M4 4l5 5M20 20l-5-5" />
                                    </svg>
                                )}
                                {isRefreshing ? 'Checking...' : 'Refresh'}
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 ml-1.5" viewBox="0 0 20 20" fill="currentColor">
                                    <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
                                </svg>
                            </button>
                            {isRefreshMenuOpen && (
                                <div className="absolute right-0 mt-2 w-56 bg-brand-secondary border border-card-border rounded-md shadow-2xl z-50 animate-fade-in" style={{ animationDuration: '150ms'}}>
                                    <div className="p-1">
                                        <button
                                            onClick={() => { onRefresh(); setIsRefreshMenuOpen(false); }}
                                            className="w-full text-left flex flex-col px-3 py-2 text-sm rounded-md text-brand-text hover:bg-brand-accent hover:text-white group"
                                        >
                                            <span className="font-semibold">Check for Updates</span>
                                            <span className="text-xs text-text-muted-meta group-hover:text-violet-200">Standard 24/72 hour check.</span>
                                        </button>
                                         <button
                                            onClick={() => { onForceRefresh72h(); setIsRefreshMenuOpen(false); }}
                                            className="w-full text-left flex flex-col px-3 py-2 text-sm rounded-md text-brand-text hover:bg-brand-accent hover:text-white group"
                                        >
                                             <span className="font-semibold">Force 72h Rescan</span>
                                             <span className="text-xs text-text-muted-meta group-hover:text-violet-200">Bypass cache for a full rescan.</span>
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                        
                        <button onClick={onOpenNotifications} aria-label="View notifications" className="relative p-2 text-text-muted-meta hover:bg-black/5 hover:text-brand-text rounded-full transition-colors">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                            </svg>
                            {notificationCount > 0 && (
                                <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-xs font-bold text-white ring-2 ring-brand-secondary">
                                    {notificationCount}
                                </span>
                            )}
                        </button>
                        
                        <button
                            onClick={() => setView('settings')}
                            aria-label="View settings"
                            className={`p-2 rounded-full transition-colors ${
                                currentView === 'settings'
                                    ? 'bg-brand-accent text-white'
                                    : 'text-text-muted-meta hover:bg-black/5 hover:text-brand-text'
                            }`}
                        >
                             <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                                <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                            </svg>
                        </button>

                        <button
                            onClick={onOpenDigest}
                            className="flex items-center px-4 py-2 text-sm font-bold rounded-lg transition-transform transform hover:scale-105 bg-brand-accent text-white hover:bg-brand-accent-hover shadow-lg shadow-purple-500/20"
                        >
                             <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-2" viewBox="0 0 20 20" fill="currentColor">
                                <path d="M2.003 5.884L10 2.884l7.997 3.001A2 2 0 0118 7.884V14a2 2 0 01-2 2H4a2 2 0 01-2-2V7.884a2 2 0 01.003-1.12l.001-.001zM11 11h-2v2h2v-2zm2-4h-2v2h2V7z" />
                             </svg>
                            Send Daily Brief
                        </button>
                    </div>
                </div>
            </nav>
        </header>
    );
};