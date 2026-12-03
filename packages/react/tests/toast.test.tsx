import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import axe from 'axe-core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NexToaster, dismissNexToast, nexToast } from '@nexfluid/react';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  vi.useFakeTimers();
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
});
afterEach(() => {
  vi.useFakeTimers();
  act(() => { dismissNexToast(); vi.runAllTimers(); });
  act(() => root.unmount());
  container.remove();
  vi.useRealTimers();
});

const render = (node: React.ReactNode) => act(() => root.render(node));
const toasts = () => Array.from(container.querySelectorAll<HTMLElement>('.nx-toast'));
const advance = (ms: number) => act(() => { vi.advanceTimersByTime(ms); });

describe('NexToaster', () => {
  it('muestra un aviso con su rol y lo quita solo cuando pasa su tiempo', () => {
    render(<NexToaster placement="bottom-start" />);
    expect(container.querySelector<HTMLElement>('.nx-toaster')!.hidden).toBe(true);
    act(() => { nexToast({ tone: 'success', title: 'Venta registrada', description: '$350.00' }); });
    const region = container.querySelector<HTMLElement>('.nx-toaster')!;
    expect(region.hidden).toBe(false);
    expect(region.dataset.placement).toBe('bottom-start');
    expect(region.getAttribute('aria-label')).toBe('Notificaciones');
    expect(container.querySelector('[role="status"]')!.textContent).toContain('Venta registrada');
    advance(3900);
    expect(toasts()).toHaveLength(1);
    advance(200);
    expect(toasts()[0]!.dataset.state).toBe('leaving');
    advance(300);
    expect(toasts()).toHaveLength(0);
  });

  it('un error es role="alert" y se queda hasta cerrarlo', () => {
    render(<NexToaster closeLabel="Cerrar aviso" />);
    act(() => { nexToast({ tone: 'danger', title: 'No se pudo imprimir' }); });
    expect(container.querySelector('[role="alert"]')).not.toBeNull();
    advance(60_000);
    expect(toasts()).toHaveLength(1);
    act(() => { container.querySelector<HTMLButtonElement>('button[aria-label="Cerrar aviso"]')!.click(); });
    advance(300);
    expect(toasts()).toHaveLength(0);
  });

  it('se pausa con el puntero encima y sigue donde quedó', () => {
    render(<NexToaster />);
    act(() => { nexToast({ title: 'Hola', duration: 1000 }); });
    advance(600);
    const region = container.querySelector<HTMLElement>('.nx-toaster')!;
    act(() => { region.dispatchEvent(new PointerEvent('pointerover', { bubbles: true })); });
    act(() => { region.dispatchEvent(new FocusEvent('focusin', { bubbles: true })); });
    advance(5000);
    expect(toasts()[0]!.dataset.state).toBe('open');
    act(() => { region.dispatchEvent(new FocusEvent('focusout', { bubbles: true })); });
    advance(300);
    expect(toasts()[0]!.dataset.state).toBe('open');
    advance(200);
    expect(toasts()[0]!.dataset.state).toBe('leaving');
  });

  it('apila: el más nuevo al frente, respeta el límite y reemplaza por id', () => {
    render(<NexToaster limit={3} />);
    act(() => { for (const n of [1, 2, 3, 4]) nexToast({ title: `Aviso ${n}`, duration: 0 }); });
    advance(300);
    const live = toasts();
    expect(live).toHaveLength(3);
    expect(live[0]!.dataset.front).toBe('true');
    expect(live[0]!.textContent).toContain('Aviso 4');
    expect(live.map((t) => t.textContent)).not.toContain('Aviso 1');
    act(() => { nexToast({ id: 'guardar', title: 'Guardando…', duration: 0 }); });
    act(() => { nexToast({ id: 'guardar', tone: 'success', title: 'Guardado', duration: 0 }); });
    advance(300);
    const guardar = toasts().filter((t) => t.textContent?.includes('Guard'));
    expect(guardar).toHaveLength(1);
    expect(guardar[0]!.dataset.nxTone).toBe('success');
  });

  it('una acción se ejecuta y cierra el aviso', () => {
    const hecho = vi.fn();
    render(<NexToaster />);
    act(() => { nexToast({ title: 'Venta registrada', action: { label: 'Ver', onClick: hecho } }); });
    act(() => { Array.from(container.querySelectorAll('button')).find((b) => b.textContent === 'Ver')!.click(); });
    expect(hecho).toHaveBeenCalledOnce();
    expect(toasts()[0]!.dataset.state).toBe('leaving');
  });

  it('sin violaciones de accesibilidad', async () => {
    vi.useRealTimers();
    render(<NexToaster />);
    act(() => { nexToast({ tone: 'warning', title: 'Poco cambio', description: 'Quedan $40', action: { label: 'Ver', onClick: () => {} } }); });
    const result = await axe.run(container, { rules: { 'color-contrast': { enabled: false }, region: { enabled: false } } });
    expect(result.violations.map((v) => v.id)).toEqual([]);
  });
});

describe('NexToaster · icono', () => {
  it('usa el del tono, otro de NexIcon, un nodo propio o ninguno', () => {
    vi.useFakeTimers();
    const div = document.createElement('div');
    document.body.append(div);
    const r = createRoot(div);
    act(() => r.render(<NexToaster />));
    act(() => {
      nexToast({ id: 'a', title: 'Tono', tone: 'success', duration: 0 });
      nexToast({ id: 'b', title: 'Otro', icon: 'bell', duration: 0 });
      nexToast({ id: 'c', title: 'Propio', icon: <b className="mio">$</b>, duration: 0 });
      nexToast({ id: 'd', title: 'Ninguno', icon: null, duration: 0 });
    });
    const de = (t: string) => Array.from(div.querySelectorAll<HTMLElement>('.nx-toast')).find((e) => e.textContent?.includes(t))!;
    expect(de('Tono').querySelector('.nx-toast__icon svg')).not.toBeNull();
    expect(de('Otro').querySelector('.nx-toast__icon svg')).not.toBeNull();
    expect(de('Propio').querySelector('.nx-toast__icon .mio')).not.toBeNull();
    expect(de('Ninguno').querySelector('.nx-toast__icon')).toBeNull();
    act(() => { dismissNexToast(); vi.runAllTimers(); });
    act(() => r.unmount());
    div.remove();
  });
});
