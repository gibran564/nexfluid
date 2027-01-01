'use client';

/**
 * NexRibbon: la cinta de herramientas de un estudio.
 *
 * Pestañas → grupos → comandos. La cinta no sabe qué edita: cada comando es
 * un dato de la aplicación (`label`, `icon`, `active`, `run`…) y cada pestaña
 * dice, por su identidad, cuáles muestra. Un comando que no está registrado
 * no se pinta; un grupo o una pestaña sin comandos, tampoco. Así nunca hay un
 * botón que no hace nada.
 *
 * Tres estados: `expanded` (con nombres), `compact` (sólo iconos) y
 * `collapsed` (sólo las pestañas). En una pantalla estrecha empieza
 * contraída, y abrirla ahí no cambia la preferencia.
 *
 * Selección: pulsar la cinta no quita el foco a quien escribe (se impide el
 * `mousedown`), así que un comando de texto actúa sobre la selección viva.
 *
 * Teclado: las pestañas son un `tablist`; las herramientas, un `toolbar` con
 * una sola parada de Tab, aunque contenga selectores y menús. Lo desactivado
 * recibe el foco y dice por qué.
 *
 * Lo que no cabe pasa a «Más herramientas» según el ancho real de la cinta,
 * no el de la ventana: un panel lateral abierto también cuenta.
 */
import {
  useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore,
  type HTMLAttributes, type KeyboardEvent, type MouseEvent, type ReactNode,
} from 'react';
import { cx, ribbonFit, rovingIndex, toDomId, type NexDensity, type NexMotion, type NexRibbonState } from '@nexfluid/components';
import { NexAnchoredLayer } from './anchored-layer.tsx';
import { NexButton } from './button.tsx';
import { NexIcon } from './icon.tsx';
import { NexMenu } from './menu.tsx';
import { useNex } from './provider.tsx';
import { NexSegmented } from './segmented.tsx';
import { NexSelect } from './select.tsx';

export type { NexRibbonState };

export interface NexRibbonCommand {
  /** Nombre completo: es el nombre accesible y el rótulo al pasar. */
  label: string;
  /** Texto visible si el nombre completo es largo. */
  short?: string;
  /** Icono o glifo tipográfico (`<b>B</b>`). Decorativo: el nombre lo da `label`. */
  icon?: ReactNode;
  /** Un glifo que se basta solo: sin texto también con la cinta expandida. */
  iconOnly?: boolean;
  /** Se muestra y se anuncia (`Ctrl+B`). El atajo lo escucha la aplicación. */
  shortcut?: string;
  /** Ahora no se puede. Sigue recibiendo el foco y dice `reason`. */
  disabled?: boolean;
  /** No está permitido (un permiso, una política). Como `disabled`, con un candado. */
  locked?: boolean;
  /** Por qué está desactivado o bloqueado. */
  reason?: string;
  /** Con valor, el comando tiene estado (negrita, una vista elegida). Sin él es una acción. */
  active?: boolean | 'mixed';
  /** El comando mueve el foco (abre el inspector): el botón lo recibe antes de ejecutar. */
  takesFocus?: boolean;
  run: () => void;
}

/**
 * `actions` botones · `segmented` una opción a la vista · `select` una opción
 * de una lista · `menu` acciones tras un botón · `split` la primera a la vista
 * y el resto tras un botón.
 */
export type NexRibbonGroupKind = 'actions' | 'segmented' | 'select' | 'menu' | 'split';

export interface NexRibbonGroup {
  id: string;
  label: string;
  kind?: NexRibbonGroupKind;
  /** Identidades de `commands`, en orden. */
  commands: readonly string[];
  /** Con `kind: 'select'` y ninguna opción activa. */
  placeholder?: string;
}

export interface NexRibbonTab {
  id: string;
  label: string;
  groups: readonly NexRibbonGroup[];
  /** Sobre qué actúa la pestaña ahora («Texto», «Pregunta 3»). Se anuncia al cambiar. */
  context?: string;
  /** Aparece sólo con cierta selección. */
  contextual?: boolean;
  /** Nombres más precisos de algunos comandos en esta pestaña. */
  labels?: Readonly<Record<string, string>>;
}

