import { useState } from 'react';
import { NexButton, NexFrame, NexIcon, NexNav } from '@nexfluid/react';

/**
 * Superficie inmersiva: un espacio de trabajo a pantalla completa con su propia cabecera. La navegación global está
 * retraída; el botón de la superficie la revela y el marco se transforma (la columna crece y el lienzo cede ancho,
 * sin capa encima). Escape, pulsar fuera o seguir un enlace la retraen. El estado del lienzo se conserva.
 */
export default function FrameImmersiveExample() {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('print("hola")');
  return (
    <NexFrame
      height={480}
      canvasAs="div"
      variant="flush"
      density="compact"
      navigationMode="immersive"
      navigationOpen={open}
      onNavigationOpenChange={setOpen}
      navigationLabel="Navegación de la aplicación"
      navigation={
        <div style={{ padding: 10 }}>
          <NexNav aria-label="Destinos">
            <NexNav.Item href="#/layouts/frame" current icon={<NexIcon name="file" />}>Mi estudio</NexNav.Item>
            <NexNav.Item href="#/layouts/frame" icon={<NexIcon name="grid" />}>Explorar</NexNav.Item>
            <NexNav.Item href="#/layouts/frame" icon={<NexIcon name="code" />}>Proyectos</NexNav.Item>
          </NexNav>
        </div>
      }
    >
      <div style={{ display: 'grid', gridTemplateRows: 'auto minmax(0, 1fr)', height: '100%' }}>
        <header style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 10px', borderBottom: '1px solid var(--nx-border)' }}>
          <NexButton appearance="ghost" density="compact" data-nx-navigation-toggle="" aria-expanded={open}
            aria-label={open ? 'Ocultar navegación' : 'Mostrar navegación'} iconStart={<NexIcon name="menu" />} onClick={() => setOpen(!open)} />
          <strong>colas.py</strong>
          <span style={{ marginLeft: 'auto' }}><NexButton appearance="filled" density="compact" iconStart={<NexIcon name="play" />}>Ejecutar</NexButton></span>
        </header>
        <textarea aria-label="Editor" value={text} onChange={(event) => setText(event.target.value)}
          style={{ resize: 'none', border: 0, padding: 16, font: '14px/1.5 var(--nx-font-mono)', background: 'var(--nx-surface)', color: 'var(--nx-fg)' }} />
      </div>
    </NexFrame>
  );
}
