/**
 * Email Content Analyzer
 * 
 * Analyzes email content to determine intent, extract key information,
 * and provide structured analysis for reply generation.
 * 
 * @module lib/ai/email-agent/analyzer
 */

import {
  getOpenAIClient,
  type OpenAIModel,
  type UsageStats,
} from '../openai';

// ============================================================================
// Types & Interfaces
// ============================================================================

/**
 * Email intent classification types
 */
export type EmailIntent = 
  | 'inquiry'      // Questions about products/services
  | 'complaint'    // Issues or problems reported
  | 'support'      // Technical support requests
  | 'sales'        // Sales inquiries or pricing questions
  | 'feedback'     // General feedback or suggestions
  | 'partnership'  // Partnership or collaboration proposals
  | 'other';       // Uncategorized

/**
 * Priority level for email
 */
export type EmailPriority = 'high' | 'medium' | 'low';

/**
 * Sentiment analysis result
 */
export type EmailSentiment = 'positive' | 'neutral' | 'negative' | 'urgent';

/**
 * Extracted key information from email
 */
export interface ExtractedInfo {
  /** Main topics mentioned in the email */
  topics: string[];
  /** Specific questions asked */
  questions: string[];
  /** Action items or requests */
  actionItems: string[];
  /** Mentioned products or services */
  products?: string[];
  /** Mentioned dates or deadlines */
  dates?: string[];
  /** Mentioned amounts or pricing */
  amounts?: string[];
  /** Contact information provided */
  contactInfo?: {
    phone?: string;
    email?: string;
    company?: string;
  };
}

/**
 * Complete email analysis result
 */
export interface EmailAnalysis {
  /** Classified intent of the email */
  intent: EmailIntent;
  /** Priority level based on content */
  priority: EmailPriority;
  /** Sentiment analysis */
  sentiment: EmailSentiment;
  /** Extracted key information */
  extractedInfo: ExtractedInfo;
  /** Brief summary of the email (1-2 sentences) */
  summary: string;
  /** Suggested response approach */
  suggestedApproach: string;
  /** Confidence score (0-1) */
  confidence: number;
  /** Language detected */
  language: string;
}

/**
 * Input email data for analysis
 */
export interface EmailInput {
  /** Email subject line */
  subject: string;
  /** Email body content (plain text) */
  body: string;
  /** Sender email address */
  from: string;
  /** Sender name (if available) */
  senderName?: string;
  /** Email timestamp */
  date?: string;
  /** Previous emails in thread (for context) */
  threadContext?: Array<{
    from: string;
    body: string;
    date?: string;
  }>;
}

/**
 * Analysis options
 */
export interface AnalysisOptions {
  /** LLM model to use */
  model?: OpenAIModel;
  /** Temperature for generation */
  temperature?: number;
  /** Maximum tokens for response */
  maxTokens?: number;
  /** Tenant ID for rate limiting */
  tenantId?: string;
  /** Include thread context in analysis */
  includeThreadContext?: boolean;
}

/**
 * Result of successful analysis
 */
export interface AnalysisSuccess {
  success: true;
  analysis: EmailAnalysis;
  usage: UsageStats;
  model: OpenAIModel;
}

/**
 * Result of failed analysis
 */
export interface AnalysisFailure {
  success: false;
  error: string;
  partialAnalysis?: Partial<EmailAnalysis>;
}

export type AnalysisResult = AnalysisSuccess | AnalysisFailure;

// ============================================================================
// System Prompts
// ============================================================================

