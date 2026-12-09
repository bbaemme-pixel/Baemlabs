export const API_BASE = "/api";
export const BACKEND_URL = "https://baemlabs-production.up.railway.app";

export type DownloadOption = { label: string; url: string; format: string; quality: string };

export async function fetchVideoInfo(url: string): Promise<{ title: string; thumbnail?: string; options: DownloadOption[] }> {
  const res = await fetch(`${API_BASE}/download?url=${encodeURIComponent(url)}`);
  if (!res.ok) throw new Error("gagal ambil info");
  return res.json();
}

export async function downloadFile(url: string, filename: string) {
  // Kalau linknya dari Railway, tembak langsung. Kalau bukan, tembak ke backend.
  const targetUrl = url.includes('railway.app') ? url : `${BACKEND_URL}/download?url=${encodeURIComponent(url)}`;
  
  const a = document.createElement("a");
  a.href = targetUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}
