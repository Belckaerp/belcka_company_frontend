import { DM_Sans } from "next/font/google";

export const dm = DM_Sans({
  weight: ["400", "500", "700"],
  subsets: ["latin"],
  display: "swap",
  fallback: ["Helvetica", "Arial", "sans-serif"],
});

// Type scale for a data-heavy CRM: compact, but nothing below 12px for reading text.
// Inputs go back to 16px on phones (see Components.tsx) so iOS does not zoom on focus.
const typography: any = {
  fontFamily: dm.style.fontFamily,
  h1: {
    fontWeight: 500,
    fontSize: "1.5rem", // 24px – page heading
    lineHeight: "1.35",
  },
  h2: {
    fontWeight: 500,
    fontSize: "1.375rem", // 22px
    lineHeight: "1.35",
  },
  h3: {
    fontWeight: 500,
    fontSize: "1.25rem", // 20px
    lineHeight: "1.4",
  },
  h4: {
    fontWeight: 500,
    fontSize: "1.0625rem", // 17px – section heading
    lineHeight: "1.45",
  },
  h5: {
    fontWeight: 500,
    fontSize: "0.9375rem", // 15px – card heading
    lineHeight: "1.5",
  },
  h6: {
    fontWeight: 500,
    fontSize: "0.875rem", // 14px
    lineHeight: "1.5",
  },
  body1: {
    fontSize: "0.875rem", // 14px – normal content, inputs, menu items
    lineHeight: "1.5",
  },
  body2: {
    fontSize: "0.8125rem", // 13px – table content, secondary text
    lineHeight: "1.5",
  },
  button: {
    textTransform: "none",
    fontWeight: "400",
  },
  subtitle1: {
    fontSize: "0.8125rem", // 13px – secondary lines, labels
    fontWeight: "400",
  },
  subtitle2: {
    fontSize: "0.8125rem", // 13px
    fontWeight: "400",
  },
  caption: {
    fontSize: "0.75rem", // 12px
    lineHeight: "1.5",
  },
};

export default typography;
