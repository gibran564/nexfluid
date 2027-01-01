import { useState } from 'react';
import { NexButton, NexIcon, NexRibbon, type NexRibbonCommand, type NexRibbonState, type NexRibbonTab } from '@nexfluid/react';
import type { ComponentDoc } from '../docs/component-page.tsx';

interface Doc { bold: boolean; italic: boolean; size: 'normal' | 'grande'; align: string; view: string; lines: number; style: string }
const START: Doc = { bold: true, italic: false, size: 'normal', align: 'left', view: 'page', lines: 1, style: 'plain' };

const TABS: readonly NexRibbonTab[] = [
  {
    id: 'home', label: 'Inicio', context: 'Texto', groups: [
      { id: 'text', label: 'Formato', commands: ['bold', 'italic', 'big'] },
      { id: 'align', label: 'Alineación', kind: 'segmented', commands: ['left', 'center', 'right'] },
      { id: 'style', label: 'Estilo', kind: 'select', commands: ['plain', 'quote', 'notice'], placeholder: 'Elegir estilo' },
      { id: 'lines', label: 'Párrafos', kind: 'split', commands: ['add', 'remove', 'reset'] },
    ],
  },
  { id: 'view', label: 'Vista', groups: [{ id: 'mode', label: 'Hoja', kind: 'segmented', commands: ['page', 'wide'] }] },
];

/** Cada comando cambia de verdad la hoja de abajo. */
function RibbonDemo({ initial = 'expanded', locked = false, width }: { initial?: NexRibbonState; locked?: boolean; width?: number }) {
  const [doc, setDoc] = useState(START);
  const [past, setPast] = useState<readonly Doc[]>([]);
  const [state, setState] = useState<NexRibbonState>(initial);
  const change = (next: Partial<Doc>) => { setPast([...past, doc]); setDoc({ ...doc, ...next }); };
  const choice = (key: 'align' | 'view' | 'style', value: string, label: string): NexRibbonCommand => ({ label, active: doc[key] === value, run: () => change({ [key]: value }) });
  const commands: Record<string, NexRibbonCommand> = {
    bold: { label: 'Negrita', icon: <b>B</b>, iconOnly: true, active: doc.bold, run: () => change({ bold: !doc.bold }), ...(locked && { locked, reason: 'No está permitida en esta actividad' }) },
    italic: { label: 'Cursiva', icon: <i>I</i>, iconOnly: true, active: doc.italic, run: () => change({ italic: !doc.italic }) },
    big: { label: 'Texto grande', short: 'Grande', icon: <NexIcon name="expand" size={14} />, active: doc.size === 'grande', run: () => change({ size: doc.size === 'grande' ? 'normal' : 'grande' }) },
    left: choice('align', 'left', 'Izquierda'), center: choice('align', 'center', 'Centro'), right: choice('align', 'right', 'Derecha'),
    plain: choice('style', 'plain', 'Párrafo'), quote: choice('style', 'quote', 'Cita'), notice: choice('style', 'notice', 'Aviso'),
    add: { label: 'Añadir párrafo', short: 'Añadir', icon: <NexIcon name="plus" size={14} />, run: () => change({ lines: doc.lines + 1 }) },
    remove: { label: 'Quitar el último', disabled: doc.lines < 2, reason: 'Sólo queda un párrafo', run: () => change({ lines: doc.lines - 1 }) },
    reset: { label: 'Dejar uno', disabled: doc.lines < 2, reason: 'Ya sólo queda un párrafo', run: () => change({ lines: 1 }) },
    page: choice('view', 'page', 'Página'), wide: choice('view', 'wide', 'Ancho completo'),
    undo: { label: 'Deshacer', icon: '↶', iconOnly: true, disabled: !past.length, reason: 'No hay cambios', run: () => { setDoc(past.at(-1)!); setPast(past.slice(0, -1)); } },
  };
  return (
    <div style={{ display: 'grid', gap: 12, width: width ?? '100%', maxWidth: '100%', textAlign: 'left' }}>
      <NexRibbon label="Herramientas de la hoja" tabs={TABS} commands={commands} quick={['undo']} state={state} onStateChange={setState} />
      <div style={{
        justifySelf: 'center', width: doc.view === 'page' ? 'min(460px, 100%)' : '100%', padding: 24, borderRadius: 16, background: 'var(--nx-surface-raised)',
        boxShadow: 'inset 0 0 0 1px var(--nx-border)', textAlign: doc.align as 'left', fontWeight: doc.bold ? 650 : 400, fontStyle: doc.italic ? 'italic' : undefined,
        fontSize: doc.size === 'grande' ? 20 : 15,
      }}>
        {Array.from({ length: doc.lines }, (_, i) => (
          <p key={i} style={{ margin: '0 0 8px', paddingInlineStart: doc.style === 'plain' ? 0 : 12, borderInlineStart: doc.style === 'plain' ? undefined : `3px solid var(${doc.style === 'quote' ? '--nx-border-strong' : '--nx-accent'})` }}>
            Párrafo {i + 1}. Esta hoja cambia con cada herramienta.
          </p>
        ))}
      </div>
    </div>
  );
}

