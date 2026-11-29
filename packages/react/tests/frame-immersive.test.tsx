import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import axe from 'axe-core';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { NexFrame, NexProvider } from '@nexfluid/react';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
beforeEach(() => { container = document.createElement('div'); document.body.append(container); root = createRoot(container); });
afterEach(() => { act(() => root.unmount()); container.remove(); });

/** Una superficie de trabajo con su propio botón de navegación y un estado que no debe perderse. */
function Workspace({ onMount }: { onMount: () => void }) {
  const [count, setCount] = useState(0);
  useState(() => { onMount(); return null; });
  return <div>
    <button type="button" data-testid="count" onClick={() => setCount((c) => c + 1)}>{count}</button>
    <input data-testid="editor" aria-label="Editor" defaultValue="" />
  </div>;
}

function Shell({ onMount, initial = false }: { onMount: () => void; initial?: boolean }) {
  const [open, setOpen] = useState(initial);
  return <NexProvider reducedMotion="reduce">
    <NexFrame nested height={600} variant="flush" navigationMode="immersive" navigationOpen={open} onNavigationOpenChange={setOpen}
      navigation={<nav><a href="#inicio">Inicio</a></nav>} navigationLabel="Navegación de prueba">
      <button type="button" data-testid="toggle" data-nx-navigation-toggle="" aria-expanded={open} onClick={() => setOpen(!open)}>Menú</button>
      <Workspace onMount={onMount} />
    </NexFrame>
  </NexProvider>;
}

const frame = () => container.querySelector<HTMLElement>('.nx-frame')!;
const navigation = () => container.querySelector<HTMLElement>('.nx-frame__navigation')!;
const click = (el: Element) => act(() => { el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); (el as HTMLElement).click(); });

describe('NexFrame · navigationMode="immersive"', () => {
  it('sin contenido superior no pinta barra; la navegación empieza retraída, inerte y fuera de la rejilla', () => {
    act(() => root.render(<Shell onMount={() => undefined} />));
    expect(frame().dataset.nxNavigation).toBe('immersive');
    expect(frame().hasAttribute('data-nx-topless')).toBe(true);
    expect(container.querySelector('.nx-frame__top')!.hasAttribute('data-empty')).toBe(true);
    expect(navigation().hasAttribute('inert')).toBe(true);
    expect(navigation().getAttribute('aria-hidden')).toBe('true');
    const layout = container.querySelector<HTMLElement>('.nx-frame__layout')!;
    expect(layout.style.getPropertyValue('--nx-frame-areas')).not.toContain('nav');
  });

  it('abrir y cerrar no remonta el lienzo ni pierde su estado', () => {
    let mounts = 0;
    act(() => root.render(<Shell onMount={() => { mounts += 1; }} />));
    const count = container.querySelector<HTMLButtonElement>('[data-testid="count"]')!;
    const editor = container.querySelector<HTMLInputElement>('[data-testid="editor"]')!;
    act(() => { count.click(); count.click(); });
    editor.value = 'sin guardar';
    click(container.querySelector('[data-testid="toggle"]')!);
    expect(frame().hasAttribute('data-nx-navigation-revealed')).toBe(true);
    expect(navigation().hasAttribute('inert')).toBe(false);
    expect(container.querySelector<HTMLElement>('.nx-frame__layout')!.style.getPropertyValue('--nx-frame-areas')).toContain('nav');
    expect(document.activeElement).toBe(navigation());
    click(container.querySelector('[data-testid="toggle"]')!);
    expect(frame().hasAttribute('data-nx-navigation-revealed')).toBe(false);
    expect(mounts).toBe(1);
    expect(container.querySelector('[data-testid="count"]')).toBe(count);
    expect(count.textContent).toBe('2');
    expect(editor.value).toBe('sin guardar');
  });

  it('Escape la retrae y devuelve el foco a quien lo tenía', () => {
    act(() => root.render(<Shell onMount={() => undefined} />));
    const toggle = container.querySelector<HTMLButtonElement>('[data-testid="toggle"]')!;
    toggle.focus();
    click(toggle);
    expect(document.activeElement).toBe(navigation());
    act(() => { navigation().dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); });
    expect(frame().hasAttribute('data-nx-navigation-revealed')).toBe(false);
    expect(document.activeElement).toBe(toggle);
  });

  it('pulsar fuera de la navegación o seguir un enlace la retrae; dentro, no', () => {
    act(() => root.render(<Shell onMount={() => undefined} initial />));
    act(() => { navigation().dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); });
    expect(frame().hasAttribute('data-nx-navigation-revealed')).toBe(true);
    act(() => { container.querySelector('[data-testid="editor"]')!.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); });
    expect(frame().hasAttribute('data-nx-navigation-revealed')).toBe(false);

    act(() => root.render(<Shell key="otra" onMount={() => undefined} initial />));
    const link = container.querySelector<HTMLAnchorElement>('.nx-frame__navigation a')!;
    act(() => link.click());
    expect(frame().hasAttribute('data-nx-navigation-revealed')).toBe(false);
  });

  it('con barra superior, el botón del propio marco controla la navegación inmersiva', () => {
    function WithTop() {
      const [open, setOpen] = useState(false);
      return <NexProvider reducedMotion="reduce">
        <NexFrame nested height={500} navigationMode="immersive" navigationOpen={open} onNavigationOpenChange={setOpen}
          identity={<span>Marca</span>} navigation={<nav>Destinos</nav>} navigationLabel="Navegación">
          <p>Lienzo</p>
        </NexFrame>
      </NexProvider>;
    }
    act(() => root.render(<WithTop />));
    expect(frame().hasAttribute('data-nx-topless')).toBe(false);
    const toggle = container.querySelector<HTMLButtonElement>('.nx-frame__top [data-region="navigation"]')!;
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(toggle.getAttribute('aria-label')).toBe('Ocultar navegación');
  });

  it('persistente (por defecto) no cambia: sin atributos inmersivos y con columna de navegación', () => {
    act(() => root.render(<NexProvider reducedMotion="reduce"><NexFrame nested height={500} navigation={<nav>Destinos</nav>}><p>Lienzo</p></NexFrame></NexProvider>));
    expect(frame().hasAttribute('data-nx-navigation')).toBe(false);
    expect(navigation().hasAttribute('inert')).toBe(false);
    expect(container.querySelector('.nx-frame__top')!.hasAttribute('data-empty')).toBe(false);
  });

  it('sin infracciones de accesibilidad abierta y cerrada', async () => {
    act(() => root.render(<Shell onMount={() => undefined} />));
    expect((await axe.run(container)).violations).toEqual([]);
    click(container.querySelector('[data-testid="toggle"]')!);
    expect((await axe.run(container)).violations).toEqual([]);
  });
});
