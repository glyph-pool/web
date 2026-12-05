import { NextResponse } from "next/server";
import { RELEASE_PAGE } from "@/lib/downloads";
import { resolveDownload } from "@/lib/server/releases";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ platform: string }> },
) {
  const { platform } = await params;
  if (platform === "hiveos") {
    // HiveOS uses the installer so users get the wrapper and h-config.sh
    // without extracting an archive.
    return NextResponse.redirect("https://miner.glyphq.org/install.sh", {
      status: 302,
      headers: { "cache-control": "public, max-age=300" },
    });
  }
  const asset = await resolveDownload(platform);

  if (asset) {
    return NextResponse.redirect(asset.url, {
      status: 302,
      headers: {
        "cache-control": "public, max-age=300",
        "x-glyph-asset": asset.name,
        "x-glyph-kind": asset.kind,
      },
    });
  }

  if (platform === "linux" || platform === "windows" || platform === "hiveos") {
    return NextResponse.redirect(RELEASE_PAGE, { status: 302 });
  }

  return NextResponse.json({ error: "unknown_platform" }, { status: 404 });
}
