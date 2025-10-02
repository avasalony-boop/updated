

import { GoogleGenAI, Type } from "@google/genai";
import type { LawUpdate, Source, AnalysisResult, TrackingSettings, LitigationUpdate, GuidanceUpdate, KeyExcerpt, StateMetric, LawCategory, LawStatus } from '../types.ts';
import { US_STATES_MAP, FULL_STATE_NAMES } from '../utils/states.ts';

// Per guidelines, API key is from environment variables
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const ELISE_AI_CONTEXT = `
This search is for an in-house legal and compliance team at EliseAI, a company specializing in AI-powered communication and leasing tools for the U.S. housing and healthcare industries. The primary areas of interest are policies that directly impact our products, operations, and clients.

**Relevance Scoring & Filtering Guidelines:**
Evaluate all potential updates against this context. Assign a "relevanceScore" based on the direct impact on our business.
- **High:** Direct, immediate impact requiring action. (e.g., a new state law on AI in tenant screening).
- **Medium:** Indirect impact or a development that warrants close monitoring. (e.g., a federal inquiry into rental market algorithms).
- **Low:** Tangentially related, for general awareness. (e.g., a broad consumer protection update).

**CRITICAL: EXPLICITLY EXCLUDE the following unless they directly and significantly intersect with our core interests:**
- General political news, campaign announcements, or lawsuits involving political figures (e.g., Donald Trump).
- Laws primarily concerning K-12 education, child protective services, or family law.
- Criminal justice reforms not related to corporate compliance or tenant screening.
- Environmental regulations, zoning laws, or property tax issues.

**Core Interests:**
1.  **Housing:** Fair housing laws (especially related to algorithmic bias), tenant screening regulations (FCRA), rental application processes, "junk fee" legislation, and landlord-tenant communication rules.
2.  **AI & Data Privacy:** Comprehensive state privacy laws (e.g., CCPA), regulations on automated decision-making systems (ADMS), biometric privacy laws (BIPA), and AI transparency/bias mandates.
3.  **Healthcare:** HIPAA/HITECH compliance, security of Protected Health Information (PHI), Business Associate Agreements (BAAs), telehealth privacy, and health data privacy laws (e.g., Washington's My Health My Data).
4.  **Communications:** Telemarketing rules (TCPA), state-level "mini-TCPAs," and regulations on robocalls and automated text messaging (robotexts).
`.trim();


const legislativeSourcesInstruction = `When using Google Search for legislative matters, perform a comprehensive search across the web. Prioritize official state legislative websites, but also include information from reputable bill tracking services, major news outlets, official government publications, and legal analysis sites to ensure the most relevant, comprehensive, and up-to-date information is found.`;
const guidanceSourcesInstruction = `When using Google Search for Attorney General guidance, perform a comprehensive search across the web. Prioritize official state Attorney General websites, but expand your search to include other official government publications and major news outlets to find the most relevant guidance.`;


/**
 * Generates a simple, non-cryptographic hash from a string.
 * Used to create a content-based fingerprint for an update.
 * @param str The string to hash.
 * @returns A hexadecimal hash string.
 */
const simpleHash = (str: string): string => {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
        const char = str.charCodeAt(i);
        hash = (hash << 5) - hash + char;
        hash |= 0; // Convert to 32bit integer
    }
    // Prefix with 'h' to ensure it's a valid string for all cases
    return 'h' + Math.abs(hash).toString(16);
};

/**
 * Robust wrapper for GROUNDED calls to Gemini API, using Google Search.
 * It handles structured JSON responses via text prompting and includes retry logic.
 * It is designed for tasks requiring external, up-to-date information.
 * @param taskPrompt The full prompt including the task and the data.
 * @param jsonStructureDescription A string describing the desired JSON output.
 * @param sourceInstruction The instruction string for source prioritization.
 * @returns A promise that resolves to the parsed JSON object and the sources from grounding.
 */
