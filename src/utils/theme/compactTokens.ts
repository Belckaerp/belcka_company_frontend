import type { Theme } from "@mui/material/styles";
import type { SystemStyleObject } from "@mui/system";

// Compact sizes for the sidebar, the section tabs above each page, and in-page tabs.
// Buttons, inputs, tables and other controls get their compact sizes from the MUI theme (Components.tsx).
export const compact = {
  font: {
    caption: 11, // sidebar section headings
    small: 12,
    body: 13, // menu items, tabs
  },
  weight: { regular: 400, medium: 500 },
  radius: 8,
  icon: { small: 16, medium: 18 },
} as const;

// A screen's own tabs (e.g. Payslips / Payments / Invoices in a user's Payments): text only, no icons.
// Put it on <Tabs>; same look as the Payslips tabs (MUI tab, grey labels, the open one in primary).
export const pageTabsSx: SystemStyleObject<Theme> = {
  px: "20px",
  py: "10px",
  minHeight: 48,
  "& .MuiTab-root": {
    minHeight: 48,
    minWidth: 90,
    px: 2,
    py: 1.5,
    textTransform: "none",
    fontSize: "0.875rem",
    fontWeight: compact.weight.medium,
    color: "text.secondary",
    "&.Mui-selected": { color: "primary.main" },
  },
  "& .MuiTabs-indicator": { height: 2 },
};
