"use client";

import React from "react";
import { Box, Button, Dialog, IconButton, Typography } from "@mui/material";
import { IconX } from "@tabler/icons-react";

type Props = {
  open: boolean;
  title: string;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  isSaving: boolean;
  children: React.ReactNode;
  submitLabel?: string;
  width?: number;
};

// Shared look of the client's modal (.modal), also used by the Create survey form.
export const modalPaperSx = { borderRadius: "9px", bgcolor: "#fff", boxShadow: "0 20px 40px rgba(0,0,0,.25)", overflow: "hidden" };
export const modalBackdropSx = { bgcolor: "rgba(0,0,0,.5)" };
export const modalTitleSx = { fontSize: "1.25rem", fontWeight: 600, letterSpacing: "-0.025em", lineHeight: 1.5, color: "#11142d" };
export const modalCloseIconSx = { width: 40, height: 40, color: "#11142d", "&:hover": { bgcolor: "primary.light", color: "primary.main" } };
// Close: plain text button; Save: blue. 34px, 8px 16px, 9px corners, 600 (client's .button).
export const modalTextBtnSx = { "&&&": { minHeight: 34, px: "16px", py: "8px", lineHeight: 1.5 }, borderRadius: "9px", fontWeight: 600, color: "#11142d", bgcolor: "transparent", "&:hover": { bgcolor: "primary.light", color: "#11142d" } };
export const modalPrimaryBtnSx = { "&&&": { minHeight: 34, px: "16px", py: "8px", lineHeight: 1.5 }, borderRadius: "9px", fontWeight: 600, "&&:hover": { bgcolor: "primary.dark", color: "#fff" } };
// Fields inside the modal: 8px corners, normal letter spacing, solid grey placeholder, 1px border + ring on focus, client's switch.
export const modalFieldsSx = {
  // "&&": beats the theme's .MuiInputBase-root.MuiOutlinedInput-root corners; dropdowns as tall as text fields (42px)
  "&& .MuiOutlinedInput-root": { borderRadius: "8px", bgcolor: "transparent" },
  "&& .MuiAutocomplete-root .MuiOutlinedInput-root": { minHeight: 42 },
  // multi-line fields: text starts 12px in, like the one-line ones
  "&& .MuiInputBase-multiline": { p: "11px 12px" },
  "&& .MuiInputBase-multiline .MuiInputBase-input": { p: 0 },
  // text as the browser draws the client's inputs: normal letter spacing, solid grey placeholder
  "&& .MuiInputBase-input": { letterSpacing: "normal" },
  "&& .MuiInputBase-input::placeholder": { color: "#757575", opacity: 1 },
  "& .MuiOutlinedInput-input:not(.MuiInputBase-inputMultiline)": { py: "12px", px: "12px" },
  // focus: 1px blue border and a 2px blue ring 2px outside (client's input:focus + :focus-visible)
  "&& .MuiOutlinedInput-root.Mui-focused .MuiOutlinedInput-notchedOutline": { borderWidth: "1px", borderColor: "primary.main" },
  "&& .MuiOutlinedInput-root.Mui-focused": { outline: "2px solid", outlineColor: "primary.main", outlineOffset: "2px" },
  // switch: the client's 35×21 pill, grey off / blue on, 15px white knob
  // (root class repeated so these beat the theme's .MuiSwitch-sizeMedium sizes)
  "&& .MuiSwitch-root.MuiSwitch-root": { width: 35, height: 21, p: 0, m: 0 },
  // knob 3px in: margin only, as IOSSwitch (padding as well would push it 6px in)
  "&& .MuiSwitch-root.MuiSwitch-root .MuiSwitch-switchBase": { p: 0, m: "3px", top: 0, left: 0, "&.Mui-checked": { transform: "translateX(14px)", color: "#fff" } },
  "&& .MuiSwitch-root.MuiSwitch-root .MuiSwitch-thumb": { width: 15, height: 15, boxShadow: "0 1px 3px rgba(0,0,0,.13)", color: "#fff" },
  "&& .MuiSwitch-root.MuiSwitch-root .MuiSwitch-track": { borderRadius: "99px", opacity: 1, bgcolor: "#b5b9bd" },
  "&& .MuiSwitch-root.MuiSwitch-root .Mui-checked + .MuiSwitch-track": { opacity: 1, bgcolor: "primary.main" },
  "&& .MuiFormControlLabel-root": { ml: 0, gap: "9px" },
};

