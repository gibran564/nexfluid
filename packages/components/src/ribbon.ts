/**
 * NexRibbon: lo que se decide sin DOM. Qué grupos caben en la fila de
 * herramientas y cuáles pasan a «Más herramientas».
 */

/** Los tres estados de una cinta: con nombres, sólo iconos, sólo pestañas. */
export type NexRibbonState = 'expanded' | 'compact' | 'collapsed';
export const RIBBON_STATES: readonly NexRibbonState[] = ['expanded', 'compact', 'collapsed'];

/**
 * Cuántos grupos, desde el primero, caben en `available`.
 *
 * Si caben todos no se reserva sitio para el botón del resto: un
 * desbordamiento vacío no aparece. Si no, el botón (`more`) ocupa lo suyo.
 * Se respeta el orden: no se salta un grupo ancho para colar uno estrecho,
 * porque las herramientas cambiarían de sitio al cambiar el ancho.
 */
export function ribbonFit(widths: readonly number[], available: number, more: number): number {
  const total = widths.reduce((sum, width) => sum + width, 0);
  // Medio píxel de tolerancia: los anchos fraccionarios no deben apartar un grupo que cabe.
  if (total <= available + 0.5) return widths.length;
  let used = 0;
  let count = 0;
  for (const width of widths) {
    if (used + width > available - more + 0.5) break;
    used += width;
    count++;
  }
  return count;
}
