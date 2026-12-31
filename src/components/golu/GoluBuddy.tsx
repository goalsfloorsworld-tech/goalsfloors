"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { processSSEStream } from "@/lib/chat/chatUtils";
import { goluSettings } from "./settings";

/**
 * Golu, the 3D robot. To remove it completely, delete <GoluBuddy /> from FloatingWidgets.tsx.
 *
 * While Golu is on screen it takes the place of the round "Goals Consultant" button. The consultant
 * chat itself is untouched and opens from Golu. Golu appears only once its 3D is ready, which happens in
 * the background. Until then, or if 3D is not available, the old button simply stays.
 */

interface Buddy {
  host: HTMLElement;
  open(on: boolean): void;
  destroy(): void;
}
declare global {
  interface Window {
    Saathi?: { now?: Buddy; start(settings: unknown): Buddy };
  }
}

const SCRIPT = "/golu/golu.js?v=3"; // raise the number whenever public/golu/golu.js changes
const ROUND_BUTTON = ".goals-ai-widget-container > .group";

let loading: Promise<void> | null = null;
const load = () =>
  (loading ??= new Promise<void>((done, fail) => {
    const s = document.createElement("script");
    s.src = SCRIPT;
    s.async = true;
    s.dataset.auto = "off";
    s.onload = () => done();
    s.onerror = () => {
      loading = null;
      fail(new Error("golu.js did not load"));
    };
    document.head.append(s);
  }));

/** Asks the site's existing AI route and turns its markdown into one short spoken answer. */
async function ask({ question, history = [] }: { question: string; history?: { role: string; content: string }[] }) {
  const response = await fetch("/api/chat-ai", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ messages: [...history, { role: "user", content: question }] }),
    signal: AbortSignal.timeout(25000),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);

  let problem = "";
  const raw = (await processSSEStream(response, () => {}, (error) => (problem = error))) || "";
  if (problem || !raw.trim()) throw new Error(problem || "Empty answer");

  const link = raw.match(/\]\s*\((\/[^)\s]*)\)/)?.[1];
  const say = raw
    .replace(/\[ACTION:[A-Z_]+\]/g, "")
    .replace(/\[([^\]]+)\]\s*\([^)]*\)/g, "$1")
    .replace(/\*\*/g, "")
    .replace(/^\s*[*-]\s+/gm, "• ")
    .trim();
  return { say, mood: "happy", goto: link ? pageId(link) : null };
}
const pageId = (url: string) => {
  const path = url.split(/[?#]/)[0].replace(/\/$/, "");
  if (path.startsWith("/products/")) return path.split("/").pop() || null;
  return { "/products": "all", "/compare": "compare", "/sample-kit": "kit", "/dealer": "dealer", "/catalogs": "catalogs", "/about": "about", "/contact": "contact" }[path] ?? null;
};

export default function GoluBuddy() {
  const router = useRouter();
  const pathname = usePathname() || "";
  const off = pathname.startsWith("/write-blog"); // the editor needs the whole screen

  useEffect(() => {
    if (off) return;
    let gone = false;
    let golu: Buddy | undefined;
    const root = document.documentElement;

    // the consultant chat and other full screen panels lock body scroll. Golu steps aside then
    const stepAside = () => {
      if (golu) golu.host.style.display = document.body.style.overflow === "hidden" ? "none" : "";
    };
    const watcher = new MutationObserver(stepAside);

    const openConsultant = () => {
      golu?.open(false);
      document.querySelector<HTMLButtonElement>(`${ROUND_BUTTON} button`)?.click();
    };

    load()
      .then(() => {
        if (gone || !window.Saathi) return;
        const ready = (ok: boolean, buddy: Buddy) => {
          if (gone) return;
          golu = buddy;
          root.classList.toggle("golu-on", ok);
          if (ok) {
            watcher.observe(document.body, { attributes: true, attributeFilter: ["style"] });
            stepAside();
          } else {
            watcher.disconnect();
            buddy.destroy();
          }
        };
        golu = window.Saathi.start({ ...goluSettings({ navigate: (url) => router.push(url), openConsultant, ask }), ready });
      })
      .catch((error) => console.warn("[Golu]", error));

    return () => {
      gone = true;
      watcher.disconnect();
      golu?.destroy();
      root.classList.remove("golu-on");
    };
  }, [off, router]);

  return <style>{`.golu-on ${ROUND_BUTTON}{display:none}`}</style>;
}
