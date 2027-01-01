"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { listen, SEAT, type ChatState } from "@/components/goals-ai/bridge";
import { GOLU_SCRIPT } from "./script";
import { goluSettings } from "./settings";

/**
 * goals-ai, the 3D robot. To remove it completely, delete <GoluBuddy /> and the preload from
 * FloatingWidgets.tsx, and the .golu rules from globals.css.
 *
 * While the robot is on screen it takes the place of the round chat button. Pressing it opens the site's own
 * chat (GoalsAIWidget), and the robot then sits in that window's header. Its 3D gets ready in the background. Then it
 * slides in from the right (`enter` in settings.ts). The round button shows only if the robot takes longer than a
 * few seconds, or if 3D is not available (.golu-on and .golu-off in globals.css).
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

let loading: Promise<void> | null = null;
const load = () =>
  (loading ??= new Promise<void>((done, fail) => {
    const s = document.createElement("script");
    s.src = GOLU_SCRIPT;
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
    const root = document.documentElement;
    root.classList.toggle("golu-off", hidden);
    if (hidden) return;
    let gone = false;
    let golu: Buddy | undefined;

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
          root.classList.toggle("golu-off", !ok);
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
      .catch((error) => {
        root.classList.add("golu-off");
        console.warn("[goals-ai]", error);
      });

    return () => {
      gone = true;
      off.forEach((stop) => stop());
      watcher.disconnect();
      golu?.destroy();
      root.classList.remove("golu-on");
    };
  }, [hidden, router]);

  return null;
}
