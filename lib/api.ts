export const API_BASE = "https://baemlabs-production.up.railway.app";

export type DownloadOption = { label: string; url: string; format: string; quality: string };

export async function fetchVideoInfo(url: string): Promise<{ title: string; thumbnail?: string; options: DownloadOption[] }> {
  const res = await fetch(`${API_BASE}/api/download?url=${encodeURIComponent(url)}`);
  if (!res.ok) throw new Error("gagal ambil info");
  return res.json();
}

export async function downloadFile(url: string, filename: string) {
  const res = await fetch(url);
  if (!res.ok) throw new Error("gagal unduh");
  const blob = await res.blob();
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(a.href);
}
