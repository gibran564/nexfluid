# NexRibbon — decisiones de arquitectura

Ficha viva: `#/componentes/ribbon`. Código: `packages/react/src/ribbon.tsx`,
`packages/components/src/ribbon.ts` (medida pura) y la sección `NexRibbon` de
`packages/components/src/styles.css`.

## 1. De dónde sale

NexBook (Nextudio) ya tenía una cinta. NexTest Studio y NexTask Studio
necesitan la misma, y copiarla habría creado tres. Aquí está lo que comparten;
en cada producto queda lo que sabe de su contenido.

| En NexFluidUI | En la aplicación |
|---|---|
| Pestañas, grupos, cinco formas de grupo | Qué pestañas y grupos existen |
| Tres estados, pantalla estrecha, desbordamiento | Dónde se guarda la preferencia |
| Teclado, foco, nombres accesibles | Los comandos: qué hacen, si están activos, si se pueden usar |
| Candado y motivo de lo no permitido | La regla que lo prohíbe, **comprobada donde se ejecuta** |

NexRibbon no es NexInk. La cinta es para quien compone en un estudio; NexInk,
para dar formato junto a la selección. Una respuesta de un estudiante no
necesita una cinta.

## 2. Decisiones

1. **Los comandos son datos, no hijos JSX.** Un registro `id → comando`
   permite que el mismo comando aparezca en una pestaña, en «a mano» y en la
   paleta de la aplicación sin duplicar su lógica.
2. **Sin comando no hay botón.** Un grupo cuyos comandos no están registrados
   no se pinta, y una pestaña sin grupos tampoco. Se puede describir una cinta
   completa y que sólo muestre lo que ya funciona. La primera pestaña se
   conserva porque dice sobre qué se actúa (`context`).
3. **`aria-disabled`, no `disabled`.** Un botón inerte que no recibe el foco no
   puede explicar por qué. `locked` añade un candado: «no está permitido» no es
   lo mismo que «ahora no se puede».
4. **Los tres estados son una preferencia; la pantalla estrecha, una
   circunstancia.** Bajo `narrowBelow` empieza contraída, y abrirla no llama a
   `onStateChange`: el teléfono no decide por el escritorio. Al desplegarla
   vuelve la última forma abierta. Si la aplicación guarda `collapsed`, tras
   recargar se despliega expandida.
5. **Decide el ancho de la cinta.** Lo que no cabe pasa a «Más herramientas»
   en orden, sin saltar un grupo ancho para colar uno estrecho. Los grupos
   apartados se siguen midiendo, así que vuelven en cuanto caben.
6. **Una parada de Tab.** ← y → recorren la barra aunque haya selectores. Un
   selector conserva sus flechas mientras le queden opciones; los campos de
   texto de la aplicación (`slots`), siempre.
7. **No quita la selección.** La cinta impide el `mousedown`, salvo en campos,
   listas y botones que abren algo. Un comando que mueve el foco lo declara con
   `takesFocus`.
8. **Escrito a mano, no con `focusgroup`.** Ese atributo sólo existe en
   Chromium; `rovingIndex` ya da el mismo teclado en todos los navegadores.

## 3. Límites

- Los atajos se muestran y se anuncian; escucharlos es de la aplicación.
- `panels` y `slots` sólo actúan en grupos `actions`.
- Un control de `slots` puede pintarse a la vez en la barra (apartado e inerte)
  y en «Más herramientas»: no debe llevar un `id` fijo.
- La cinta no guarda nada.

## 4. Pruebas

- `packages/components/tests/ribbon.test.ts` — qué cabe.
- `packages/react/tests/ribbon.test.tsx` — registro, formas de grupo, estados,
  pantalla estrecha, foco, teclado, escritura de derecha a izquierda, paneles,
  desbordamiento, servidor y axe en los tres estados.
