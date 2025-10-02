

import React, { useState, useEffect, useCallback } from 'react';
import { Header } from './components/Header.tsx';
import { SettingsPage } from './components/SettingsPage.tsx';
import { ArchivePage } from './components/ArchivePage.tsx';
import { AnalysisModal } from './components/AnalysisModal.tsx';
import { DailyDigestModal } from './components/DailyDigestModal.tsx';
import { LitigationDetailsModal } from './components/LitigationDetailsModal.tsx';
import { NotificationModal } from './components/NotificationModal.tsx';
import { UpdatesGrid } from './components/UpdatesGrid.tsx';
import { UpdatesTable } from './components/UpdatesTable.tsx';
import { LitigationTable } from './components/LitigationTable.tsx';
import { GuidanceTable } from './components/GuidanceTable.tsx';
import { ViewModeToggle } from './components/ViewModeToggle.tsx';
import { FilterControls } from './components/FilterControls.tsx';
import type { LawUpdate, LitigationUpdate, TrackingSettings, AnalysisResult, GuidanceUpdate } from './types.ts';
import { fetchAllUpdates, analyzeLawUpdate, searchAllUpdates } from './services/geminiService.ts';
import { LOCAL_STORAGE_KEYS, DEFAULT_SETTINGS } from './constants.ts';
import './utils/states.ts'; // Import for side effects if it defines globals, or for bundling if needed.

type View = 'updates' | 'litigation' | 'guidance' | 'map' | 'settings';
type Layout = 'grid' | 'table';

// Cache duration set to 15 minutes to allow for auto-refreshing.
const CACHE_DURATION_MS = 15 * 60 * 1000;
const REFRESH_INTERVAL_MS = 15 * 60 * 1000;

// Helper function to get date in YYYY-MM-DD format in local timezone
const getLocalYYYYMMDD = (date: Date): string => {
    const year = date.getFullYear();
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const day = date.getDate().toString().padStart(2, '0');
    return `${year}-${month}-${day}`;
};

