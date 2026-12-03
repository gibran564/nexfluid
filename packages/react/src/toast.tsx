'use client';

/**
 * NexToaster + nexToast: avisos pasajeros en una esquina, apilados.
 *
 * Se pone UN `<NexToaster placement="bottom-start" />` en la aplicación y se avisa desde
 * cualquier parte con `nexToast({ tone, title, description })` (o `useNexToast()`), sin
 * contexto: el almacén es del módulo, como el de un portapapeles.
 *
 * - Apilados: el más nuevo queda junto a la esquina; los anteriores se recogen detrás como un
 *   mazo (sólo asoma su borde) y se despliegan con el puntero encima o con el foco dentro.
 * - Duración según el tono: `danger` se queda hasta cerrarlo; `warning` dura más que el resto.
 *   El tiempo se pausa mientras el mazo está desplegado o la pestaña está oculta.
 * - Capa superior del navegador (Popover API, `--nx-layer-toast`): ningún `overflow` ni
 *   diálogo lo tapa, y no toma el foco.
 * - Accesible: cada aviso es `role="status"` (cortés) o `role="alert"` si es `danger`, y su
 *   botón de cerrar tiene nombre. El color nunca es la única señal: cada tono lleva su icono.
 * - Es una membrana (NexSurface): se abomba hacia el puntero como un botón. Entra como una gota
 *   que crece desde su icono y sale encogiéndose hacia él. Sin nada de eso con movimiento reducido.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { cx, type NexTone } from '@nexfluid/components';
import { ICONS, type IconName } from '@nexfluid/foundation';
import { NexIcon } from './icon.tsx';
import { NexSurface } from './surface.tsx';

export type NexToastPlacement = 'top-start' | 'top-center' | 'top-end' | 'bottom-start' | 'bottom-center' | 'bottom-end';

export interface NexToastOptions {
  /** Para reemplazar un aviso que sigue en pantalla (p. ej. «Guardando…» → «Guardado»). */
  id?: string;
  tone?: NexTone;
  title: ReactNode;
  description?: ReactNode;
  /** El icono: un nombre de NexIcon, cualquier nodo, o `null` para ninguno. Por defecto, el del tono. */
  icon?: IconName | ReactNode | null;
  /** Un botón dentro del aviso. Al pulsarlo el aviso se cierra (salvo `keepOpen`). */
  action?: { label: ReactNode; onClick: () => void; keepOpen?: boolean };
  /** ms en pantalla. `0` o `Infinity`: hasta cerrarlo. Por defecto según el tono. */
  duration?: number;
  /** Sin botón de cerrar (sólo tiene sentido con una duración finita). */
  dismissible?: boolean;
}

export interface NexToastItem extends Required<Pick<NexToastOptions, 'id' | 'tone' | 'dismissible'>>, Omit<NexToastOptions, 'id' | 'tone' | 'dismissible'> {
  /** Fecha de creación (para ordenar). */
  createdAt: number;
  /** Saliendo: se anima y luego se quita. */
  leaving: boolean;
}

/** Duración por tono, en ms. `danger` no se va solo. */
export const NEX_TOAST_DURATIONS: Record<NexTone, number> = { neutral: 4000, accent: 4000, success: 4000, warning: 8000, danger: 0 };
const TONE_ICONS: Record<NexTone, IconName> = { neutral: 'info', accent: 'info', success: 'check', warning: 'alert', danger: 'alert' };
/** Lo que dura la salida antes de quitarlo del DOM (igual que `--nx-motion-surface-duration`). */
const LEAVE_MS = 260;

// ---- Almacén del módulo -------------------------------------------------------------------------
let items: NexToastItem[] = [];
let counter = 0;
const listeners = new Set<() => void>();
const emit = () => { for (const l of listeners) l(); };
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
const snapshot = () => items;
const removeTimers = new Map<string, ReturnType<typeof setTimeout>>();

/** Muestra un aviso; devuelve su id. Con el `id` de uno que sigue en pantalla, lo reemplaza. */
export function nexToast(options: NexToastOptions): string {
  const id = options.id ?? `nx-toast-${++counter}`;
  const item: NexToastItem = { ...options, id, tone: options.tone ?? 'neutral', dismissible: options.dismissible ?? true, createdAt: Date.now(), leaving: false };
  const pending = removeTimers.get(id);
  if (pending) { clearTimeout(pending); removeTimers.delete(id); }
  const at = items.findIndex((t) => t.id === id);
  items = at >= 0 ? items.map((t, i) => (i === at ? { ...item, createdAt: t.createdAt } : t)) : [...items, item];
  emit();
  return id;
}

