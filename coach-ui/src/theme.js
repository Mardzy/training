// The look of the page as a Fluent UI theme.
//
// Fluent UI components read every colour and font from the theme, so this file is
// the one place to restyle the page: the sheet palette (light and dark), the fonts,
// and the header colour for each session.
import { createDarkTheme, createLightTheme } from "@fluentui/react-components";

/** Headline font (session name, exercise names, weights). Body text uses Barlow. */
export const displayFont = '"Barlow Condensed", sans-serif';

/** Header colour by session. Change a colour here, or add a session (lower-case key). */
export const COLOURS = {
  red: { bg: "#d7262d", ink: "#ffffff" },
  blue: { bg: "#1f5fd1", ink: "#ffffff" },
  green: { bg: "#1d7a46", ink: "#ffffff" },
  yellow: { bg: "#f2c21b", ink: "#141516" },
  orange: { bg: "#ea6a12", ink: "#ffffff" },
};
export const SESSION_COLOUR = { "push a": "blue", "pull a": "red", "push b": "green", "pull b": "yellow", legs: "orange" };

/** The header colours for a session name; unknown sessions get red. */
export function sessionColour(title) {
  return COLOURS[SESSION_COLOUR[String(title).toLowerCase()]] ?? COLOURS.red;
}

/** The printed-sheet palette: page, sheet, ink, muted text, rules, pills, done green. */
const PALETTE = {
  light: { page: "#f1f0ed", sheet: "#ffffff", ink: "#141516", mute: "#5f646a", rule: "#e2e1dd", pill: "#eef0f2", done: "#1d7a46" },
  dark: { page: "#121314", sheet: "#1b1d1f", ink: "#eeeeec", mute: "#a3a8ad", rule: "#2c2f32", pill: "#24272a", done: "#4fc98a" },
};

/** Fluent needs a 16-step brand ramp; mix the session colour with black and white. */
function brandRamp(hex) {
  const rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const mix = (t) => "#" + rgb.map((c) => Math.round(t < 0 ? c * (1 + t) : c + (255 - c) * t).toString(16).padStart(2, "0")).join("");
  const ramp = {};
  [10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120, 130, 140, 150, 160].forEach((step, i) => {
    ramp[step] = mix((i - 7) / 9); // step 80 is the colour itself
  });
  return ramp;
}

/**
 * The Fluent theme for one session.
 * Token map: colorNeutralBackground3 = page, Background1 = sheet, Background4 = pills,
 * Foreground1 = ink, Foreground3 = muted text, Stroke2 = rules, colorBrandBackground =
 * header band, colorNeutralForegroundOnBrand = header text, colorPaletteGreenForeground1 = done.
 */
export function sessionTheme(title, dark) {
  const accent = sessionColour(title);
  const p = dark ? PALETTE.dark : PALETTE.light;
  const base = (dark ? createDarkTheme : createLightTheme)(brandRamp(accent.bg));
  return {
    ...base,
    fontFamilyBase: "Barlow, system-ui, sans-serif",
    colorNeutralBackground1: p.sheet,
    colorNeutralBackground3: p.page,
    colorNeutralBackground4: p.pill,
    colorNeutralForeground1: p.ink,
    colorNeutralForeground3: p.mute,
    colorNeutralStroke2: p.rule,
    colorBrandBackground: accent.bg,
    colorNeutralForegroundOnBrand: accent.ink,
    colorPaletteGreenForeground1: p.done,
  };
}
