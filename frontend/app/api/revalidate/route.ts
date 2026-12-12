import { revalidatePath } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";

const REVALIDATE_TOKEN = process.env.REVALIDATE_TOKEN;

function isPathSafe(path: string): boolean {
  return typeof path === "string" && path.length > 0 && path.startsWith("/");
}

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token");
  const paths = request.nextUrl.searchParams.getAll("path");

  if (!REVALIDATE_TOKEN || token !== REVALIDATE_TOKEN) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }

  const safePaths = paths.filter(isPathSafe);
  for (const path of safePaths) {
    revalidatePath(path);
  }
  return NextResponse.json({ ok: true, revalidated: safePaths.length });
}

export async function POST(request: NextRequest) {
  let body: { token?: unknown; paths?: unknown } = {};
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const token = body.token;
  const paths = Array.isArray(body.paths) ? (body.paths as unknown[]).filter((p): p is string => typeof p === "string") : [];

  if (!REVALIDATE_TOKEN || token !== REVALIDATE_TOKEN) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }

  const safePaths = paths.filter(isPathSafe);
  for (const path of safePaths) {
    revalidatePath(path);
  }
  return NextResponse.json({ ok: true, revalidated: safePaths.length });
}