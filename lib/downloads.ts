import type { DownloadAsset } from "@/lib/types";

export const RELEASE_PAGE = "https://github.com/glyph-pool/miner/releases/latest";

export const DOWNLOAD_ASSETS: DownloadAsset[] = [
  {
    id: "linux",
    label: "Linux x86_64",
    platform: "linux-x86_64",
    kind: "release artifact",
    href: "/download/miner/linux",
    file: "latest Linux release",
    releaseFile: null,
    releaseUrl: null,
    size: null,
  },
  {
    id: "windows",
    label: "Windows x86_64",
    platform: "windows-x86_64",
    kind: "release artifact",
    href: "/download/miner/windows",
    file: "latest Windows release",
    releaseFile: null,
    releaseUrl: null,
    size: null,
  },
  {
    id: "hiveos",
    label: "HiveOS",
    platform: "hiveos",
    kind: "installer",
    href: "/download/miner/hiveos",
    file: "install.sh --hiveos",
    releaseFile: null,
    releaseUrl: null,
    size: null,
  },
];
