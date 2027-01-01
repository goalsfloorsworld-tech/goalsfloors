/**
 * How the chat window and the 3D robot talk to each other. Neither needs the other to work.
 *
 * goals-ai:open   -> the chat. Opens the window, and asks or answers something if given
 * goals-ai:close  -> the chat
 * goals-ai:tour   -> the robot. Starts the tour
 * goals-ai:answered -> the chat. The robot answered a prewritten question itself, so the chat keeps it too
 * goals-ai:state  -> the robot. What the chat is doing, so the robot can react
 */
export interface OpenChat {
  question?: string; // goes to the live AI
  faqId?: string; // a prewritten question, answered at once
  quiz?: boolean;
}
export type ChatState = { state: 'thinking' | 'talking' | 'done' | 'error'; seconds?: number };

interface Events {
  open: OpenChat;
  close: undefined;
  tour: undefined;
  answered: { faqId: string };
  state: ChatState;
}

export function send<K extends keyof Events>(name: K, detail?: Events[K]) {
  window.dispatchEvent(new CustomEvent(`goals-ai:${name}`, { detail }));
}

export function listen<K extends keyof Events>(name: K, run: (detail: Events[K]) => void) {
  const handler = (event: Event) => run((event as CustomEvent<Events[K]>).detail);
  window.addEventListener(`goals-ai:${name}`, handler);
  return () => window.removeEventListener(`goals-ai:${name}`, handler);
}

/** The place in the chat header where the robot sits. */
export const SEAT = '[data-goals-ai-seat]';
