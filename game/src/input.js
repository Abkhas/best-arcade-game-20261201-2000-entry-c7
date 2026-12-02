// VOIDSLING VIII — input: thrust + steer on arrows/WASD, [B] BURST,
// [O] ORBIT LOCK, [F] FUEL BURN, [R] instant restart. Every control
// answers in the same frame it is pressed, and every control is printed
// on screen (the boss band lists them), so the mastery loop is meant to
// be learned and spent.

/** A fresh input state: nothing pressed. */
export function createInput() {
  return {
    up: false,
    left: false,
    right: false,
    down: false,
    burst: false,
    orbitLock: false,
    fuelBurn: false,
    restart: false,
  };
}

const KEYS = {
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowDown: 'down',
  KeyS: 'down',
  KeyB: 'burst',
  KeyO: 'orbitLock',
  KeyF: 'fuelBurn',
  KeyR: 'restart',
};

/** Bind a live input object to the window's keyboard. Returns an unbind function. */
export function bindInput(input, target = globalThis) {
  const down = (event) => {
    const field = KEYS[event.code];
    if (!field) return;
    event.preventDefault();
    input[field] = true;
  };
  const up = (event) => {
    const field = KEYS[event.code];
    if (!field) return;
    input[field] = false;
  };
  target.addEventListener('keydown', down);
  target.addEventListener('keyup', up);
  return () => {
    target.removeEventListener('keydown', down);
    target.removeEventListener('keyup', up);
  };
}

/** The on-screen control line, printed in the boss band and the pick screen. */
export const CONTROL_LINE = '[B] BURST 10 · [O] ORBIT LOCK 5 · [F] FUEL BURN 20 · [R] RESTART';
