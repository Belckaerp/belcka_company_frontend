// Pieces used inside the Survey popups (ModalShell), so tables, steps and boxes look like the client's modal.

// Steps at the top of a popup (Upload › Map columns › Preview): 24px numbers, grey labels, the current one blue.
export const modalStepperSx = {
  "& .MuiStepIcon-root": { color: "#eef0f2", width: 24, height: 24 },
  "& .MuiStepIcon-root .MuiStepIcon-text": { fill: "#5a6169", fontWeight: 500 },
  "& .MuiStepIcon-root.Mui-active": { color: "primary.main" },
  "& .MuiStepIcon-root.Mui-active .MuiStepIcon-text": { fill: "#fff" },
  "& .MuiStepIcon-root.Mui-completed": { color: "#267854" },
  "& .MuiStepLabel-label": { fontSize: "0.85rem", fontWeight: 400, lineHeight: 1.5, letterSpacing: "normal", color: "#777e89" },
  "& .MuiStepLabel-label.Mui-active": { fontWeight: 500, color: "primary.main" },
  "& .MuiStepLabel-label.Mui-completed": { color: "#11142d" },
  "& .MuiStepConnector-line": { borderColor: "#e0e3e6" },
};

// Small table in a popup: white, 1px line, 8px corners; head .875rem 500, cells .875rem dark, normal letter spacing.
export const modalTableSx = {
  border: "1px solid #e0e3e6",
  borderRadius: "8px",
  bgcolor: "#fff",
  "& .MuiTableCell-root": { fontSize: "0.875rem", lineHeight: 1.5, letterSpacing: "normal", color: "#11142d", borderColor: "#e0e3e6", py: "8px", px: "12px" },
  "& .MuiTableHead-root .MuiTableCell-root": { fontWeight: 500, bgcolor: "#f8f9fa", whiteSpace: "nowrap" },
  "& .MuiTableBody-root .MuiTableRow-root:last-of-type .MuiTableCell-root": { borderBottom: 0 },
};

// A heading inside a popup ("Expected layout", "Rate changes"): 1rem 500.
export const modalHeadingSx = { fontSize: "1rem", fontWeight: 500, lineHeight: 1.5, color: "#11142d" };

// A label above a control when ModalField does not fit (e.g. inside a grid): .875rem 400 with 5px under it.
export const modalLabelSx = { fontSize: "0.875rem", fontWeight: "400 !important", lineHeight: 1.5, color: "#11142d", mb: "5px !important", display: "block" };

// Number box (Codes to import, New codes ...): white card, grey label, big number.
export const modalStatSx = { border: "1px solid #e0e3e6", borderRadius: "9px", bgcolor: "#fff", px: "14px", py: "10px" };
export const modalStatLabelSx = { fontSize: "0.8rem", lineHeight: 1.5, color: "#777e89" };
export const modalStatNumberSx = { fontSize: "1.5rem", fontWeight: 500, lineHeight: 1.3, color: "#11142d" };

// Drop / choose a file box: dashed, light blue on hover.
export const modalDropzoneSx = {
  border: "1.5px dashed #a0a8ce",
  borderRadius: "9px",
  bgcolor: "#fff",
  p: "28px",
  textAlign: "center",
  cursor: "pointer",
  color: "primary.main",
  "&:hover": { borderColor: "primary.main", bgcolor: "primary.light" },
} as const;

// Two-option switch (Keep / Remove, Pick NHF code / Custom): the chosen one blue, the other plain, 9px corners.
export const modalToggleSx = {
  "& .MuiToggleButton-root": {
    gap: "6px",
    textTransform: "none",
    fontSize: "0.875rem",
    fontWeight: 500,
    letterSpacing: "normal",
    color: "#777e89",
    borderColor: "#e0e3e6",
    bgcolor: "#fff",
    py: "7px",
    px: "14px",
    "&:first-of-type": { borderTopLeftRadius: "9px", borderBottomLeftRadius: "9px" },
    "&:last-of-type": { borderTopRightRadius: "9px", borderBottomRightRadius: "9px" },
    "&:hover": { bgcolor: "primary.light", color: "primary.main" },
  },
  "& .MuiToggleButton-root.Mui-selected": { bgcolor: "primary.main", color: "#fff", fontWeight: 600, borderColor: "primary.main" },
  "& .MuiToggleButton-root.Mui-selected:hover": { bgcolor: "primary.dark", color: "#fff" },
} as const;
