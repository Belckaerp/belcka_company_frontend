// System font stack of the client's design: Segoe UI on Windows, San Francisco on Mac, Roboto on Android.
export const fontStack =
  '"Segoe UI Variable", "Segoe UI", -apple-system, BlinkMacSystemFont, system-ui, sans-serif';

const typography: any = {
  fontFamily: fontStack,
  // The client's design never goes above 600 for text.
  fontWeightBold: 600,
  h1: {
    fontWeight: 600,
    letterSpacing: "-0.025em",
    fontSize: "1.875rem",
    lineHeight: "1.5",
  },
  h2: {
    fontWeight: 600,
    letterSpacing: "-0.025em",
    fontSize: "1.5rem",
    lineHeight: "1.5",
  },
  h3: {
    fontWeight: 600,
    letterSpacing: "-0.025em",
    fontSize: "1.3125rem",
    lineHeight: "1.5",
  },
  h4: {
    fontWeight: 500,
    fontSize: "1.125rem",
    lineHeight: "1.5",
  },
  h5: {
    fontWeight: 500,
    fontSize: "1rem",
    lineHeight: "1.5",
  },
  h6: {
    fontWeight: 400,
    fontSize: "0.875rem",
    lineHeight: "1.5",
  },
  button: {
    textTransform: "none",
    fontWeight: "400",
  },
  subtitle1: {
    fontSize: "1rem",
    fontWeight: "400",
  },
  subtitle2: {
    fontSize: "0.875rem",
    fontWeight: "400",
  },
};

export default typography;
