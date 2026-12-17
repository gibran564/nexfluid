import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { liquidCapsule, MEMBRANE_POINTS, membraneOutline, membranePath, morphMembranes } from '../src/membrane.ts';
import { polygonArea } from '../src/shape.ts';

const near = (a: number, b: number, eps: number) => assert.ok(Math.abs(a - b) <= eps, `${a} ≉ ${b} (±${eps})`);

describe('membranas', () => {
  it('el número de puntos es fijo para cualquier tamaño (interpolables)', () => {
    for (const [w, h] of [[40, 40], [320, 180], [1200, 64], [12, 300]]) {
      assert.equal(membraneOutline(w!, h!, { radius: 18 }).length, MEMBRANE_POINTS());
    }
  });

  it('sin deformación queda dentro del rectángulo y lo llena casi entero', () => {
    const pts = membraneOutline(300, 200, { radius: 20, smoothing: 1 });
    for (const [x, y] of pts) assert.ok(x >= -1e-9 && x <= 300 + 1e-9 && y >= -1e-9 && y <= 200 + 1e-9);
    const area = polygonArea(pts);
    assert.ok(area > 300 * 200 * 0.97 && area < 300 * 200, `${area}`);
  });

  it('la superelipse llena más la esquina que el arco circular', () => {
    const round = polygonArea(membraneOutline(200, 200, { radius: 60, smoothing: 0, cornerPoints: 24 }));
    const squircle = polygonArea(membraneOutline(200, 200, { radius: 60, smoothing: 1, cornerPoints: 24 }));
    assert.ok(squircle > round);
  });

  it('el radio se limita a la mitad del lado menor: cápsula', () => {
    const pts = membraneOutline(200, 40, { radius: 999 });
    for (const [, y] of pts) assert.ok(y >= -1e-9 && y <= 40 + 1e-9);
  });

  it('la atracción abomba sólo cerca del foco y hacia fuera', () => {
    const rest = membraneOutline(300, 200, { radius: 20 });
    const pulled = membraneOutline(300, 200, { radius: 20, attract: { x: 150, y: -10, amount: 8, width: 30 } });
    const top = rest.findIndex(([x, y]) => Math.abs(x - 150) < 1 && y === 0);
    assert.ok(top >= 0);
    near(pulled[top]![1], -8 * Math.exp(-100 / 1800), 1e-6);
    const bottom = rest.findIndex(([, y]) => y === 200);
    near(pulled[bottom]![1], 200, 1e-3);
  });

  it('la presión conserva el área', () => {
    const a = polygonArea(membraneOutline(240, 120, { radius: 24 }));
    const b = polygonArea(membraneOutline(240, 120, { radius: 24, press: 0.05 }));
    near(b, a, a * 1e-9);
  });

  it('morphMembranes interpola tarjeta → panel con extremos exactos', () => {
    const a = membraneOutline(200, 120, { radius: 18 });
    const b = membraneOutline(600, 400, { radius: 28 });
    assert.equal(morphMembranes(a, b, 0), membranePath(200, 120, { radius: 18 }));
    assert.equal(morphMembranes(a, b, 1), membranePath(600, 400, { radius: 28 }));
  });
});

