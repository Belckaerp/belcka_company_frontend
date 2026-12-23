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

// Client's design playground: the light blue fill of an open pill tab, a hovered tile or a tile's icon
// (the theme's primary.light is a different colour).
export const primaryTint = "#e7ecf7";

// Status filter tabs above a list (e.g. Collect: All / New / Reviewed), client's design playground:
// rounded pills, grey labels, the open one in primary on a light blue fill, no underline.
export const pillTabsSx: SystemStyleObject<Theme> = {
  minHeight: 34,
  "& .MuiTabs-indicator": { display: "none" },
  "& .MuiTabs-flexContainer": { gap: "3px" },
  "& .MuiTab-root": {
    minHeight: 34,
    minWidth: 0,
    px: "14px",
    py: 1,
    borderRadius: "7px",
    textTransform: "none",
    fontSize: "0.875rem",
    fontWeight: compact.weight.regular,
    color: "#777e89",
    "&:hover": { color: "text.primary" },
    "&.Mui-selected": { color: "primary.main", bgcolor: primaryTint, fontWeight: compact.weight.medium },
  },
};

// The ⋮ (more actions) button at the end of a list toolbar, client's design playground: a 35px outlined square.
// Put it on an IconButton next to outlined or contained toolbar buttons.
export const moreButtonSx: SystemStyleObject<Theme> = {
  width: 35,
  height: 35,
  flexShrink: 0,
  border: 1,
  borderColor: "#a0a8ce",
  borderRadius: "9px",
  color: "primary.main",
  "&:hover": { borderColor: "primary.main", bgcolor: primaryTint },
};

// Status badge in a list cell (client's design playground): small rounded tile, soft fill, coloured text.
// Any list can use it on a Typography or span, e.g. sx={statusBadgeSx("amber")} (Collect: New amber, Review green).
export type StatusTone = "green" | "amber" | "blue" | "red" | "grey";

const STATUS_TONES: Record<StatusTone, { bg: string; fg: string }> = {
  green: { bg: "#e1f5ec", fg: "#267854" },
  amber: { bg: "#fff1d6", fg: "#a47108" },
  blue: { bg: "#e1ebfc", fg: "#1c52a4" },
  red: { bg: "#fae6e9", fg: "#b74653" }, // as the theme's error Chip
  grey: { bg: "#f1f2f3", fg: "#777e89" },
};

export const statusBadgeSx = (tone: StatusTone): SystemStyleObject<Theme> => ({
  display: "inline-flex",
  alignItems: "center",
  px: 1,
  py: 0.5,
  borderRadius: "6px",
  fontSize: "0.8rem",
  whiteSpace: "nowrap",
  bgcolor: STATUS_TONES[tone].bg,
  color: STATUS_TONES[tone].fg,
});

export const modalFooterSx = {
  display: "flex",
  justifyContent: "flex-end",
  alignItems: "center",
  gap: "6px",
  p: "8px",
  borderTop: "1px solid #e0e3e6",
  flexShrink: 0,
};
