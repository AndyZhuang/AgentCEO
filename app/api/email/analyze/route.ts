import { NextResponse } from "next/server";
import {
  analyzeEmail,
  generateReplySuggestions,
  type EmailInput,
  type AnalysisOptions,
} from "@/lib/ai/email-agent";
import { checkGenerateRateLimit } from "@/lib/rate-limit";

interface AnalyzeRequest {
  email: EmailInput;
  options?: AnalysisOptions;
  generateReplies?: boolean;
  replyTones?: ('professional' | 'friendly' | 'concise')[];
}

export async function POST(request: Request) {
  const rateLimit = checkGenerateRateLimit(request);
  if (!rateLimit.allowed) {
    return rateLimit.response;
  }

  try {
    const body = await request.json();
    const { email, options, generateReplies = true, replyTones } = body as AnalyzeRequest;

    if (!email) {
      return NextResponse.json(
        { error: "Email data is required" },
        { status: 400 }
      );
    }

    if (!email.subject || !email.body || !email.from) {
      return NextResponse.json(
        { error: "Email must include subject, body, and from fields" },
        { status: 400 }
      );
    }

    if (email.body.trim().length < 10) {
      return NextResponse.json(
        { error: "Email body must be at least 10 characters" },
        { status: 400 }
      );
    }

    if (email.body.length > 10000) {
      return NextResponse.json(
        { error: "Email body must be less than 10000 characters" },
        { status: 400 }
      );
    }

    const analysisResult = await analyzeEmail(email, options);

    if (!analysisResult.success) {
      return NextResponse.json(
        { error: analysisResult.error },
        { status: 400 }
      );
    }

    const response: Record<string, unknown> = {
      success: true,
      analysis: analysisResult.analysis,
      usage: analysisResult.usage,
      model: analysisResult.model,
    };

    if (generateReplies) {
      const replyResult = await generateReplySuggestions(
        email,
        analysisResult.analysis,
        {
          ...options,
          tones: replyTones as ('professional' | 'friendly' | 'concise')[] | undefined,
        }
      );

      if (replyResult.success) {
        response.replies = replyResult.suggestions;
        response.replyUsage = replyResult.usage;
      } else {
        response.replyError = replyResult.error;
      }
    }

    return NextResponse.json(response);

  } catch (error) {
    console.error("Email analysis API error:", error);
    return NextResponse.json(
      { error: "Failed to analyze email" },
      { status: 500 }
    );
  }
}