"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { listen, SEAT, type ChatState } from "@/components/goals-ai/bridge";
import { goluSettings } from "./settings";

/**
 * goals-ai, the 3D robot. To remove it completely, delete <GoluBuddy /> from FloatingWidgets.tsx.
 *
 * While the robot is on screen it takes the place of the round chat button. Pressing it opens the site's own
 * chat (GoalsAIWidget), and the robot then sits in that window's header. Its 3D gets ready in the background. Then it
 * slides in from the right (`enter` in settings.ts) while the round button fades out. If 3D is not available, the
 * round button simply stays.
 */

interface Buddy {
  host: HTMLElement;
  tour(): void;
  chatState(state: string, seconds?: number): void;
  destroy(): void;
}
declare global {
  interface Window {
    Saathi?: { now?: Buddy; start(settings: unknown): Buddy };
  }
}

const SCRIPT = "/golu/golu.js?v=9"; // raise the number whenever public/golu/golu.js changes
const ROUND_BUTTON = ".goals-ai-widget-container > .group";

// the button fades while the robot is on its way, and is then really gone. A browser that can't wait hides it at once
const STYLE = `
${ROUND_BUTTON}{transition:opacity .3s,transform .3s,display .3s allow-discrete}
.golu-on ${ROUND_BUTTON}{display:none;opacity:0;transform:scale(.7);pointer-events:none}
@media (prefers-reduced-motion:reduce){${ROUND_BUTTON}{transition:none}}`;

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

export default function GoluBuddy() {
  const router = useRouter();
  const pathname = usePathname() || "";
  const hidden = pathname.startsWith("/write-blog"); // the editor needs the whole screen

  useEffect(() => {
    if (hidden) return;
    let gone = false;
    let golu: Buddy | undefined;
    const root = document.documentElement;

    // full screen panels lock body scroll, and the robot steps aside for them. Not for the chat: it sits in there
    const stepAside = () => {
      if (golu) golu.host.style.display = document.body.style.overflow === "hidden" && !document.querySelector(SEAT) ? "none" : "";
    };
    const watcher = new MutationObserver(stepAside);
    const off = [
      listen("state", ({ state, seconds }: ChatState) => golu?.chatState(state, seconds)),
      listen("tour", () => golu?.tour()),
    ];

    load()
      .then(() => {
        if (gone || !window.Saathi) return;
        const ready = (ok: boolean, buddy: Buddy) => {
          if (gone) return;
          golu = buddy;
          root.classList.toggle("golu-on", ok);
          window.dispatchEvent(new Event("goals-ai:robot"));
          if (ok) {
            watcher.observe(document.body, { attributes: true, attributeFilter: ["style"] });
            stepAside();
          } else {
            watcher.disconnect();
            buddy.destroy();
          }
        };
        golu = window.Saathi.start({ ...goluSettings({ navigate: (url) => router.push(url) }), ready });
      })
      .catch((error) => console.warn("[goals-ai]", error));

    return () => {
      gone = true;
      off.forEach((stop) => stop());
      watcher.disconnect();
      golu?.destroy();
      root.classList.remove("golu-on");
    };
  }, [hidden, router]);

  return <style>{STYLE}</style>;
}
