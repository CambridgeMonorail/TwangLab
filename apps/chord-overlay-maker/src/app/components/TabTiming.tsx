import { useState } from 'react';

const preference = 'twanglab.tabLeadMs';
const offsets = Array.from({ length: 15 }, (_, index) => 180 - index * 20);

function readTiming() {
  try {
    const value = Number(localStorage.getItem(preference));
    return offsets.includes(value) ? value : 0;
  } catch {
    return 0;
  }
}

export function useTabTiming() {
  const [leadMs, setLeadMs] = useState(readTiming);
  function changeTiming(value: number) {
    setLeadMs(value);
    try {
      localStorage.setItem(preference, String(value));
    } catch {
      // The live control still works if browser storage is unavailable.
    }
  }
  return { leadMs, changeTiming };
}

export function TabTiming({ leadMs, changeTiming }: ReturnType<typeof useTabTiming>) {
  return (
    <label className="flex flex-wrap items-center gap-2">
      Tab timing
      <select className="rounded border bg-background p-2" value={leadMs}
        onChange={event => changeTiming(Number(event.target.value))}>
        {offsets.map(ms => (
          <option key={ms} value={ms}>
            {ms === 0 ? 'Original' : Math.abs(ms) + ' ms ' + (ms > 0 ? 'earlier' : 'later')}
          </option>
        ))}
      </select>
    </label>
  );
}