const ANALYSIS_SYSTEM_PROMPT = `You are an expert email analyst. Your task is to analyze email content and extract structured information.

IMPORTANT RULES:
1. Analyze the email's intent, priority, and sentiment
2. Extract key information like topics, questions, and action items
3. Provide a brief summary (1-2 sentences)
4. Suggest an appropriate response approach
5. Respond ONLY with valid JSON matching the schema exactly

INTENT CLASSIFICATION:
- inquiry: Questions about products, services, or general information
- complaint: Issues, problems, or dissatisfaction reported
- support: Technical support requests or troubleshooting
- sales: Sales inquiries, pricing questions, or purchase interest
- feedback: General feedback, suggestions, or comments
- partnership: Partnership, collaboration, or business proposals
- other: Anything that doesn't fit above categories

PRIORITY LEVELS:
- high: Urgent matters, complaints, time-sensitive requests
- medium: Standard business inquiries, support requests
- low: General feedback, non-urgent questions

SENTIMENT ANALYSIS:
- positive: Happy, satisfied, appreciative tone
- neutral: Factual, professional, matter-of-fact
- negative: Frustrated, disappointed, concerned
- urgent: Demanding immediate attention, critical issues`;

const OUTPUT_SCHEMA = `{
  "intent": "inquiry | complaint | support | sales | feedback | partnership | other",
  "priority": "high | medium | low",
  "sentiment": "positive | neutral | negative | urgent",
  "extractedInfo": {
    "topics": ["string array of main topics"],
    "questions": ["string array of specific questions asked"],
    "actionItems": ["string array of requests or action items"],
    "products": ["optional: mentioned products/services"],
    "dates": ["optional: mentioned dates or deadlines"],
    "amounts": ["optional: mentioned amounts or pricing"],
    "contactInfo": {
      "phone": "optional: phone number",
      "email": "optional: email address",
      "company": "optional: company name"
    }
  },
  "summary": "1-2 sentence summary of the email",
  "suggestedApproach": "Brief suggestion for how to respond",
  "confidence": 0.0-1.0 confidence score,
  "language": "detected language code (en, zh, es, etc.)"
}`;

// ============================================================================
// Response Parsing
// ============================================================================

/**
 * Parse JSON from AI response, handling markdown code blocks
 */
function parseAnalysisResponse(response: string): EmailAnalysis | null {
  // Try to extract JSON from markdown code blocks
  const jsonMatch = response.match(/```(?:json)?\s*([\s\S]*?)```/);
  const jsonStr = jsonMatch ? jsonMatch[1].trim() : response.trim();
  
  try {
    const parsed = JSON.parse(jsonStr);
    
    // Validate required fields
    if (!parsed.intent || !parsed.priority || !parsed.sentiment) {
      return null;
    }
    
    // Ensure extractedInfo has required arrays
    parsed.extractedInfo = {
      topics: Array.isArray(parsed.extractedInfo?.topics) ? parsed.extractedInfo.topics : [],
      questions: Array.isArray(parsed.extractedInfo?.questions) ? parsed.extractedInfo.questions : [],
      actionItems: Array.isArray(parsed.extractedInfo?.actionItems) ? parsed.extractedInfo.actionItems : [],
      ...parsed.extractedInfo,
    };
    
    return parsed as EmailAnalysis;
  } catch {
    // Try to find any JSON object in the response
    const objectMatch = response.match(/\{[\s\S]*\}/);
    if (objectMatch) {
      try {
        return JSON.parse(objectMatch[0]);
      } catch {
        return null;
      }
    }
    return null;
  }
}

// ============================================================================
// Main Analysis Functions
// ============================================================================

/**
 * Analyze an email and extract structured information
 * 
 * @example
 * const result = await analyzeEmail({
 *   subject: 'Question about pricing',
 *   body: 'Hi, I would like to know more about your Pro plan pricing.',
 *   from: 'john@example.com',
 * });
 * 
 * if (result.success) {
 *   console.log(result.analysis.intent); // 'inquiry'
 *   console.log(result.analysis.priority); // 'medium'
 * }
 */
