

export interface Source {
  uri: string;
  title: string;
}

export interface KeyExcerpt {
  quote: string;
  section?: string;
}

export interface AnalysisResult {
  executiveSummary: string;
  policyAndLegislativeContext: string;
  specificLegalAnalysis: string;
  keyTextualExcerpts: KeyExcerpt[];
  isVerified?: boolean;
}

export interface TrackingSettings {
  [category: string]: string[];
}

export type LawCategory = 'ai' | 'privacy' | 'health_privacy' | 'telemarketing' | 'opt_out' | 'other';
export type LawStatus = 'in_effect' | 'enacted_not_effective' | 'in_review';

export interface LawUpdate {
  id: string;
  updateType: string;
  billId: string;
  state: string;
  title:string;
  summary: string;
  status: LawStatus | string;
  relevanceScore: 'High' | 'Medium' | 'Low' | string;
  impactAreas: string[];
  lastUpdated: string; // YYYY-MM-DD
  sourceURL: string;
  actionRequired: string;
  sources?: Source[];
  isFlaggedForDigest?: boolean;
  dismissedOn?: string; // YYYY-MM-DD
  statusHistory?: { stage: string; date: string; }[];
  // New fields for map view
  category: LawCategory;
  effectiveDate?: string; // YYYY-MM-DD
}

export interface StateMetric {
  state: string; // Full state name
  score: number; // 0-100
  inEffectCount: number;
  enactedCount: number;
  inReviewCount: number;
  lastRefreshed: string; // ISO Date string
}

export interface LitigationUpdate {
  id: string;
  state: string;
  companyName: string;
  caseTitle: string;
  court: string;
  summary: string;
  detailedSummary: string;
  status: string;
  filingDate: string; // YYYY-MM-DD
  lastActionDate: string; // YYYY-MM-DD
  sourceURL: string;
  sources?: Source[];
  isFlaggedForDigest?: boolean;
}

export interface GuidanceUpdate {
  id: string;
  state: string;
  title: string;
  summary: string;
  publishedDate: string; // YYYY-MM-DD
  sourceURL: string;
  issuingBody: string;
  relevanceScore: 'High' | 'Medium' | 'Low' | string;
  impactAreas: string[];
  sources?: Source[];
  isFlaggedForDigest?: boolean;
}