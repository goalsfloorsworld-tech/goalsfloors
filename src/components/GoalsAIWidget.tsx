"use client";

import { useState, useRef, useEffect, useCallback, useMemo, type CSSProperties } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { RotateCcw, Send, Sparkles, X, ArrowLeft } from "lucide-react";
import knowledgeBase from "../../goalsfloors-ai/KNOWLEDGE_BASE.json";
import VisualQuizFunnel from "./VisualQuizFunnel";
import LeadGenBox from "./LeadGenBox";
import LeadCaptureForm from "./LeadCaptureForm";
import MessageText from "./goals-ai/MessageText";
import RobotControls from "./goals-ai/RobotControls";
import { listen, send } from "./goals-ai/bridge";
import { processSSEStream } from '@/lib/chat/chatUtils';
import { ALL_FAQS, closestQuestion, pickQuestions, productIn, questionsFor, THINKING_TIME } from '@/lib/chat/pageQuestions';

// The look of the chat window. The quiz, the offer form and the offer card inside it use these too
const LOOK = {
  '--ga-main': '#b84a00', // header, your own words, main buttons
  '--ga-tint': '#f6e7de', // soft buttons
  '--ga-soft': '#f4f0f3', // its words
  '--ga-ink': '#211a26',
  '--ga-muted': '#6d6272',
  '--ga-line': '#eae3ea',
} as CSSProperties;
const ICON_BUTTON = "w-10 h-10 md:w-11 md:h-11 flex items-center justify-center rounded-full text-white hover:bg-white/20 transition-colors focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-white";
const FOCUS = "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[var(--ga-main)]";
const CHIP = `min-h-9 px-[13px] py-1.5 rounded-[18px] bg-[var(--ga-tint)] text-[var(--ga-ink)] text-sm leading-snug font-semibold text-left cursor-pointer transition-colors hover:bg-[var(--ga-main)] hover:text-white ${FOCUS}`;
const CHIP_MAIN = `min-h-9 px-[13px] py-1.5 rounded-[18px] bg-[var(--ga-main)] text-white text-sm leading-snug font-semibold text-left cursor-pointer transition hover:brightness-110 ${FOCUS}`;
const SMALL_TITLE = "text-[13px] text-[var(--ga-muted)]";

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

const QUIZ_MARK = '[ACTION:TRIGGER_QUIZ]'; // where it stands in an answer, the quiz is offered