export interface NexRibbonPanel {
  label: string;
  content: ReactNode | ((close: () => void) => ReactNode);
}

export interface NexRibbonTexts {
  collapse: string;
  expand: string;
  compact: string;
  more: string;
  /** Botón del resto de un grupo `split`. */
  moreOf: (group: string) => string;
  /** Nombre de la barra de una pestaña. */
  tools: (tab: string) => string;
}

const TEXTS: NexRibbonTexts = {
  collapse: 'Plegar la cinta',
  expand: 'Mostrar la cinta',
  compact: 'Cinta compacta',
  more: 'Más herramientas',
  moreOf: (group) => `Más opciones de ${group}`,
  tools: (tab) => `Herramientas: ${tab}`,
};

type Commands = Readonly<Record<string, NexRibbonCommand | undefined>>;

export interface NexRibbonProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'defaultValue' | 'onChange'> {
  /** Nombre de la lista de pestañas. Obligatorio. */
  label: string;
  tabs: readonly NexRibbonTab[];
  /** El registro. Lo que no esté aquí (ni en `slots`) no se pinta. */
  commands: Commands;
  /** Pestaña elegida. */
  value?: string;
  defaultValue?: string;
  onValueChange?: (id: string) => void;
  /** La preferencia. Guárdala en la aplicación, una por producto. */
  state?: NexRibbonState;
  defaultState?: NexRibbonState;
  onStateChange?: (state: NexRibbonState) => void;
  /** Ancho de ventana (px) por debajo del cual empieza contraída. `false`: nunca. */
  narrowBelow?: number | false;
  /** Comandos de un grupo `actions` que abren un panel junto a su botón en vez de ejecutar `run`. */
  panels?: Readonly<Record<string, NexRibbonPanel | undefined>>;
  /** Comandos de un grupo `actions` que pinta la aplicación. */
  slots?: Readonly<Record<string, ReactNode>>;
  /** Comandos siempre a mano, junto a las pestañas (deshacer, rehacer). */
  quick?: readonly string[];
  /** Al final de la fila de pestañas. */
  trailing?: ReactNode;
  texts?: Partial<NexRibbonTexts>;
  density?: NexDensity;
  motion?: NexMotion;
}

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/** Lo que se abre desde la cinta tiene su propio foco y su propio teclado. */
const POPUP = '[role="dialog"], [role="menu"], [role="listbox"]';
const FIELD = 'input, textarea, select, [contenteditable="true"]';
const ENABLED_RADIO = '[role="radio"]:not([aria-disabled="true"])';

/** Escribir, elegir de una lista o abrir un panel sí mueven el foco; lo demás, no. */
function keepFocus(event: MouseEvent<HTMLElement>) {
  if (!(event.target as HTMLElement).closest(`${FIELD}, ${POPUP}, [aria-haspopup], [data-nx-takes-focus]`)) event.preventDefault();
}

/** Controles de la barra en orden; de un selector, sólo su opción elegida. */
function toolbarControls(tools: HTMLElement): HTMLElement[] {
  return [...tools.querySelectorAll<HTMLElement>('button:not(:disabled), select:not(:disabled), input:not(:disabled), textarea:not(:disabled)')].filter((control) => {
    if (control.closest(`[inert], ${POPUP}`)) return false;
    if (control.getAttribute('role') !== 'radio') return true;
    const group = control.closest('[role="radiogroup"]');
    return control === (group?.querySelector('[aria-checked="true"]') ?? group?.querySelector(ENABLED_RADIO));
  });
}

const direction = (el: Element): 'ltr' | 'rtl' => (getComputedStyle(el).direction === 'rtl' ? 'rtl' : 'ltr');

function useNarrow(below: number | false): boolean {
  const query = below === false ? null : `(max-width: ${below - 0.02}px)`;
  const media = () => (query && typeof window !== 'undefined' && typeof window.matchMedia === 'function' ? window.matchMedia(query) : null);
  return useSyncExternalStore(
    (notify) => {
      const list = media();
      list?.addEventListener('change', notify);
      return () => list?.removeEventListener('change', notify);
    },
    () => media()?.matches ?? false,
    () => false,
  );
}

