import { NextResponse } from "next/server";
import { parseStoreIdentifier } from "@/lib/storeParsers";
import {
  fetchAppleStoreSnapshot,
  fetchGooglePlaySnapshot,
} from "@/lib/storeFetcher";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get("query")?.trim() || "";
  const iosParam = searchParams.get("iosId")?.trim() || "";
  const androidParam = searchParams.get("androidPackage")?.trim() || "";
  const country = (searchParams.get("country")?.trim() || "us").toLowerCase();

  let iosId = iosParam;
  let androidPackage = androidParam;

  if (query && !iosId && !androidPackage) {
    const parsed = parseStoreIdentifier(query);
    if (parsed.platform === "ios") {
      iosId = parsed.id;
    } else if (parsed.platform === "android") {
      androidPackage = parsed.id;
    } else {
      return NextResponse.json(
        {
          ok: false,
          error:
            "Enter a valid Apple App Store URL/ID (e.g. 310633997) or Google Play URL/package name (e.g. com.whatsapp).",
        },
        { status: 400 }
      );
    }
  }

  if (!iosId && !androidPackage) {
    return NextResponse.json(
      { ok: false, error: "Provide query, iosId, or androidPackage." },
      { status: 400 }
    );
  }

  const [ios, android] = await Promise.all([
    iosId ? fetchAppleStoreSnapshot(iosId, country) : Promise.resolve(null),
    androidPackage
      ? fetchGooglePlaySnapshot(androidPackage, country)
      : Promise.resolve(null),
  ]);

  if (!ios && !android) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "Could not fetch live metadata for that app ID right now. Double-check the App Store ID or Play package name.",
      },
      { status: 404 }
    );
  }

  return NextResponse.json(
    {
      ok: true,
      ios,
      android,
      fetchedAt: new Date().toISOString(),
    },
    {
      headers: {
        "Cache-Control": "public, s-maxage=1800, stale-while-revalidate=3600",
      },
    }
  );
}