// Outlined button (client's .button.outlined) and the red outlined one for delete / remove (.hr-danger-button).
export const modalOutlinedBtnSx = { "&&&": { minHeight: 34, px: "16px", py: "7px", lineHeight: 1.5 }, borderRadius: "9px", fontWeight: 600, borderColor: "#a0a8ce", color: "primary.main", "&:hover": { bgcolor: "primary.light", borderColor: "primary.main" } };
// Colours as "&&&" too: the theme's .MuiButton-outlinedPrimary border (blue-grey, blue on hover) is two classes and would win.
export const modalDangerBtnSx = {
  "&&&": { minHeight: 34, px: "16px", py: "7px", lineHeight: 1.5, color: "#b74653", borderColor: "#dba0a7" },
  "&&&:hover": { bgcolor: "#fbeff1", borderColor: "#b74653", color: "#b74653" },
  borderRadius: "9px",
  fontWeight: 600,
};
// Small grey line under a modal title or a block (client's muted .82rem text).
export const modalSubtitleSx = { fontSize: "0.85rem", lineHeight: 1.5, color: "#777e89", fontWeight: 400 };
// Plain text in a modal: 1rem dark, like the client's modal body.
export const modalTextSx = { fontSize: "1rem", lineHeight: 1.5, color: "#11142d" };

type ShellProps = {
  open: boolean;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  onClose: () => void;
  /** while saving: ✕ and backdrop do not close it */
  busy?: boolean;
  width?: number;
  /** buttons at the bottom right */
  footer?: React.ReactNode;
  /** text or a control at the bottom left (e.g. "3 selected") */
  footerStart?: React.ReactNode;
  /** when given, the modal is a form and Enter submits it */
  onSubmit?: (e: React.FormEvent) => void;
  /** extra styles for the scrolling content (e.g. no gap, no side padding for a full-width list) */
  contentSx?: object;
  children: React.ReactNode;
};

// The client's centred modal (.modal): 66px heading with the title and a round ✕, scrolling content 24px in,
// buttons bottom right. Every Survey popup uses it, so they all look the same.
export const ModalShell: React.FC<ShellProps> = ({ open, title, subtitle, onClose, busy, width = 600, footer, footerStart, onSubmit, contentSx, children }) => (
  <Dialog
    open={open}
    onClose={busy ? undefined : onClose}
    maxWidth={false}
    slotProps={{
      backdrop: { sx: modalBackdropSx },
      paper: { sx: { width, maxWidth: "calc(100vw - 30px)", m: "15px", ...modalPaperSx } },
    }}
  >
    <Box
      component={onSubmit ? "form" : "div"}
      onSubmit={onSubmit}
      sx={{ display: "flex", flexDirection: "column", minHeight: 0, maxHeight: "calc(100vh - 30px)" }}
    >
      {/* .modal-heading: 66px, title on the left, round ✕ on the right, a line below (as the popup drawers) */}
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1, minHeight: 66, py: "10px", pl: "24px", pr: "18px", flexShrink: 0, borderBottom: "1px solid #e0e3e6" }}>
        <Box sx={{ minWidth: 0 }}>
          <Typography component="h2" sx={modalTitleSx}>
            {title}
          </Typography>
          {subtitle && <Typography sx={modalSubtitleSx}>{subtitle}</Typography>}
        </Box>
        <IconButton aria-label="Close" onClick={onClose} disabled={busy} sx={{ ...modalCloseIconSx, flexShrink: 0 }}>
          <IconX size={20} />
        </IconButton>
      </Box>

      {/* .modal-content + .demo-form-fields: 24px at the sides, fields 17px apart, 42px inputs with 8px corners */}
      <Box sx={{ px: "24px", py: "20px", overflowY: "auto", display: "flex", flexDirection: "column", gap: "17px", minHeight: 0, ...modalFieldsSx, ...contentSx }}>
        {children}
      </Box>

      {/* .modal-footer */}
      {(footer || footerStart) && (
        <Box sx={{ display: "flex", justifyContent: "flex-end", alignItems: "center", flexWrap: "wrap", gap: "6px", px: "16px", py: "12px", flexShrink: 0, borderTop: "1px solid #e0e3e6" }}>
          {footerStart && <Box sx={{ mr: "auto", minWidth: 0 }}>{footerStart}</Box>}
          {footer}
        </Box>
      )}
    </Box>
  </Dialog>
);

