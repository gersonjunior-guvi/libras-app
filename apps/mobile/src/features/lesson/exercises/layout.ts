import { sizes, spacing } from '@/shared/theme';

// Side padding of the lesson screen. Exercises size their images from the window width
// minus this gutter, so the player and the exercises must agree on it.
export const lessonGutter = spacing['2xl'];

// Padding of an option card (shared/ui Card), to size the pictures inside it.
export const optionPadding = spacing.xl;

// Between option cards: wide enough for the rings of two marked signs side by side.
export const optionGap = spacing['4xl'];

// Room below a tall exercise once it is checked, so its last row can be scrolled clear of the
// verdict sheet.
export const verdictRoom = sizes.verdictRoom;