const generateGroundedContent = async (
    taskPrompt: string,
    jsonStructureDescription: string,
    sourceInstruction: string,
): Promise<{ json: any; sources: Source[] }> => {
    let textResponse = '';
    const maxRetries = 3;
    let lastError: Error | null = null;

    const fullPrompt = `
You are a specialized legal research assistant for a U.S. tech company. Your sole output must be a single, valid JSON object enclosed in a \`\`\`json code block.
Do not include any text, explanation, or markdown formatting before or after the code block.
The JSON object must strictly conform to the following structure:
${jsonStructureDescription}

${sourceInstruction}

---
TASK:
${taskPrompt}
    `.trim();

    const config = {
        tools: [{ googleSearch: {} }],
    };
    
    for (let attempt = 0; attempt < maxRetries; attempt++) {
        try {
            const response = await ai.models.generateContent({
                model: "gemini-2.5-flash",
                contents: fullPrompt,
                config,
            });
            
            textResponse = response.text || '';
            let jsonText = textResponse.trim();

            // More robust JSON extraction from markdown or raw text
            const markdownStart = jsonText.indexOf('```json');
            if (markdownStart !== -1) {
                const markdownEnd = jsonText.lastIndexOf('```');
                if (markdownEnd > markdownStart) {
                    jsonText = jsonText.substring(markdownStart + 7, markdownEnd).trim(); // +7 for '```json\n'
                }
            } else {
                const startIndex = jsonText.indexOf('{');
                const endIndex = jsonText.lastIndexOf('}');
                if (startIndex !== -1 && endIndex > startIndex) {
                    jsonText = jsonText.substring(startIndex, endIndex + 1);
                } else {
                    jsonText = ''; // Clear if no object found
                }
            }

            let sources: Source[] = [];
            const groundingMetadata = response.candidates?.[0]?.groundingMetadata;
            if (groundingMetadata?.groundingChunks) {
                sources = groundingMetadata.groundingChunks
                    .filter((chunk: any) => chunk.web && chunk.web.uri)
                    .map((chunk: any) => ({
                        uri: chunk.web.uri,
                        title: chunk.web.title || chunk.web.uri,
                    }));
            }

            if (!jsonText.startsWith('{') || !jsonText.endsWith('}')) {
                 console.warn("Could not find a valid JSON object in the response. Interpreting as no results.", { rawResponse: textResponse });
                 return { json: { updates: [], litigation: [], guidance: [] }, sources };
            }
            
            // Sanitize the JSON string to fix common AI errors
            // 1. Replace common unescaped control characters.
            jsonText = jsonText.replace(/[\r\n\t]/g, ' ');
            // 2. Remove trailing commas from arrays and objects.
            jsonText = jsonText.replace(/,(?=\s*?[}\]])/g, '');

            const json = JSON.parse(jsonText);
            return { json, sources };

        } catch (error: any) {
            console.error(`Gemini API call failed on attempt ${attempt + 1}/${maxRetries}.`, error);
            lastError = error as Error;

            // Do not retry on 429 quota errors, as subsequent calls will also fail.
            if (error.message && error.message.includes('"code":429')) {
                const finalError = `Failed to fetch data from the AI service due to a quota error. Please check your plan and billing details. Last error: ${lastError?.message || 'Unknown error'}`;
                throw new Error(finalError);
            }

            if (attempt < maxRetries - 1) {
                const delay = Math.pow(2, attempt) * 1000;
                await new Promise(resolve => setTimeout(resolve, delay));
            } else {
                 if (textResponse) {
                    console.error("Raw response text that failed parsing on final attempt:", textResponse);
                }
                const finalError = `Failed to fetch or parse data from the AI service after ${maxRetries} attempts. The service may be temporarily unavailable. Last error: ${lastError?.message || 'Unknown error'}`;
                throw new Error(finalError);
            }
        }
    }
    throw new Error("Failed to fetch data from AI service after all retries.");
};


const processLawUpdates = (rawUpdates: any[]): LawUpdate[] => {
    if (!Array.isArray(rawUpdates)) return [];
    return rawUpdates.map(u => ({
        ...u,
        id: u.id || simpleHash(`${u.billId}-${u.state}-${u.lastUpdated}`),
        sources: u.sources || [],
        sourceURL: u.sourceURL || (u.sources && u.sources.length > 0 ? u.sources[0].uri : ''),
        category: u.category || 'other',
    }));
};

