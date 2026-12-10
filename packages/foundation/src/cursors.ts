/**
 * Cursores por sistema operativo (propuesta). Cada sistema tiene su propio juego de cursores y uno
 * dibujado "genérico" desentona con el resto; aquí van los del sistema, sacados de su tema, para los
 * casos sin cursor estándar de CSS (p. ej. la flecha de seleccionar columna o fila de una hoja de
 * cálculo, como en LibreOffice Calc o Excel).
 *
 * Cada valor es un `cursor` de CSS completo: la imagen, su punta (hotspot) y un respaldo estándar.
 *
 * Por ahora solo Adwaita (GNOME, Linux). Para otro sistema se agrega otro juego con las mismas
 * claves.
 */

export interface NexCursorSet {
  /** Sobre el título de una columna: selecciona la columna entera (flecha hacia abajo). */
  readonly columnSelect: string;
  /** Sobre el título de una fila: selecciona la fila entera (flecha hacia la derecha). */
  readonly rowSelect: string;
}

const png = (base64: string) => `url("data:image/png;base64,${base64}")`;

/**
 * Adwaita, el tema de cursores de GNOME (`sb_down_arrow` y `sb_right_arrow`, 24 px, con la punta
 * del propio archivo Xcursor).
 *
 * De adwaita-icon-theme, © The GNOME Project, bajo CC-BY-SA 3.0 o LGPL v3
 * (https://gitlab.gnome.org/GNOME/adwaita-icon-theme).
 */
const ADWAITA: NexCursorSet = {
  columnSelect: `${png('iVBORw0KGgoAAAANSUhEUgAAABgAAAAYCAYAAADgdz34AAAB7klEQVR42uWVy6rTUBSG/2xP6kkabHdOFMRB8UbhjDpx0pfwFbwM1AcSfQBHDpy0tNBCpfSS0EEoxbYO5Ew66KAWYhNCc11OQokHxbQ9CuIPGzJY+/+ysvKzgH9dQsaaEwC5VD0BCAH4yfNROnFd96vjOFvbtj3btj3Xdd1KpfIIwOlvL2cBMMZuVKtVkTEGx3EwHo/j9Xp9DuALgO2xAAEALMvCcrlEGIYgIkRRJANgV9EBACAMQ/i+D6L9PjnLWhhF0d7mewMOUWbAIW//Vzr42ZCvAbiegp8SkXAZQEQiABmAlwpfkITv11qtVq+2262TDlYcx6QoCiUm5DhOvNlsgnTwDMN4DeBOlq5kwzDeLBYLv1wuE+ecOOckCMIOUCwWiXNOpVKJZrNZUKvVDACPAZxlnQsfDAbv5vO5p2nazjh9ZFmmXq/nt1qtT4yxpwBK++SKATjTdf39dDr1VFX9wVySJOp2u0G73Z6LovgMwF0A4iF/mKbr+ofJZOJzzgkA5XI5ajabQafT+SyK4nMA9w4x30EURblpmmZzNBp5qqpSvV4P+v3+hSRJLwDcP8Z8B8nn87dM0/xoWVY0HA4vJEl6CeDBVZjvIJqm3W40Gm8LhcITAA8vLaCjNlp6Jkpi/C3ZaIQ/IAH/lb4Dr4/3djvOHagAAAAASUVORK5CYII=')} 12 19, s-resize`,
  rowSelect: `${png('iVBORw0KGgoAAAANSUhEUgAAABgAAAAYCAYAAADgdz34AAABwUlEQVR42u2UT6sSURjGfzNOcxnHO4Obm+hCMAkRhD5DH0Cw9aVlEEF9h9btClrUqm0gCA6C0saVJowEupBWuRSEQPJ0zkyeNlMYXP8UCQX3gQfOOXCe5/1z3gPX+N9grlarx4AFGKcwcJRSX6fT6TPAOYXJuRAims/nKgzDF6cwORdCRNVqVc9mMzkej18B6X0m5tbaSPbWAaKUotFo2I7j3A/D8PmxmVhxHEt9BHK5nHZdV1cqlR+ZvN6VyfZBRkr5uVQqpUzT3BuJUorFYoFlWRQKBTqdjorj+G2tVnsACEBfdc+TUsbFYlFns9m9TKfTOhHRhmHocrmslVKbIAieAGe7AvOklLHv+9owjJ8Ch+i6ru73+6rb7U5s274HeDtfiFIqOqYHrutqQHuepweDgWq32xPTNB8Bt4EbvzR2a/3Ntu27wJ2kYVchtV6vnwIp3/fp9Xrxcrn8WK/XX242m3fAJyDe92QzwAVwcwdvCSGifD6vR6NRFATBNIm8ktT+qKEz9tATQkSTySRqNpsf/kT84CRLKWWr1XoPPExqfvY3v4vMcDh8A1wm4vYh8d91doAi8AVYAGrXUF3j38F3J6ENcF2xjA0AAAAASUVORK5CYII=')} 19 12, e-resize`,
};

/** Los juegos de cursores por sistema. */
export const NEX_CURSORS = { adwaita: ADWAITA } as const satisfies Record<string, NexCursorSet>;
export type NexCursorSetName = keyof typeof NEX_CURSORS;
