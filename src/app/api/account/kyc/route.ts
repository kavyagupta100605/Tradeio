import { NextRequest, NextResponse } from 'next/server';
import { getPrisma, isDatabaseConfigured } from '@/server/infrastructure/prisma';
import { getSessionUserFromCookies } from '@/server/services/auth.service';
import { kycSubmissionSchema } from '@/server/validators/auth.validator';

export async function GET() {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { code: 'DATABASE_NOT_CONFIGURED', message: 'DATABASE_URL is not configured.' },
      { status: 503 }
    );
  }

  const user = await getSessionUserFromCookies();
  if (!user) {
    return NextResponse.json(
      { code: 'UNAUTHORIZED', message: 'Authentication required.' },
      { status: 401 }
    );
  }

  const prisma = getPrisma();
  const profile = await prisma.kycProfile.findUnique({
    where: { userId: user.id },
    include: {
      firmType: { select: { id: true, code: true, name: true } },
      documents: {
        orderBy: { version: 'desc' },
        select: {
          id: true,
          documentTypeId: true,
          version: true,
          docNameSnapshot: true,
          wasMandatory: true,
          documentNumber: true,
          originalName: true,
          fileSizeBytes: true,
          uploadStatus: true,
          reviewStatus: true,
          reviewNote: true,
          uploadedAt: true,
        },
      },
    },
  });
  return NextResponse.json({ data: profile }, { status: 200 });
}

export async function POST(request: NextRequest) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { code: 'DATABASE_NOT_CONFIGURED', message: 'DATABASE_URL is not configured.' },
      { status: 503 }
    );
  }

  const user = await getSessionUserFromCookies();
  if (!user) {
    return NextResponse.json(
      { code: 'UNAUTHORIZED', message: 'Authentication required.' },
      { status: 401 }
    );
  }

  try {
    const body: unknown = await request.json();
    const parsed = kycSubmissionSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          code: 'VALIDATION_ERROR',
          message: 'Please check your KYC details.',
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const prisma = getPrisma();
    const saved = await prisma.kycProfile.upsert({
      where: { userId: user.id },
      update: {
        businessName: parsed.data.businessName,
        gstNumber: parsed.data.gstNumber,
        businessAddress: parsed.data.businessAddress,
        documentNote: parsed.data.documentNote || null,
        status: 'UNDER_REVIEW',
        submittedAt: new Date(),
      },
      create: {
        userId: user.id,
        businessName: parsed.data.businessName,
        gstNumber: parsed.data.gstNumber,
        businessAddress: parsed.data.businessAddress,
        documentNote: parsed.data.documentNote || null,
        status: 'UNDER_REVIEW',
      },
    });

    return NextResponse.json({ data: saved }, { status: 200 });
  } catch (error) {
    const prismaCode =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code?: unknown }).code)
        : '';

    if (prismaCode === 'P2002') {
      return NextResponse.json(
        {
          code: 'GSTIN_ALREADY_EXISTS',
          message:
            'This GSTIN is already registered on another account. Please enter a different GSTIN.',
        },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { code: 'INTERNAL_ERROR', message: 'Unable to submit KYC details right now.' },
      { status: 500 }
    );
  }
}
