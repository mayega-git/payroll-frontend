import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function initials(name: string, max = 2): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, max)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Browser-facing URL for a file-core file id (profile photos, documents…). The BFF route
 * `/api/files/[fileId]` streams the binary with the session's auth. Returns `undefined` when
 * there is no file, so it can be passed straight to `<Avatar src>` (which falls back to initials).
 */
export function fileSrc(fileId?: string | null): string | undefined {
  return fileId ? `/api/files/${fileId}` : undefined;
}