const App = () => {
    const [view, setView] = useState<View>('updates');
    const [layout, setLayout] = useState<Layout>('grid');

    const [lawUpdates, setLawUpdates] = useState<LawUpdate[]>([]);
    const [litigationUpdates, setLitigationUpdates] = useState<LitigationUpdate[]>([]);
    const [guidanceUpdates, setGuidanceUpdates] = useState<GuidanceUpdate[]>([]);
    
    const [archivedLaws, setArchivedLaws] = useState<LawUpdate[]>([]);
    const [archivedLitigation, setArchivedLitigation] = useState<LitigationUpdate[]>([]);
    const [archivedGuidance, setArchivedGuidance] = useState<GuidanceUpdate[]>([]);
    
    const [settings, setSettings] = useState<TrackingSettings>(() => {
        try {
            const savedSettings = localStorage.getItem(LOCAL_STORAGE_KEYS.SETTINGS);
            return savedSettings ? JSON.parse(savedSettings) : DEFAULT_SETTINGS;
        } catch (e: any) {
            console.error("Failed to parse settings from localStorage", e);
            return DEFAULT_SETTINGS;
        }
    });

    const [isLoading, setIsLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);

    const [selectedLawForAnalysis, setSelectedLawForAnalysis] = useState<LawUpdate | null>(null);
    const [selectedLitigationForDetails, setSelectedLitigationForDetails] = useState<LitigationUpdate | null>(null);
    const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
    const [isAnalysisLoading, setIsAnalysisLoading] = useState<boolean>(false);
    const [analysisError, setAnalysisError] = useState<string | null>(null);
    
    const [isSearching, setIsSearching] = useState<boolean>(false);
    const [activeSearchQuery, setActiveSearchQuery] = useState('');

    const [isDigestOpen, setIsDigestOpen] = useState<boolean>(false);
    const [highlightedUpdateId, setHighlightedUpdateId] = useState<string | null>(null);
    
    // Notification state
    const [isNotificationModalOpen, setIsNotificationModalOpen] = useState(false);
    const [unseenLaws, setUnseenLaws] = useState<LawUpdate[]>([]);
    const [unseenLitigation, setUnseenLitigation] = useState<LitigationUpdate[]>([]);
    const [unseenGuidance, setUnseenGuidance] = useState<GuidanceUpdate[]>([]);

    const getSeenUpdates = (): { [id: string]: boolean } => {
        const seen = localStorage.getItem(LOCAL_STORAGE_KEYS.SEEN_UPDATES);
        return seen ? JSON.parse(seen) : {};
    };

    const markUpdateAsSeen = (id: string) => {
        const seen = getSeenUpdates();
        seen[id] = true;
        localStorage.setItem(LOCAL_STORAGE_KEYS.SEEN_UPDATES, JSON.stringify(seen));
        setUnseenLaws(prev => prev.filter(u => u.id !== id));
        setUnseenLitigation(prev => prev.filter(u => u.id !== id));
        setUnseenGuidance(prev => prev.filter(u => u.id !== id));
    };

    const markAllAsSeen = () => {
        const seen = getSeenUpdates();
        [...unseenLaws, ...unseenLitigation, ...unseenGuidance].forEach(item => {
            seen[item.id] = true;
        });
        localStorage.setItem(LOCAL_STORAGE_KEYS.SEEN_UPDATES, JSON.stringify(seen));
        setUnseenLaws([]);
        setUnseenLitigation([]);
        setUnseenGuidance([]);
    };


    const fetchUpdates = useCallback(async (isAutoRefresh = false, replaceState = false, overrideHours?: number, forceNoCache = false) => {
        if (!isAutoRefresh) {
            setIsLoading(true);
            setError(null);
        }
        if (replaceState) {
             setActiveSearchQuery('');
        }
        
        const currentDate = new Date();
        const todayStr = getLocalYYYYMMDD(currentDate);
        const dailyLawUpdatesKey = `${LOCAL_STORAGE_KEYS.DAILY_LAW_UPDATES_PREFIX}${todayStr}`;
        const dailyLitigationUpdatesKey = `${LOCAL_STORAGE_KEYS.DAILY_LITIGATION_UPDATES_PREFIX}${todayStr}`;
        const dailyGuidanceUpdatesKey = `${LOCAL_STORAGE_KEYS.DAILY_GUIDANCE_UPDATES_PREFIX}${todayStr}`;

        // Always load archives first
        const cachedLawArchive = localStorage.getItem(LOCAL_STORAGE_KEYS.LAW_ARCHIVE);
        const currentLawArchive: LawUpdate[] = cachedLawArchive ? JSON.parse(cachedLawArchive) : [];
        setArchivedLaws(currentLawArchive);
        
        const cachedLitigationArchive = localStorage.getItem(LOCAL_STORAGE_KEYS.LITIGATION_ARCHIVE);
        const currentLitigationArchive: LitigationUpdate[] = cachedLitigationArchive ? JSON.parse(cachedLitigationArchive) : [];
        setArchivedLitigation(currentLitigationArchive);

        const cachedGuidanceArchive = localStorage.getItem(LOCAL_STORAGE_KEYS.GUIDANCE_ARCHIVE);
        const currentGuidanceArchive: GuidanceUpdate[] = cachedGuidanceArchive ? JSON.parse(cachedGuidanceArchive) : [];
        setArchivedGuidance(currentGuidanceArchive);

        try {
            let allFetchedLaws: LawUpdate[];
            let newLitigation: LitigationUpdate[];
            let newGuidance: GuidanceUpdate[];
            
            const apiCacheKey = `${LOCAL_STORAGE_KEYS.UPDATES_CACHE}_${todayStr}`;
            const cachedApiItem = localStorage.getItem(apiCacheKey);

            let isDataFromCache = false;
            if (cachedApiItem && !replaceState && !forceNoCache) {
                const { timestamp, data } = JSON.parse(cachedApiItem);
                if (Date.now() - timestamp < CACHE_DURATION_MS) {
                    console.log("Using cached API updates.");
                    ({ updates: allFetchedLaws, litigation: newLitigation, guidance: newGuidance } = data);
                    isDataFromCache = true;
                }
            }
            
            // Day 1 is Monday. Look back 72 hours on Mondays, 24 otherwise.
            const isMonday = currentDate.getDay() === 1;
            const hoursToLookBack = overrideHours ?? (isMonday ? 72 : 24);
            const sinceDate = new Date(currentDate);
            sinceDate.setHours(currentDate.getHours() - hoursToLookBack);
            const sinceDateString = sinceDate.toISOString().split('T')[0];

            if (!isDataFromCache) {
                console.log(`Fetching fresh updates from API (lookback: ${hoursToLookBack} hours).`);
                const fetchedData = await fetchAllUpdates(settings, sinceDateString, currentDate);
                allFetchedLaws = fetchedData.updates;
                newLitigation = fetchedData.litigation;
                newGuidance = fetchedData.guidance;
                
                const cacheData = { timestamp: Date.now(), data: { updates: allFetchedLaws, litigation: newLitigation, guidance: newGuidance }};
                localStorage.setItem(apiCacheKey, JSON.stringify(cacheData));
            }
            
            // Merge & Archive Logic
            if (allFetchedLaws.length > 0) {
                const lawArchiveMap = new Map(currentLawArchive.map(item => [item.id, item]));
                allFetchedLaws.forEach(item => lawArchiveMap.set(item.id, item));
                const updatedLawArchive = Array.from(lawArchiveMap.values());
                setArchivedLaws(updatedLawArchive);
                localStorage.setItem(LOCAL_STORAGE_KEYS.LAW_ARCHIVE, JSON.stringify(updatedLawArchive));
            }
            if (newLitigation.length > 0) {
                const litigationArchiveMap = new Map(currentLitigationArchive.map(item => [item.id, item]));
                newLitigation.forEach(item => litigationArchiveMap.set(item.id, item));
                const updatedLitigationArchive = Array.from(litigationArchiveMap.values());
                setArchivedLitigation(updatedLitigationArchive);
                localStorage.setItem(LOCAL_STORAGE_KEYS.LITIGATION_ARCHIVE, JSON.stringify(updatedLitigationArchive));
            }
            if (newGuidance.length > 0) {
                const guidanceArchiveMap = new Map(currentGuidanceArchive.map(item => [item.id, item]));
                newGuidance.forEach(item => guidanceArchiveMap.set(item.id, item));
                const updatedGuidanceArchive = Array.from(guidanceArchiveMap.values());
                setArchivedGuidance(updatedGuidanceArchive);
                localStorage.setItem(LOCAL_STORAGE_KEYS.GUIDANCE_ARCHIVE, JSON.stringify(updatedGuidanceArchive));
            }

            // Filter for daily view
            const sinceDateBoundary = new Date(sinceDateString + 'T00:00:00Z');
            const trulyNewLaws = allFetchedLaws.filter(law => new Date(law.lastUpdated + 'T00:00:00Z') >= sinceDateBoundary);

            // Merging functions
            const mergeLaws = (current: LawUpdate[], fetched: LawUpdate[]) => {
                const map = new Map(current.map(u => [u.id, u]));
                fetched.forEach(u => map.set(u.id, u));
                return Array.from(map.values());
            };
            const mergeLitigation = (current: LitigationUpdate[], fetched: LitigationUpdate[]) => {
                const map = new Map(current.map(u => [u.id, u]));
                fetched.forEach(u => map.set(u.id, u));
                return Array.from(map.values());
            };
            const mergeGuidance = (current: GuidanceUpdate[], fetched: GuidanceUpdate[]) => {
                const map = new Map(current.map(u => [u.id, u]));
                fetched.forEach(u => map.set(u.id, u));
                return Array.from(map.values());
            };
            
            const getInitialDaily = <T,>(key: string): T[] => {
                if (replaceState) return [];
                const saved = localStorage.getItem(key);
                return saved ? JSON.parse(saved) : [];
            };

            const initialDailyLaws = getInitialDaily<LawUpdate>(dailyLawUpdatesKey);
            const initialDailyLitigation = getInitialDaily<LitigationUpdate>(dailyLitigationUpdatesKey);
            const initialDailyGuidance = getInitialDaily<GuidanceUpdate>(dailyGuidanceUpdatesKey);
            
            // Merge, update state, and save back to daily cache
            const finalLaws = mergeLaws(initialDailyLaws, trulyNewLaws);
            setLawUpdates(finalLaws);
            localStorage.setItem(dailyLawUpdatesKey, JSON.stringify(finalLaws));
            
            const finalLitigation = mergeLitigation(initialDailyLitigation, newLitigation);
            setLitigationUpdates(finalLitigation);
            localStorage.setItem(dailyLitigationUpdatesKey, JSON.stringify(finalLitigation));

            const finalGuidance = mergeGuidance(initialDailyGuidance, newGuidance);
            setGuidanceUpdates(finalGuidance);
            localStorage.setItem(dailyGuidanceUpdatesKey, JSON.stringify(finalGuidance));
            
            // Notification Logic
            const seenUpdates = getSeenUpdates();
            setUnseenLaws(prev => [...prev, ...trulyNewLaws.filter(u => !seenUpdates[u.id] && !prev.some(p => p.id === u.id))]);
            setUnseenLitigation(prev => [...prev, ...newLitigation.filter(u => !seenUpdates[u.id] && !prev.some(p => p.id === u.id))]);
            setUnseenGuidance(prev => [...prev, ...newGuidance.filter(u => !seenUpdates[u.id] && !prev.some(p => p.id === u.id))]);

        } catch (e: any) {
            if (!isAutoRefresh) setError(e.message || "An unknown error occurred while fetching updates.");
            else console.error("Auto-refresh failed:", e.message);
        } finally {
            if (!isAutoRefresh) setIsLoading(false);
        }
    }, [settings]);
    
    useEffect(() => {
        // Initial load: no loader (will be set inside), don't replace daily cache
        fetchUpdates(false, false); 
        
        // Auto-refresh: silent, merge with daily cache
        const intervalId = setInterval(() => fetchUpdates(true, false), REFRESH_INTERVAL_MS); 

        // Cleanup old daily caches on startup
        const todayStr = getLocalYYYYMMDD(new Date());
        Object.keys(localStorage).forEach(key => {
            if (
                (key.startsWith(LOCAL_STORAGE_KEYS.DAILY_LAW_UPDATES_PREFIX) && !key.endsWith(todayStr)) ||
                (key.startsWith(LOCAL_STORAGE_KEYS.DAILY_LITIGATION_UPDATES_PREFIX) && !key.endsWith(todayStr)) ||
                (key.startsWith(LOCAL_STORAGE_KEYS.DAILY_GUIDANCE_UPDATES_PREFIX) && !key.endsWith(todayStr))
            ) {
                localStorage.removeItem(key);
                console.log(`Removed stale cache: ${key}`);
            }
        });
        
        return () => clearInterval(intervalId);
    }, [fetchUpdates]);

    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        const analyzeData = params.get('analyzeData');
        const highlightId = params.get('highlightId');
        if (analyzeData) {
            try {
                const lawToAnalyze = JSON.parse(atob(analyzeData));
                handleAnalyze(lawToAnalyze);
            } catch (e: any) {
                console.error("Failed to parse analysis data from URL", e);
            }
        } else if (highlightId) {
            setView('updates');
            setHighlightedUpdateId(highlightId);
        }
    }, []);
    
    const handleClearSearch = useCallback(() => {
        setActiveSearchQuery('');
        
        const todayStr = getLocalYYYYMMDD(new Date());
        const dailyLawUpdatesKey = `${LOCAL_STORAGE_KEYS.DAILY_LAW_UPDATES_PREFIX}${todayStr}`;
        const dailyLitigationUpdatesKey = `${LOCAL_STORAGE_KEYS.DAILY_LITIGATION_UPDATES_PREFIX}${todayStr}`;
        const dailyGuidanceUpdatesKey = `${LOCAL_STORAGE_KEYS.DAILY_GUIDANCE_UPDATES_PREFIX}${todayStr}`;

        const savedLaws = localStorage.getItem(dailyLawUpdatesKey);
        setLawUpdates(savedLaws ? JSON.parse(savedLaws) : []);
        
        const savedLitigation = localStorage.getItem(dailyLitigationUpdatesKey);
        setLitigationUpdates(savedLitigation ? JSON.parse(savedLitigation) : []);

        const savedGuidance = localStorage.getItem(dailyGuidanceUpdatesKey);
        setGuidanceUpdates(savedGuidance ? JSON.parse(savedGuidance) : []);
    }, []);

    const handleForceRefresh72h = useCallback(() => {
        // Show loader, replace state, force 72h, bypass API cache
        fetchUpdates(false, true, 72, true);
    }, [fetchUpdates]);

    const handleSaveSettings = (newSettings: TrackingSettings) => {
        setSettings(newSettings);
        localStorage.setItem(LOCAL_STORAGE_KEYS.SETTINGS, JSON.stringify(newSettings));
    };

    const handleAnalyze = async (law: LawUpdate) => {
        setSelectedLawForAnalysis(law);
        setIsAnalysisLoading(true);
        setAnalysisResult(null);
        setAnalysisError(null);
        try {
            const cacheKey = `${LOCAL_STORAGE_KEYS.ANALYSIS_CACHE}_${law.id}`;
            const cachedItem = localStorage.getItem(cacheKey);
            if (cachedItem) {
                setAnalysisResult(JSON.parse(cachedItem));
            } else {
                const result = await analyzeLawUpdate(law);
                setAnalysisResult(result);
                localStorage.setItem(cacheKey, JSON.stringify(result));
            }
        } catch (e: any) {
            setAnalysisError(e.message || "Failed to generate analysis.");
        } finally {
            setIsAnalysisLoading(false);
        }
    };

    const handleSearch = async (query: string, state: string, relevance: string) => {
        if (!query.trim() && !state && !relevance) return;
        setIsSearching(true);
        setError(null);
        setActiveSearchQuery(query || `Filters: ${state || 'All States'}, ${relevance || 'Any Relevance'}`);
        setLawUpdates([]);
        setLitigationUpdates([]);
        setGuidanceUpdates([]);
        try {
            const cacheKey = `${LOCAL_STORAGE_KEYS.SEARCH_CACHE}_${query.toLowerCase()}_${state}_${relevance}`;
            const cachedItem = localStorage.getItem(cacheKey);
            let results;
            if (cachedItem) {
                const { timestamp, data } = JSON.parse(cachedItem);
                if (Date.now() - timestamp < CACHE_DURATION_MS * 4) { // Longer cache for search
                     results = data;
                }
            }
            if (!results) {
                results = await searchAllUpdates(query, state, relevance, new Date());
                const cacheData = { timestamp: Date.now(), data: results };
                localStorage.setItem(cacheKey, JSON.stringify(cacheData));
            }
            setLawUpdates(results.updates);
            setLitigationUpdates(results.litigation);
            setGuidanceUpdates(results.guidance);
        } catch (e: any) {
            setError(`Search failed: ${e.message}`);
        } finally {
            setIsSearching(false);
        }
    };

    const handleToggleDigest = (id: string, type: 'law' | 'litigation' | 'guidance') => {
        const todayStr = getLocalYYYYMMDD(new Date());
    
        if (type === 'law') {
            const dailyKey = `${LOCAL_STORAGE_KEYS.DAILY_LAW_UPDATES_PREFIX}${todayStr}`;
            setArchivedLaws(prev => {
                const updated = prev.map(u => u.id === id ? { ...u, isFlaggedForDigest: !u.isFlaggedForDigest } : u);
                localStorage.setItem(LOCAL_STORAGE_KEYS.LAW_ARCHIVE, JSON.stringify(updated));
                return updated;
            });
            setLawUpdates(currentDaily => {
                const updatedDaily = currentDaily.map(u => u.id === id ? { ...u, isFlaggedForDigest: !u.isFlaggedForDigest } : u);
                localStorage.setItem(dailyKey, JSON.stringify(updatedDaily));
                return updatedDaily;
            });
        } else if (type === 'litigation') {
            const dailyKey = `${LOCAL_STORAGE_KEYS.DAILY_LITIGATION_UPDATES_PREFIX}${todayStr}`;
            setArchivedLitigation(prev => {
                const updated = prev.map(u => u.id === id ? { ...u, isFlaggedForDigest: !u.isFlaggedForDigest } : u);
                localStorage.setItem(LOCAL_STORAGE_KEYS.LITIGATION_ARCHIVE, JSON.stringify(updated));
                return updated;
            });
            setLitigationUpdates(currentDaily => {
                const updatedDaily = currentDaily.map(u => u.id === id ? { ...u, isFlaggedForDigest: !u.isFlaggedForDigest } : u);
                localStorage.setItem(dailyKey, JSON.stringify(updatedDaily));
                return updatedDaily;
            });
        } else { // type === 'guidance'
            const dailyKey = `${LOCAL_STORAGE_KEYS.DAILY_GUIDANCE_UPDATES_PREFIX}${todayStr}`;
            setArchivedGuidance(prev => {
                const updated = prev.map(u => u.id === id ? { ...u, isFlaggedForDigest: !u.isFlaggedForDigest } : u);
                localStorage.setItem(LOCAL_STORAGE_KEYS.GUIDANCE_ARCHIVE, JSON.stringify(updated));
                return updated;
            });
            setGuidanceUpdates(currentDaily => {
                const updatedDaily = currentDaily.map(u => u.id === id ? { ...u, isFlaggedForDigest: !u.isFlaggedForDigest } : u);
                localStorage.setItem(dailyKey, JSON.stringify(updatedDaily));
                return updatedDaily;
            });
        }
    };
    
    const handleDismissUpdate = (id: string) => {
        const todayStr = getLocalYYYYMMDD(new Date());
        const dailyKey = `${LOCAL_STORAGE_KEYS.DAILY_LAW_UPDATES_PREFIX}${todayStr}`;
    
        setArchivedLaws(prevArchive => {
            const updatedArchive = prevArchive.map(law => law.id === id ? { ...law, dismissedOn: todayStr } : law);
            localStorage.setItem(LOCAL_STORAGE_KEYS.LAW_ARCHIVE, JSON.stringify(updatedArchive));
            return updatedArchive;
        });
    
        setLawUpdates(prev => {
            const updatedDaily = prev.filter(u => u.id !== id);
            localStorage.setItem(dailyKey, JSON.stringify(updatedDaily));
            return updatedDaily;
        });
    };

    const handleNotificationClick = (item: LawUpdate | LitigationUpdate | GuidanceUpdate, type: 'law' | 'litigation' | 'guidance') => {
        markUpdateAsSeen(item.id);
        const targetView = type === 'law' ? 'updates' : type;
        setView(targetView);
        setHighlightedUpdateId(item.id);
        setIsNotificationModalOpen(false);
    };

    const renderContent = () => {
        const isInitialLoad = isLoading && lawUpdates.length === 0 && litigationUpdates.length === 0 && !activeSearchQuery;
        const isSearchingOrLoading = isLoading || isSearching;

        if (isInitialLoad) {
            return (
                <div className="text-center py-20">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-accent mx-auto"></div>
                    <p className="mt-4 text-lg text-text-muted-meta">Fetching latest updates...</p>
                </div>
            );
        }

        if (error) {
            return (
                 <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-center my-8" role="alert">
                    <strong className="font-bold">Error:</strong>
                    <span className="block sm:inline ml-2">{error}</span>
                </div>
            )
        }
        
        const SearchHeader = () => (
            activeSearchQuery && (
                <div className="flex items-center gap-4 mb-2">
                    <h1 className="text-3xl font-bold text-brand-text">Search Results</h1>
                    <button onClick={handleClearSearch} className="px-3 py-1 text-sm bg-black/5 rounded-md hover:bg-black/10">
                        &times; Clear Search
                    </button>
                </div>
            )
        );

        switch (view) {
            case 'updates':
                return (
                    <div className="animate-fade-in">
                        <div className="flex justify-between items-center mb-6">
                            <div>
                                {activeSearchQuery ? (
                                     <SearchHeader />
                                ) : (
                                    <h1 className="text-3xl font-bold text-brand-text">Legislative Updates for {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</h1>
                                )}
                                <p className="text-text-muted-helper mt-1">
                                    {activeSearchQuery ? `Showing legislative updates for "${activeSearchQuery}"` : "New bills, regulations, and news. Use search to find any bill."}
                                </p>
                            </div>
                           {!activeSearchQuery && <ViewModeToggle layout={layout} setLayout={setLayout} />}
                        </div>
                        <FilterControls onSearch={handleSearch} isSearching={isSearching} onClear={handleClearSearch} />
                        {isSearchingOrLoading ? (
                             <div className="text-center py-20">
                                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-accent mx-auto"></div>
                                <p className="mt-4 text-lg text-text-muted-meta">Searching...</p>
                            </div>
                        ) : layout === 'grid' ? (
                            <UpdatesGrid updates={lawUpdates} onAnalyze={handleAnalyze} onToggleDigest={(id) => handleToggleDigest(id, 'law')} onDismiss={handleDismissUpdate} highlightedUpdateId={highlightedUpdateId} isSearchResult={!!activeSearchQuery} />
                        ) : (
                            <UpdatesTable updates={lawUpdates} onAnalyze={handleAnalyze} onToggleDigest={(id) => handleToggleDigest(id, 'law')} onDismiss={handleDismissUpdate} highlightedUpdateId={highlightedUpdateId} isSearchResult={!!activeSearchQuery} />
                        )}
                    </div>
                );
            case 'litigation':
                return (
                    <div className="animate-fade-in">
                        <div className="mb-6">
                             {activeSearchQuery ? (
                                <SearchHeader />
                            ) : (
                                <h1 className="text-3xl font-bold text-brand-text">Litigation Tracker</h1>
                            )}
                             <p className="text-text-muted-helper mt-1">
                                {activeSearchQuery ? `Showing litigation for "${activeSearchQuery}"` : "Significant legal cases involving top housing companies."}
                            </p>
                        </div>
                         {isSearchingOrLoading ? (
                             <div className="text-center py-20">
                                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-accent mx-auto"></div>
                                <p className="mt-4 text-lg text-text-muted-meta">Searching...</p>
                            </div>
                        ) : (
                            <LitigationTable litigation={litigationUpdates} onToggleDigest={(id) => handleToggleDigest(id, 'litigation')} onShowDetails={setSelectedLitigationForDetails} isSearchResult={!!activeSearchQuery} />
                        )}
                    </div>
                );
            case 'guidance':
                 return (
                    <div className="animate-fade-in">
                        <div className="mb-6">
                            {activeSearchQuery ? (
                                <SearchHeader />
                            ) : (
                                <h1 className="text-3xl font-bold text-brand-text">Attorney General Guidance</h1>
                            )}
                            <p className="text-text-muted-helper mt-1">
                                {activeSearchQuery ? `Showing guidance for "${activeSearchQuery}"` : "Official opinions, directives, and advisories from state AGs."}
                            </p>
                        </div>
                        {isSearchingOrLoading ? (
                             <div className="text-center py-20">
                                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-accent mx-auto"></div>
                                <p className="mt-4 text-lg text-text-muted-meta">Searching...</p>
                            </div>
                        ) : (
                            <GuidanceTable guidance={guidanceUpdates} onToggleDigest={(id) => handleToggleDigest(id, 'guidance')} isSearchResult={!!activeSearchQuery} />
                        )}
                    </div>
                );
            case 'map':
                return <ArchivePage archivedLaws={archivedLaws} archivedLitigation={archivedLitigation} archivedGuidance={archivedGuidance} onShowLawDetails={handleAnalyze} onShowLitigationDetails={setSelectedLitigationForDetails} />;
            case 'settings':
                return <SettingsPage settings={settings} onSave={handleSaveSettings} />;
            default:
                return null;
        }
    };
    
    const newUpdatesCount = unseenLaws.length + unseenLitigation.length + unseenGuidance.length;

    return (
        <div className="bg-brand-primary min-h-screen font-sans">
            <Header
                currentView={view}
                setView={setView}
                onOpenDigest={() => setIsDigestOpen(true)}
                onRefresh={() => fetchUpdates(false, false, undefined, true)}
                onForceRefresh72h={handleForceRefresh72h}
                isRefreshing={isLoading || isSearching}
                notificationCount={newUpdatesCount}
                onOpenNotifications={() => setIsNotificationModalOpen(true)}
            />
            <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {renderContent()}
            </main>
            {selectedLawForAnalysis && (
                <AnalysisModal 
                    law={selectedLawForAnalysis} 
                    analysis={analysisResult} 
                    isLoading={isAnalysisLoading} 
                    error={analysisError} 
                    onClose={() => setSelectedLawForAnalysis(null)} 
                />
            )}
            {selectedLitigationForDetails && (
                <LitigationDetailsModal
                    litigation={selectedLitigationForDetails}
                    onClose={() => setSelectedLitigationForDetails(null)}
                />
            )}
            <DailyDigestModal
                isOpen={isDigestOpen}
                onClose={() => setIsDigestOpen(false)}
                flaggedLaws={lawUpdates.filter(u => u.isFlaggedForDigest)}
                flaggedLitigation={litigationUpdates.filter(u => u.isFlaggedForDigest)}
                flaggedGuidance={guidanceUpdates.filter(u => u.isFlaggedForDigest)}
            />
             <NotificationModal
                isOpen={isNotificationModalOpen}
                onClose={() => setIsNotificationModalOpen(false)}
                unseenLaws={unseenLaws}
                unseenLitigation={unseenLitigation}
                unseenGuidance={unseenGuidance}
                onNotificationClick={handleNotificationClick}
                onMarkAllAsSeen={markAllAsSeen}
            />
        </div>
    );
};

export default App;