/** Cierra un aviso (con su animación de salida) o, sin id, todos. */
export function dismissNexToast(id?: string): void {
  const targets = items.filter((t) => !t.leaving && (id === undefined || t.id === id));
  if (!targets.length) return;
  const ids = new Set(targets.map((t) => t.id));
  items = items.map((t) => (ids.has(t.id) ? { ...t, leaving: true } : t));
  emit();
  for (const tid of ids) {
    removeTimers.set(tid, setTimeout(() => {
      removeTimers.delete(tid);
      items = items.filter((t) => t.id !== tid);
      emit();
    }, LEAVE_MS));
  }
}

/** `nexToast` y `dismissNexToast` como gancho, para quien lo prefiera. */
export function useNexToast() {
  return { toast: nexToast, dismiss: dismissNexToast };
}

// ---- NexToaster ---------------------------------------------------------------------------------
export interface NexToasterProps {
  /** Esquina (o centro de un borde). Por defecto `bottom-end`. */
  placement?: NexToastPlacement;
  /** Cuántos avisos se ven a la vez; los más viejos se cierran. Por defecto 5. */
  limit?: number;
  /** Cuántos asoman detrás del más nuevo con el mazo recogido. Por defecto 3. */
  peek?: number;
  /** Separación entre avisos desplegados y con el borde de la ventana, en px. */
  gap?: number;
  offset?: number;
  /** Nombre de la región para lectores de pantalla. */
  label?: string;
  /** Nombre del botón de cerrar. */
  closeLabel?: string;
  className?: string;
}

export function NexToaster({
  placement = 'bottom-end', limit = 5, peek = 3, gap = 8, offset = 16, label = 'Notificaciones', closeLabel = 'Cerrar', className,
}: NexToasterProps) {
  const all = useSyncExternalStore(subscribe, snapshot, snapshot);
  const region = useRef<HTMLElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [heights, setHeights] = useState<Record<string, number>>({});
  const bottom = placement.startsWith('bottom');

  // El más nuevo primero; los que pasan del límite se cierran.
  // El almacén guarda el orden de llegada (un reemplazo conserva su lugar): al revés, el más nuevo primero.
  const shown = [...all].reverse();
  const live = shown.filter((t) => !t.leaving);
  useEffect(() => {
    if (live.length > limit) for (const t of live.slice(limit)) dismissNexToast(t.id);
  }, [live.length, limit]); // eslint-disable-line react-hooks/exhaustive-deps

  // Capa superior mientras haya algo que mostrar.
  const any = shown.length > 0;
  useLayoutEffect(() => {
    const el = region.current;
    if (!el || !any || typeof el.showPopover !== 'function') return;
    el.setAttribute('popover', 'manual');
    if (!el.matches(':popover-open')) el.showPopover();
    el.dataset.layer = 'top';
    return () => { if (el.matches(':popover-open')) el.hidePopover(); };
  }, [any]);

  // Sin nada desplegable, el mazo se recoge.
  useEffect(() => { if (!any) setExpanded(false); }, [any]);

  const measure = useCallback((id: string, h: number) => {
    setHeights((prev) => (prev[id] === h ? prev : { ...prev, [id]: h }));
  }, []);

  // Posición de cada aviso: desplegado, apilados con su alto real; recogido, en mazo.
  const front = shown[0] ? heights[shown[0].id] ?? 0 : 0;
  let acc = 0;
  const layout = shown.map((t, i) => {
    const h = heights[t.id] ?? 0;
    const y = expanded ? acc : Math.min(i, peek) * 10;
    if (!t.leaving) acc += h + gap;
    return { y, scale: expanded ? 1 : Math.max(0.8, 1 - Math.min(i, peek) * 0.05), hidden: !expanded && i > peek };
  });
  const total = expanded ? Math.max(0, acc - gap) : front + Math.min(Math.max(shown.length - 1, 0), peek) * 10;

  return (
    <section
      ref={region}
      aria-label={label}
      className={cx('nx-toaster', className)}
      data-placement={placement}
      data-expanded={expanded || undefined}
      hidden={!any}
      style={{ '--nx-toast-offset': `${offset}px`, height: total ? `${total}px` : undefined } as React.CSSProperties}
      onPointerEnter={() => setExpanded(true)}
      onPointerLeave={(e) => { if (!region.current?.contains(document.activeElement) || e.pointerType !== 'mouse') setExpanded(false); }}
      onFocus={() => setExpanded(true)}
      onBlur={(e) => { if (!(e.relatedTarget instanceof Node && region.current?.contains(e.relatedTarget))) setExpanded(false); }}
    >
      {shown.map((t, i) => {
        const at = layout[i]!;
        return (
        <Toast
          key={t.id}
          item={t}
          index={i}
          front={i === 0}
          y={(bottom ? -1 : 1) * at.y}
          scale={at.scale}
          hidden={at.hidden}
          collapsedHeight={!expanded && i > 0 ? front : undefined}
          paused={expanded}
          closeLabel={closeLabel}
          onMeasure={measure}
        />
        );
      })}
    </section>
  );
}

