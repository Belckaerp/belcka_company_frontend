import React from "react";
import { Box, Button, Typography } from "@mui/material";
import { ModalShell, modalOutlinedBtnSx, modalPrimaryBtnSx } from "@/app/components/apps/surveys/shared/FormModal";

const fieldsSx = {
  gap: "15px",
  "&& .MuiOutlinedInput-root": { height: 40, borderRadius: "7px", bgcolor: "#fafbfb", fontSize: "0.85rem" },
  "&& .MuiOutlinedInput-notchedOutline": { borderColor: "#dce0e4" },
  "& .MuiOutlinedInput-input:not(.MuiInputBase-inputMultiline)": { py: "11px", px: "10px", fontWeight: 400 },
};

export const TradeField: React.FC<{ id: string; label: string; action?: React.ReactNode; children: React.ReactNode }> = ({
  id,
  label,
  action,
  children,
}) => (
  <Box sx={{ display: "flex", flexDirection: "column", gap: "6px", minWidth: 0 }}>
    <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1 }}>
      <Typography component="label" htmlFor={id} sx={{ fontSize: "0.85rem", fontWeight: 500, lineHeight: 1.5, color: "#11142d" }}>
        {label}
      </Typography>
      {action}
    </Box>
    {children}
  </Box>
);

interface TradeFormModalProps {
  open: boolean;
  title: string;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  isSaving: boolean;
  canSave: boolean;
  children: React.ReactNode;
}

const TradeFormModal: React.FC<TradeFormModalProps> = ({ open, title, onClose, onSubmit, isSaving, canSave, children }) => (
  <ModalShell
    open={open}
    title={title}
    onClose={onClose}
    onSubmit={onSubmit}
    busy={isSaving}
    contentSx={fieldsSx}
    footer={
      <>
        <Button variant="outlined" onClick={onClose} disabled={isSaving} sx={{ ...modalOutlinedBtnSx, "&&&": { ...modalOutlinedBtnSx["&&&"], py: "8px" } }}>
          Cancel
        </Button>
        <Button type="submit" variant="contained" disabled={isSaving || !canSave} sx={{ ...modalPrimaryBtnSx, "&&&": { ...modalPrimaryBtnSx["&&&"], minWidth: 0 } }}>
          {isSaving ? "Saving..." : "Save"}
        </Button>
      </>
    }
  >
    {children}
  </ModalShell>
);

export default TradeFormModal;
