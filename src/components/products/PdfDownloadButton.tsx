import { Download } from "lucide-react";

interface PdfDownloadButtonProps {
  download?: {
    name: string;
    url: string;
  };
}

export default function PdfDownloadButton({ download }: PdfDownloadButtonProps) {
  if (!download?.url) return null;

  return (
    <a
      href={download.url}
      target="_blank"
      rel="noopener noreferrer"
      className="w-full bg-[#E17100] hover:bg-[#c56200] dark:bg-slate-800 dark:hover:bg-slate-700 dark:border dark:border-amber-500/50 text-white dark:text-amber-400 font-bold text-center uppercase tracking-widest py-4 rounded-sm transition-all flex items-center justify-center gap-2 shadow-lg shadow-amber-600/20 dark:shadow-none"
    >
      <Download className="w-5 h-5" />
      {download.name || "Download Catalog PDF"}
    </a>
  );
}
