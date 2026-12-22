"use client";

import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import {
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  TextField,
} from "@mui/material";
import { IconCheck, IconX } from "@tabler/icons-react";

// "Review request" modal shared by the request lists outside the Requests inbox (project capacity, timesheet):
// the same look as HR › Approvals and Requests — key / value rows, an optional note, the request's own content,
// and Reject / Approve while it can be decided.

export type ReviewStatus = "pending" | "approved" | "rejected" | "other";

const BADGE: Record<ReviewStatus, { bg: string; color: string }> = {
  pending: { bg: "#fff1d6", color: "#a47108" },
  approved: { bg: "#e1f5ec", color: "#267854" },
  rejected: { bg: "#fbeff1", color: "#b74653" },
  other: { bg: "#eef0f2", color: "#5a6169" },
};

export const ReviewStatusPill: React.FC<{ status: ReviewStatus; label?: string }> = ({ status, label }) => {
  const { t } = useTranslation();
  return (
    <Box
      component="span"
      sx={{
        display: "inline-flex",
        borderRadius: "5px",
        px: 1,
        py: 0.5,
        fontSize: "0.77rem",
        fontWeight: 600,
        whiteSpace: "nowrap",
        textTransform: "capitalize",
        bgcolor: BADGE[status].bg,
        color: BADGE[status].color,
      }}
    >
      {t(label || status)}
    </Box>
  );
};

// "Review ›" row button (as in HR › Approvals).
export const ReviewButton: React.FC<{ pending: boolean; onClick: (e: React.MouseEvent) => void }> = ({ pending, onClick }) => {
  const { t } = useTranslation();
  return (
    <Button
      size="small"
      onClick={(e) => {
        e.stopPropagation();
        onClick(e);
      }}
      sx={{ textTransform: "none", minWidth: 0, px: 1, whiteSpace: "nowrap" }}
    >
      {pending ? t("Review") : t("View")} ›
    </Button>
  );
};

type Props = {
  open: boolean;
  onClose: () => void;
  rows: [string, React.ReactNode][];
  /** Reject / Approve are shown when true; otherwise only Close */
  canDecide: boolean;
  /** "none": no note box; "optional" / "required": a note sent with the rejection */
  rejectNote?: "none" | "optional" | "required";
  onApprove: () => void | Promise<void>;
  onReject: (note: string) => void | Promise<void>;
  /** which decision is running (spinner on its button) */
  busy?: "approve" | "reject" | null;
  /** extra buttons at the bottom left */
  footerStart?: React.ReactNode;
  width?: number;
  children?: React.ReactNode;
};

const ReviewRequestModal: React.FC<Props> = ({
  open,
  onClose,
  rows,
  canDecide,
  rejectNote = "none",
  onApprove,
  onReject,
  busy = null,
  footerStart,
  width = 600,
  children,
}) => {
  const { t } = useTranslation();
  const [note, setNote] = useState("");

  useEffect(() => {
    if (open) setNote("");
  }, [open]);

  const reject = () => {
    if (rejectNote === "required" && !note.trim()) {
      toast.error(t("Please add a reason for rejecting."));
      return;
    }
    onReject(note.trim());
  };

  return (
    <Dialog open={open} onClose={() => !busy && onClose()} fullWidth maxWidth="sm" PaperProps={{ sx: { maxWidth: width } }}>
      <DialogTitle sx={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        {t("Review request")}
        <IconButton size="small" onClick={onClose} disabled={!!busy} aria-label={t("Close")}>
          <IconX size={18} />
        </IconButton>
      </DialogTitle>
      <DialogContent>
        <Box
          component="dl"
          sx={{
            display: "grid",
            gridTemplateColumns: "120px minmax(0, 1fr)",
            rowGap: 1.25,
            columnGap: 2,
            m: 0,
            fontSize: "0.88rem",
            "& dt": { color: "text.secondary" },
            "& dd": { m: 0, overflowWrap: "anywhere", whiteSpace: "pre-wrap" },
          }}
        >
          {rows.map(([label, value]) => (
            <React.Fragment key={label}>
              <dt>{t(label)}</dt>
              <dd>{value ?? "—"}</dd>
            </React.Fragment>
          ))}
        </Box>
        {canDecide && rejectNote !== "none" && (
          <TextField
            fullWidth
            multiline
            minRows={2}
            sx={{ mt: 2 }}
            label={rejectNote === "required" ? t("Note (required to reject)") : t("Note (optional)")}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            inputProps={{ maxLength: 500 }}
          />
        )}
        {children && <Box sx={{ mt: 2.5 }}>{children}</Box>}
      </DialogContent>
      <DialogActions>
        {footerStart && <Box sx={{ mr: "auto" }}>{footerStart}</Box>}
        {canDecide ? (
          <>
            <Button
              variant="outlined"
              color="error"
              disabled={!!busy}
              startIcon={busy === "reject" ? <CircularProgress size={14} color="inherit" /> : <IconX size={15} />}
              onClick={reject}
            >
              {t("Reject")}
            </Button>
            <Button
              variant="contained"
              disabled={!!busy}
              startIcon={busy === "approve" ? <CircularProgress size={14} color="inherit" /> : <IconCheck size={16} />}
              onClick={() => onApprove()}
            >
              {t("Approve")}
            </Button>
          </>
        ) : (
          <Button variant="outlined" onClick={onClose}>
            {t("Close")}
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
};

export default ReviewRequestModal;