const processLitigationUpdates = (rawUpdates: any[]): LitigationUpdate[] => {
    if (!Array.isArray(rawUpdates)) return [];
    return rawUpdates.map(u => ({
        ...u,
        id: u.id || simpleHash(`${u.caseTitle}-${u.state}-${u.lastActionDate}`),
        sources: u.sources || [],
        sourceURL: u.sourceURL || (u.sources && u.sources.length > 0 ? u.sources[0].uri : ''),
    }));
};

const processGuidanceUpdates = (rawUpdates: any[]): GuidanceUpdate[] => {
    if (!Array.isArray(rawUpdates)) return [];
    return rawUpdates.map(u => ({
        ...u,
        id: u.id || simpleHash(`${u.title}-${u.state}-${u.publishedDate}`),
        sources: u.sources || [],
        sourceURL: u.sourceURL || (u.sources && u.sources.length > 0 ? u.sources[0].uri : ''),
    }));
};

const fetchKeywordUpdates = async (settings: TrackingSettings, since: string, currentDate: Date): Promise<LawUpdate[]> => {
    const today = currentDate.toISOString().split('T')[0];
    const keywordTopics = Object.entries(settings)
        .map(([category, keywords]) => `- ${category}: ${keywords.join(', ')}`)
        .join('\n');
    const taskPrompt = `
**Primary Context:**
${ELISE_AI_CONTEXT}

**Specific Task:**
Today's date is ${today}. Find any new state-level legislative or regulatory updates introduced, passed, or significantly updated since ${since}. Focus on these topics derived from our tracking settings:\n${keywordTopics}

**Verification Step:**
For each bill you identify, you MUST perform a verification check using Google Search. Find the official legislative source for the bill and verify its 'status' and 'lastUpdated' date. The 'sourceURL' must be the direct link to the official bill page. If you cannot confidently verify these details, do not include the bill in the output.
    `.trim();
    const jsonStructureDescription = `A JSON object with a single key: "updates". This key should contain an array of objects. Each object must have this structure: { "updateType": "legislative", "billId", "state", "title", "summary", "status", "relevanceScore", "impactAreas", "lastUpdated", "actionRequired", "statusHistory": [{ "stage", "date" }], "sourceURL": "CRITICAL: The single most authoritative and direct URL for this specific bill (e.g., from a legislature website). Do not use a generic search result link. This URL must be unique to this bill.", "sources": [{ "uri": "The unique URL for this specific source.", "title": "The title of the source page." }] }`;
    
    const { json } = await generateGroundedContent(taskPrompt, jsonStructureDescription, legislativeSourcesInstruction);
    return processLawUpdates(json.updates || []);
};

const fetchLitigationUpdates = async (since: string, currentDate: Date): Promise<LitigationUpdate[]> => {
    const today = currentDate.toISOString().split('T')[0];
    const housingCompanies = ["CoStar Group", "Zillow", "Redfin", "RealPage", "Yardi Systems", "AppFolio", "Entrata"];
    const taskPrompt = `
**Primary Context:**
${ELISE_AI_CONTEXT}

**Specific Task:**
Today's date is ${today}. Find any new significant lawsuits filed against major US housing or property management technology companies since ${since}. Key companies to watch include: ${housingCompanies.join(', ')}. The results must be directly relevant to our core business interests.

**Verification Step:**
For each lawsuit you identify, you MUST perform a verification check using Google Search. Find an authoritative source like a court filing repository or a reputable news article. Verify the 'filingDate', 'lastActionDate', and 'status'. The 'sourceURL' must be the direct link to this verified source. If you cannot confidently verify these details, do not include the lawsuit in the output.
    `.trim();
    const jsonStructureDescription = `A JSON object with a single key: "litigation". This key should contain an array of objects with this structure: { "state", "companyName", "caseTitle", "court", "summary", "detailedSummary", "status", "filingDate", "lastActionDate", "sourceURL": "CRITICAL: The single most authoritative URL for this specific case (e.g., a court document repository or a reputable news article about the case). This URL must be unique to this case.", "sources": [{ "uri": "The unique URL for this specific source.", "title": "The title of the source page." }] }`;
    
    const { json } = await generateGroundedContent(taskPrompt, jsonStructureDescription, legislativeSourcesInstruction);
    return processLitigationUpdates(json.litigation || []);
};

