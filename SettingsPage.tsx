import React, { useState } from 'react';
import type { TrackingSettings } from '../types.ts';
import { DEFAULT_SETTINGS } from '../constants.ts';

interface SettingsPageProps {
    settings: TrackingSettings;
    onSave: (newSettings: TrackingSettings) => void;
}

interface KeywordPillProps {
    keyword: string;
    onRemove: () => void;
}

const KeywordPill: React.FC<KeywordPillProps> = ({ keyword, onRemove }) => {
    return (
        <div className="flex items-center bg-brand-accent text-white text-sm rounded-full px-3 py-1">
            <span>{keyword}</span>
            <button onClick={onRemove} className="ml-2 text-violet-200 hover:text-white" aria-label={`Remove ${keyword}`}>
                &times;
            </button>
        </div>
    );
}

interface SettingsSectionProps {
    title: keyof TrackingSettings;
    keywords: string[];
    onKeywordsChange: (keywords: string[]) => void;
    defaultOpen?: boolean;
}

const SettingsSection: React.FC<SettingsSectionProps> = ({ title, keywords, onKeywordsChange, defaultOpen = false }) => {
    const [isOpen, setIsOpen] = useState(defaultOpen);
    const [inputValue, setInputValue] = useState('');

    const handleAddKeyword = () => {
        const newKeyword = inputValue.trim().toLowerCase();
        if (newKeyword && !keywords.includes(newKeyword)) {
            onKeywordsChange([...keywords, newKeyword]);
            setInputValue('');
        }
    };

    const handleRemoveKeyword = (keywordToRemove: string) => {
        onKeywordsChange(keywords.filter(k => k !== keywordToRemove));
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            handleAddKeyword();
        }
    };

    return (
        <div className="bg-brand-secondary rounded-lg border border-card-border mb-4 shadow-sm">
             <button
                className="w-full flex justify-between items-center p-4 text-left"
                onClick={() => setIsOpen(!isOpen)}
                aria-expanded={isOpen}
            >
                <h3 className="text-xl font-bold text-brand-accent">{title}</h3>
                <svg xmlns="http://www.w3.org/2000/svg" className={`h-6 w-6 text-brand-accent transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
                </svg>
            </button>
            {isOpen && (
                <div className="p-6 pt-2 animate-fade-in" style={{ animationDuration: '300ms' }}>
                    <div className="flex items-center gap-2 mb-4">
                        <input
                            type="text"
                            value={inputValue}
                            onChange={(e) => setInputValue(e.target.value)}
                            onKeyDown={handleKeyDown}
                            placeholder="Add a new keyword..."
                            className="flex-grow bg-brand-primary border border-card-border text-brand-text rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-focus-ring"
                        />
                        <button
                            onClick={handleAddKeyword}
                            className="px-4 py-2 text-sm font-medium rounded-md transition-colors bg-brand-accent text-white hover:bg-brand-accent-hover"
                        >
                            Add
                        </button>
                    </div>
                    <div className="flex flex-wrap gap-2 min-h-[38px]">
                        {keywords.length > 0 ? (
                            keywords.map(kw => (
                                <KeywordPill key={kw} keyword={kw} onRemove={() => handleRemoveKeyword(kw)} />
                            ))
                        ) : (
                            <p className="text-text-muted-helper text-sm px-1 py-1">No keywords defined for this category.</p>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export const SettingsPage: React.FC<SettingsPageProps> = ({ settings, onSave }) => {
    const [currentSettings, setCurrentSettings] = useState<TrackingSettings>(settings || DEFAULT_SETTINGS);
    const [saveStatus, setSaveStatus] = useState<'idle' | 'saved'>('idle');

    React.useEffect(() => {
        setCurrentSettings(settings);
    }, [settings]);

    const handleSettingsChange = (category: string, newValues: string[]) => {
        setCurrentSettings(prev => ({ ...prev, [category]: newValues }));
        setSaveStatus('idle');
    };

    const handleSave = () => {
        onSave(currentSettings);
        setSaveStatus('saved');
        setTimeout(() => setSaveStatus('idle'), 2000);
    };
    
    const handleReset = () => {
        setCurrentSettings(DEFAULT_SETTINGS);
        onSave(DEFAULT_SETTINGS);
        setSaveStatus('saved');
        setTimeout(() => setSaveStatus('idle'), 2000);
    }

    return (
        <div>
            <div className="mb-6">
                <h2 className="text-2xl font-bold text-brand-text">Tracking Settings</h2>
                <p className="text-text-muted-helper mt-1">
                    Manage the keywords used to track legislative updates.
                </p>
            </div>
            
            {Object.keys(currentSettings).map((category, index) => (
                <SettingsSection
                    key={category}
                    title={category}
                    keywords={currentSettings[category]}
                    onKeywordsChange={(newKeywords) => handleSettingsChange(category, newKeywords)}
                    defaultOpen={index === 0}
                />
            ))}
            
            <div className="flex items-center justify-end gap-4 mt-8">
                 <button
                    onClick={handleReset}
                    className="px-4 py-2 text-sm font-medium rounded-md transition-colors bg-brand-secondary border border-card-border text-text-muted-meta hover:bg-slate-100"
                >
                    Reset to Defaults
                </button>
                <button
                    onClick={handleSave}
                    className="px-6 py-2 text-sm font-medium rounded-md transition-colors bg-brand-accent text-white hover:bg-brand-accent-hover"
                >
                    {saveStatus === 'saved' ? 'Settings Saved!' : 'Save Settings'}
                </button>
            </div>
        </div>
    );
};