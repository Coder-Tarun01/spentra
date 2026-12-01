/**
 * Backwards-compatible alias of the **light** palette.
 *
 * Kept so older imports (`import colors from '../theme/colors'`) keep working.
 * New code should use `useTheme()` for the active palette, or import
 * `lightColors` / `darkColors` from `./palettes` directly.
 */

export { lightColors as default, lightColors as colors, lightGradients as gradients } from './palettes';
