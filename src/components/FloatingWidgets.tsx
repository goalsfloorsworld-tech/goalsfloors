"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { preload } from "react-dom";
import WhatsAppFloat from "@/components/whatsapp-float";
import { GOLU_SCRIPT } from "@/components/golu/script";

const GoalsAIWidget = dynamic(() => import("@/components/GoalsAIWidget"), { ssr: false });
const GoluBuddy = dynamic(() => import("@/components/golu/GoluBuddy"), { ssr: false });

export default function FloatingWidgets() {
  const [start, setStart] = useState(false);

  // The robot's file is fetched with the page, at low priority, so it never holds up the page's own pictures and code
  preload(GOLU_SCRIPT, { as: "script", fetchPriority: "low" });

  // The chat and the robot start in the first free moment after the page works, half a second later at most
  useEffect(() => {
    const go = () => setStart(true);
    if (!("requestIdleCallback" in window)) {
      const timer = setTimeout(go, 50);
      return () => clearTimeout(timer);
    }
    const idle = requestIdleCallback(go, { timeout: 500 });
    return () => cancelIdleCallback(idle);
  }, []);

  return (
    <>
      <WhatsAppFloat />
      {start && <GoalsAIWidget />}
      {start && <GoluBuddy />}
    </>
  );
}
