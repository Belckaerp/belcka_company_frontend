import React from "react";
import { Box, Button, Dialog } from "@mui/material";
import { POPUP_MIN_WIDTH, PopupFooter, PopupHeader } from "@/app/components/common/CenterDrawer";
import { modalBackdropSx, modalPaperSx } from "@/app/components/apps/surveys/shared/FormModal";

interface FormDrawerProps {
  open: boolean;
  title: string;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  isSaving: boolean;
  children: React.ReactNode;
  width?: number;
  submitLabel?: string;
  // second submit-style button, e.g. "Save & place order"
  secondaryAction?: { label: string; onClick: () => void };
}

// Centred popup used by every Inventory New add / edit form:
// title with a round ✕ above a line, fields scrolling between, Close + Save at the bottom right.
const FormDrawer: React.FC<FormDrawerProps> = ({
  open,
  title,
  onClose,
  onSubmit,
  isSaving,
  children,
  width = 500,
  submitLabel = "Save",
  secondaryAction,
}) => (
  <Dialog
    open={open}
    onClose={isSaving ? undefined : onClose}
    maxWidth={false}
    slotProps={{
      backdrop: { sx: modalBackdropSx },
      paper: { sx: { ...modalPaperSx, width: Math.max(width, POPUP_MIN_WIDTH), maxWidth: "calc(100vw - 32px)", m: "16px", bgcolor: "#fff" } },
    }}
  >
    <Box
      component="form"
      onSubmit={onSubmit}
      sx={{ display: "flex", flexDirection: "column", minHeight: 0, maxHeight: "calc(100vh - 32px)" }}
    >
      <PopupHeader title={title} onClose={onClose} disabled={isSaving} />

      <Box sx={{ flex: 1, minHeight: 0, overflowY: "auto", display: "flex", flexDirection: "column", gap: 2, px: "24px", py: "20px" }}>
        {children}
      </Box>

      <PopupFooter>
        <Button color="inherit" variant="outlined" onClick={onClose} disabled={isSaving}>
          Close
        </Button>
        {secondaryAction && (
          <Button color="primary" variant="outlined" onClick={secondaryAction.onClick} disabled={isSaving}>
            {secondaryAction.label}
          </Button>
        )}
        <Button color="primary" variant="contained" type="submit" disabled={isSaving} className="drawer_buttons">
          {isSaving ? "Saving..." : submitLabel}
        </Button>
      </PopupFooter>
    </Box>
  </Dialog>
);

export default FormDrawer;
