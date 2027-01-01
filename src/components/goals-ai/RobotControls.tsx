"use client";

import { useSyncExternalStore } from 'react';
import { Footprints, MapPin, Minimize2 } from 'lucide-react';

interface Robot {
  follow: boolean;
  small: boolean;
  touch: boolean;
  setFollow(on: boolean): boolean;
  setSmall(on: boolean): void;
}
const robot = () => (window as unknown as { Saathi?: { now?: Robot } }).Saathi?.now;
const ON = 'goals-ai:robot';
const subscribe = (run: () => void) => {
  window.addEventListener(ON, run);
  return () => window.removeEventListener(ON, run);
};
const read = () => {
  if (!document.documentElement.classList.contains('golu-on')) return 'off';
  const now = robot();
  return now ? `${now.small ? 'small' : 'big'} ${now.follow ? 'walk' : 'sit'} ${now.touch ? 'touch' : 'mouse'}` : 'off';
};

/** Two buttons in the chat header: should the robot walk with the cursor or stay in its corner, and make it small. */
export default function RobotControls({ className }: { className: string }) {
  const state = useSyncExternalStore(subscribe, read, () => 'off');
  if (state === 'off') return null;
  const walks = state.includes('walk');
  const small = state.includes('small');
  const change = (run: (now: Robot) => void) => () => {
    const now = robot();
    if (now) run(now);
    window.dispatchEvent(new Event(ON));
  };
  const walkLabel = walks ? 'Robot: stay in the corner' : 'Robot: walk with my cursor';
  const sizeLabel = small ? 'Robot: bring it back' : 'Robot: make it a small button';

  return (
    <>
      {state.includes('mouse') && !small && (
        <button type="button" onClick={change((now) => now.setFollow(!walks))} className={className} title={walkLabel} aria-label={walkLabel}>
          {walks ? <MapPin className="w-4 h-4" /> : <Footprints className="w-4 h-4" />}
        </button>
      )}
      <button type="button" onClick={change((now) => now.setSmall(!small))} className={className} title={sizeLabel} aria-label={sizeLabel} aria-pressed={small}>
        <Minimize2 className="w-4 h-4" />
      </button>
    </>
  );
}
