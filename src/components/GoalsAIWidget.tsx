"use client";

import { useState, useRef, useEffect, useCallback, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { User, RotateCcw, Send, Sparkles, X, ArrowLeft, Compass, Target, Shuffle } from "lucide-react";
import knowledgeBase from "../../goalsfloors-ai/KNOWLEDGE_BASE.json";
import VisualQuizFunnel from "./VisualQuizFunnel";
import LeadGenBox from "./LeadGenBox";
import LeadCaptureForm from "./LeadCaptureForm";
import MessageText from "./goals-ai/MessageText";
import RobotControls from "./goals-ai/RobotControls";
import { listen, send } from "./goals-ai/bridge";
import { processSSEStream } from '@/lib/chat/chatUtils';
import { ALL_FAQS, closestQuestion, pickQuestions, productIn, questionsFor } from '@/lib/chat/pageQuestions';

const ICON_BUTTON = "w-9 h-9 flex items-center justify-center rounded-full text-slate-400 hover:text-white hover:bg-white/10 transition-colors";

// Types
interface Message {
  role: "user" | "assistant" | "system";
  content: string;
  leadGenResult?: { productName: string; price: number; reason: string };
  relatedQuestions?: string[];
}

const tooltipHooks = [
  "Confused? Try our 1-Min Quiz! 🎯",
  "Unlock 30% VIP Discount! 🎁",
  "Ask me about flooring prices! 💰",
  "Need design ideas for your space? 🏢"
];

const GREETING: Message = {
  role: "assistant",
  content: "Hello! I'm goals-ai, your Goals Floors consultant. Ask me about a floor, a wall, a price or your whole project.\n\n[ACTION:TRIGGER_QUIZ]"
};

export default function GoalsAIWidget() {
  const pathname = usePathname() || "";
  const [isOpen, setIsOpen] = useState(false);
  const [currentHookIndex, setCurrentHookIndex] = useState(0);
  const [showTooltip, setShowTooltip] = useState(false);
  const [isQuizMode, setIsQuizMode] = useState(false);
  const [isOfferFormOpen, setIsOfferFormOpen] = useState(false);
  const [suggestedQIds, setSuggestedQIds] = useState<string[]>([]);
  const [askedQuestionIds, setAskedQuestionIds] = useState<string[]>([]);
  const [hasInteractedOnPage, setHasInteractedOnPage] = useState(false);
  const [messages, setMessages] = useState<Message[]>([GREETING]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [canTour, setCanTour] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const atBottom = useRef(true); // false once the reader scrolls up, so new words don't pull them down
  const lastTop = useRef(0);
  const typing = useRef<{ stop: () => void } | null>(null);
  const pageQuestions = useMemo(() => questionsFor(pathname), [pathname]);

  /** Changes the newest message. */
  const updateLast = useCallback((change: Partial<Message>) => {
    setMessages((prev) => [...prev.slice(0, -1), { ...prev[prev.length - 1], ...change }]);
  }, []);

  /** Writes a prepared answer word by word. Another question finishes it at once. */
  const typeOut = useCallback((text: string, related: string[]) => {
    const words = text.split(' ');
    let count = matchMedia('(prefers-reduced-motion: reduce)').matches ? words.length : 0;
    const finish = () => {
      clearInterval(timer);
      typing.current = null;
      updateLast({ content: text, relatedQuestions: related });
    };
    const timer = setInterval(() => {
      count += 1;
      if (count >= words.length) finish();
      else updateLast({ content: words.slice(0, count).join(' ') });
    }, 30);
    typing.current = { stop: finish };
    send('state', { state: 'talking', seconds: Math.min(8, 1 + words.length * 0.03) });
  }, [updateLast]);

  // Dynamic Hooks based on Route
  const getContextualHooks = () => {
    if (pathname.includes("/products/wall-panels") || pathname.includes("/products/contour") || pathname.includes("/products/upfit") || pathname.includes("/products/tokyo") || pathname.includes("/products/cobra")) {
      return [
        "Confused about panel types? 🏢",
        "Ask me about Fluted Panel prices! 💰",
        "Need help matching wall colors? 🎨",
        "Confused? Try our 1-Min Quiz! 🎯"
      ];
    }
    if (pathname.includes("/products/wpc-decking") || pathname.includes("exterior") || pathname.includes("louvers")) {
      return [
        "Looking for weather-proof exteriors? ☀️",
        "Ask about WPC Decking durability! 🌧️",
        "Need a free site measurement? 📏",
        "Unlock 30% VIP Discount! 🎁"
      ];
    }
    if (pathname.includes("/products/spc-flooring") || pathname.includes("laminate") || pathname.includes("herringbone") || pathname.includes("hybrid")) {
      return [
        "Looking for 100% waterproof flooring? 💧",
        "Ask me about SPC vs Laminate! 🤔",
        "Need help calculating sq.ft.? 📏",
        "Confused? Try our 1-Min Quiz! 🎯"
      ];
    }
    if (pathname.includes("/catalogs")) {
      return [
        "Need help finding a specific catalog? 📚",
        "Looking for a specific color? 🎨",
        "Want me to recommend a product? 🤖"
      ];
    }
    if (pathname.includes("/contact") || pathname.includes("/about")) {
      return [
        "Have a question? Ask me! 💬",
        "Need an immediate response? ⚡",
        "Want to request a site visit? 📍"
      ];
    }
    if (pathname.includes("/products/artificial-grass")) {
      return [
        "Looking for maintenance-free lawns? 🌱",
        "Ask me about grass density! 📏",
        "Need help with balcony ideas? 🏢"
      ];
    }
    return tooltipHooks; // Default Fallback
  };

  const currentHooksList = getContextualHooks();

  // A new page brings its own hooks and its own questions
  useEffect(() => {
    setCurrentHookIndex(0);
    setHasInteractedOnPage(false);
  }, [pathname]);

  useEffect(() => {
    if (hasInteractedOnPage) return; // Don't show new main chips if already interacted on this page
    setSuggestedQIds(pickQuestions(pageQuestions, 3, askedQuestionIds));
  }, [pageQuestions, askedQuestionIds, hasInteractedOnPage]);

  const shuffleQuestions = () => setSuggestedQIds(pickQuestions(pageQuestions, 3, [...askedQuestionIds, ...suggestedQIds]));

  const answerQuestion = (faqId: string) => {
    const faq = ALL_FAQS[faqId];
    if (isLoading || !faq) return;
    typing.current?.stop();

    // Keep the suggestions that were not clicked, so they aren't lost
    const unclicked = suggestedQIds.filter((id) => id !== faqId);
    const more = pickQuestions(pageQuestions, 3, [...askedQuestionIds, faqId, ...unclicked]);

    atBottom.current = true;
    setHasInteractedOnPage(true);
    setSuggestedQIds([]);
    setAskedQuestionIds((prev) => [...prev, faqId]);
    setIsLoading(true);
    send('state', { state: 'thinking' });
    setMessages((prev) => [...prev, { role: "user", content: faq.question }, { role: "assistant", content: "" }]);

    // A short pause, so the answer reads as a reply
    setTimeout(() => {
      setIsLoading(false);
      typeOut(faq.answer, [...unclicked, ...more].slice(0, 4));
    }, 700);
  };

  // Follow new words, unless the reader has scrolled up. Also when the list gets shorter or taller
  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const toBottom = () => {
      if (atBottom.current) list.scrollTop = list.scrollHeight;
    };
    toBottom();
    const size = new ResizeObserver(toBottom);
    size.observe(list);
    return () => size.disconnect();
  }, [messages, isOpen, isQuizMode, isOfferFormOpen]);

  // The robot, and any other part of the site, can open this window
  const fromOutside = useRef<{ ask: (question: string) => void; answer: (faqId: string) => void }>({ ask: () => {}, answer: () => {} });
  useEffect(() => {
    fromOutside.current = { ask: (question) => void askAI(question), answer: answerQuestion };
  });
  useEffect(() => {
    const off = [
      listen('open', (detail) => {
        setIsOpen(true);
        setIsOfferFormOpen(false);
        setIsQuizMode(Boolean(detail?.quiz));
        if (detail?.faqId) fromOutside.current.answer(detail.faqId);
        else if (detail?.question) fromOutside.current.ask(detail.question);
      }),
      listen('close', () => setIsOpen(false)),
    ];
    return () => {
      off.forEach((stop) => stop());
      typing.current?.stop();
    };
  }, []);

  // Keyboard: the cursor goes to the question box, and Escape closes the window
  useEffect(() => {
    if (!isOpen) return;
    setCanTour(document.documentElement.classList.contains('golu-on'));
    if (matchMedia('(hover: hover) and (pointer: fine)').matches) inputRef.current?.focus({ preventScroll: true });
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen]);

  // Proactive Tooltip Loop
  useEffect(() => {
    if (isOpen) {
      setShowTooltip(false);
      return;
    }

    // Initial delay before showing first hook
    const initialTimeout = setTimeout(() => {
      setShowTooltip(true);
      // Hide after 2 seconds
      setTimeout(() => {
        setShowTooltip(false);
      }, 2000);
    }, 2000);

    // Total cycle: 7 seconds (5 sec hidden + 2 sec visible)
    const interval = setInterval(() => {
      setCurrentHookIndex((prev) => (prev + 1) % currentHooksList.length);
      setShowTooltip(true);

      // Stay on screen for 3 seconds, then fade out
      setTimeout(() => {
        setShowTooltip(false);
      }, 3000);
    }, 9000);

    return () => {
      clearInterval(interval);
      clearTimeout(initialTimeout);
    };
  }, [isOpen, currentHooksList.length]);

  // Lock body scroll when widget is open
  useEffect(() => {
    if (isOpen) {
      // the page must not jump sideways when its scrollbar goes away
      document.body.style.paddingRight = `${window.innerWidth - document.documentElement.clientWidth}px`;
      document.body.style.overflow = "hidden";
      // Hide WhatsApp button
      const whatsappBtn = document.querySelector('.whatsapp-float-container') as HTMLElement;
      if (whatsappBtn) whatsappBtn.style.display = 'none';
    } else {
      document.body.style.overflow = "unset";
      document.body.style.paddingRight = "";
      // Show WhatsApp button
      const whatsappBtn = document.querySelector('.whatsapp-float-container') as HTMLElement;
      if (whatsappBtn) whatsappBtn.style.display = 'block';
    }
    return () => {
      document.body.style.overflow = "unset";
      document.body.style.paddingRight = "";
      const whatsappBtn = document.querySelector('.whatsapp-float-container') as HTMLElement;
      if (whatsappBtn) whatsappBtn.style.display = 'block';
    };
  }, [isOpen]);

  /** A prepared answer of this site for when the live AI can't be reached. */
  const answerWithoutAI = (question: string) => {
    const id = closestQuestion(question, pathname);
    if (id) {
      typeOut(`I can't reach the live AI right now, but this site answers something close to that.\n\n**${ALL_FAQS[id].question}**\n${ALL_FAQS[id].answer}`, pickQuestions(pageQuestions, 3, [...askedQuestionIds, id]));
    } else {
      updateLast({ content: "I can't reach the live AI right now. Please try again in a minute, pick a question below, or ask the team on the [Contact page](/contact).", relatedQuestions: pickQuestions(pageQuestions, 3, askedQuestionIds) });
      send('state', { state: 'error' });
    }
  };

  const askAI = async (question: string) => {
    const userMessage = question.trim();
    if (!userMessage || isLoading) return;
    typing.current?.stop();

    const newMessages: Message[] = [...messages, { role: "user", content: userMessage }];
    atBottom.current = true;
    setHasInteractedOnPage(true);
    setSuggestedQIds([]);
    setMessages([...newMessages, { role: "assistant", content: "" }]);
    setIsLoading(true);
    send('state', { state: 'thinking' });

    try {
      const apiPayload = newMessages.map(({ role, content }) => ({ role, content }));
      const response = await fetch("/api/chat-ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: apiPayload }),
        signal: AbortSignal.timeout(25000)
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      let problem = "";
      let started = false;
      const answer = await processSSEStream(
        response,
        (content) => {
          if (!started) send('state', { state: 'talking', seconds: 4 });
          started = true;
          updateLast({ content });
        },
        (error) => { problem = error; }
      );
      if (problem || !answer) throw new Error(problem || "Empty answer");

      // Related questions: about the product they wrote about, or else about this page
      const product = productIn(userMessage);
      updateLast({ relatedQuestions: pickQuestions(product ? questionsFor(product) : pageQuestions, 3, askedQuestionIds) });
      send('state', { state: 'done' });
    } catch (error) {
      console.error("[GoalsAI] Chat Error:", error);
      answerWithoutAI(userMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;
    const question = input;
    setInput("");
    void askAI(question);
  };

  const startOver = () => {
    typing.current?.stop();
    setIsQuizMode(false);
    setIsOfferFormOpen(false);
    setMessages([GREETING]);
    setAskedQuestionIds([]);
    setHasInteractedOnPage(false);
  };

  const handleQuizComplete = async (path: string[], result: { productName: string; price: number; reason: string }) => {
    setIsQuizMode(false);
    setIsLoading(true);
    atBottom.current = true;
    send('state', { state: 'thinking' });

    // Add empty assistant placeholder WITHOUT leadGenResult
    setMessages((prev) => [...prev, { role: "assistant", content: "" }]);

    const hiddenSystemMessage: Message = {
      role: "user",
      content: `[ACTION:QUIZ_COMPLETE] ${JSON.stringify({ path, productName: result.productName })}`
    };

    // We send the hidden message but do not display it in the UI
    const apiMessages = [...messages, hiddenSystemMessage].map(({ role, content }) => ({ role, content }));

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 25000);

      const response = await fetch("/api/chat-ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: apiMessages }),
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      const finalContent = await processSSEStream(
        response,
        (content) => {
          setMessages((prev) => {
            const updated = [...prev];
            updated[updated.length - 1] = { ...updated[updated.length - 1], content };
            return updated;
          });
        },
        (error) => {
          throw new Error(error);
        }
      );

      if (!finalContent) throw new Error("Empty response");

      send('state', { state: 'talking', seconds: 4 });
      // Attach leadGenResult strictly AFTER the stream completes
      setMessages((prev) => {
        const updated = [...prev];
        updated[updated.length - 1] = { ...updated[updated.length - 1], leadGenResult: result };
        return updated;
      });

    } catch (error) {
      console.error("[GoalsAI] Quiz Handoff API Error. Using Fallback.", error);

      const matchedFallback = knowledgeBase.products.find(p =>
        p.name.toLowerCase().includes(result.productName.toLowerCase()) ||
        result.productName.toLowerCase().includes(p.name.toLowerCase().split(' ')[0])
      );
      const fallbackUrl = matchedFallback?.url || "/products";
      const fallbackPrice = matchedFallback?.price_range || "Contact us";

      // Fallback
      send('state', { state: 'talking', seconds: 3 });
      setMessages((prev) => {
        const updated = [...prev];
        updated[updated.length - 1] = {
          ...updated[updated.length - 1],
          content: `* **Perfect Match:** [View ${result.productName}](${fallbackUrl}) - Price: ${fallbackPrice}\n* **Why it fits:** It perfectly suits your needs and budget.\n* **Key Spec:** High durability and premium finish.\n* **Alternative:** Explore our full catalog.`,
          leadGenResult: result
        };
        return updated;
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed bottom-4 right-4 md:bottom-6 md:right-[88px] z-[999] font-sans goals-ai-widget-container">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            transition={{ type: "spring", damping: 25, stiffness: 200, mass: 0.5 }}
            role="dialog"
            aria-label="goals-ai chat"
            className="absolute bottom-[-8px] md:bottom-2 right-[-8px] md:right-0 w-[calc(100vw-16px)] md:w-[440px] lg:w-[480px] h-[calc(100dvh-76px)] md:h-[calc(100dvh-64px)] md:max-h-[820px] z-20 flex flex-col"
          >
            <div
              className="absolute inset-0 bg-slate-950/95 backdrop-blur-3xl border border-white/10 rounded-3xl shadow-[0_30px_100px_rgba(0,0,0,0.7)]"
            />

            <div className="relative z-10 flex-1 flex flex-col overflow-hidden rounded-3xl h-full">
              {/* Header */}
              <div className="shrink-0 bg-gradient-to-r from-slate-900 to-slate-950 pl-3 pr-2 py-2.5 md:pl-4 md:pr-3 border-b border-white/10 flex items-center justify-between gap-2 shadow-md relative">
                <div className="absolute top-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-amber-500 to-transparent opacity-60" />

                <div className="flex items-center gap-3 relative z-10 min-w-0">
                  {/* The 3D robot sits here while the chat is open. Without it, its picture stays */}
                  <div data-goals-ai-seat className="group/seat w-16 h-14 shrink-0 relative">
                    <div className="absolute inset-y-0.5 left-1 w-[52px] rounded-full border border-amber-500/40 overflow-hidden transition-opacity group-data-[saathi-here]/seat:opacity-0">
                      <Image src="/images/goals-ai.jpg" alt="" fill sizes="52px" className="object-cover scale-125" />
                    </div>
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-white font-bold text-base leading-tight">goals-ai</h3>
                    <p className="text-slate-400 text-xs leading-snug truncate">
                      {isQuizMode ? "Product match quiz" : isOfferFormOpen ? "Your offer" : "Goals Floors consultant"}
                    </p>
                  </div>
                </div>
                <div className="flex items-center relative z-10 shrink-0">
                  {(isQuizMode || isOfferFormOpen) && (
                    <button
                      type="button"
                      onClick={() => { setIsQuizMode(false); setIsOfferFormOpen(false); }}
                      className={`${ICON_BUTTON} text-amber-500`}
                      title="Back to chat"
                      aria-label="Back to chat"
                    >
                      <ArrowLeft className="w-5 h-5" />
                    </button>
                  )}
                  {messages.length > 1 && !isLoading && !isQuizMode && !isOfferFormOpen && (
                    <button type="button" onClick={startOver} className={ICON_BUTTON} title="Start over" aria-label="Start over">
                      <RotateCcw className="w-4 h-4" />
                    </button>
                  )}
                  <RobotControls className={ICON_BUTTON} />
                  <button type="button" onClick={() => setIsOpen(false)} className={ICON_BUTTON} title="Close" aria-label="Close chat">
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* View Rendering Logic */}
              {isOfferFormOpen ? (
                <div className="flex-1 overflow-hidden bg-slate-950">
                  <LeadCaptureForm
                    productName={messages.find(m => m.leadGenResult)?.leadGenResult?.productName || "Goals Floors Product"}
                    onClose={() => setIsOfferFormOpen(false)}
                  />
                </div>
              ) : !isQuizMode ? (
                <>
                  <div
                    ref={listRef}
                    onScroll={(e) => {
                      const list = e.currentTarget;
                      // only a scroll UP by the reader lets go of the bottom. New words make the list longer, which is not that
                      if (list.scrollHeight - list.scrollTop - list.clientHeight < 60) atBottom.current = true;
                      else if (list.scrollTop < lastTop.current - 2) atBottom.current = false;
                      lastTop.current = list.scrollTop;
                    }}
                    role="log"
                    aria-live="polite"
                    aria-busy={isLoading}
                    className="flex-1 overflow-y-auto min-h-0 p-3 md:p-5 space-y-4 scrollbar-hide overscroll-contain"
                    data-lenis-prevent="true"
                  >
                    {messages.map((msg, idx) => {
                      const lastLeadGenIndex = messages.reduce((lastIdx, m, i) => m.leadGenResult ? i : lastIdx, -1);
                      return (
                        <div
                          key={idx}
                          className={`flex flex-col ${msg.role === "user" ? "items-end" : "items-start"} gap-1`}
                        >
                          {/* Icon above bubble */}
                          <div className="flex items-center gap-2 px-1">
                            {msg.role === "assistant" ? (
                              <>
                                <div className="w-5 h-5 rounded-full border border-amber-500/30 flex items-center justify-center shrink-0 overflow-hidden relative">
                                  <Image src="/images/goals-ai.jpg" alt="" fill sizes="20px" className="object-cover" />
                                </div>
                                <span className="text-[11px] text-slate-500 font-medium">goals-ai</span>
                              </>
                            ) : (
                              <>
                                <span className="text-[11px] text-slate-500 font-medium text-right">You</span>
                                <div className="w-5 h-5 rounded-full bg-slate-800 flex items-center justify-center shrink-0">
                                  <User className="w-3 h-3 text-slate-400" />
                                </div>
                              </>
                            )}
                          </div>

                          <div
                            className={`max-w-[92%] md:max-w-[88%] px-3.5 py-2.5 text-[15px] md:text-sm leading-relaxed break-words ${msg.role === "user"
                                ? "bg-amber-600 text-white rounded-2xl rounded-tr-sm shadow-md"
                                : "bg-slate-800/60 text-slate-200 border border-white/5 rounded-2xl rounded-tl-sm"
                              }`}
                          >
                            {/* Parse Inline Quiz Trigger and Markdown */}
                            {(() => {
                              const cleanContent = msg.content;
                              const parts = (isLoading && idx === messages.length - 1) ? [cleanContent] : cleanContent.split('[ACTION:TRIGGER_QUIZ]');
                              return parts.map((part, pIdx, pArr) => (
                                <div key={pIdx}>
                                  <MessageText text={part.trim()} />

                                  {pIdx < pArr.length - 1 && (
                                    <div className={`mt-3 grid gap-2 ${idx !== messages.length - 1 ? 'opacity-50 grayscale pointer-events-none transition-all duration-500' : ''}`}>
                                      <button type="button" onClick={() => setIsQuizMode(true)} className="w-full flex items-center justify-center gap-2 bg-amber-500 text-slate-900 text-sm font-bold py-2.5 rounded-xl hover:bg-amber-400 transition-colors">
                                        <Target className="w-4 h-4" /> Take the product match quiz
                                      </button>
                                      {canTour && (
                                        <button type="button" onClick={() => send('tour')} className="w-full flex items-center justify-center gap-2 border border-white/15 text-slate-200 text-sm font-semibold py-2.5 rounded-xl hover:bg-white/5 transition-colors">
                                          <Compass className="w-4 h-4" /> Show me around the site
                                        </button>
                                      )}
                                    </div>
                                  )}
                                </div>
                              ));
                            })()}

                            {isLoading && idx === messages.length - 1 && msg.content === "" && (
                              <span className="flex gap-1 items-center h-2.5">
                                <motion.span animate={{ opacity: [0, 1, 0] }} transition={{ repeat: Infinity, duration: 1.5, delay: 0 }} className="w-1.5 h-1.5 bg-amber-500 rounded-full" />
                                <motion.span animate={{ opacity: [0, 1, 0] }} transition={{ repeat: Infinity, duration: 1.5, delay: 0.2 }} className="w-1.5 h-1.5 bg-amber-500 rounded-full" />
                                <motion.span animate={{ opacity: [0, 1, 0] }} transition={{ repeat: Infinity, duration: 1.5, delay: 0.4 }} className="w-1.5 h-1.5 bg-amber-500 rounded-full" />
                              </span>
                            )}

                            {/* Related Questions inside Bubble */}
                            {(() => {
                              const visibleRelatedQs = msg.relatedQuestions?.filter(qId => !askedQuestionIds.includes(qId)) || [];
                              
                              if (visibleRelatedQs.length === 0) return null;
                              
                              return (
                                <div className="mt-3 pt-3 border-t border-white/10 flex flex-col gap-2">
                                  <span className="text-xs text-slate-400 font-medium">Related questions</span>
                                  {visibleRelatedQs.map((qId) => {
                                    const relatedFaq = ALL_FAQS[qId];
                                    if (!relatedFaq) return null;
                                    return (
                                      <button
                                        key={qId}
                                        type="button"
                                        onClick={() => answerQuestion(qId)}
                                        className="text-left text-[13px] text-amber-400 hover:text-amber-300 transition-colors py-1 flex items-start gap-1.5 cursor-pointer hover:underline"
                                      >
                                        <Sparkles className="w-3 h-3 shrink-0 mt-0.5" />
                                        <span className="leading-tight">{relatedFaq.question}</span>
                                      </button>
                                    );
                                  })}
                                </div>
                              );
                            })()}
                          </div>

                          {/* Lead Gen Box Integration */}
                          {msg.leadGenResult && !isLoading && (
                            <div className="mt-1 w-full flex">
                              <LeadGenBox onClick={() => setIsOfferFormOpen(true)} isLatestBanner={idx === lastLeadGenIndex} />
                            </div>
                          )}
                        </div>
                      )
                    })}


                  </div>

                  {/* Suggested Smart FAQs */}
                  <AnimatePresence>
                    {suggestedQIds.length > 0 && !isLoading && (
                      <motion.div 
                        initial={{ opacity: 0, y: 10, height: 0 }} 
                        animate={{ opacity: 1, y: 0, height: 'auto' }} 
                        exit={{ opacity: 0, y: 10, height: 0 }}
                        className="shrink-0 px-3 md:px-4 pb-3 overflow-hidden"
                      >
                        <div className="flex items-center justify-between pb-1.5">
                          <span className="text-xs text-slate-400 font-medium">Questions about this page</span>
                          <button type="button" onClick={shuffleQuestions} className="text-xs text-slate-400 hover:text-amber-400 transition-colors flex items-center gap-1 py-1 cursor-pointer">
                            <Shuffle className="w-3 h-3" /> More
                          </button>
                        </div>
                        <div className="flex flex-col items-start gap-1.5">
                          {suggestedQIds.map((id) => (
                            <button
                              key={id}
                              type="button"
                              onClick={() => answerQuestion(id)}
                              className="text-left text-[13px] leading-snug text-amber-400 border border-amber-500/30 bg-amber-500/10 hover:bg-amber-500/20 px-3 py-2 rounded-2xl transition-colors font-medium flex items-start gap-1.5 cursor-pointer"
                            >
                              <Sparkles className="w-3 h-3 mt-0.5 shrink-0" />
                              {ALL_FAQS[id].question}
                            </button>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Input Area */}
                  <div className="shrink-0 p-3 md:p-4 bg-slate-900 border-t border-white/10">
                    <form onSubmit={handleSubmit} data-saathi-skip className="relative flex items-center gap-2">
                      {suggestedQIds.length === 0 && !isLoading && (
                        <button
                          type="button"
                          onClick={shuffleQuestions}
                          className="w-11 h-11 shrink-0 flex items-center justify-center text-amber-500 border border-slate-700 rounded-full hover:bg-amber-500/10 transition-colors"
                          title="Questions about this page"
                          aria-label="Show questions about this page"
                        >
                          <Sparkles className="w-4 h-4" />
                        </button>
                      )}
                      <input
                        ref={inputRef}
                        type="text"
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        placeholder="Ask about a floor, a wall or a price"
                        aria-label="Your question"
                        maxLength={500}
                        disabled={isLoading}
                        className="w-full bg-slate-800/50 text-white text-base md:text-sm border border-slate-700 rounded-full py-3 pl-4 pr-12 focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500/50 transition-all placeholder:text-slate-500 disabled:opacity-50"
                      />
                      <button
                        type="submit"
                        disabled={!input.trim() || isLoading}
                        aria-label="Send"
                        className="absolute right-1.5 p-2.5 bg-amber-600 text-white rounded-full hover:bg-amber-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <Send className="w-4 h-4" />
                      </button>
                    </form>
                  </div>
                </>
              ) : (
                <div className="flex-1 overflow-y-auto min-h-0 scrollbar-hide overscroll-contain bg-slate-950 p-4" data-lenis-prevent="true" data-saathi-skip>
                  <VisualQuizFunnel onQuizComplete={handleQuizComplete} />
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {!isOpen && (
          <div className="relative flex items-center justify-center group">

            {/* Proactive Tooltip Loop */}
            <div
              className={`absolute right-16 bottom-2 bg-slate-800 text-slate-200 text-xs font-medium py-2 px-3 rounded-xl border border-amber-500/30 shadow-2xl whitespace-nowrap transition-all duration-500 ${showTooltip ? "opacity-100 translate-x-0" : "opacity-0 translate-x-4 pointer-events-none"
                }`}
            >
              {currentHooksList[currentHookIndex]}
              {/* Inner Triangle (Background) */}
              <div className="absolute top-1/2 -right-1.5 -translate-y-1/2 w-0 h-0 border-t-[6px] border-t-transparent border-l-[6px] border-l-slate-800 border-b-[6px] border-b-transparent z-10"></div>
              {/* Outer Triangle (Border) */}
              <div className="absolute top-1/2 -right-[7px] -translate-y-1/2 w-0 h-0 border-t-[7px] border-t-transparent border-l-[7px] border-l-amber-500/30 border-b-[7px] border-b-transparent"></div>
            </div>

            <motion.button
              key="fab"
              onClick={() => setIsOpen(true)}
              aria-label="Chat with goals-ai"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="w-14 h-14 rounded-full flex items-center justify-center relative z-20 shadow-[0_10px_30px_rgba(0,0,0,0.3)] bg-slate-900"
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                className="relative z-30 w-full h-full rounded-full overflow-hidden"
              >
                <Image src="/images/goals-ai.jpg" alt="" fill sizes="56px" className="object-cover scale-125" />
              </motion.div>
            </motion.button>

          </div>
        )}
      </AnimatePresence>
    </div>
  );
}