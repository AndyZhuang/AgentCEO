/**
 * AI Reply Generator
 * 
 * Generates intelligent reply suggestions for emails based on analysis.
 * Supports multiple tones: professional, friendly, and concise.
 * 
 * @module lib/ai/email-agent/reply-generator
 */

import {
  getOpenAIClient,
  type OpenAIModel,
  type UsageStats,
} from '../openai';
import type { EmailAnalysis, EmailInput } from './analyzer';

// ============================================================================
// Types & Interfaces
// ============================================================================

export type ReplyTone = 'professional' | 'friendly' | 'concise';

export interface ReplySuggestion {
  tone: ReplyTone;
  subject: string;
  body: string;
  confidence: number;
}

export interface ReplyGenerationOptions {
  model?: OpenAIModel;
  temperature?: number;
  maxTokens?: number;
  tenantId?: string;
  tones?: ReplyTone[];
  includeSignature?: boolean;
  senderName?: string;
  senderCompany?: string;
}

export interface ReplyGenerationSuccess {
  success: true;
  suggestions: ReplySuggestion[];
  usage: UsageStats;
  model: OpenAIModel;
}

export interface ReplyGenerationFailure {
  success: false;
  error: string;
}

export type ReplyGenerationResult = ReplyGenerationSuccess | ReplyGenerationFailure;

// ============================================================================
// System Prompts
// ============================================================================

const REPLY_SYSTEM_PROMPT = `You are an expert email reply assistant. Your task is to generate professional, helpful email replies based on the original email and its analysis.

IMPORTANT RULES:
1. Generate replies that directly address the sender's questions or concerns
2. Match the appropriate tone for each reply type
3. Be helpful, clear, and actionable
4. Include relevant information from the analysis
5. Respond ONLY with valid JSON matching the schema exactly

TONE GUIDELINES:
- professional: Formal, structured, business-appropriate. Use complete sentences and proper formatting.
- friendly: Warm, approachable, conversational. Use contractions and a more casual tone while remaining respectful.
- concise: Brief, direct, to-the-point. Get straight to the answer without unnecessary pleasantries.

REPLY STRUCTURE:
- Start with an appropriate greeting
- Acknowledge the sender's message
- Address their questions or concerns directly
- Provide next steps or call-to-action if applicable
- End with an appropriate closing`;

const OUTPUT_SCHEMA = `{
  "suggestions": [
    {
      "tone": "professional | friendly | concise",
      "subject": "Reply subject line (without Re:)",
      "body": "Full reply body text",
      "confidence": 0.0-1.0
    }
  ]
}`;

// ============================================================================
// Tone-Specific Instructions
// ============================================================================

const TONE_INSTRUCTIONS: Record<ReplyTone, string> = {
  professional: `
PROFESSIONAL TONE:
- Use formal language: "Thank you for reaching out" instead of "Thanks for writing"
- Structure with clear paragraphs
- Use complete sentences
- Include proper business etiquette
- Example opening: "Dear [Name], Thank you for your email regarding..."`,

  friendly: `
FRIENDLY TONE:
- Use warm, conversational language
- Contractions are welcome: "I'd be happy to help" 
- Show empathy and understanding
- Keep it personable but professional
- Example opening: "Hi [Name], Thanks so much for reaching out!"`,

  concise: `
CONCISE TONE:
- Get straight to the point
- Use bullet points for multiple items
- Skip lengthy introductions
- Focus on the essential information
- Example opening: "Hi [Name], Here's the information you requested:"`,
};

// ============================================================================
// Response Parsing
// ============================================================================

function parseReplyResponse(response: string, requestedTones: ReplyTone[]): ReplySuggestion[] {
  const jsonMatch = response.match(/```(?:json)?\s*([\s\S]*?)```/);
  const jsonStr = jsonMatch ? jsonMatch[1].trim() : response.trim();
  
  try {
    const parsed = JSON.parse(jsonStr);
    
    if (!parsed.suggestions || !Array.isArray(parsed.suggestions)) {
      return createFallbackSuggestions(requestedTones);
    }
    
    return parsed.suggestions.map((s: Partial<ReplySuggestion>) => ({
      tone: s.tone || 'professional',
      subject: s.subject || 'Re: Your Email',
      body: s.body || 'Thank you for your email. We will get back to you shortly.',
      confidence: typeof s.confidence === 'number' ? s.confidence : 0.7,
    }));
  } catch {
    const objectMatch = response.match(/\{[\s\S]*\}/);
    if (objectMatch) {
      try {
        const parsed = JSON.parse(objectMatch[0]);
        if (parsed.suggestions) {
          return parsed.suggestions;
        }
      } catch {
        // Fall through to fallback
      }
    }
    return createFallbackSuggestions(requestedTones);
  }
}

function createFallbackSuggestions(tones: ReplyTone[]): ReplySuggestion[] {
  return tones.map(tone => ({
    tone,
    subject: 'Re: Your Email',
    body: getDefaultReplyBody(tone),
    confidence: 0.5,
  }));
}

function getDefaultReplyBody(tone: ReplyTone): string {
  const bodies: Record<ReplyTone, string> = {
    professional: `Thank you for your email. We have received your message and will respond with more details shortly.

Best regards`,
    friendly: `Thanks for reaching out! I've received your message and will get back to you with more info soon.

Cheers`,
    concise: `Received your email. Will respond with details shortly.

Thanks`,
  };
  return bodies[tone];
}

