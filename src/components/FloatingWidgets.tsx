"use client";

import { useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import { preload } from "react-dom";
import WhatsAppFloat from "@/components/whatsapp-float";
import { GOLU_SCRIPT } from "@/components/golu/script";

const GoalsAIWidget = dynamic(() => import("@/components/GoalsAIWidget"), { ssr: false });
const GoluBuddy = dynamic(() => import("@/components/golu/GoluBuddy"), { ssr: false });

const never = () => () => {};

export default function FloatingWidgets() {
  // The chat and the robot start as soon as the page is interactive. Until then only the robot's file is fetched,
  // at low priority, so it never holds up the page's own pictures and code
  const interactive = useSyncExternalStore(never, () => true, () => false);
  preload(GOLU_SCRIPT, { as: "script", fetchPriority: "low" });

  return (
    <>
      <WhatsAppFloat />
      {interactive && <GoalsAIWidget />}
      {interactive && <GoluBuddy />}
    </>
  );
}