describe('gota líquida (indicador)', () => {
  it('sin pellizco es una cápsula cerrada entre start y end', () => {
    const d = liquidCapsule(10, 110, 32, 0);
    assert.match(d, /^M26 0C/);
    assert.ok(d.endsWith('Z'));
  });
  it('el pellizco estrecha el centro y nunca cruza los bordes', () => {
    const d = liquidCapsule(0, 200, 32, 1);
    const ys = [...d.matchAll(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g)].map((m) => Number(m[2]));
    assert.ok(Math.max(...ys) <= 32 && Math.min(...ys) >= 0);
    assert.ok(d.includes(' 100 '), 'pasa por el centro');
  });
  it('sin tramo recto no hay cuello: una gota tan ancha como larga no muestra hendidura', () => {
    // 184 × 184 con pellizco: es un círculo, el cuello se queda en el borde (y = 0).
    assert.ok(liquidCapsule(0, 184, 184, 0.6).includes(' 92 0C'));
    // Con tramo recto corto (30 px por lado), el cuello se limita a la mitad: 15 px, no 20.4.
    assert.ok(liquidCapsule(0, 120, 60, 1).includes(' 60 15C'));
    // Con tramo recto de sobra el cuello no cambia (0.85 · 16 = 13.6).
    assert.ok(liquidCapsule(0, 200, 32, 1).includes(' 100 13.6C'));
  });
  it('un anfitrión oculto (largo y grosor 0) no produce coordenadas NaN', () => {
    // NexSegmented dentro de un panel colapsado mide 0 × 0: el trazado debe seguir siendo válido.
    for (const d of [liquidCapsule(0, 0, 0, 0.6), liquidCapsule(0, 0, 0, 0), liquidCapsule(5, 5, 0, 1), liquidCapsule(0, 40, 0, 0.6)]) {
      assert.ok(!d.includes('NaN'), d);
      assert.ok(!d.includes('Infinity'), d);
    }
  });
  it('una esquina viva (radio 0) no saca punta: ni en reposo ni al abombarse', () => {
    // Caja de lo que dibuja el trazo (muestreando cada Bézier), no sólo de sus puntos.
    const caja = (d: string) => {
      const n = d.match(/-?\d*\.?\d+(?:e-?\d+)?/gi)!.map(Number);
      let [x, y] = [n[0]!, n[1]!];
      const c = { minX: x, minY: y, maxX: x, maxY: y };
      for (let i = 2; i + 5 < n.length; i += 6) {
        const [a1, b1, a2, b2, x2, y2] = n.slice(i, i + 6) as [number, number, number, number, number, number];
        for (let t = 0; t <= 1; t += 0.02) {
          const u = 1 - t;
          const px = u * u * u * x + 3 * u * u * t * a1 + 3 * u * t * t * a2 + t * t * t * x2;
          const py = u * u * u * y + 3 * u * u * t * b1 + 3 * u * t * t * b2 + t * t * t * y2;
          c.minX = Math.min(c.minX, px); c.minY = Math.min(c.minY, py);
          c.maxX = Math.max(c.maxX, px); c.maxY = Math.max(c.maxY, py);
        }
        [x, y] = [x2, y2];
      }
      return c;
    };
    const reposo = caja(membranePath(60, 36, { radius: 0, smoothing: 0.8 }));
    near(reposo.minX, 0, 0.01); near(reposo.minY, 0, 0.01); near(reposo.maxX, 60, 0.01); near(reposo.maxY, 36, 0.01);
    // Abombada hacia la esquina superior izquierda: el trazo no pasa de sus propios puntos (salvo el
    // suavizado normal de la campana, ~0.1 px; antes los puntos de la esquina se separaban en un rizo).
    const opts = { radius: 0, smoothing: 0.8, attract: { x: 4, y: -8, amount: 6 } };
    const pts = membraneOutline(60, 36, opts);
    const minX = Math.min(...pts.map(([px]) => px));
    const minY = Math.min(...pts.map(([, py]) => py));
    const abombada = caja(membranePath(60, 36, opts));
    assert.ok(abombada.minX >= minX - 0.15, `${abombada.minX} < ${minX}`);
    assert.ok(abombada.minY >= minY - 0.15, `${abombada.minY} < ${minY}`);
    // Con radio por esquina (NexButtonGroup): las vivas, exactas; las redondeadas, como siempre.
    const mixta = caja(membranePath(60, 36, { radius: 10, radii: [0, 0, 10, 10], smoothing: 0.8 }));
    near(mixta.minX, 0, 0.01); near(mixta.minY, 0, 0.01); near(mixta.maxX, 60, 0.01); near(mixta.maxY, 36, 0.01);
  });

  it('vertical intercambia ejes y acepta start > end', () => {
    assert.equal(liquidCapsule(50, 10, 20, 0, { vertical: true }).startsWith('M0 20'), true);
  });
  it('radii: cada esquina con su radio (0 = esquina recta, para grupos de botones)', () => {
    const opts = { radius: 10, radii: [0, 10, 10, 0] as const, smoothing: 0 };
    const pts = membraneOutline(100, 40, opts);
    assert.equal(pts.length, MEMBRANE_POINTS());
    // Las esquinas izquierdas quedan en el vértice; las derechas, redondeadas.
    assert.ok(pts.some(([x, y]) => x === 0 && y === 0));
    assert.ok(pts.some(([x, y]) => x === 0 && y === 40));
    assert.ok(!pts.some(([x, y]) => x === 100 && y === 0));
    // Sin `radii`, igual que antes.
    assert.deepEqual(membraneOutline(100, 40, { radius: 10, smoothing: 0 }), membraneOutline(100, 40, { radius: 10, radii: [10, 10, 10, 10], smoothing: 0 }));
  });
});
