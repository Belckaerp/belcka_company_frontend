"use client";

import React from "react";
import { Box, Button, Typography } from "@mui/material";
import { IconCheck } from "@tabler/icons-react";
import { modalPrimaryBtnSx } from "@/app/components/apps/surveys/shared/FormModal";
import IOSSwitch from "@/app/components/common/IOSSwitch";

// One settings card in the client's look (System Administration › General, .ag-policy-card): a title and a help line,
// the fields, then "✓ Saved" on the left and Save changes on the right. Save stays off until something changed.

const LINE = "1px solid #e0e3e6";

type Props = {
  title: React.ReactNode;
  description?: React.ReactNode;
  /** something differs from what is saved: Save is on */
  dirty: boolean;
  saving?: boolean;
  /** show "✓ Saved" (only while nothing changed since) */
  justSaved?: boolean;
  onSave: () => void;
  saveLabel?: string;
  savingLabel?: string;
  savedLabel?: string;
  children: React.ReactNode;
};

// Label above a field (client's .hr-form label): .85rem 500, 6px above the control.
export const policyLabelSx = {
  display: "flex",
  flexDirection: "column",
  gap: "6px",
  fontSize: ".85rem",
  fontWeight: 500,
  lineHeight: 1.5,
  color: "#11142d",
} as const;

// Text field / select in the card (client's .hr-form input): 40px, 7px corners, light grey border, paper background.
export const policyInputSx = {
  "& .MuiOutlinedInput-root": { height: 40, fontSize: ".85rem", bgcolor: "#fafbfb" },
  "&& .MuiOutlinedInput-root": { borderRadius: "7px" },
  "&& .MuiOutlinedInput-notchedOutline": { borderColor: "#dce0e4", borderRadius: "7px" },
  "&& .MuiOutlinedInput-root:hover .MuiOutlinedInput-notchedOutline": { borderColor: "#a0a8ce" },
  "&& .MuiOutlinedInput-root.Mui-focused .MuiOutlinedInput-notchedOutline": { borderColor: "primary.main", borderWidth: 1 },
  "&& .MuiInputBase-input": { py: "7px", px: "10px", letterSpacing: "normal" },
};

// Select in the card (client's .hr-form select): 40px, 7px corners, light grey border, paper background.
export const policySelectSx = {
  height: 40,
  fontSize: ".85rem",
  bgcolor: "#fafbfb",
  "&&": { borderRadius: "7px" },
  "& .MuiSelect-select": { py: "7px", pl: "14px" },
  "&& .MuiOutlinedInput-notchedOutline": { borderColor: "#dce0e4", borderRadius: "7px" },
  "&&:hover .MuiOutlinedInput-notchedOutline": { borderColor: "#a0a8ce" },
  "&&.Mui-focused .MuiOutlinedInput-notchedOutline": { borderColor: "primary.main", borderWidth: 1 },
};
// Menu of a select in the card: under the field, 9px corners, light blue for the chosen item.
export const policySelectMenuProps = {
  anchorOrigin: { vertical: "bottom", horizontal: "left" },
  transformOrigin: { vertical: "top", horizontal: "left" },
  PaperProps: {
    sx: {
      mt: 0.5,
      borderRadius: "9px",
      border: "1px solid #e0e3e6",
      boxShadow: "0 8px 24px rgba(0,0,0,.10)",
      "& .MuiMenuItem-root": { fontSize: ".85rem", color: "#11142d", "&:hover": { bgcolor: "#f5f7fc" } },
      "& .MuiMenuItem-root.Mui-selected, & .MuiMenuItem-root.Mui-selected:hover": { bgcolor: "primary.light", color: "primary.main", fontWeight: 500 },
    },
  },
} as const;
// Amber note in the card (client's warning colours), e.g. "changing this affects …".
export const policyNoteSx = {
  display: "flex",
  alignItems: "flex-start",
  gap: "8px",
  p: "10px 12px",
  borderRadius: "7px",
  bgcolor: "#fff1d6",
  color: "#a47108",
  fontSize: ".8rem",
  lineHeight: 1.5,
};

// On/off line in the card (client's .ag-toggle-row): bold label and a grey help line on the left, the switch on the right.
export const PolicyToggleRow: React.FC<{
  label: React.ReactNode;
  description?: React.ReactNode;
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
}> = ({ label, description, checked, disabled, onChange }) => (
  <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "18px", py: "6px" }}>
    <Box sx={{ minWidth: 0 }}>
      <Typography component="strong" sx={{ display: "block", fontSize: ".9rem", fontWeight: 500, lineHeight: 1.5, mb: "4px", color: "#11142d" }}>
        {label}
      </Typography>
      {description && <Typography sx={{ fontSize: ".84rem", lineHeight: 1.5, color: "#777e89", m: 0 }}>{description}</Typography>}
    </Box>
    <IOSSwitch
      checked={checked}
      disabled={disabled}
      onChange={(e) => onChange(e.target.checked)}
      inputProps={{ "aria-label": typeof label === "string" ? label : undefined, role: "switch" }}
    />
  </Box>
);

// Small grey (or red) line under a field in the card (client's .ag-fields small).
export const policyHintSx = (error?: boolean) => ({ fontSize: ".74rem", fontWeight: 400, lineHeight: 1.4, color: error ? "error.main" : "#777e89" });

const PolicyCard: React.FC<Props> = ({
  title,
  description,
  dirty,
  saving,
  justSaved,
  onSave,
  saveLabel = "Save changes",
  savingLabel = "Saving...",
  savedLabel = "Saved",
  children,
}) => (
  <Box sx={{ p: { xs: "12px", md: "24px" }, overflow: "auto", flex: 1 }}>
    {/* overflow visible: a list that opens inside the card (e.g. the phone country list) is not cut off */}
    <Box sx={{ maxWidth: 700, border: LINE, borderRadius: "12px", overflow: "visible" }}>
      {/* borderRadius 0: global CSS rounds header and footer elements */}
      <Box component="header" sx={{ p: { xs: "14px", md: "20px" }, borderBottom: LINE, borderRadius: 0 }}>
        <Typography component="h3" sx={{ fontSize: "1.08rem", fontWeight: 500, lineHeight: 1.5, m: "0 0 5px", color: "#11142d" }}>
          {title}
        </Typography>
        {description && <Typography sx={{ fontSize: ".84rem", lineHeight: 1.5, color: "#777e89", m: 0 }}>{description}</Typography>}
      </Box>
      <Box sx={{ p: { xs: "14px", md: "20px" }, display: "flex", flexDirection: "column", gap: "15px" }}>{children}</Box>
      <Box
        component="footer"
        sx={{ borderTop: LINE, borderRadius: 0, p: "13px 20px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px" }}
      >
        <Box component="span" sx={{ display: "flex", alignItems: "center", gap: "7px", color: "#777e89", fontSize: ".8rem", lineHeight: 1.5 }}>
          {justSaved && !dirty && (
            <>
              <IconCheck size={16} stroke={2} />
              {savedLabel}
            </>
          )}
        </Box>
        <Button
          variant="contained"
          disableElevation
          onClick={onSave}
          disabled={!dirty || saving}
          sx={[modalPrimaryBtnSx, { "&.Mui-disabled": { bgcolor: "primary.main", color: "#fff", opacity: 0.4 } }]}
        >
          {saving ? savingLabel : saveLabel}
        </Button>
      </Box>
    </Box>
  </Box>
);

export default PolicyCard;
