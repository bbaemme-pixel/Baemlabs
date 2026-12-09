export const API_BASE = "/api";
export const BACKEND_URL = "https://baemlabs-production.up.railway.app";

export type DownloadOption = { label: string; url: string; format: string; quality: string };

export async function fetchVideoInfo(url: string): Promise<{ title: string; thumbnail?: string; options: DownloadOption[] }> {
  const res = await fetch(`${API_BASE}/download?url=${encodeURIComponent(url)}`);
  if (!res.ok) throw new Error("gagal ambil info");
  return res.json();
}

export async function downloadFile(url: string, filename: string) {
  // Kita bypass Vercel, langsung tembak ke Railway untuk proses download & gabung audio
  const targetUrl = `${BACKEND_URL}/download?url=${encodeURIComponent(url)}`;
  
  // Pakai window.open biar browser yang nge-handle download-nya langsung
  window.open(targetUrl, "_blank");
}