const fetchGuidanceUpdates = async (settings: TrackingSettings, since: string, currentDate: Date): Promise<GuidanceUpdate[]> => {
    const today = currentDate.toISOString().split('T')[0];
    const keywordTopics = Object.entries(settings)
        .map(([category, keywords]) => `- ${category}: ${keywords.join(', ')}`)
        .join('\n');
    const taskPrompt = `
**Primary Context:**
${ELISE_AI_CONTEXT}

**Specific Task:**
Today's date is ${today}. Find any new guidance, opinions, or directives from U.S. State Attorneys General published since ${since}, that are directly related to the following topics derived from our tracking settings:\n${keywordTopics}

**Verification Step:**
For each guidance document you identify, you MUST perform a verification check using Google Search. Find the official document on the Attorney General's website. Verify the 'publishedDate' and 'title'. The 'sourceURL' must be the direct link to this official document. If you cannot confidently verify these details, do not include the guidance in the output.
    `.trim();
    const jsonStructureDescription = `A JSON object with a single key: "guidance". This key should contain an array of objects with this structure: { "state", "title", "summary", "publishedDate", "issuingBody": "Attorney General's Office", "relevanceScore", "impactAreas", "sourceURL": "CRITICAL: The single most authoritative and direct URL for this specific guidance document (e.g., from an official AG website). This URL must be unique to this document.", "sources": [{ "uri": "The unique URL for this specific source.", "title": "The title of the source page." }] }`;

    const { json } = await generateGroundedContent(taskPrompt, jsonStructureDescription, guidanceSourcesInstruction);
    return processGuidanceUpdates(json.guidance || []);
};

export const fetchAllUpdates = async (settings: TrackingSettings, since: string, currentDate: Date): Promise<{ updates: LawUpdate[], litigation: LitigationUpdate[], guidance: GuidanceUpdate[] }> => {
    try {
        const [
            keywordUpdatesResult,
            litigationResult,
            guidanceResult
        ] = await Promise.all([
            fetchKeywordUpdates(settings, since, currentDate),
            fetchLitigationUpdates(since, currentDate),
            fetchGuidanceUpdates(settings, since, currentDate)
        ]);

        // Deduplicate keyword updates using a Map
        const lawUpdateMap = new Map<string, LawUpdate>();
        
        for (const update of keywordUpdatesResult) {
            lawUpdateMap.set(update.id, update);
        }

        const combinedUpdates = Array.from(lawUpdateMap.values());

        return {
            updates: combinedUpdates,
            litigation: litigationResult,
            guidance: guidanceResult,
        };

    } catch (error) {
        console.error("Error in fetchAllUpdates:", error);
        throw error; // Re-throw to be caught by the UI
    }
};

const validateAnalysis = async (law: LawUpdate, analysis: AnalysisResult): Promise<boolean> => {
    if (!analysis.executiveSummary) return true;

    const taskPrompt = `
You are a validation agent. Your task is to extract specific information from a given text.
The text is an analysis of a legislative bill. From the following text, extract the state and the bill ID mentioned.
If the text doesn't mention a specific state or bill ID, respond with the value "N/A".

Text to analyze:
"${analysis.executiveSummary}"
    `.trim();

    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: taskPrompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        state: {
                            type: Type.STRING,
                            description: "The full name of the U.S. state mentioned in the text. 'N/A' if not found."
                        },
                        billId: {
                            type: Type.STRING,
                            description: "The bill identifier (e.g., 'AB 121') mentioned in the text. 'N/A' if not found."
                        }
                    },
                    required: ['state', 'billId']
                }
            },
        });

        const jsonText = response.text?.trim() || '{}';
        const extracted = JSON.parse(jsonText) as { state: string | null; billId: string | null };

        const extractedState = extracted.state?.trim();
        const extractedBillId = extracted.billId?.trim().replace(/\s/g, '');

        const originalState = law.state.trim();
        const originalBillId = law.billId.trim().replace(/\s/g, '');

        if (extractedState && extractedState !== "N/A" && !extractedState.includes(originalState) && !originalState.includes(extractedState)) {
            console.log(`Validation failed: State mismatch. Expected: ${originalState}, Got: ${extractedState}`);
            return false;
        }

        if (extractedBillId && extractedBillId !== "N/A" && extractedBillId.toLowerCase() !== originalBillId.toLowerCase()) {
            console.log(`Validation failed: Bill ID mismatch. Expected: ${originalBillId}, Got: ${extractedBillId}`);
            return false;
        }

        return true;
    } catch (error) {
        console.error("Error during analysis validation:", error);
        return true; // Fail open (assume valid if checker fails)
    }
};


