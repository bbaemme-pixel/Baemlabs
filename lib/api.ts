export const API_BASE = "/api";
export const BACKEND_URL = "https://baemlabs-production.up.railway.app";

export type DownloadOption = { label: string; url: string; format: string; quality: string };

export async function fetchVideoInfo(url: string): Promise<{ title: string; thumbnail?: string; options: DownloadOption[] }> {
  const res = await fetch(`${API_BASE}/download?url=${encodeURIComponent(url)}`);
  if (!res.ok) throw new Error("gagal ambil info");
  return res.json();
}

export async function downloadFile(url: string, filename: string) {
  // Kalau URL dari CDN mentah (tiktok/ig), tembak ke endpoint /download Railway biar digabung audionya
  if (url.includes("tiktok") || url.includes("instagram") || url.includes("cdn")) {
    window.open(`${BACKEND_URL}/download?url=${encodeURIComponent(url)}`, "_blank");
  } else {
    // Kalau URL udah dari backend (fallback), langsung buka
    window.open(url, "_blank");
  }
}