interface ToastProps {
  item: NexToastItem;
  index: number;
  front: boolean;
  y: number;
  scale: number;
  hidden: boolean;
  collapsedHeight?: number;
  paused: boolean;
  closeLabel: string;
  onMeasure: (id: string, height: number) => void;
}

function Toast({ item, index, front, y, scale, hidden, collapsedHeight, paused, closeLabel, onMeasure }: ToastProps) {
  const inner = useRef<HTMLElement>(null);
  const { id, tone, title, description, action, dismissible, leaving } = item;
  const icon = item.icon === undefined ? TONE_ICONS[tone] : item.icon;
  const duration = item.duration ?? NEX_TOAST_DURATIONS[tone];
  const sticky = !duration || !Number.isFinite(duration);

  // El alto natural (el del contenido, no el recortado del mazo).
  useLayoutEffect(() => {
    const el = inner.current;
    if (!el) return;
    const report = () => onMeasure(id, el.offsetHeight);
    report();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(report);
    ro.observe(el);
    return () => ro.disconnect();
  }, [id, onMeasure]);

  // Cuenta atrás que se pausa (desplegado o pestaña oculta) y sigue donde quedó.
  const left = useRef(duration);
  useEffect(() => { left.current = duration; }, [duration, item.createdAt, title, description]);
  const [hiddenTab, setHiddenTab] = useState(() => typeof document !== 'undefined' && document.visibilityState === 'hidden');
  useEffect(() => {
    const onVis = () => setHiddenTab(document.visibilityState === 'hidden');
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);
  useEffect(() => {
    if (sticky || leaving || paused || hiddenTab) return;
    const start = Date.now();
    const timer = setTimeout(() => dismissNexToast(id), Math.max(0, left.current));
    return () => { clearTimeout(timer); left.current -= Date.now() - start; };
  }, [id, sticky, leaving, paused, hiddenTab, duration, title, description]);

  const style = {
    '--nx-toast-y': `${y}px`,
    '--nx-toast-scale': scale,
    zIndex: 1000 - index,
    height: collapsedHeight !== undefined ? `${collapsedHeight}px` : undefined,
  } as React.CSSProperties;

  return (
    <div
      className="nx-toast"
      data-nx-tone={tone}
      data-state={leaving ? 'leaving' : 'open'}
      data-front={front || undefined}
      data-collapsed={collapsedHeight !== undefined || undefined}
      aria-hidden={hidden || (collapsedHeight !== undefined && !front) ? true : undefined}
      inert={hidden || undefined}
      style={style}
    >
      <NexSurface
        ref={inner}
        className="nx-toast__inner"
        material="raised"
        interactive={!leaving}
        live="engaged"
        ariaRole={tone === 'danger' ? 'alert' : 'status'}
        aria-atomic="true"
      >
        {icon != null && icon !== false && (
          <span className="nx-toast__icon" aria-hidden="true">
            {typeof icon === 'string' && icon in ICONS ? <NexIcon name={icon as IconName} size={18} /> : icon}
          </span>
        )}
        <div className="nx-toast__body">
          <div className="nx-toast__title">{title}</div>
          {description != null && <div className="nx-toast__description">{description}</div>}
        </div>
        {action && (
          <button type="button" className="nx-toast__action" onClick={() => { action.onClick(); if (!action.keepOpen) dismissNexToast(id); }}>
            {action.label}
          </button>
        )}
        {dismissible && (
          <button type="button" className="nx-toast__close" aria-label={closeLabel} onClick={() => dismissNexToast(id)}>
            <NexIcon name="close" size={14} />
          </button>
        )}
      </NexSurface>
    </div>
  );
}
