import { StrictMode, act, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MotionPreference } from '@nexfluid/core';
import { NexProvider, useNex } from '@nexfluid/react';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const listeners = new Set<() => void>();
let matches = false;
let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  listeners.clear();
  matches = false;
  vi.stubGlobal('matchMedia', () => ({
    get matches() { return matches; },
    addEventListener: (_: string, l: () => void) => listeners.add(l),
    removeEventListener: (_: string, l: () => void) => listeners.delete(l),
  }));
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
});

function mount(strict: boolean) {
  let pref: MotionPreference | null = null;
  function Probe() {
    pref = useNex().preference;
    return null;
  }
  const tree: ReactNode = <NexProvider reducedMotion="system"><Probe /></NexProvider>;
  act(() => root.render(strict ? <StrictMode>{tree}</StrictMode> : tree));
  return () => pref;
}

describe('NexProvider: preferencia de movimiento', () => {
  for (const strict of [false, true]) {
    it(`sigue a prefers-reduced-motion ${strict ? 'con' : 'sin'} StrictMode`, () => {
      const pref = mount(strict);
      const seen: boolean[] = [];
      const stop = pref()!.subscribe((r) => seen.push(r));
      matches = true;
      for (const l of [...listeners]) l();
      expect(pref()!.reduced).toBe(true);
      expect(seen).toEqual([true]);
      stop();
      expect(listeners.size).toBe(0);
    });
  }

  it('no deja listeners de matchMedia sin suscriptores', () => {
    const pref = mount(true);
    expect(pref()!.reduced).toBe(false);
    expect(listeners.size).toBe(0);
  });
});
