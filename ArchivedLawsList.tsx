

import React from 'react';
import type { LawUpdate, LitigationUpdate, GuidanceUpdate, LawCategory, LawStatus } from '../types.ts';
import { ArchivedLawItem } from './ArchivedLawItem.tsx';
import { ArchivedLitigationItem } from './ArchivedLitigationItem.tsx';
import { ArchivedGuidanceItem } from './ArchivedGuidanceItem.tsx';

interface ArchivedLawsListProps {
    laws: LawUpdate[];
    litigation: LitigationUpdate[];
    guidance: GuidanceUpdate[];
    selectedState: string | null;
    onShowLawDetails: (law: LawUpdate) => void;
    onShowLitigationDetails: (item: LitigationUpdate) => void;
    // Filter props
    searchQuery: string;
    setSearchQuery: (query: string) => void;
    selectedCategories: Set<LawCategory>;
    setSelectedCategories: (categories: Set<LawCategory>) => void;
    selectedStatuses: Set<LawStatus>;
    setSelectedStatuses: (statuses: Set<LawStatus>) => void;
    timeFilter: number | null;
    setTimeFilter: (days: number | null) => void;
}

const CATEGORIES: { id: LawCategory; label: string }[] = [
    { id: 'ai', label: 'AI' },
    { id: 'privacy', label: 'Privacy' },
    { id: 'health_privacy', label: 'Health Privacy' },
    { id: 'telemarketing', label: 'Telemarketing' },
    { id: 'opt_out', label: 'Opt Out' },
    { id: 'other', label: 'Other' },
];

const STATUSES: { id: LawStatus; label: string }[] = [
    { id: 'in_effect', label: 'In Effect' },
    { id: 'enacted_not_effective', label: 'Enacted' },
    { id: 'in_review', label: 'In Review' },
];

const TIME_FILTERS = [
    { label: '30d', days: 30 },
    { label: '90d', days: 90 },
    { label: '1y', days: 365 },
];

// FIX: Explicitly typed FilterButton as a React.FC and defined a props interface.
// This helps TypeScript correctly handle special React props like `key` and resolves the type errors.
interface FilterButtonProps {
    label: string;
    isActive: boolean;
    onClick: () => void;
}

const FilterButton: React.FC<FilterButtonProps> = ({ label, isActive, onClick }) => (
    <button
        onClick={onClick}
        className={`px-2.5 py-1 text-xs font-medium rounded-full border transition-colors ${
            isActive
                ? 'bg-brand-accent text-white border-brand-accent'
                : 'bg-brand-secondary text-text-muted-meta border-card-border hover:border-brand-accent-light'
        }`}
    >
        {label}
    </button>
);


export const ArchivedLawsList: React.FC<ArchivedLawsListProps> = ({ 
    laws, litigation, guidance, selectedState, onShowLawDetails, onShowLitigationDetails,
    searchQuery, setSearchQuery, selectedCategories, setSelectedCategories, selectedStatuses, setSelectedStatuses, timeFilter, setTimeFilter
}) => {
    if (!selectedState) {
        return (
            <div className="flex items-center justify-center h-full text-center text-text-muted-helper p-4">
                <div>
                    <h3 className="text-xl font-bold text-brand-text">Select a state</h3>
                    <p>Click on the map to view and filter its archived updates.</p>
                </div>
            </div>
        );
    }

    const toggleCategory = (category: LawCategory) => {
        const newSet = new Set(selectedCategories);
        if (newSet.has(category)) newSet.delete(category);
        else newSet.add(category);
        setSelectedCategories(newSet);
    };

    const toggleStatus = (status: LawStatus) => {
        const newSet = new Set(selectedStatuses);
        if (newSet.has(status)) newSet.delete(status);
        else newSet.add(status);
        setSelectedStatuses(newSet);
    };

    const hasResults = laws.length > 0 || litigation.length > 0 || guidance.length > 0;

    return (
        <div>
            <h2 className="text-2xl font-bold text-brand-text mb-4">Archive for {selectedState}</h2>
            
            {/* Filter Controls */}
            <div className="space-y-3 p-3 bg-brand-secondary border border-card-border rounded-lg mb-4 sticky top-0 z-10 backdrop-blur-sm bg-opacity-80">
                <input
                    type="search"
                    placeholder="Search in this state..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full bg-brand-primary border border-card-border text-brand-text rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-focus-ring"
                />
                <div className="space-y-2">
                    <div>
                        <label className="text-xs font-bold text-text-muted-meta">Status</label>
                        <div className="flex flex-wrap gap-2 mt-1">
                            {STATUSES.map(s => <FilterButton key={s.id} label={s.label} isActive={selectedStatuses.has(s.id)} onClick={() => toggleStatus(s.id)} />)}
                        </div>
                    </div>
                    <div>
                        <label className="text-xs font-bold text-text-muted-meta">Category</label>
                        <div className="flex flex-wrap gap-2 mt-1">
                            {CATEGORIES.map(c => <FilterButton key={c.id} label={c.label} isActive={selectedCategories.has(c.id)} onClick={() => toggleCategory(c.id)} />)}
                        </div>
                    </div>
                    <div>
                        <label className="text-xs font-bold text-text-muted-meta">Last Updated</label>
                        <div className="flex flex-wrap gap-2 mt-1">
                            {TIME_FILTERS.map(t => <FilterButton key={t.days} label={t.label} isActive={timeFilter === t.days} onClick={() => setTimeFilter(timeFilter === t.days ? null : t.days)} />)}
                        </div>
                    </div>
                </div>
            </div>

            {!hasResults ? (
                <div className="text-center text-text-muted-helper py-16">
                    <h3 className="text-lg font-bold text-brand-text">No Matching Updates</h3>
                    <p>Try adjusting your search or filter criteria.</p>
                </div>
            ) : (
                <div className="space-y-8">
                    {laws.length > 0 && (
                        <section>
                            <h3 className="text-lg font-semibold text-brand-accent mb-3">Legislative Updates</h3>
                            <div className="space-y-4">
                                {laws.map((law) => (
                                    <ArchivedLawItem key={law.id} law={law} onShowDetails={onShowLawDetails} />
                                ))}
                            </div>
                        </section>
                    )}
                    {litigation.length > 0 && (
                        <section>
                            <h3 className="text-lg font-semibold text-brand-accent mb-3">Litigation Updates</h3>
                            <div className="space-y-4">
                                {litigation.map((item) => (
                                    <ArchivedLitigationItem key={item.id} item={item} onShowDetails={onShowLitigationDetails} />
                                ))}
                            </div>
                        </section>
                    )}
                    {guidance.length > 0 && (
                        <section>
                            <h3 className="text-lg font-semibold text-brand-accent mb-3">Attorney General Guidance</h3>
                            <div className="space-y-4">
                                {guidance.map((item) => (
                                    <ArchivedGuidanceItem key={item.id} item={item} />
                                ))}
                            </div>
                        </section>
                    )}
                </div>
            )}
        </div>
    );
};