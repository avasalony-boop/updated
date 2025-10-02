
import React, { useState, useMemo, useEffect, useCallback } from 'react';
import type { LawUpdate, LitigationUpdate, GuidanceUpdate, StateMetric, LawCategory, LawStatus } from '../types.ts';
import { InteractiveMap } from './InteractiveMap.tsx';
import { ArchivedLawsList } from './ArchivedLawsList.tsx';
import { MapLegend } from './MapLegend.tsx';
import { fetchPassedLawsForMap } from '../services/geminiService.ts';
import { LOCAL_STORAGE_KEYS } from '../constants.ts';

interface ArchivePageProps {
    archivedLaws: LawUpdate[];
    archivedLitigation: LitigationUpdate[];
    archivedGuidance: GuidanceUpdate[];
    onShowLawDetails: (law: LawUpdate) => void;
    onShowLitigationDetails: (item: LitigationUpdate) => void;
}

export const ArchivePage: React.FC<ArchivePageProps> = ({ archivedLaws: initialArchivedLaws, archivedLitigation, archivedGuidance, onShowLawDetails, onShowLitigationDetails }) => {
    const [selectedState, setSelectedState] = useState<string | null>(null);
    const [mapMetrics, setMapMetrics] = useState<StateMetric[]>([]);
    const [allLaws, setAllLaws] = useState<LawUpdate[]>([]);
    const [isMapLoading, setIsMapLoading] = useState(true);
    const [mapError, setMapError] = useState<string | null>(null);

    // Filter states
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedCategories, setSelectedCategories] = useState<Set<LawCategory>>(new Set());
    const [selectedStatuses, setSelectedStatuses] = useState<Set<LawStatus>>(new Set());
    const [timeFilter, setTimeFilter] = useState<number | null>(null); // in days

    useEffect(() => {
        const loadMapData = async () => {
            setIsMapLoading(true);
            setMapError(null);
            const cacheKey = `${LOCAL_STORAGE_KEYS.MAP_DATA_CACHE}_v2`; // new version for new data structure
            const cachedItem = localStorage.getItem(cacheKey);
            
            if (cachedItem) {
                const { timestamp, data } = JSON.parse(cachedItem);
                if (Date.now() - timestamp < 24 * 60 * 60 * 1000) { // 24hr cache
                    setAllLaws(data.laws);
                    setMapMetrics(data.metrics);
                    setIsMapLoading(false);
                    return;
                }
            }

            try {
                const { laws, metrics } = await fetchPassedLawsForMap();
                setAllLaws(laws);
                setMapMetrics(metrics);
                localStorage.setItem(cacheKey, JSON.stringify({ timestamp: Date.now(), data: { laws, metrics } }));
            } catch (error: any) {
                console.error("Failed to fetch map data:", error);
                setMapError(error.message || "Could not load map data.");
            } finally {
                setIsMapLoading(false);
            }
        };

        loadMapData();
    }, []);

    const handleStateSelect = useCallback((stateName: string) => {
        setSelectedState(stateName);
        // Reset filters when changing state for a cleaner experience
        setSearchQuery('');
        setSelectedCategories(new Set());
        setSelectedStatuses(new Set());
        setTimeFilter(null);
    }, []);

    const filteredData = useMemo(() => {
        if (!selectedState) {
            return { laws: [], litigation: [], guidance: [] };
        }

        let lawsForState = allLaws.filter(law => law.state === selectedState);
        const litigationForState = archivedLitigation.filter(item => item.state === selectedState);
        const guidanceForState = archivedGuidance.filter(item => item.state === selectedState);
        
        // Apply filters
        if (searchQuery) {
            lawsForState = lawsForState.filter(law => 
                law.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                law.summary.toLowerCase().includes(searchQuery.toLowerCase()) ||
                law.billId.toLowerCase().includes(searchQuery.toLowerCase())
            );
        }

        if (selectedCategories.size > 0) {
            lawsForState = lawsForState.filter(law => selectedCategories.has(law.category));
        }
        
        if (selectedStatuses.size > 0) {
            lawsForState = lawsForState.filter(law => selectedStatuses.has(law.status as LawStatus));
        }

        if (timeFilter) {
            const cutoffDate = new Date();
            cutoffDate.setDate(cutoffDate.getDate() - timeFilter);
            lawsForState = lawsForState.filter(law => new Date(law.lastUpdated) >= cutoffDate);
        }

        return {
            laws: lawsForState,
            litigation: litigationForState, // Note: filters currently only apply to laws
            guidance: guidanceForState,
        };
    }, [selectedState, allLaws, archivedLitigation, archivedGuidance, searchQuery, selectedCategories, selectedStatuses, timeFilter]);

    return (
        <div className="animate-fade-in">
             <div className="mb-6">
                <h1 className="text-3xl font-bold text-brand-text">Legislative Map View</h1>
                <p className="text-text-muted-helper mt-1">
                   Explore historical data. Map shows a weighted score of legislative activity. Click a state to search and filter its archive.
                </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="relative bg-brand-secondary rounded-lg border border-card-border p-4 min-h-[450px] shadow-sm">
                    {isMapLoading && (
                        <div className="absolute inset-0 bg-brand-secondary/80 z-10 flex flex-col justify-center items-center rounded-lg">
                            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-brand-accent"></div>
                            <p className="mt-4 text-text-muted-meta">Loading map data...</p>
                        </div>
                    )}
                    {mapError && (
                        <div className="absolute inset-0 bg-red-100 z-10 flex justify-center items-center p-4 rounded-lg">
                            <p className="text-red-700 text-center font-semibold">{mapError}</p>
                        </div>
                    )}
                    <InteractiveMap 
                        stateMetrics={mapMetrics}
                        selectedState={selectedState} 
                        onStateSelect={handleStateSelect} 
                    />
                    <MapLegend />
                </div>
                <div className="max-h-[600px] overflow-y-auto pr-2">
                   <ArchivedLawsList 
                        laws={filteredData.laws} 
                        litigation={filteredData.litigation}
                        guidance={filteredData.guidance} 
                        selectedState={selectedState} 
                        onShowLawDetails={onShowLawDetails}
                        onShowLitigationDetails={onShowLitigationDetails}
                        searchQuery={searchQuery}
                        setSearchQuery={setSearchQuery}
                        selectedCategories={selectedCategories}
                        setSelectedCategories={setSelectedCategories}
                        selectedStatuses={selectedStatuses}
                        setSelectedStatuses={setSelectedStatuses}
                        timeFilter={timeFilter}
                        setTimeFilter={setTimeFilter}
                    />
                </div>
            </div>
        </div>
    );
};
