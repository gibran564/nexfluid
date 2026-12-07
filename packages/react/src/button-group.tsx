'use client';

import type { HTMLAttributes, ReactNode } from 'react';
import { cx } from '@nexfluid/components';

export interface NexButtonGroupProps extends HTMLAttributes<HTMLDivElement> {
  /** Nombre del grupo para lectores de pantalla (p. ej. "Velocidad"). */
  label?: string;
  children?: ReactNode;
}

/**
 * Propuesta (opcional): varios NexButton pegados en una sola pieza, sin espacio entre ellos y sin
 * redondeo donde se tocan (como una barra de herramientas segmentada). Cada botón sigue siendo un
 * NexButton normal; fuera de un grupo nada cambia.
 */
export function NexButtonGroup({ label, className, children, ...rest }: NexButtonGroupProps) {
  return (
    <div {...rest} role="group" aria-label={label} className={cx('nx-button-group', className)}>
      {children}
    </div>
  );
}
