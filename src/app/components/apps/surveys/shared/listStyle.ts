// Shared look of the survey lists (client's design): toolbar buttons, row actions, soft pills, dates.

// Toolbar buttons: 35px high, 12px at the sides (client's toolbar), with the client's hovers.
export const toolbarButtonSx = {
  // 7px 12px with a 1.5 line height, as the client's .demo-toolbar .button (outlined ones too: their 1px border is extra)
  // "&&&": three classes, so it also beats the theme's .MuiButton-sizeMedium.MuiButton-outlined padding
  "&&&": { minHeight: 35, height: 35, px: "12px", py: "7px", lineHeight: 1.5 },
  // outlined hover: light blue with blue text and border (client's .button.outlined:hover)
  "&&.MuiButton-outlined:hover": { bgcolor: "primary.light", color: "primary.main", borderColor: "primary.main" },
  // contained hover: darker blue (client's .primary:hover)
  "&&.MuiButton-contained:hover": { bgcolor: "primary.dark", color: "#fff" },
};

// Toolbar row above a list: 56px, 10px above and below, 17px at the sides.
export const toolbarRowSx = { px: "17px", py: "10px", minHeight: 56 };

// Search box in a toolbar: 36px high, about 16% of the screen wide (client's .demo-toolbar .search-box).
// Text is 14px with normal letter spacing and a lighter grey placeholder; the icon sits 13px in, the text 8px after it.
export const toolbarSearchSx = {
  width: { xs: "100%", sm: "clamp(155px, 16vw, 225px)" },
  "& .MuiInputBase-root": { height: 36, pl: "13px" },
  "&& .MuiInputBase-input": { fontSize: "14px", lineHeight: 1.5, letterSpacing: "normal", py: "6px", px: "2px" },
  "&& .MuiInputBase-input::placeholder": { color: "#a2a5aa", opacity: 1 },
};

// Table header text: normal letter spacing, as the client's tables (our body text is set a little tighter).
export const tableHeadSx = { "& th, & th *": { letterSpacing: "normal" } };

// Row action buttons: 30px, primary icons, light blue on hover (client's design).
export const actionSx = {
  width: 30,
  height: 30,
  minHeight: 30,
  // no inner padding: the icon keeps its full size (17 / 15 / 17) inside the 30px button
  p: 0,
  color: "primary.main",
  "&:hover": { bgcolor: "primary.light", color: "primary.main" },
};

// Row delete / remove button: same 30px button, red trash icon, light red on hover (client's danger colours).
// Every list uses this one, so the delete action looks the same on the whole site.
export const dangerActionSx = { ...actionSx, color: "#b74653", "&:hover": { bgcolor: "#fbeff1", color: "#b74653" } };

// Soft pills (client's .demo-status colours).
export const PILL = {
  green: { bg: "#e1f5ec", fg: "#267854" },
  amber: { bg: "#fff1d6", fg: "#a47108" },
  blue: { bg: "#e1ebfc", fg: "#1c52a4" },
  violet: { bg: "#f1ebfb", fg: "#7151af" },
  grey: { bg: "#eef0f2", fg: "#5a6169" },
} as const;
export const pillSx = (tone: keyof typeof PILL) => ({
  display: "inline-flex",
  alignItems: "center",
  borderRadius: "6px",
  px: "8px",
  py: "4px",
  fontSize: "0.8rem",
  lineHeight: 1.43,
  fontWeight: 500,
  whiteSpace: "nowrap",
  bgcolor: PILL[tone].bg,
  color: PILL[tone].fg,
});

// Grey second line under a name (client's design).
export const subLineSx = { fontSize: "0.78rem", lineHeight: 1.5, color: "#777e89" };

// Dates as dd/mm/yyyy, like the client's lists.
export const ddmmyyyy = (d?: string | null) => {
  if (!d) return "-";
  const x = new Date(d.length === 10 ? `${d}T00:00:00` : d);
  return isNaN(x.getTime())
    ? "-"
    : `${String(x.getDate()).padStart(2, "0")}/${String(x.getMonth() + 1).padStart(2, "0")}/${x.getFullYear()}`;
};

// Survey status → pill colour (list, create form footer).
export const STATUS_TONE: Record<"draft" | "assigned" | "in_progress" | "submitted" | "qs_review" | "completed", keyof typeof PILL> = {
  draft: "grey",
  assigned: "blue",
  in_progress: "amber",
  submitted: "violet",
  qs_review: "violet",
  completed: "green",
};