// Add / edit form in the client's centred modal: title with a round ✕, fields 17px apart, Close + Save at the bottom right.
// Same props as FormDrawer, so a form can switch from the drawer to this one.
const FormModal: React.FC<Props> = ({ open, title, onClose, onSubmit, isSaving, children, submitLabel = "Save", width = 600 }) => (
  <ModalShell
    open={open}
    title={title}
    onClose={onClose}
    onSubmit={onSubmit}
    busy={isSaving}
    width={width}
    footer={
      <>
        <Button onClick={onClose} disabled={isSaving} sx={modalTextBtnSx}>
          Close
        </Button>
        <Button type="submit" variant="contained" disabled={isSaving} sx={modalPrimaryBtnSx}>
          {isSaving ? "Saving..." : submitLabel}
        </Button>
      </>
    }
  >
    {children}
  </ModalShell>
);

// Yes / no question in the client's modal: Close + Delete (red outlined) or a blue button.
// Same props as the inventory ConfirmDialog, so a screen can swap one for the other.
export const ConfirmModal: React.FC<{
  open: boolean;
  title: string;
  message: React.ReactNode;
  confirmLabel?: string;
  confirmColor?: "error" | "primary" | "success";
  busy?: boolean;
  onClose: () => void;
  onConfirm: () => void;
  children?: React.ReactNode;
}> = ({ open, title, message, confirmLabel = "Remove", confirmColor = "error", busy, onClose, onConfirm, children }) => (
  <ModalShell
    open={open}
    title={title}
    onClose={onClose}
    busy={busy}
    width={450}
    footer={
      <>
        <Button onClick={onClose} disabled={busy} sx={modalTextBtnSx}>
          Close
        </Button>
        {confirmColor === "error" ? (
          <Button variant="outlined" onClick={onConfirm} disabled={busy} sx={modalDangerBtnSx}>
            {busy ? "Please wait..." : confirmLabel}
          </Button>
        ) : (
          <Button variant="contained" onClick={onConfirm} disabled={busy} sx={modalPrimaryBtnSx}>
            {busy ? "Please wait..." : confirmLabel}
          </Button>
        )}
      </>
    }
  >
    <Typography component="div" sx={modalTextSx}>
      {message}
    </Typography>
    {children}
  </ModalShell>
);

// One field in the modal (client's .demo-form-fields label): label .875rem, 5px above the control, grey hint below.
export const ModalField: React.FC<{ label: string; hint?: string; children: React.ReactNode }> = ({ label, hint, children }) => (
  <Box sx={{ display: "flex", flexDirection: "column", gap: "5px" }}>
    {/* 400: the client's modal labels are regular (global.css makes a label above a field 500, as in drawers) */}
    <Typography component="span" sx={{ fontSize: "0.875rem", fontWeight: "400 !important", color: "#11142d", lineHeight: 1.5, mb: "0 !important" }}>
      {label}
    </Typography>
    {children}
    {hint && <Typography sx={{ fontSize: "0.78rem", lineHeight: 1.5, color: "#777e89" }}>{hint}</Typography>}
  </Box>
);

export default FormModal;
