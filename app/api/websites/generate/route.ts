import { NextResponse } from "next/server";
import { generateWebsite, type GenerationOptions } from "@/lib/ai/generator";
import { checkGenerateRateLimit } from "@/lib/rate-limit";

// Rate limited: 10 requests per minute per IP/tenant
export async function POST(request: Request) {
  // Check rate limit first
  const rateLimit = checkGenerateRateLimit(request);
  if (!rateLimit.allowed) {
    return rateLimit.response;
  }

  try {
    const body = await request.json();
    const { prompt, options } = body as {
      prompt?: string;
      options?: GenerationOptions;
    };

    if (!prompt || typeof prompt !== "string") {
      return NextResponse.json(
        { error: "Prompt is required and must be a string" },
        { status: 400 }
      );
    }

    if (prompt.trim().length < 10) {
      return NextResponse.json(
        { error: "Prompt must be at least 10 characters" },
        { status: 400 }
      );
    }

    if (prompt.length > 5000) {
      return NextResponse.json(
        { error: "Prompt must be less than 5000 characters" },
        { status: 400 }
      );
    }

    const result = await generateWebsite(prompt, options);

    if (!result.success) {
      return NextResponse.json(
        {
          error: result.error,
          validationErrors: result.validationErrors,
          partialData: result.partialData,
        },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      data: result.data,
      usage: result.usage,
      model: result.model,
      partial: "partial" in result ? result.partial : false,
      failedSections: "failedSections" in result ? result.failedSections : [],
    });
  } catch (error) {
    console.error("Generation API error:", error);
    return NextResponse.json(
      { error: "Failed to generate website content" },
      { status: 500 }
    );
  }
}