const GREETING: Message = {
  role: "assistant",
  content: "Hello! I'm Goals AI, your Goals Floors consultant. Ask me about a floor, a wall, a price or your whole project.\n\n" + QUIZ_MARK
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
    }, 35);
    typing.current = { stop: finish };
    send('state', { state: 'talking', seconds: Math.min(8, 1 + words.length * 0.035) });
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

    // A moment of thinking, so the answer reads as a reply
    setTimeout(() => {
      setIsLoading(false);
      typeOut(faq.answer, [...unclicked, ...more].slice(0, 4));
    }, THINKING_TIME);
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
      // The robot answered this one in its own bubble. It stays readable here
      listen('answered', ({ faqId }) => {
        const faq = ALL_FAQS[faqId];
        if (!faq) return;
        setAskedQuestionIds((prev) => [...prev, faqId]);
        setMessages((prev) => [...prev, { role: "user", content: faq.question }, { role: "assistant", content: faq.answer }]);
      }),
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
            aria-label="Goals AI chat"
            style={LOOK}
            className="absolute bottom-[-8px] md:bottom-2 right-[-8px] md:right-0 w-[calc(100vw-16px)] md:w-[440px] lg:w-[480px] h-[calc(100dvh-76px)] md:h-[calc(100dvh-64px)] md:max-h-[820px] z-20 flex flex-col"
          >
            <div className="flex-1 min-h-0 flex flex-col overflow-hidden rounded-[22px] bg-white text-[var(--ga-ink)] text-[15px] leading-[1.45] shadow-[0_14px_50px_rgba(33,20,40,0.28)] [color-scheme:light]">
              {/* Header */}
              <div className="shrink-0 bg-[var(--ga-main)] text-white pl-3 pr-1.5 md:pl-4 md:pr-2 py-2 flex items-center justify-between gap-1">
                <div className="flex items-center gap-3 min-w-0">
                  {/* The 3D robot sits here while the chat is open. Without it, its picture stays */}
                  <div data-goals-ai-seat className="group/seat w-16 h-14 shrink-0 relative">
                    <div className="absolute inset-y-0.5 left-1 w-[52px] rounded-full overflow-hidden transition-opacity group-data-[saathi-here]/seat:opacity-0">
                      <Image src="/images/goals-ai.jpg" alt="" fill sizes="52px" className="object-cover scale-125" />
                    </div>
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-white font-bold text-[17px] leading-tight">Goals AI</h3>
                    <p className="text-white/90 text-[13px] leading-snug truncate">
                      {isQuizMode ? "Product match quiz" : isOfferFormOpen ? "Your offer" : "Goals Floors consultant"}
                    </p>
                  </div>
                </div>
                <div className="flex items-center shrink-0">
                  {(isQuizMode || isOfferFormOpen) && (
                    <button
                      type="button"
                      onClick={() => { setIsQuizMode(false); setIsOfferFormOpen(false); }}
                      className={ICON_BUTTON}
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
                <div className="flex-1 min-h-0 overflow-hidden">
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
                    className="flex-1 overflow-y-auto min-h-0 p-3.5 flex flex-col gap-[9px] overscroll-contain [scrollbar-width:thin]"
                    data-lenis-prevent="true"
                  >
                    {messages.map((msg, idx) => {
                      const lastLeadGenIndex = messages.reduce((lastIdx, m, i) => m.leadGenResult ? i : lastIdx, -1);
                      const newest = idx === messages.length - 1;
                      const related = msg.relatedQuestions?.filter((id) => ALL_FAQS[id] && !askedQuestionIds.includes(id)) || [];
                      return (
                        <div
                          key={idx}
                          className={`flex flex-col ${msg.role === "user" ? "items-end" : "items-start"} gap-[9px]`}
                        >
                          <span className="sr-only">{msg.role === "user" ? "You:" : "goals-ai:"}</span>
                          <div
                            className={`max-w-[88%] px-[13px] py-[9px] rounded-2xl break-words ${msg.role === "user" ? "bg-[var(--ga-main)] text-white rounded-ee-[5px]" : "bg-[var(--ga-soft)] rounded-es-[5px]"}`}
                          >
                            <MessageText text={msg.content.replaceAll(QUIZ_MARK, "").trim()} />
                            {isLoading && newest && msg.content === "" && (
                              <span className="flex gap-[5px] items-center h-[22px]" aria-label="Goals AI is thinking">
                                {[0, 0.16, 0.32].map((delay) => (
                                  <motion.span key={delay} animate={{ opacity: [0.25, 1, 0.25], y: [0, -3, 0] }} transition={{ repeat: Infinity, duration: 1.2, delay }} className="w-[7px] h-[7px] bg-[var(--ga-main)] rounded-full" />
                                ))}
                              </span>
                            )}
                          </div>

                          {/* Quiz and tour, on the message that offers them */}
                          {msg.content.includes(QUIZ_MARK) && !(isLoading && newest) && (
                            <div className={`flex flex-wrap gap-1.5 ${newest ? "" : "opacity-45 pointer-events-none"}`} inert={!newest}>
                              <button type="button" onClick={() => setIsQuizMode(true)} className={CHIP_MAIN}>Take the product match quiz</button>
                              {canTour && <button type="button" onClick={() => send('tour')} className={CHIP}>Show me around the site</button>}
                            </div>
                          )}

                          {related.length > 0 && (
                            <div className="flex flex-col items-start gap-1.5">
                              <span className={SMALL_TITLE}>Related questions</span>
                              {related.map((qId) => (
                                <button key={qId} type="button" onClick={() => answerQuestion(qId)} className={CHIP}>{ALL_FAQS[qId].question}</button>
                              ))}
                            </div>
                          )}

                          {/* Lead Gen Box Integration */}
                          {msg.leadGenResult && !isLoading && (
                            <div className="w-full flex">
                              <LeadGenBox onClick={() => setIsOfferFormOpen(true)} isLatestBanner={idx === lastLeadGenIndex} />
                            </div>
                          )}
                        </div>
                      )
                    })}

                    {/* Questions of the page that is open now */}
                    {suggestedQIds.length > 0 && !isLoading && (
                      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col items-start gap-1.5">
                        <span className={SMALL_TITLE}>Questions about this page</span>
                        {suggestedQIds.map((id) => (
                          <button key={id} type="button" onClick={() => answerQuestion(id)} className={CHIP}>{ALL_FAQS[id].question}</button>
                        ))}
                        <button type="button" onClick={shuffleQuestions} className={`min-h-9 px-2 text-sm font-semibold text-[#5d5262] rounded-[18px] cursor-pointer hover:bg-[var(--ga-tint)] hover:text-[var(--ga-ink)] ${FOCUS}`}>More</button>
                      </motion.div>
                    )}
                  </div>

                  {/* Input Area */}
                  <form onSubmit={handleSubmit} data-saathi-skip className="shrink-0 flex items-center gap-1.5 p-2.5 border-t border-[var(--ga-line)]">
                    {suggestedQIds.length === 0 && !isLoading && (
                      <button
                        type="button"
                        onClick={() => { atBottom.current = true; shuffleQuestions(); }}
                        className={`w-11 h-11 shrink-0 flex items-center justify-center rounded-full bg-[var(--ga-tint)] text-[var(--ga-main)] hover:bg-[var(--ga-main)] hover:text-white transition-colors ${FOCUS}`}
                        title="Questions about this page"
                        aria-label="Show questions about this page"
                      >
                        <Sparkles className="w-[18px] h-[18px]" />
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
                      className="flex-1 min-w-0 h-11 rounded-full border-[1.5px] border-[#d9cfd9] bg-white px-4 text-base text-[var(--ga-ink)] placeholder:text-[var(--ga-muted)] focus:outline-none focus:border-[var(--ga-main)] focus:ring-2 focus:ring-[var(--ga-main)]/25 disabled:opacity-60"
                    />
                    <button
                      type="submit"
                      disabled={!input.trim() || isLoading}
                      aria-label="Send"
                      className={`w-11 h-11 shrink-0 flex items-center justify-center rounded-full bg-[var(--ga-main)] text-white transition hover:brightness-110 disabled:opacity-45 disabled:cursor-not-allowed ${FOCUS}`}
                    >
                      <Send className="w-[18px] h-[18px]" />
                    </button>
                  </form>
                </>
              ) : (
                <div className="flex-1 overflow-y-auto min-h-0 overscroll-contain p-4 [scrollbar-width:thin]" data-lenis-prevent="true" data-saathi-skip>
                  <VisualQuizFunnel onQuizComplete={handleQuizComplete} />
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {!isOpen && (
          // on phones it stands above the WhatsApp button
          <div className="relative flex items-center justify-center group mb-[74px] md:mb-0">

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
              aria-label="Chat with Goals AI"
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