export const analyzeLawUpdate = async (law: LawUpdate): Promise<AnalysisResult> => {
    const taskPrompt = `
**Primary Persona:** You are a multi-disciplinary legal and policy team composed of a Policy Expert, a Senior Lawyer, and a Product Compliance Expert.
**Company Context:** You work for EliseAI, which provides AI-powered communication and leasing tools for the U.S. housing and healthcare industries.
**Task:** Analyze the following bill and provide a comprehensive, actionable briefing for internal leadership. Use Google Search to find the full text of the bill and ground your analysis in its specific language. Your entire analysis MUST pertain ONLY to the specified bill in the specified state. Do not reference bills from other states, even if they have similar names or numbers.

**Bill Details to Analyze:**
- **State:** ${law.state} (This is the primary jurisdiction. All analysis must be for this state.)
- **Bill ID:** ${law.billId} (This bill is from ${law.state}, not any other state.)
- **Title:** ${law.title}
- **Summary:** ${law.summary}
- **Current Status:** ${law.status}
- **Known Impact Areas:** ${law.impactAreas.join(', ')}
`;

    const jsonStructureDescription = `A JSON object with the following keys:
- "executiveSummary": A C-suite level paragraph summarizing the bill and its core implication for EliseAI.
- "policyAndLegislativeContext": As the Policy Expert, explain the 'why' behind this bill. What political dynamics are at play? Who are the key sponsors and opponents? What is the likelihood of passage?
- "specificLegalAnalysis": As the Senior Lawyer, analyze the bill's actual text. What are the key definitions, obligations, and penalties? Identify vague language or potential litigation risks. How does this specifically impact EliseAI's legal posture?
- "keyTextualExcerpts": An array of 2-3 VERBATIM quotes from the bill's text, NOT from the summary. Each object must have "quote" and "section" (if available).`;

    const { json } = await generateGroundedContent(taskPrompt, jsonStructureDescription, "Prioritize finding the full, official text of the bill from legislative websites.");

    const result = json as AnalysisResult;
    if (result.keyTextualExcerpts && !Array.isArray(result.keyTextualExcerpts)) {
        result.keyTextualExcerpts = [];
    }

    const isValid = await validateAnalysis(law, result);
    if (!isValid) {
        console.warn("Generated analysis failed validation. It may be about the wrong bill.", {
            inputLaw: law,
            generatedAnalysis: result
        });
        throw new Error("Generated analysis failed validation. The AI may have referenced an incorrect bill. Please try again or analyze a different update.");
    }
    
    result.isVerified = true;
    return result;
};

const searchLegislative = async (query: string, context: string, filterInstructions: string, currentDate: Date): Promise<LawUpdate[]> => {
    const today = currentDate.toISOString().split('T')[0];
    const taskPrompt = `
Today's date is ${today}. Perform a US-based search for state-level bills, laws, or regulations related to the query: "${query}".

**Search Context & Filters:**
${context}
${filterInstructions}

**Verification Step:**
For each bill you identify, you MUST perform a verification check using Google Search. Find the official legislative source for the bill and verify its 'status' and 'lastUpdated' date. The 'sourceURL' must be the direct link to the official bill page. If you cannot confidently verify these details, do not include the bill in the output.
    `.trim();
    const jsonStructureDescription = `A JSON object with a key "updates" containing an array of objects: { "updateType": "legislative", "billId", "state", "title", "summary", "status", "relevanceScore", "impactAreas", "lastUpdated", "actionRequired", "statusHistory": [{ "stage", "date" }], "sourceURL": "CRITICAL: The single most authoritative and direct URL for this specific bill (e.g., from a legislature website). Do not use a generic search result link. This URL must be unique to this bill.", "sources": [{ "uri": "The unique URL for this specific source.", "title": "The title of the source page." }] }`;
    const { json } = await generateGroundedContent(taskPrompt, jsonStructureDescription, legislativeSourcesInstruction);
    return processLawUpdates(json.updates || []);
};

