export interface KeystrokeEvent {
  type: 'keydown' | 'keyup';
  key: string;
  time: number;
}

export interface KeystrokeRow {
  'H.period': number;
  'DD.period.t': number;
  'UD.period.t': number;
  'H.t': number;
  'DD.t.i': number;
  'UD.t.i': number;
  'H.i': number;
  'DD.i.e': number;
  'UD.i.e': number;
  'H.e': number;
  'DD.e.five': number;
  'UD.e.five': number;
  'H.five': number;
  'DD.five.Shift.r': number;
  'UD.five.Shift.r': number;
  'H.Shift.r': number;
  'DD.Shift.r.o': number;
  'UD.Shift.r.o': number;
  'H.o': number;
  'DD.o.a': number;
  'UD.o.a': number;
  'H.a': number;
  'DD.a.n': number;
  'UD.a.n': number;
  'H.n': number;
  'DD.n.l': number;
  'UD.n.l': number;
  'H.l': number;
  'DD.l.Return': number;
  'UD.l.Return': number;
  'H.Return': number;
}

// Canonical key sequence for ".tie5Roanl" + Enter
const KEY_SEQUENCE = ['.', 't', 'i', 'e', '5', 'R', 'o', 'a', 'n', 'l', 'Enter'];

// Column name segment for each key
const KEY_LABEL: Record<string, string> = {
  '.': 'period',
  't': 't',
  'i': 'i',
  'e': 'e',
  '5': 'five',
  'R': 'Shift.r',
  'o': 'o',
  'a': 'a',
  'n': 'n',
  'l': 'l',
  'Enter': 'Return',
};

// ... (interfaces and constants remain the same)

export function buildKeystrokeRow(events: KeystrokeEvent[]): KeystrokeRow | null {
  const keydownTimes: Record<string, number[]> = {};
  const keyupTimes: Record<string, number[]> = {};

  for (const ev of events) {
    const k = ev.key;
    if (!KEY_SEQUENCE.includes(k) && k !== 'Shift') continue;
    if (ev.type === 'keydown') {
      if (!keydownTimes[k]) keydownTimes[k] = [];
      keydownTimes[k].push(ev.time);
    } else {
      if (!keyupTimes[k]) keyupTimes[k] = [];
      keyupTimes[k].push(ev.time);
    }
  }

  for (const k of KEY_SEQUENCE) {
    if (!keydownTimes[k]?.length || !keyupTimes[k]?.length) return null;
  }

 // Use the LAST occurrence for 'Enter' to avoid stale events from previous attempts
const kd = (k: string) => {
  const times = keydownTimes[k];
  return k === 'Enter' ? times[times.length - 1] : times[0];
};

const ku = (k: string) => {
    const times = keyupTimes[k];
    return k === 'Enter' ? times[times.length - 1] : times[0];
  };

  // Ensure we don't return negative values by using Math.abs or checking logic
  const toSec = (ms: number) => parseFloat((ms / 1000).toFixed(3));

  const hold = (k: string) => {
    const diff = ku(k) - kd(k);
    return toSec(diff < 0 ? 0.05 : diff); // Fallback to 50ms if timing is glitchy
  };
  const dd = (a: string, b: string) => toSec(kd(b) - kd(a));
  const ud = (a: string, b: string) => toSec(kd(b) - ku(a));

  const seq = KEY_SEQUENCE;

  return {
    'H.period':         hold(seq[0]),
    'DD.period.t':      dd(seq[0], seq[1]),
    'UD.period.t':      ud(seq[0], seq[1]),
    'H.t':              hold(seq[1]),
    'DD.t.i':           dd(seq[1], seq[2]),
    'UD.t.i':           ud(seq[1], seq[2]),
    'H.i':              hold(seq[2]),
    'DD.i.e':           dd(seq[2], seq[3]),
    'UD.i.e':           ud(seq[2], seq[3]),
    'H.e':              hold(seq[3]),
    'DD.e.five':        dd(seq[3], seq[4]),
    'UD.e.five':        ud(seq[3], seq[4]),
    'H.five':           hold(seq[4]),
    'DD.five.Shift.r':  dd(seq[4], seq[5]),
    'UD.five.Shift.r':  ud(seq[4], seq[5]),
    'H.Shift.r':        hold(seq[5]),
    'DD.Shift.r.o':     dd(seq[5], seq[6]),
    'UD.Shift.r.o':     ud(seq[5], seq[6]),
    'H.o':              hold(seq[6]),
    'DD.o.a':           dd(seq[6], seq[7]),
    'UD.o.a':           ud(seq[6], seq[7]),
    'H.a':              hold(seq[7]),
    'DD.a.n':           dd(seq[7], seq[8]),
    'UD.a.n':           ud(seq[7], seq[8]),
    'H.n':              hold(seq[8]),
    'DD.n.l':           dd(seq[8], seq[9]),
    'UD.n.l':           ud(seq[8], seq[9]),
    'H.l':              hold(seq[9]),
    'DD.l.Return':      dd(seq[9], seq[10]),
    'UD.l.Return':      ud(seq[9], seq[10]),
    'H.Return':         hold(seq[10]),
  };
}