import React from "react";
import { Box, IconButton, Typography, Button, Dialog } from "@mui/material";
import Drawer, { PopupFooter, PopupHeader, useCentredDrawer } from "@/app/components/common/CenterDrawer";
import { IconArrowLeft as ArrowBackIcon } from "@tabler/icons-react";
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

// Right-hand drawer used by every Inventory New add / edit form, styled like the other inventory drawers.
// On the screens where drawers open as centred popups (Vehicles…) it is the client's modal instead.
const FormDrawer: React.FC<FormDrawerProps> = (props) =>
  useCentredDrawer("right") ? <FormPopup {...props} /> : <SideFormDrawer {...props} />;

// Centred popup: title with a round ✕ above a line, fields scrolling between, Close + Save at the bottom right.
const FormPopup: React.FC<FormDrawerProps> = ({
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
      paper: { sx: { ...modalPaperSx, width, maxWidth: "calc(100vw - 32px)", m: "16px", bgcolor: "#fff" } },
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

const SideFormDrawer: React.FC<FormDrawerProps> = ({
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
  <Drawer
    anchor="right"
    open={open}
    onClose={onClose}
    sx={{
      width,
      flexShrink: 0,
      // Same level as dialogs, so a drawer opened from a dialog shows on top of it.
      zIndex: (theme) => theme.zIndex.modal,
      "& .MuiDrawer-paper": {
        width: { xs: "100%", sm: width },
        backgroundColor: "#f9f9f9",
      },
    }}
  >
    <Box display="flex" flexDirection="column" height="100%">
      <Box display="flex" alignItems="center" flexWrap="wrap" p={1}>
        <IconButton size="small" onClick={onClose} aria-label="close drawer">
          <ArrowBackIcon size={18} />
        </IconButton>
        <Typography variant="h6" fontWeight={500}>
          {title}
        </Typography>
      </Box>

      <Box
        component="form"
        onSubmit={onSubmit}
        className="address-form"
        sx={{
          display: "flex",
          flexDirection: "column",
          flex: 1,
          minHeight: 0,
          p: 2,
        }}
      >
        <Box
          sx={{
            flex: 1,
            overflowY: "auto",
            display: "flex",
            flexDirection: "column",
            gap: 2,
          }}
        >
          {children}
        </Box>

        <Box sx={{ display: "flex", justifyContent: "start", gap: 2, pt: 2 }}>
          <Button
            color="primary"
            variant="contained"
            size="large"
            type="submit"
            disabled={isSaving}
            className="drawer_buttons"
          >
            {isSaving ? "Saving..." : submitLabel}
          </Button>
          {secondaryAction && (
            <Button
              color="primary"
              variant="outlined"
              size="large"
              disabled={isSaving}
              onClick={secondaryAction.onClick}
            >
              {secondaryAction.label}
            </Button>
          )}
          <Button
            color="inherit"
            variant="outlined"
            onClick={onClose}
          >
            Close
          </Button>
        </Box>
      </Box>
    </Box>
  </Drawer>
);

export default FormDrawer;
