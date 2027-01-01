import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import axe from 'axe-core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NexButton, NexIcon, NexRibbon, NexSegmented, type NexRibbonCommand, type NexRibbonProps, type NexRibbonState, type NexRibbonTab } from '@nexfluid/react';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
beforeEach(() => { container = document.createElement('div'); document.body.append(container); root = createRoot(container); });
afterEach(() => { act(() => root.unmount()); container.remove(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

const all = (sel: string, from: ParentNode = document) => [...from.querySelectorAll<HTMLElement>(sel)];
const name = (el: Element) => el.getAttribute('aria-label') ?? el.textContent ?? '';
const byName = (role: string, label: string) => all(role === 'button' ? 'button:not([role])' : `[role="${role}"]`).find((el) => !el.closest('[inert]') && name(el) === label)!;
const click = (el: Element) => act(() => { (el as HTMLElement).click(); });
const key = (el: Element, k: string, init: KeyboardEventInit = {}) => {
  const event = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...init });
  act(() => { el.dispatchEvent(event); });
  return event;
};
const mouseDown = (el: Element) => {
  const event = new MouseEvent('mousedown', { bubbles: true, cancelable: true });
  act(() => { el.dispatchEvent(event); });
  return event;
};
async function violations() {
  const r = await axe.run(document.body, { rules: { 'color-contrast': { enabled: false }, region: { enabled: false } } });
  return r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`);
}

const TABS: NexRibbonTab[] = [
  {
    id: 'home', label: 'Inicio', context: 'Texto', groups: [
      { id: 'format', label: 'Formato', commands: ['bold', 'italic', 'link'] },
      { id: 'view', label: 'Edición', kind: 'segmented', commands: ['visual', 'source'] },
    ],
  },
  {
    id: 'insert', label: 'Insertar', groups: [
      { id: 'blocks', label: 'Bloques', commands: ['image'] },
      { id: 'style', label: 'Estilo', kind: 'select', commands: ['academic', 'plain'] },
      { id: 'run', label: 'Ejecución', kind: 'split', commands: ['run', 'runAll'] },
      { id: 'extras', label: 'Extras', kind: 'menu', commands: ['captions'] },
    ],
  },
  // Ninguno de sus comandos existe: no se pinta.
  { id: 'data', label: 'Datos', groups: [{ id: 'db', label: 'Base de datos', commands: ['query'] }] },
];

const run = vi.fn();
const command = (label: string, extra: Partial<NexRibbonCommand> = {}): NexRibbonCommand => ({ label, run: () => run(label), ...extra });
const COMMANDS = (): Record<string, NexRibbonCommand> => ({
  bold: command('Negrita', { icon: <b>B</b>, iconOnly: true, shortcut: 'Ctrl+B', active: true }),
  italic: command('Cursiva', { icon: <i>I</i>, iconOnly: true, active: 'mixed' }),
  link: command('Enlace', { icon: <NexIcon name="external" />, disabled: true, reason: 'Selecciona un texto' }),
  visual: command('Visual', { active: true }),
  source: command('Fuente', { active: false }),
  image: command('Insertar imagen', { short: 'Imagen', icon: <NexIcon name="file" /> }),
  academic: command('Académico', { active: true }),
  plain: command('Sencillo', { active: false }),
  run: command('Ejecutar bloque'),
  runAll: command('Ejecutar todo'),
  captions: command('Con pies', { active: false }),
});

function Demo(props: Partial<NexRibbonProps>) {
  return <NexRibbon label="Herramientas" tabs={TABS} commands={COMMANDS()} {...props} />;
}
const render = (props: Partial<NexRibbonProps> = {}) => act(() => root.render(<Demo {...props} />));
const ribbon = () => all('.nx-ribbon')[0]!;
const narrow = (matches: boolean) => vi.stubGlobal('matchMedia', (query: string) => ({
  matches: query.includes('max-width') && matches, media: query, addEventListener: () => undefined, removeEventListener: () => undefined,
}));

describe('NexRibbon · qué se pinta', () => {
  beforeEach(() => run.mockClear());

  it('sólo las pestañas y los grupos con algún comando registrado', () => {
    render();
    expect(all('[role="tab"]').map(name)).toEqual(['Inicio', 'Insertar']);
    expect(all('[data-nx-ribbon-group]').map((g) => g.dataset.nxRibbonGroup)).toEqual(['format', 'view']);
  });

  it('la primera pestaña se conserva aunque no tenga comandos: dice sobre qué se actúa', () => {
    render({ commands: { image: command('Imagen') } });
    expect(all('[role="tab"]').map(name)).toEqual(['Inicio', 'Insertar']);
    expect(all('[role="status"]')[0]!.textContent).toBe('Texto');
  });

  it('sin pestañas no pinta nada', () => {
    render({ tabs: [] });
    expect(container.innerHTML).toBe('');
  });

  it('refleja activo, mixto y atajo; una acción no anuncia estado', () => {
    render();
    const bold = byName('button', 'Negrita');
    expect(bold.getAttribute('aria-pressed')).toBe('true');
    expect(bold.getAttribute('aria-keyshortcuts')).toBe('Control+B');
    expect(bold.title).toBe('Negrita (Ctrl+B)');
    expect(byName('button', 'Cursiva').getAttribute('aria-pressed')).toBe('mixed');
    expect(byName('button', 'Enlace').hasAttribute('aria-pressed')).toBe(false);
  });

  it('un comando desactivado o bloqueado recibe el foco, dice por qué y no se ejecuta', () => {
    const commands = { ...COMMANDS(), bold: command('Negrita', { locked: true, reason: 'No permitida en este examen' }) };
    render({ commands });
    const link = byName('button', 'Enlace') as HTMLButtonElement;
    expect(link.disabled).toBe(false);
    expect(link.getAttribute('aria-disabled')).toBe('true');
    expect(link.title).toBe('Enlace: Selecciona un texto');
    click(link);
    const bold = byName('button', 'Negrita');
    expect(bold.querySelector('[data-nx-icon="lock"]')).toBeTruthy();
    click(bold);
    expect(run).not.toHaveBeenCalled();
    act(() => bold.focus());
    key(bold, 'End');
    expect(document.activeElement).not.toBe(bold);
  });

  it('las cuatro formas de elegir llaman una vez a su comando', () => {
    render({ defaultValue: 'insert' });
    click(byName('button', 'Insertar imagen'));
    click(all('[role="combobox"]')[0]!);
    click(all('[role="option"]').find((o) => o.textContent === 'Sencillo')!);
    click(byName('button', 'Ejecutar bloque'));
    click(byName('button', 'Más opciones de Ejecución'));
    click(all('[role="menuitem"]').find((o) => o.textContent === 'Ejecutar todo')!);
    click(byName('button', 'Extras'));
    click(all('[role="menuitemcheckbox"]')[0]!);
    expect(run.mock.calls.map(([label]) => label)).toEqual(['Insertar imagen', 'Sencillo', 'Ejecutar bloque', 'Ejecutar todo', 'Con pies']);
  });

  it('`quick`: a mano en cualquier estado, sólo los registrados', () => {
    render({ quick: ['undo', 'redo'], defaultState: 'collapsed', commands: { ...COMMANDS(), undo: command('Deshacer', { icon: '↶' }) } });
    click(byName('button', 'Deshacer'));
    expect(run.mock.calls).toEqual([['Deshacer']]);
    expect(all('.nx-ribbon__end [data-nx-command]')).toHaveLength(1);
  });

  it('un nombre más preciso sólo cambia en su pestaña', () => {
    render({ tabs: [{ ...TABS[0]!, labels: { link: 'Abrir en la hoja' } }, TABS[1]!] });
    expect(byName('button', 'Abrir en la hoja')).toBeTruthy();
    expect(byName('button', 'Enlace')).toBeUndefined();
  });

  it('no tiene problemas de accesibilidad en ningún estado', async () => {
    for (const state of ['expanded', 'compact', 'collapsed'] as const) {
      for (const value of ['home', 'insert']) {
        render({ state, value });
        expect(await violations(), `${state} ${value}`).toEqual([]);
      }
    }
  });

  it('se pinta en el servidor', () => {
    expect(renderToString(<Demo />)).toContain('role="tablist"');
  });
});

describe('NexRibbon · tres estados', () => {
  it('compacta: un comando con icono pierde el texto, no el nombre; sin icono conserva el texto', () => {
    render({ state: 'compact', defaultValue: 'insert' });
    const image = byName('button', 'Insertar imagen');
    expect(image.textContent).toBe('');
    expect(image.title).toBe('Insertar imagen');
    expect(byName('button', 'Ejecutar bloque').textContent).toBe('Ejecutar bloque');
  });

  it('contraída deja sólo las pestañas; pulsar una la despliega en la forma que tenía', () => {
    render({ defaultState: 'compact' });
    click(byName('button', 'Plegar la cinta'));
    expect(ribbon().dataset.state).toBe('collapsed');
    expect(all('[role="tabpanel"]')).toHaveLength(0);
    click(byName('tab', 'Insertar'));
    expect(ribbon().dataset.state).toBe('compact');
    expect(all('[role="tabpanel"]')).toHaveLength(1);
    expect(byName('tab', 'Insertar').getAttribute('aria-selected')).toBe('true');
  });

  it('pulsar la pestaña abierta la pliega', () => {
    const onStateChange = vi.fn();
    render({ onStateChange });
    click(byName('tab', 'Inicio'));
    expect(onStateChange.mock.calls).toEqual([['collapsed']]);
  });

  it('el botón de la forma compacta es un interruptor', () => {
    render();
    const toggle = byName('button', 'Cinta compacta');
    expect(toggle.getAttribute('aria-pressed')).toBe('false');
    click(toggle);
    expect(ribbon().dataset.state).toBe('compact');
    expect(toggle.getAttribute('aria-pressed')).toBe('true');
  });

  it('controlada: la aplicación guarda la preferencia', () => {
    function App() {
      const [state, setState] = useState<NexRibbonState>('expanded');
      return <><output>{state}</output><Demo state={state} onStateChange={setState} /></>;
    }
    act(() => root.render(<App />));
    click(byName('button', 'Cinta compacta'));
    expect(all('output')[0]!.textContent).toBe('compact');
  });

  it('en una pantalla estrecha empieza contraída y abrirla no cambia la preferencia', () => {
    narrow(true);
    const onStateChange = vi.fn();
    render({ state: 'compact', onStateChange });
    expect(ribbon().dataset.state).toBe('collapsed');
    click(byName('tab', 'Inicio'));
    expect(ribbon().dataset.state).toBe('compact');
    expect(onStateChange).not.toHaveBeenCalled();
  });

  it('`narrowBelow={false}` no la contrae', () => {
    narrow(true);
    render({ narrowBelow: false });
    expect(ribbon().dataset.state).toBe('expanded');
  });
});

describe('NexRibbon · foco y teclado', () => {
  it('pulsar la cinta no quita el foco ni la selección a quien escribe', () => {
    act(() => root.render(<><textarea aria-label="Texto" /><Demo /></>));
    for (const el of [byName('tab', 'Insertar'), byName('button', 'Negrita'), byName('button', 'Plegar la cinta'), all('.nx-ribbon__group-label')[0]!]) {
      expect(mouseDown(el).defaultPrevented, name(el)).toBe(true);
    }
  });

  it('un campo puesto por la aplicación sí recibe el puntero y sus flechas', () => {
    render({ slots: { bold: <input aria-label="Tamaño" /> } });
    const input = all('input')[0]!;
    expect(mouseDown(input).defaultPrevented).toBe(false);
    expect(key(input, 'ArrowRight').defaultPrevented).toBe(false);
  });

  it('`takesFocus`: el botón recibe el foco antes de ejecutar', () => {
    let focused = '';
    render({ commands: { bold: { label: 'Propiedades', takesFocus: true, run: () => { focused = name(document.activeElement!); } } } });
    click(byName('button', 'Propiedades'));
    expect(focused).toBe('Propiedades');
  });

  it('una sola parada de tabulación, que recorre grupos, selectores y opciones', () => {
    render();
    const stops = () => all('[role="toolbar"] :is(button, select)').filter((el) => !el.closest('[inert]') && el.tabIndex === 0).map(name);
    expect(stops()).toEqual(['Negrita']);
    const bold = byName('button', 'Negrita');
    act(() => bold.focus());
    key(bold, 'ArrowRight');
    expect(name(document.activeElement!)).toBe('Cursiva');
    key(document.activeElement!, 'ArrowRight');
    key(document.activeElement!, 'ArrowRight');
    expect(name(document.activeElement!)).toBe('Visual');
    expect(stops()).toEqual(['Visual']);
    // Desde la primera opción, atrás sale del selector.
    key(document.activeElement!, 'ArrowLeft');
    expect(name(document.activeElement!)).toBe('Enlace');
    key(document.activeElement!, 'Home');
    expect(document.activeElement).toBe(bold);
  });

  it('con escritura de derecha a izquierda, las flechas se invierten', () => {
    container.style.direction = 'rtl';
    container.dir = 'rtl';
    render({ style: { direction: 'rtl' } });
    const bold = byName('button', 'Negrita');
    vi.spyOn(window, 'getComputedStyle').mockReturnValue({ direction: 'rtl' } as CSSStyleDeclaration);
    act(() => bold.focus());
    key(bold, 'ArrowLeft');
    expect(name(document.activeElement!)).toBe('Cursiva');
  });

  it('un panel se abre como diálogo, conserva su tabulación y devuelve el foco', () => {
    render({ panels: { bold: { label: 'Apariencia', content: (close) => <><button type="button">Uno</button><button type="button" onClick={close}>Listo</button></> } } });
    const trigger = byName('button', 'Negrita');
    act(() => trigger.focus());
    click(trigger);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(all('[role="dialog"]').map(name)).toEqual(['Apariencia']);
    expect([byName('button', 'Uno').tabIndex, byName('button', 'Listo').tabIndex]).toEqual([0, 0]);
    click(byName('button', 'Listo'));
    expect(all('[role="dialog"]')).toHaveLength(0);
    expect(document.activeElement).toBe(trigger);
  });

  it('si la pestaña elegida desaparece, vuelve a la primera y se queda ahí', () => {
    render({ defaultValue: 'insert' });
    expect(byName('tab', 'Insertar').getAttribute('aria-selected')).toBe('true');
    render({ tabs: [TABS[0]!] });
    expect(byName('tab', 'Inicio').getAttribute('aria-selected')).toBe('true');
    render();
    expect(byName('tab', 'Inicio').getAttribute('aria-selected')).toBe('true');
  });
});

describe('NexRibbon · lo que no cabe', () => {
  const size = (available: number, group: number) => {
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(available);
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({ width: group, height: 56, top: 0, left: 0, right: group, bottom: 56, x: 0, y: 0, toJSON: () => ({}) });
  };

  it('pasa a «Más herramientas» con sus nombres, también en compacta', () => {
    size(220, 100);
    render({ state: 'compact', defaultValue: 'insert' });
    const shown = all('[data-nx-ribbon-group]').filter((g) => !g.hasAttribute('inert')).map((g) => g.dataset.nxRibbonGroup);
    expect(shown).toEqual(['blocks']);
    click(byName('button', 'Más herramientas'));
    const sheet = all('[role="dialog"]')[0]!;
    expect(all('.nx-ribbon__group-label', sheet).map((l) => l.textContent)).toEqual(['Estilo', 'Ejecución']);
  });

  it('si cabe todo, no hay botón del resto', () => {
    size(1000, 100);
    render();
    expect(byName('button', 'Más herramientas')).toBeUndefined();
  });
});

describe('NexSegmented sin opción elegida', () => {
  it('conserva una parada de tabulación, sin elegir nada', () => {
    act(() => root.render(<NexSegmented aria-label="Vista" value="" options={[{ value: 'a', label: 'A', disabled: true }, { value: 'b', label: 'B' }, { value: 'c', label: 'C' }]} />));
    expect(all('[role="radio"]').map((r) => r.tabIndex)).toEqual([-1, 0, -1]);
    expect(all('[aria-checked="true"]')).toHaveLength(0);
  });
});

describe('NexButton con aria-disabled', () => {
  it('conserva el foco, se anuncia y no se activa', () => {
    const onClick = vi.fn();
    act(() => root.render(<NexButton aria-disabled onClick={onClick}>Guardar</NexButton>));
    const button = all('button')[0] as HTMLButtonElement;
    act(() => button.focus());
    click(button);
    expect([button.getAttribute('aria-disabled'), button.disabled, document.activeElement === button]).toEqual(['true', false, true]);
    expect(onClick).not.toHaveBeenCalled();
  });
});