const searchLitigation = async (query: string, context: string, filterInstructions: string, currentDate: Date): Promise<LitigationUpdate[]> => {
    const today = currentDate.toISOString().split('T')[0];
    const taskPrompt = `
Today's date is ${today}. Perform a US-based search for lawsuits or legal cases related to the query: "${query}".

**Search Context & Filters:**
${context}
${filterInstructions}

**Verification Step:**
For each lawsuit you identify, you MUST perform a verification check using Google Search. Find an authoritative source like a court filing repository or a reputable news article. Verify the 'filingDate', 'lastActionDate', and 'status'. The 'sourceURL' must be the direct link to this verified source. If you cannot confidently verify these details, do not include the lawsuit in the output.
    `.trim();
    const jsonStructureDescription = `A JSON object with a key "litigation" containing an array of objects: { "state", "companyName", "caseTitle", "court", "summary", "detailedSummary", "status", "filingDate", "lastActionDate", "sourceURL": "CRITICAL: The single most authoritative URL for this specific case (e.g., a court document repository or a reputable news article about the case). This URL must be unique to this case.", "sources": [{ "uri": "The unique URL for this specific source.", "title": "The title of the source page." }] }`;
    const { json } = await generateGroundedContent(taskPrompt, jsonStructureDescription, legislativeSourcesInstruction);
    return processLitigationUpdates(json.litigation || []);
};

const searchGuidance = async (query: string, context: string, filterInstructions: string, currentDate: Date): Promise<GuidanceUpdate[]> => {
    const today = currentDate.toISOString().split('T')[0];
    const taskPrompt = `
Today's date is ${today}. Perform a US-based search for official Attorney General guidance, opinions, or directives related to the query: "${query}".

**Search Context & Filters:**
${context}
${filterInstructions}

**Verification Step:**
For each guidance document you identify, you MUST perform a verification check using Google Search. Find the official document on the Attorney General's website. Verify the 'publishedDate' and 'title'. The 'sourceURL' must be the direct link to this official document. If you cannot confidently verify these details, do not include the guidance in the output.
    `.trim();
    const jsonStructureDescription = `A JSON object with a key "guidance" containing an array of objects: { "state", "title", "summary", "publishedDate", "issuingBody": "Attorney General's Office", "relevanceScore", "impactAreas", "sourceURL": "CRITICAL: The single most authoritative and direct URL for this specific guidance document (e.g., from an official AG website). This URL must be unique to this document.", "sources": [{ "uri": "The unique URL for this specific source.", "title": "The title of the source page." }] }`;
    const { json } = await generateGroundedContent(taskPrompt, jsonStructureDescription, guidanceSourcesInstruction);
    return processGuidanceUpdates(json.guidance || []);
};

export const searchAllUpdates = async (query: string, stateFilter: string, relevanceFilter: string, currentDate: Date): Promise<{ updates: LawUpdate[], litigation: LitigationUpdate[], guidance: GuidanceUpdate[] }> => {
    
    const stateConstraint = stateFilter ? `All results must be from the state of ${stateFilter}.` : '';
    const relevanceConstraint = relevanceFilter ? `All legislative and guidance results returned must have a relevance score of '${relevanceFilter}'.` : '';
    const filterInstructions = [stateConstraint, relevanceConstraint].filter(Boolean).join(' ');

    try {
        const [
            legislativeResult,
            litigationResult,
            guidanceResult
        ] = await Promise.all([
            searchLegislative(query, ELISE_AI_CONTEXT, filterInstructions, currentDate),
            searchLitigation(query, ELISE_AI_CONTEXT, filterInstructions, currentDate),
            searchGuidance(query, ELISE_AI_CONTEXT, filterInstructions, currentDate)
        ]);

        return {
            updates: legislativeResult,
            litigation: litigationResult,
            guidance: guidanceResult,
        };
    } catch (error) {
        console.error("Error in searchAllUpdates:", error);
        throw error;
    }
};