function PanelDemo() {
  const [tone, setTone] = useState('Arena');
  return (
    <NexRibbon
      label="Diseño" narrowBelow={false}
      tabs={[{ id: 'design', label: 'Diseño', groups: [{ id: 'look', label: 'Hoja', commands: ['tone'] }] }]}
      commands={{ tone: { label: `Papel: ${tone}`, icon: <NexIcon name="drop" size={14} />, run: () => undefined } }}
      panels={{ tone: { label: 'Papel', content: (close) => (
        <div role="group" aria-label="Papel" style={{ display: 'flex', gap: 6 }}>
          {['Arena', 'Blanco', 'Noche'].map((t) => <NexButton key={t} density="compact" appearance={t === tone ? 'filled' : 'ghost'} aria-pressed={t === tone} onClick={() => { setTone(t); close(); }}>{t}</NexButton>)}
        </div>
      ) } }}
    />
  );
}

export const ribbonDoc: ComponentDoc = {
  path: 'componentes/ribbon',
  name: 'NexRibbon',
  eyebrow: 'Componentes · Editorial',
  summary: 'La cinta de herramientas de un estudio: pestañas, grupos y comandos. La aplicación registra los comandos y la cinta los ordena, mide lo que cabe y resuelve el teclado. Tres estados: con nombres, sólo iconos o sólo las pestañas.',
  status: 'laboratorio',
  imports: [{ names: ['NexRibbon'], from: '@nexfluid/react' }],
  origin: <>la cinta editorial de NexBook</>,
  wide: true,
  controls: [
    { kind: 'select', name: 'state', label: 'Estado inicial', options: ['expanded', 'compact', 'collapsed'], initial: 'expanded' },
    { kind: 'boolean', name: 'locked', label: 'Negrita bloqueada', initial: false },
  ],
  render: (v) => <RibbonDemo key={`${v.state}`} initial={v.state as NexRibbonState} locked={Boolean(v.locked)} />,
  code: (v) => `const [state, setState] = useState<NexRibbonState>('${v.state}'); // guárdala por producto

const tabs: NexRibbonTab[] = [
  { id: 'home', label: 'Inicio', context: 'Texto', groups: [
    { id: 'text', label: 'Formato', commands: ['bold', 'italic'] },
    { id: 'align', label: 'Alineación', kind: 'segmented', commands: ['left', 'center'] },
  ] },
];

const commands: Record<string, NexRibbonCommand> = {
  bold: { label: 'Negrita', icon: <b>B</b>, iconOnly: true, shortcut: 'Ctrl+B', active: isBold, ${v.locked ? "locked: true, reason: 'No está permitida en esta actividad', " : ''}run: toggleBold },
  // …
};

<NexRibbon label="Herramientas de la hoja" tabs={tabs} commands={commands}
  quick={['undo']} state={state} onStateChange={setState} />`,
  showcases: [
    { title: 'Lo que no cabe', lead: 'La misma cinta en 420 px: los grupos que no caben pasan a «Más herramientas», con sus nombres. Decide el ancho de la cinta, no el de la ventana.', render: () => <RibbonDemo width={420} /> },
    { title: 'Un panel junto a su botón', lead: 'panels: un comando puede abrir una capa anclada en vez de ejecutarse.', render: () => <PanelDemo /> },
  ],
  api: [
    {
      component: 'NexRibbon',
      rows: [
        { name: 'label', type: 'string', description: 'Nombre de la lista de pestañas. Obligatorio.' },
        { name: 'tabs', type: 'NexRibbonTab[]', description: 'id, label, groups, context (sobre qué actúa; se anuncia), contextual y labels (nombres más precisos en esa pestaña).' },
        { name: 'commands', type: 'Record<string, NexRibbonCommand>', description: 'El registro. Lo que no esté aquí no se pinta: ni el botón, ni el grupo, ni la pestaña que se quede vacía (la primera sí se conserva).' },
        { name: 'state · defaultState · onStateChange', type: "'expanded' | 'compact' | 'collapsed'", default: "'expanded'", description: 'La preferencia. La aplicación la guarda, una por producto.' },
        { name: 'value · defaultValue · onValueChange', type: 'string', description: 'Pestaña elegida. Si desaparece, se vuelve a la primera.' },
        { name: 'narrowBelow', type: 'number | false', default: '720', description: 'Por debajo de ese ancho de ventana empieza contraída. Abrirla ahí no cambia la preferencia.' },
        { name: 'quick', type: 'string[]', description: 'Comandos siempre a mano, junto a las pestañas.' },
        { name: 'panels', type: 'Record<string, { label, content }>', description: 'Comandos de un grupo de botones que abren un panel. content puede recibir close.' },
        { name: 'slots · trailing', type: 'Record<string, ReactNode> · ReactNode', description: 'Controles propios de la aplicación dentro de un grupo, o al final de las pestañas.' },
        { name: 'texts · density · motion', type: '…', default: "español · 'compact'", description: 'Textos propios de la cinta, densidad y movimiento.' },
      ],
    },
    {
      component: 'NexRibbonGroup',
      rows: [
        { name: 'id · label · commands', type: 'string · string · string[]', description: 'Identidad, nombre y comandos en orden.' },
        { name: 'kind', type: "'actions' | 'segmented' | 'select' | 'menu' | 'split'", default: "'actions'", description: 'Botones; una opción a la vista; una de una lista; un menú; la primera a la vista y el resto en un menú.' },
        { name: 'placeholder', type: 'string', description: 'Con kind="select" y ninguna opción activa.' },
      ],
    },
    {
      component: 'NexRibbonCommand',
      rows: [
        { name: 'label · short · icon · iconOnly', type: 'string · string · ReactNode · boolean', description: 'label es siempre el nombre accesible. Sin icono, el texto se conserva también en la forma compacta.' },
        { name: 'run', type: '() => void', description: 'Qué hace. Se llama una vez por activación.' },
        { name: 'active', type: "boolean | 'mixed'", description: 'Con valor, tiene estado. Sin él, es una acción.' },
        { name: 'disabled · locked · reason', type: 'boolean · boolean · string', description: 'Ahora no se puede, o no está permitido (candado). En ambos casos recibe el foco y dice por qué.' },
        { name: 'shortcut', type: 'string', description: 'Se muestra y se anuncia. Lo escucha la aplicación, no la cinta.' },
        { name: 'takesFocus', type: 'boolean', description: 'El comando mueve el foco: el botón lo recibe antes de ejecutar.' },
      ],
    },
  ],
  keyboard: [
    ['← / → · Inicio / Fin (pestañas)', 'Cambian de pestaña'],
    ['Intro o Espacio (pestaña abierta)', 'Pliega la cinta; en cualquiera con la cinta plegada, la abre'],
    ['← / → (herramientas)', 'Recorren todos los grupos con una sola parada de Tab'],
    ['Escape', 'Cierra el panel o el menú y devuelve el foco a su botón'],
  ],
  a11y: [
    'tablist, tabpanel y toolbar con nombre; cada grupo de botones es un group con nombre.',
    'Pulsar un botón no quita el foco ni la selección del editor.',
    'Lo desactivado usa aria-disabled: se puede llegar con el teclado y leer el motivo. Bloquear un botón no es un permiso: la regla se comprueba donde se ejecuta.',
    'La pestaña elegida lleva un filete además del color, y un comando activo, borde además de fondo.',
    'Con puntero grueso los objetivos miden 44 px. Con escritura de derecha a izquierda las flechas se invierten.',
  ],
};