export function NexRibbon({
  label, tabs, commands, value, defaultValue, onValueChange, state: controlledState, defaultState = 'expanded', onStateChange, narrowBelow = 720,
  panels, slots, quick, trailing, texts: customTexts, density = 'compact', motion, className, ...rest
}: NexRibbonProps) {
  const defaults = useNex();
  const level = motion ?? defaults.motion;
  const texts = { ...TEXTS, ...customTexts };
  const baseId = toDomId('nx-ribbon', useId());
  const exists = (id: string) => Boolean(commands[id] || slots?.[id]);

  // Sin comandos no hay grupo, y sin grupos no hay pestaña. La primera se
  // conserva: dice sobre qué se está actuando aunque ahora no haya nada que hacer.
  const shown = tabs
    .map((tab) => ({ ...tab, groups: tab.groups.filter((group) => group.commands.some(exists)) }))
    .filter((tab, index) => index === 0 || tab.groups.length > 0);

  const [innerValue, setInnerValue] = useState(defaultValue);
  const selected = value ?? innerValue;
  const current = shown.find((tab) => tab.id === selected) ?? shown[0];
  const select = (id: string) => {
    if (value === undefined) setInnerValue(id);
    if (id !== current?.id) onValueChange?.(id);
  };
  // Una pestaña contextual que desaparece no vuelve a elegirse sola al reaparecer.
  const missing = selected !== undefined && current !== undefined && current.id !== selected;
  useEffect(() => {
    if (!missing) return;
    setInnerValue(current!.id);
    onValueChange?.(current!.id);
  }, [missing]); // eslint-disable-line react-hooks/exhaustive-deps

  const [innerState, setInnerState] = useState(defaultState);
  const preference = controlledState ?? innerState;
  // Con qué forma se abre al desplegarla: la última que tuvo abierta.
  const [form, setForm] = useState<'expanded' | 'compact'>(preference === 'compact' ? 'compact' : 'expanded');
  if (preference !== 'collapsed' && preference !== form) setForm(preference);
  const narrow = useNarrow(narrowBelow);
  const [narrowOpen, setNarrowOpen] = useState(false);
  const state: NexRibbonState = narrow ? (narrowOpen ? form : 'collapsed') : preference;
  const collapsed = state === 'collapsed';
  const prefer = (next: NexRibbonState) => {
    if (controlledState === undefined) setInnerState(next);
    onStateChange?.(next);
  };
  const setOpen = (open: boolean) => { if (narrow) setNarrowOpen(open); else prefer(open ? form : 'collapsed'); };

  const tablist = useRef<HTMLDivElement>(null);
  const tools = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const more = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(Number.POSITIVE_INFINITY);
  const groups = current?.groups ?? [];
  const overflowing = visible < groups.length;

  // La pestaña elegida queda a la vista moviendo sólo la lista, nunca la página.
  const currentId = current?.id;
  useIsoLayoutEffect(() => {
    const list = tablist.current;
    const tab = list?.querySelector('[aria-selected="true"]');
    if (!list || !tab || list.scrollWidth <= list.clientWidth) return;
    const box = list.getBoundingClientRect();
    const rect = tab.getBoundingClientRect();
    if (rect.left < box.left) list.scrollLeft -= box.left - rect.left;
    else if (rect.right > box.right) list.scrollLeft += rect.right - box.right;
  }, [currentId]);

  // Se miden también los grupos apartados: así vuelven en cuanto caben.
  useIsoLayoutEffect(() => {
    const bar = tools.current;
    const row = strip.current;
    if (!bar || !row) return;
    const items = [...row.children] as HTMLElement[];
    const measure = () => {
      if (!bar.clientWidth) return;
      setVisible(ribbonFit(items.map((item) => item.getBoundingClientRect().width), bar.clientWidth, more.current?.getBoundingClientRect().width ?? 0));
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    for (const item of [bar, more.current, ...items]) if (item) observer.observe(item);
    return () => observer.disconnect();
  }, [currentId, state, commands, tabs]);

  // Una parada de Tab para toda la barra. Si el control con el foco acaba de
  // apartarse por falta de sitio, el foco pasa al botón que ahora lo contiene.
  useIsoLayoutEffect(() => {
    const bar = tools.current;
    if (!bar) return;
    if (bar.contains(document.activeElement) && document.activeElement?.closest('[inert]')) {
      more.current?.querySelector('button')?.focus({ preventScroll: true });
    }
    const controls = toolbarControls(bar);
    const stop = controls.find((control) => control === document.activeElement) ?? controls.find((control) => control.tabIndex === 0) ?? controls[0];
    for (const control of controls) control.tabIndex = control === stop ? 0 : -1;
  });

  if (!current) return null;

  const onTabKey = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const next = rovingIndex(event.key, index, shown.map(() => false), 'horizontal', direction(event.currentTarget));
    if (next === null) return;
    event.preventDefault();
    select(shown[next]!.id);
    tablist.current?.querySelectorAll<HTMLElement>('[role="tab"]')[next]?.focus();
  };

  // En captura: se adelanta a los selectores, que usarían la flecha para otra cosa.
  const onToolsKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement;
    if (target.closest(POPUP) || target.matches('input, textarea, [contenteditable="true"]') || target.getAttribute('aria-expanded') === 'true') return;
    const controls = toolbarControls(event.currentTarget);
    const group = target.closest('[role="radiogroup"]');
    const from = controls.findIndex((control) => control === target || Boolean(group?.contains(control)));
    const next = rovingIndex(event.key, from, controls.map(() => false), 'horizontal', direction(event.currentTarget));
    if (from < 0 || next === null) return;
    const edge = event.key === 'Home' || event.key === 'End';
    // Un selector conserva Inicio y Fin, y sus flechas mientras le queden opciones.
    if (edge && (group || target.matches('select, [role="combobox"]'))) return;
    if (group) {
      const options = [...group.querySelectorAll<HTMLElement>(ENABLED_RADIO)];
      if (options[options.indexOf(target) + (event.key === 'ArrowRight' ? 1 : -1)]) return;
    }
    event.preventDefault();
    event.stopPropagation();
    controls[next]?.focus();
  };

  const shared = { commands, panels, slots, texts, density, labels: current.labels };
  const panelId = `${baseId}-panel`;
  return (
    <div
      {...rest}
      className={cx('nx-ribbon', className)}
      data-state={state}
      data-nx-density={density}
      data-nx-motion={level}
      onMouseDown={(event) => { rest.onMouseDown?.(event); keepFocus(event); }}
    >
      <div className="nx-ribbon__bar">
        <div ref={tablist} role="tablist" aria-label={label} className="nx-ribbon__tabs">
          {shown.map((tab, index) => {
            const active = tab.id === current.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                id={`${baseId}-tab-${toDomId(tab.id)}`}
                aria-selected={active}
                aria-controls={active && !collapsed ? panelId : undefined}
                tabIndex={active ? 0 : -1}
                className="nx-ribbon__tab"
                data-nx-contextual={tab.contextual ? '' : undefined}
                onClick={() => {
                  if (collapsed) setOpen(true);
                  else if (active) { setOpen(false); return; }
                  select(tab.id);
                }}
                onKeyDown={(event) => onTabKey(event, index)}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
        <div className="nx-ribbon__end">
          {quick?.map((id) => commands[id] && <RibbonButton key={id} id={id} command={commands[id]!} density={density} compact />)}
          {trailing}
          {!collapsed && (
            <button type="button" className="nx-ribbon__toggle" aria-pressed={state === 'compact'} aria-label={texts.compact} title={texts.compact}
              onClick={() => prefer(state === 'compact' ? 'expanded' : 'compact')}>
              <NexIcon name="compact" size={14} />
            </button>
          )}
          <button type="button" className="nx-ribbon__toggle" data-nx-ribbon-fold="" aria-expanded={!collapsed} aria-controls={collapsed ? undefined : panelId}
            aria-label={collapsed ? texts.expand : texts.collapse} title={collapsed ? texts.expand : texts.collapse} onClick={() => setOpen(collapsed)}>
            <NexIcon name="chevron-down" size={14} />
          </button>
        </div>
      </div>
      {!collapsed && (
        <div role="tabpanel" id={panelId} aria-labelledby={`${baseId}-tab-${toDomId(current.id)}`} tabIndex={groups.length ? undefined : 0}
          className="nx-ribbon__panel" data-nx-ribbon-tab={current.id}>
          {current.context && <span className="nx-ribbon__context" role="status">{current.context}</span>}
          {groups.length > 0 && (
            <div ref={tools} role="toolbar" aria-label={texts.tools(current.label)} className="nx-ribbon__tools" onKeyDownCapture={onToolsKey}
              onFocusCapture={(event) => {
                if ((event.target as HTMLElement).closest(POPUP)) return;
                for (const control of toolbarControls(event.currentTarget)) control.tabIndex = control === event.target ? 0 : -1;
              }}>
              {/* Sólo se recorta la fila: el botón del resto queda fuera del recorte, con su capa. */}
              <div ref={strip} className="nx-ribbon__groups">
                {groups.map((group, index) => (
                  <div key={`${current.id}:${group.id}`} className="nx-ribbon__cell" data-nx-ribbon-group={group.id} data-nx-overflow={index >= visible ? '' : undefined}
                    inert={index >= visible || undefined} aria-hidden={index >= visible || undefined}>
                    <RibbonGroup {...shared} group={group} compact={state === 'compact'} />
                  </div>
                ))}
              </div>
              <div ref={more} className="nx-ribbon__more" data-nx-empty={overflowing ? undefined : ''} inert={!overflowing || undefined} aria-hidden={!overflowing || undefined}>
                {/* Sólo el icono: su texto le quitaría el sitio a un grupo. */}
                <RibbonPanelButton id="nx-ribbon-more" density={density} compact available={overflowing}
                  command={{ label: texts.more, icon: <NexIcon name="more" size={14} />, run: () => undefined }}
                  panel={{
                    label: texts.more,
                    content: <div className="nx-ribbon__rest">{groups.slice(visible).map((group) => <RibbonGroup {...shared} key={group.id} group={group} compact={false} />)}</div>,
                  }} />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

interface GroupProps {
  group: NexRibbonGroup;
  commands: Commands;
  panels: NexRibbonProps['panels'];
  slots: NexRibbonProps['slots'];
  labels: NexRibbonTab['labels'];
  texts: NexRibbonTexts;
  density: NexDensity;
  compact: boolean;
}

const blocked = (command: NexRibbonCommand) => Boolean(command.disabled || command.locked);

function RibbonGroup({ group, commands, panels, slots, labels, texts, density, compact }: GroupProps) {
  const kind = group.kind ?? 'actions';
  const items = group.commands.flatMap((id) => {
    const command = commands[id];
    const renamed = labels?.[id];
    return command ? [{ id, command: renamed ? { ...command, label: renamed, short: undefined } : command }] : [];
  });
  const run = (id: string) => { const command = commands[id]; if (command && !blocked(command)) command.run(); };
  const chosen = items.find(({ command }) => command.active === true)?.id ?? '';
  const options = () => items.map(({ id, command }) => ({ value: id, label: command.short ?? command.label, disabled: blocked(command) }));
  // El nombre visible repite el que ya tiene el grupo o su control.
  const title = !compact && kind !== 'menu' && <span className="nx-ribbon__group-label" aria-hidden="true">{group.label}</span>;

  if (kind === 'segmented' || kind === 'select') {
    return (
      <div className="nx-ribbon__group" data-nx-kind={kind}>
        {title}
        {kind === 'segmented'
          ? <NexSegmented aria-label={group.label} density={density} value={chosen} onValueChange={run} options={options()} />
          : <NexSelect className="nx-ribbon__select" label={group.label} hideLabel density={density} searchable={false} value={chosen} onValueChange={run}
              placeholder={group.placeholder} options={options()} />}
      </div>
    );
  }
  const inMenu = kind === 'split' ? items.slice(1) : items;
  return (
    <div role="group" aria-label={group.label} className="nx-ribbon__group" data-nx-kind={kind}>
      {title}
      <div className="nx-ribbon__controls">
        {kind === 'actions' && group.commands.map((id) => {
          if (slots?.[id]) return <span key={id} className="nx-ribbon__slot">{slots[id]}</span>;
          const item = items.find((candidate) => candidate.id === id);
          if (!item) return null;
          const panel = panels?.[id];
          return panel
            ? <RibbonPanelButton key={id} id={id} command={item.command} panel={panel} density={density} compact={compact} />
            : <RibbonButton key={id} id={id} command={item.command} density={density} compact={compact} />;
        })}
        {kind === 'split' && items[0] && <RibbonButton id={items[0].id} command={items[0].command} density={density} compact={compact} primary />}
        {(kind === 'menu' || kind === 'split') && inMenu.length > 0 && (
          <NexMenu label={kind === 'split' ? texts.moreOf(group.label) : group.label} density={density} appearance="ghost" align="start"
            icon={<NexIcon name="chevron-down" size={14} />}
            items={inMenu.map(({ id, command }) => ({
              id, label: command.label, icon: command.locked ? <NexIcon name="lock" size={14} /> : command.icon, disabled: blocked(command),
              description: blocked(command) ? command.reason : undefined, hint: command.shortcut,
              checked: command.active === undefined ? undefined : command.active === true, onSelect: command.run,
            }))}>{kind === 'menu' ? group.label : undefined}</NexMenu>
        )}
      </div>
    </div>
  );
}

interface ButtonProps { id: string; command: NexRibbonCommand; density: NexDensity; compact: boolean }

const rotulo = (command: NexRibbonCommand) => (blocked(command) && command.reason
  ? `${command.label}: ${command.reason}`
  : command.shortcut ? `${command.label} (${command.shortcut})` : command.label);

/** Icono y texto según la forma. Sin icono, el texto se queda: un botón nunca queda vacío. */
function RibbonFace({ command, compact }: { command: NexRibbonCommand; compact: boolean }) {
  const text = !command.icon || !(compact || command.iconOnly);
  return (
    <>
      {command.icon && <span className="nx-ribbon__icon" aria-hidden="true">{command.icon}</span>}
      {text && <span>{command.short ?? command.label}</span>}
      {command.locked && <NexIcon name="lock" size={12} />}
    </>
  );
}

function RibbonButton({ id, command, density, compact, primary = false }: ButtonProps & { primary?: boolean }) {
  const off = blocked(command);
  return (
    <NexButton className="nx-ribbon__command" appearance={primary ? 'filled' : 'ghost'} density={density}
      data-nx-command={id} data-nx-takes-focus={command.takesFocus ? '' : undefined}
      aria-label={command.label} aria-pressed={command.active} aria-disabled={off || undefined}
      aria-keyshortcuts={command.shortcut?.replace(/\bCtrl\b/g, 'Control')} title={rotulo(command)}
      onClick={(event: MouseEvent<HTMLButtonElement>) => {
        if (off) return;
        if (command.takesFocus) event.currentTarget.focus({ preventScroll: true });
        command.run();
      }}>
      <RibbonFace command={command} compact={compact} />
    </NexButton>
  );
}

function RibbonPanelButton({ id, command, panel, density, compact, available = true }: ButtonProps & { panel: NexRibbonPanel; available?: boolean }) {
  const anchor = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const off = blocked(command);
  // Si deja de hacer falta con el panel abierto (cabe todo), se cierra.
  if (open && (off || !available)) setOpen(false);
  return (
    <>
      <NexButton ref={anchor} className="nx-ribbon__command" appearance="ghost" density={density} data-nx-command={id}
        aria-label={command.label} aria-haspopup="dialog" aria-expanded={open} aria-disabled={off || undefined} title={rotulo(command)}
        // Safari no enfoca un botón al pulsarlo, y al cerrar el foco debe volver aquí.
        onClick={() => { if (off) return; anchor.current?.focus({ preventScroll: true }); setOpen(!open); }}>
        <RibbonFace command={command} compact={compact} />
        <NexIcon name="chevron-down" size={12} />
      </NexButton>
      <NexAnchoredLayer open={open} onOpenChange={setOpen} anchor={anchor} label={panel.label} side="bottom" align="start" presentation="adaptive" adaptiveBelow={640}>
        <div className="nx-ribbon__sheet">{typeof panel.content === 'function' ? panel.content(() => setOpen(false)) : panel.content}</div>
      </NexAnchoredLayer>
    </>
  );
}