export async function analyzeEmail(
  email: EmailInput,
  options: AnalysisOptions = {}
): Promise<AnalysisResult> {
  const client = getOpenAIClient();
  
  const {
    model,
    temperature = 0.3, // Lower temperature for more consistent analysis
    maxTokens = 1024,
    tenantId,
    includeThreadContext = true,
  } = options;

  // Build the prompt with email content
  let prompt = `Analyze the following email:

SUBJECT: ${email.subject}
FROM: ${email.senderName ? `${email.senderName} <${email.from}>` : email.from}
${email.date ? `DATE: ${email.date}` : ''}

BODY:
${email.body}`;

  // Include thread context if available and requested
  if (includeThreadContext && email.threadContext && email.threadContext.length > 0) {
    prompt += '\n\nTHREAD CONTEXT (previous emails):\n';
    email.threadContext.forEach((msg, index) => {
      prompt += `\n[Message ${index + 1}] From: ${msg.from}${msg.date ? ` (${msg.date})` : ''}\n${msg.body}\n`;
    });
  }

  prompt += `\n\nProvide your analysis as JSON matching this schema:\n${OUTPUT_SCHEMA}`;

  try {
    const result = await client.createCompletion(prompt, {
      model,
      temperature,
      maxTokens,
      systemPrompt: ANALYSIS_SYSTEM_PROMPT,
      tenantId,
    });

    const analysis = parseAnalysisResponse(result.content);
    
    if (!analysis) {
      return {
        success: false,
        error: 'Failed to parse analysis response as valid JSON',
      };
    }

    return {
      success: true,
      analysis,
      usage: result.usage,
      model: result.model,
    };

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error during analysis';
    
    return {
      success: false,
      error: errorMessage,
    };
  }
}

/**
 * Batch analyze multiple emails
 * 
 * @param emails - Array of emails to analyze
 * @param options - Analysis options
 * @returns Array of analysis results (same order as input)
 */
export async function analyzeEmailBatch(
  emails: EmailInput[],
  options: AnalysisOptions = {}
): Promise<AnalysisResult[]> {
  // Process in parallel with Promise.all
  const results = await Promise.all(
    emails.map(email => analyzeEmail(email, options))
  );
  
  return results;
}

/**
 * Quick intent classification without full analysis
 * Useful for fast filtering or routing
 */
export async function classifyIntent(
  email: EmailInput,
  options: AnalysisOptions = {}
): Promise<{ intent: EmailIntent; confidence: number } | null> {
  const result = await analyzeEmail(email, { ...options, maxTokens: 256 });
  
  if (!result.success) {
    return null;
  }
  
  return {
    intent: result.analysis.intent,
    confidence: result.analysis.confidence,
  };
}

/**
 * Extract action items from email
 */
export async function extractActionItems(
  email: EmailInput,
  options: AnalysisOptions = {}
): Promise<string[]> {
  const result = await analyzeEmail(email, options);
  
  if (!result.success) {
    return [];
  }
  
  return result.analysis.extractedInfo.actionItems;
}

// ============================================================================
// Utility Functions
// ============================================================================

/**
 * Check if an email requires urgent attention
 */
export function isUrgent(analysis: EmailAnalysis): boolean {
  return (
    analysis.priority === 'high' ||
    analysis.sentiment === 'urgent' ||
    analysis.sentiment === 'negative'
  );
}

/**
 * Get a human-readable intent label
 */
export function getIntentLabel(intent: EmailIntent): string {
  const labels: Record<EmailIntent, string> = {
    inquiry: 'General Inquiry',
    complaint: 'Complaint',
    support: 'Support Request',
    sales: 'Sales Inquiry',
    feedback: 'Feedback',
    partnership: 'Partnership Proposal',
    other: 'Other',
  };
  return labels[intent];
}

/**
 * Get a human-readable priority label
 */
export function getPriorityLabel(priority: EmailPriority): string {
  const labels: Record<EmailPriority, string> = {
    high: 'High Priority',
    medium: 'Medium Priority',
    low: 'Low Priority',
  };
  return labels[priority];
}

/**
 * Get sentiment emoji for display
 */
export function getSentimentEmoji(sentiment: EmailSentiment): string {
  const emojis: Record<EmailSentiment, string> = {
    positive: '😊',
    neutral: '😐',
    negative: '😟',
    urgent: '🚨',
  };
  return emojis[sentiment];
}