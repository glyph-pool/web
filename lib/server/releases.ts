import { DOWNLOAD_ASSETS, RELEASE_PAGE } from "@/lib/downloads";
import type { DownloadAsset, ReleaseMetadata } from "@/lib/types";
import { cached } from "./upstream";

const RELEASE_API = "https://api.github.com/repos/glyph-pool/miner/releases/latest";
const ARCHIVE_PATTERN = /\.(tar\.gz|tgz|zip|7z)$/i;

type GithubAsset = { name: string; browser_download_url: string };
type GithubRelease = { tag_name?: unknown; published_at?: unknown; assets?: unknown };

function isGithubAsset(value: unknown): value is GithubAsset {
  if (
    typeof value !== "object" ||
    value === null ||
    !("name" in value) ||
    typeof value.name !== "string" ||
    !("browser_download_url" in value) ||
    typeof value.browser_download_url !== "string"
  ) {
    return false;
  }

  return true;
}

function assetSize(value: unknown): number | null {
  return typeof value === "object" && value !== null && "size" in value && typeof value.size === "number"
    ? value.size
    : null;
}

function isRaw(name: string): boolean {
  return !ARCHIVE_PATTERN.test(name);
}

function pickAsset(assets: GithubAsset[], id: DownloadAsset["id"]): GithubAsset | null {
  if (id === "linux") {
    return (
      assets.find((asset) => /linux-x86_64/i.test(asset.name) && isRaw(asset.name) && /cpu/i.test(asset.name)) ??
      assets.find((asset) => /linux-x86_64/i.test(asset.name) && isRaw(asset.name)) ??
      assets.find((asset) => /linux-x86_64/i.test(asset.name)) ??
      null
    );
  }

  if (id === "windows") {
    return (
      assets.find((asset) => /windows-x86_64/i.test(asset.name) && isRaw(asset.name) && /cpu/i.test(asset.name)) ??
      assets.find((asset) => /windows-x86_64/i.test(asset.name) && isRaw(asset.name)) ??
      assets.find((asset) => /windows-x86_64/i.test(asset.name)) ??
      null
    );
  }

  return (
    assets.find((asset) => /hiveos/i.test(asset.name) && !isRaw(asset.name)) ??
    assets.find((asset) => /hiveos/i.test(asset.name)) ??
    null
  );
}

function enrich(base: DownloadAsset, assets: GithubAsset[]): DownloadAsset {
  const asset = pickAsset(assets, base.id);
  if (!asset) return base;

  return {
    ...base,
    kind: isRaw(asset.name) ? "raw executable" : "archive",
    file: asset.name,
    releaseFile: asset.name,
    releaseUrl: asset.browser_download_url,
    size: assetSize(asset),
  };
}

export async function getReleaseMetadata(): Promise<ReleaseMetadata> {
  return cached("release-metadata", 10 * 60_000, async () => {
    const fallback: ReleaseMetadata = {
      version: null,
      publishedAt: null,
      releasePage: RELEASE_PAGE,
      checksums: [],
      assets: DOWNLOAD_ASSETS,
      source: "stable-links",
    };

    try {
      const headers: Record<string, string> = {
        accept: "application/vnd.github+json",
        "user-agent": "glyph-pool-web",
      };
      if (process.env.GITHUB_TOKEN) {
        headers.authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
      }

      const response = await fetch(RELEASE_API, {
        headers,
        cache: "no-store",
        signal: AbortSignal.timeout(5_000),
      });
      if (!response.ok) return fallback;

      const raw: unknown = await response.json().catch(() => null);
      if (typeof raw !== "object" || raw === null) return fallback;
      const data: GithubRelease = raw;
      const assets = Array.isArray(data.assets) ? data.assets.filter(isGithubAsset) : [];

      return {
        version: typeof data.tag_name === "string" ? data.tag_name : null,
        publishedAt: typeof data.published_at === "string" ? data.published_at : null,
        releasePage: RELEASE_PAGE,
        checksums: assets
          .filter((asset) => asset.name.startsWith("SHA256SUMS"))
          .map((asset) => ({ name: asset.name, href: asset.browser_download_url })),
        assets: DOWNLOAD_ASSETS.map((base) => enrich(base, assets)),
        source: "github",
      };
    } catch {
      return fallback;
    }
  });
}

export async function resolveDownload(
  platform: string,
): Promise<{ url: string; name: string; kind: DownloadAsset["kind"] } | null> {
  if (platform !== "linux" && platform !== "windows" && platform !== "hiveos") return null;
  const metadata = await getReleaseMetadata();
  const asset = metadata.assets.find((item) => item.id === platform);
  if (!asset?.releaseUrl) return null;
  return { url: asset.releaseUrl, name: asset.file, kind: asset.kind };
}
