// Registration endpoint
// Creates tenant if not exists, creates user linked to tenant
// Rate limited: 5 requests per minute per IP

import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import bcrypt from "bcryptjs";
import { checkRegistrationRateLimit } from "@/lib/rate-limit";

export async function POST(request: Request) {
  // Check rate limit first
  const rateLimit = checkRegistrationRateLimit(request);
  if (!rateLimit.allowed) {
    return rateLimit.response;
  }

  try {
    const body = await request.json();
    const { email, password, name, subdomain } = body;

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required" },
        { status: 400 }
      );
    }

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      return NextResponse.json(
        { error: "User already exists" },
        { status: 400 }
      );
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 12);

    // Create or get tenant
    let tenant;
    if (subdomain) {
      // Use provided subdomain or generate one
      tenant = await prisma.tenant.upsert({
        where: { slug: subdomain },
        update: {},
        create: {
          slug: subdomain,
          name: name || `${subdomain}'s Organization`,
        },
      });
    } else {
      // Auto-generate tenant with unique slug
      const randomSlug = `tenant-${Date.now()}-${Math.random().toString(36).substring(7)}`;
      tenant = await prisma.tenant.create({
        data: {
          slug: randomSlug,
          name: name ? `${name}'s Organization` : "My Organization",
        },
      });
    }

    // Create user
    const user = await prisma.user.create({
      data: {
        email,
        name: name || email.split("@")[0],
        passwordHash,
        tenantId: tenant.id,
      },
      include: {
        tenant: true,
      },
    });

    if (!user.tenant) {
      return NextResponse.json(
        { error: "Failed to create tenant" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      id: user.id,
      email: user.email,
      name: user.name,
      tenantId: user.tenantId,
      tenant: {
        id: user.tenant.id,
        slug: user.tenant.slug,
        name: user.tenant.name,
      },
    });
  } catch (error) {
    console.error("Registration error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}