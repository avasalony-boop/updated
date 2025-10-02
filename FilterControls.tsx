import React, { useState } from 'react';

interface FilterControlsProps {
    onSearch: (query: string, state: string, relevance: string) => void;
    isSearching: boolean;
    onClear: () => void;
}

const US_STATES = [
    "Alabama", "Alaska", "Arizona", "Arkansas", "California", "Colorado", "Connecticut", "Delaware", "Florida", "Georgia", 
    "Hawaii", "Idaho", "Illinois", "Indiana", "Iowa", "Kansas", "Kentucky", "Louisiana", "Maine", "Maryland", 
    "Massachusetts", "Michigan", "Minnesota", "Mississippi", "Missouri", "Montana", "Nebraska", "Nevada", "New Hampshire", 
    "New Jersey", "New Mexico", "New York", "North Carolina", "North Dakota", "Ohio", "Oklahoma", "Oregon", "Pennsylvania", 
    "Rhode Island", "South Carolina", "South Dakota", "Tennessee", "Texas", "Utah", "Vermont", "Virginia", "Washington", 
    "West Virginia", "Wisconsin", "Wyoming"
];

// Chip component for displaying active filters
const FilterChip = ({ label, onRemove }: { label: string; onRemove: () => void; }) => (
    <div className="flex-shrink-0 flex items-center bg-brand-accent-light/50 text-brand-accent text-xs font-medium pl-2.5 pr-1.5 py-1 rounded-full animate-fade-in" style={{ animationDuration: '200ms' }}>
        <span>{label}</span>
        <button onClick={onRemove} className="ml-1.5 text-brand-accent/70 hover:bg-black/10 rounded-full w-4 h-4 flex items-center justify-center" aria-label={`Remove ${label} filter`}>
            &times;
        </button>
    </div>
);

export const FilterControls = ({ onSearch, isSearching, onClear }: FilterControlsProps) => {
    const [query, setQuery] = useState('');
    const [selectedState, setSelectedState] = useState('');
    const [selectedRelevance, setSelectedRelevance] = useState('');
    
    const hasFilters = !!(query.trim() || selectedState || selectedRelevance);

    const handleSearch = () => {
        if (hasFilters) {
            onSearch(query.trim(), selectedState, selectedRelevance);
        }
    };
    
    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') {
            handleSearch();
        }
    };
    
    const handleRemoveState = () => setSelectedState('');
    const handleRemoveRelevance = () => setSelectedRelevance('');
    
    const handleClearAll = () => {
        setQuery('');
        setSelectedState('');
        setSelectedRelevance('');
        onClear();
    }

    return (
        <div className="bg-brand-secondary/50 p-3 rounded-lg mb-6 border border-card-border flex items-center space-x-3 shadow-sm">
            <div className="flex-grow flex items-center gap-2 bg-brand-secondary border border-card-border text-brand-text rounded-md px-3 shadow-inner">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-text-muted-helper flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                
                {selectedState && <FilterChip label={selectedState} onRemove={handleRemoveState} />}
                {selectedRelevance && <FilterChip label={`${selectedRelevance} Relevance`} onRemove={handleRemoveRelevance} />}

                <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Search for any bill, topic, or company..."
                    className="w-full flex-grow bg-transparent py-2 text-sm focus:outline-none placeholder:text-text-muted-helper"
                />
                 {hasFilters && (
                    <button onClick={handleClearAll} className="text-text-muted-helper hover:text-brand-text" aria-label="Clear search and filters">
                        &times;
                    </button>
                )}
            </div>
             <select
                value={selectedState}
                onChange={(e) => setSelectedState(e.target.value)}
                className="bg-brand-secondary border border-card-border text-brand-text rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-focus-ring"
            >
                <option value="">All States</option>
                {US_STATES.map(state => <option key={state} value={state}>{state}</option>)}
            </select>
             <select
                value={selectedRelevance}
                onChange={(e) => setSelectedRelevance(e.target.value)}
                className="bg-brand-secondary border border-card-border text-brand-text rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-focus-ring"
            >
                <option value="">Any Relevance</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
            </select>
             <button
                onClick={handleSearch}
                disabled={isSearching}
                className="flex-shrink-0 flex items-center justify-center w-24 px-4 py-2 text-sm font-medium rounded-md transition-colors bg-brand-accent text-white hover:bg-brand-accent-hover disabled:bg-slate-300 disabled:cursor-wait"
            >
                {isSearching ? (
                     <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                ) : 'Search'}
            </button>
        </div>
    );
};