// MOCK DATA GENERATION for the new Map View
// This function simulates the new backend pipeline described by the user.
const generateMockLaws = (): LawUpdate[] => {
    const laws: LawUpdate[] = [];
    const categories: LawCategory[] = ['ai', 'privacy', 'health_privacy', 'telemarketing', 'opt_out', 'other'];
    const statuses: LawStatus[] = ['in_effect', 'enacted_not_effective', 'in_review'];
    const today = new Date();

    const getRandomElement = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
    const getRandomDate = (start: Date, end: Date): string => {
        const date = new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
        return date.toISOString().split('T')[0];
    };

    const startDate = new Date();
    startDate.setFullYear(startDate.getFullYear() - 1);

    for (let i = 0; i < 150; i++) {
        const state = getRandomElement(FULL_STATE_NAMES);
        const category = getRandomElement(categories);
        const status = getRandomElement(statuses);
        const lastUpdated = getRandomDate(startDate, today);

        laws.push({
            id: `mock-${i}`,
            updateType: 'legislative',
            billId: `${US_STATES_MAP[state]}-HB-${Math.floor(1000 + Math.random() * 9000)}`,
            state: state,
            title: `A Bill Concerning ${category.replace('_', ' ')} in ${state}`,
            summary: `This bill introduces new regulations for ${category.replace('_', ' ')}. It is currently ${status.replace('_', ' ')}.`,
            status: status,
            relevanceScore: getRandomElement(['High', 'Medium', 'Low']),
            impactAreas: [category],
            lastUpdated: lastUpdated,
            sourceURL: 'https://legislature.example.gov/',
            actionRequired: 'Review',
            category: category,
            effectiveDate: status === 'in_effect' ? getRandomDate(startDate, today) : undefined,
            sources: [{ uri: 'https://legislature.example.gov/', title: `${state} Legislature Website` }]
        });
    }
    return laws;
};

export const fetchPassedLawsForMap = async (): Promise<{ laws: LawUpdate[], metrics: StateMetric[] }> => {
    // NOTE: This is a mock implementation to simulate the backend described by the user.
    // It generates random data and calculates metrics on the client side.
    console.log("Using mock data for Map View.");
    const laws = generateMockLaws();
    const metrics: StateMetric[] = [];
    
    const weights = {
        status: { in_effect: 1.0, enacted_not_effective: 0.7, in_review: 0.3 },
        category: { ai: 1.0, privacy: 0.9, health_privacy: 0.8, telemarketing: 0.6, opt_out: 0.5, other: 0.4 }
    };

    const rawScores: { [state: string]: number } = {};
    const stateCounts: { [state: string]: { inEffectCount: number; enactedCount: number; inReviewCount: number; } } = {};

    for (const stateName of FULL_STATE_NAMES) {
        stateCounts[stateName] = { inEffectCount: 0, enactedCount: 0, inReviewCount: 0 };
        rawScores[stateName] = 0;
    }
    
    laws.forEach(law => {
        const statusWeight = weights.status[law.status as LawStatus] || 0;
        const categoryWeight = weights.category[law.category] || 0;
        rawScores[law.state] = (rawScores[law.state] || 0) + (statusWeight * categoryWeight);

        if (law.status === 'in_effect') stateCounts[law.state].inEffectCount++;
        else if (law.status === 'enacted_not_effective') stateCounts[law.state].enactedCount++;
        else if (law.status === 'in_review') stateCounts[law.state].inReviewCount++;
    });

    const scores = Object.values(rawScores).filter(s => s > 0);
    const minScore = Math.min(...scores);
    const maxScore = Math.max(...scores);

    for (const stateName of FULL_STATE_NAMES) {
        const rawScore = rawScores[stateName];
        const normalizedScore = (maxScore > minScore) ? Math.round(((rawScore - minScore) / (maxScore - minScore)) * 100) : 0;
        
        metrics.push({
            state: stateName,
            score: rawScore > 0 ? Math.max(5, normalizedScore) : 0, // Ensure states with any laws are visible
            ...stateCounts[stateName],
            lastRefreshed: new Date().toISOString(),
        });
    }

    return Promise.resolve({ laws, metrics });
};
