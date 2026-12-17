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
  // Same spacing as the section tabs above each page: tabs only as wide as their text.
  px: "20px",
  py: 0,
  minHeight: 40,
  "& .MuiTab-root": {
    minHeight: 40,
    minWidth: 0,
    px: 1.5,
    py: 1,
    mr: 0.5,
    textTransform: "none",
    fontSize: "0.875rem",
    fontWeight: compact.weight.medium,
    color: "text.secondary",
    "&:hover": { color: "text.primary" },
    "&.Mui-selected": { color: "primary.main" },
  },
  "& .MuiTabs-indicator": { height: 2 },
};
