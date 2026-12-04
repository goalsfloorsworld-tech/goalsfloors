"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Download, FileText, Loader2, Eye } from "lucide-react";
import { getPublicCatalogs } from '@/actions/catalogs';
import { usePublicStore } from '@/lib/catalogs/store';
import { getCatalogDownloadUrl } from '@/lib/catalogs/helpers';

interface CatalogsClientProps {
  initialCatalogs?: any[];
}

export default function CatalogsClient({ initialCatalogs }: CatalogsClientProps) {
  const { catalogs, setCatalogs } = usePublicStore();
  
  // Use initialCatalogs if passed from SSR, otherwise fall back to Zustand store
  const [dataList, setDataList] = useState<any[]>(initialCatalogs || catalogs || []);
  const [loading, setLoading] = useState(!initialCatalogs && !catalogs);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const handleDownload = (id: string) => {
    setDownloadingId(id);
    setTimeout(() => {
      setDownloadingId((current) => (current === id ? null : current));
    }, 3500);
  };

  useEffect(() => {
    if (initialCatalogs && initialCatalogs.length > 0) {
      setCatalogs(initialCatalogs);
      setDataList(initialCatalogs);
      setLoading(false);
      return;
    }

    async function fetchCatalogs() {
      // If we already have catalogs in the Zustand cache, don't fetch again!
      if (catalogs && catalogs.length > 0) {
        setDataList(catalogs);
        setLoading(false);
        return;
      }
      
      const data = await getPublicCatalogs();
      setCatalogs(data);
      setDataList(data);
      setLoading(false);
    }
    
    fetchCatalogs();
  }, [initialCatalogs, catalogs, setCatalogs]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-32">
        <Loader2 className="w-10 h-10 animate-spin text-amber-500 mb-4" />
        <p className="text-slate-500 font-medium">Loading catalogs...</p>
      </div>
    );
  }

  if (!dataList || dataList.length === 0) {
    return (
      <div className="text-center py-20 px-4 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm max-w-2xl mx-auto">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-slate-100 dark:bg-slate-800 mb-6">
          <FileText className="text-slate-400 w-8 h-8" />
        </div>
        <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">No Catalogs Available</h3>
        <p className="text-slate-500">We are currently updating our digital brochures. Please check back later.</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6 lg:gap-8">
      {dataList.map((catalog: any, index: number) => {
        const cleanSlug = (catalog.slug || "").replace(/\.pdf$/i, "");
        const downloadUrl = cleanSlug ? `/catalogs/${cleanSlug}.pdf?action=download` : getCatalogDownloadUrl(catalog.url);
        const isNewCatalog = cleanSlug === "contour-panels";
        const description = catalog.meta_description || catalog.metaDescription || "";
        const catalogKey = String(catalog.id || catalog.slug || index);
        const isDownloading = downloadingId === catalogKey;

        return (
          <div 
            key={catalogKey}
            className="group relative flex flex-col bg-white dark:bg-slate-900 rounded-[1.5rem] sm:rounded-[2rem] border border-slate-200 dark:border-slate-800 overflow-hidden hover:shadow-2xl hover:shadow-amber-500/10 transition-all duration-500 hover:-translate-y-2"
          >
            {/* Image Section */}
            <div className="relative h-32 sm:h-56 w-full overflow-hidden bg-white dark:bg-slate-900">
              {isNewCatalog && (
                <span className="absolute top-2.5 right-3 z-20 inline-flex items-center px-2 py-1 text-[10px] font-black uppercase tracking-wider bg-red-600 text-white rounded-md shadow-lg leading-none">
                  NEW
                  <svg viewBox="0 0 12 12" className="w-3 h-3 text-red-500 absolute -top-2 -right-2.5 pointer-events-none" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                    <line x1="2" y1="7" x2="5" y2="2" />
                    <line x1="5" y1="8.5" x2="9.5" y2="5" />
                  </svg>
                </span>
              )}
              <Link href={`/catalogs/${cleanSlug}`} className="block w-full h-full">
                {catalog.image ? (
                  <Image
                    src={catalog.image}
                    alt={catalog.name}
                    fill
                    className="object-cover transition-transform duration-700 group-hover:scale-105"
                    sizes="(max-width: 768px) 50vw, (max-width: 1200px) 33vw, 25vw"
                  />
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center text-slate-300 dark:text-slate-700">
                    <FileText size={48} className="opacity-40 sm:w-16 sm:h-16" />
                  </div>
                )}
              </Link>
            </div>

            {/* Content Section */}
            <div className="flex flex-col flex-grow p-3 sm:p-4 z-10">
              <h3 className="text-xs sm:text-base font-semibold text-slate-800 dark:text-slate-100 mb-1 leading-tight line-clamp-2">
                <Link href={`/catalogs/${cleanSlug}`} className="hover:text-amber-500 transition-colors">
                  {catalog.name}
                </Link>
              </h3>
              
              {description && (
                <p className="hidden sm:block text-xs text-slate-500 dark:text-slate-400 line-clamp-1 mb-3 flex-grow">
                  {description}
                </p>
              )}
              
              {/* Dual Action Buttons */}
              <div className="pt-2 sm:pt-3 border-t border-slate-100 dark:border-slate-800 mt-auto grid grid-cols-2 gap-1.5 sm:gap-2">
                {/* 1. View Catalog Button */}
                <Link
                  href={`/catalogs/${cleanSlug}`}
                  className="w-full py-2 sm:py-2.5 px-1.5 sm:px-2 rounded-lg sm:rounded-xl bg-amber-500 hover:bg-amber-600 active:scale-95 text-white font-bold text-[10px] sm:text-xs flex items-center justify-center gap-1 sm:gap-1.5 transition-all shadow-sm text-center"
                  title={`View ${catalog.name}`}
                >
                  <Eye size={13} className="sm:w-3.5 sm:h-3.5 shrink-0" />
                  <span className="truncate sm:hidden">View</span>
                  <span className="hidden sm:inline">View Catalog</span>
                </Link>

                {/* 2. Direct 1-Click Download Button */}
                <a
                  href={downloadUrl}
                  download
                  onClick={() => handleDownload(catalogKey)}
                  className="w-full py-2 sm:py-2.5 px-1.5 sm:px-2 rounded-lg sm:rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 active:scale-95 text-white font-bold text-[10px] sm:text-xs flex items-center justify-center gap-1 sm:gap-1.5 transition-all border border-slate-800/20 dark:border-slate-700 shadow-sm text-center cursor-pointer"
                  title={`Download ${catalog.name} PDF`}
                >
                  {isDownloading ? (
                    <>
                      <Loader2 size={13} className="sm:w-3.5 sm:h-3.5 animate-spin text-amber-400 shrink-0" />
                      <span className="truncate text-amber-400">Downloading...</span>
                    </>
                  ) : (
                    <>
                      <Download size={13} className="sm:w-3.5 sm:h-3.5 shrink-0 text-slate-300 dark:text-slate-300" />
                      <span className="truncate">Download</span>
                    </>
                  )}
                </a>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