// ============================================================================
// Main Generation Functions
// ============================================================================

export async function generateReplySuggestions(
  email: EmailInput,
  analysis: EmailAnalysis,
  options: ReplyGenerationOptions = {}
): Promise<ReplyGenerationResult> {
  const client = getOpenAIClient();
  
  const {
    model,
    temperature = 0.7,
    maxTokens = 2048,
    tenantId,
    tones = ['professional', 'friendly', 'concise'] as ReplyTone[],
    includeSignature = true,
    senderName,
    senderCompany,
  } = options;

  const toneInstructions = tones.map(t => TONE_INSTRUCTIONS[t]).join('\n');

  let prompt = `Generate email reply suggestions for the following email:

ORIGINAL EMAIL:
Subject: ${email.subject}
From: ${email.senderName ? `${email.senderName} <${email.from}>` : email.from}
Body:
${email.body}

EMAIL ANALYSIS:
- Intent: ${analysis.intent}
- Priority: ${analysis.priority}
- Sentiment: ${analysis.sentiment}
- Summary: ${analysis.summary}
- Key Topics: ${analysis.extractedInfo.topics.join(', ')}
- Questions Asked: ${analysis.extractedInfo.questions.join('; ')}
- Action Items: ${analysis.extractedInfo.actionItems.join('; ')}
- Suggested Approach: ${analysis.suggestedApproach}

${toneInstructions}

Generate ${tones.length} reply suggestion(s) for these tone(s): ${tones.join(', ')}`;

  if (includeSignature && (senderName || senderCompany)) {
    prompt += `\n\nInclude a signature with: ${senderName || ''}${senderCompany ? ` from ${senderCompany}` : ''}`;
  }

  prompt += `\n\nRespond with JSON matching this schema:\n${OUTPUT_SCHEMA}`;

  try {
    const result = await client.createCompletion(prompt, {
      model,
      temperature,
      maxTokens,
      systemPrompt: REPLY_SYSTEM_PROMPT,
      tenantId,
    });

    const suggestions = parseReplyResponse(result.content, tones);
    
    // Ensure we have suggestions for all requested tones
    const finalSuggestions = tones.map(requestedTone => {
      const found = suggestions.find(s => s.tone === requestedTone);
      if (found) return found;
      return {
        tone: requestedTone,
        subject: `Re: ${email.subject.replace(/^(Re:\s*)+/i, '')}`,
        body: getDefaultReplyBody(requestedTone),
        confidence: 0.5,
      };
    });

    return {
      success: true,
      suggestions: finalSuggestions,
      usage: result.usage,
      model: result.model,
    };

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error during reply generation';
    
    return {
      success: false,
      error: errorMessage,
    };
  }
}

export async function generateSingleReply(
  email: EmailInput,
  analysis: EmailAnalysis,
  tone: ReplyTone = 'professional',
  options: Omit<ReplyGenerationOptions, 'tones'> = {}
): Promise<ReplySuggestion | null> {
  const result = await generateReplySuggestions(email, analysis, {
    ...options,
    tones: [tone],
  });

  if (!result.success || result.suggestions.length === 0) {
    return null;
  }

  return result.suggestions[0];
}

export async function generateQuickReply(
  email: EmailInput,
  tone: ReplyTone = 'professional',
  options: ReplyGenerationOptions = {}
): Promise<ReplyGenerationResult> {
  const client = getOpenAIClient();
  
  const {
    model,
    temperature = 0.7,
    maxTokens = 1024,
    tenantId,
  } = options;

  const prompt = `Generate a ${tone} email reply for:

Subject: ${email.subject}
From: ${email.senderName || email.from}
Body: ${email.body}

Reply with JSON: {"subject": "...", "body": "..."}`;

  try {
    const result = await client.createCompletion(prompt, {
      model,
      temperature,
      maxTokens,
      systemPrompt: `You are an email assistant. Generate a ${tone} reply. Respond only with JSON containing "subject" and "body".`,
      tenantId,
    });

    const jsonMatch = result.content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      return {
        success: false,
        error: 'Failed to parse reply',
      };
    }

    const parsed = JSON.parse(jsonMatch[0]);
    
    return {
      success: true,
      suggestions: [{
        tone,
        subject: parsed.subject || `Re: ${email.subject}`,
        body: parsed.body || getDefaultReplyBody(tone),
        confidence: 0.7,
      }],
      usage: result.usage,
      model: result.model,
    };

  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

// ============================================================================
// Utility Functions
// ============================================================================

export function getToneLabel(tone: ReplyTone): string {
  const labels: Record<ReplyTone, string> = {
    professional: 'Professional',
    friendly: 'Friendly',
    concise: 'Concise',
  };
  return labels[tone];
}

export function getToneDescription(tone: ReplyTone): string {
  const descriptions: Record<ReplyTone, string> = {
    professional: 'Formal, structured, business-appropriate',
    friendly: 'Warm, approachable, conversational',
    concise: 'Brief, direct, to-the-point',
  };
  return descriptions[tone];
}

export function formatReplyWithSignature(
  body: string,
  senderName?: string,
  senderCompany?: string,
  senderTitle?: string
): string {
  let formatted = body.trim();
  
  if (senderName || senderCompany) {
    formatted += '\n\n';
    if (senderName) formatted += senderName;
    if (senderTitle) formatted += `\n${senderTitle}`;
    if (senderCompany) formatted += `\n${senderCompany}`;
  }
  
  return formatted;
}