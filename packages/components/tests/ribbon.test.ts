import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ribbonFit } from '@nexfluid/components';

describe('ribbonFit', () => {
  it('si caben todos, no reserva sitio para «Más»', () => {
    assert.equal(ribbonFit([100, 100, 100], 300, 80), 3);
    assert.equal(ribbonFit([], 300, 80), 0);
  });
  it('si no caben, cuenta el botón del resto', () => {
    assert.equal(ribbonFit([100, 100, 100], 299, 80), 2);
    assert.equal(ribbonFit([100, 100, 100], 270, 80), 1);
    assert.equal(ribbonFit([100, 100, 100], 90, 80), 0);
  });
  it('no salta un grupo ancho para colar el siguiente', () => {
    assert.equal(ribbonFit([50, 400, 50], 200, 40), 1);
  });
  it('tolera anchos fraccionarios', () => {
    assert.equal(ribbonFit([100.2, 100.2], 200, 40), 2);
  });
});
