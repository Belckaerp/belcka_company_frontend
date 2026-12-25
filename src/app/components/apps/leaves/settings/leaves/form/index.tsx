"use client";

import React, { useEffect, useState } from "react";
import { Box, Button, CircularProgress, MenuItem, TextField } from "@mui/material";
import toast from "react-hot-toast";
import api from "@/utils/axios";
import { ModalField, ModalShell, modalPrimaryBtnSx, modalTextBtnSx } from "@/app/components/apps/surveys/shared/FormModal";

// Add / edit a leave category in the client's centred modal: Name and Leave type (Paid / Unpaid).
// Same APIs as the old drawers: company-leaves/get?leave_id= to load, company-leaves/create (POST) and
// company-leaves/update (PUT) with { id, name, type, company_id }.

export const LEAVE_TYPES: Record<string, string> = {
  paid: "Paid",
  unpaid: "Unpaid",
};

type Props = {
  open: boolean;
  /** null: add a new category */
  leaveId: number | null;
  companyId?: number | string | null;
  onClose: () => void;
  onSaved: () => void;
};

const LeaveCategoryForm: React.FC<Props> = ({ open, leaveId, companyId, onClose, onSaved }) => {
  const isEdit = !!leaveId;
  const [name, setName] = useState("");
  const [type, setType] = useState("");
  const [rowCompanyId, setRowCompanyId] = useState<number | string | null | undefined>(companyId);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [triedSave, setTriedSave] = useState(false);

  useEffect(() => {
    if (!open) return;
    setTriedSave(false);
    setName("");
    setType("");
    setRowCompanyId(companyId);
    if (!leaveId) return;
    let cancelled = false;
    setLoading(true);
    api
      .get(`company-leaves/get?leave_id=${leaveId}`)
      .then((res) => {
        const row = res.data?.info?.[0];
        if (cancelled || !row) return;
        setName(row.name || "");
        setType(row.type || "");
        setRowCompanyId(row.company_id || companyId);
      })
      .catch((err) => console.error("Failed to fetch leave", err))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [open, leaveId, companyId]);

  const nameError = triedSave && !name.trim();

  const save = async () => {
    setTriedSave(true);
    if (!name.trim()) return;
    setSaving(true);
    try {
      const payload = { ...(isEdit && { id: leaveId }), name: name.trim(), type, company_id: rowCompanyId };
      const res = isEdit ? await api.put("company-leaves/update", payload) : await api.post("company-leaves/create", payload);
      if (res.data?.IsSuccess == true) {
        toast.success(res.data.message);
        onSaved();
        onClose();
      } else {
        toast.error(res.data?.message);
      }
    } catch (error) {
      console.log(error, "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalShell
      open={open}
      title={isEdit ? "Edit leave category" : "Add leave category"}
      subtitle="Paid leave counts towards pay; unpaid leave does not."
      onClose={onClose}
      busy={saving}
      width={480}
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
      footer={
        <>
          <Button onClick={onClose} sx={modalTextBtnSx}>
            Close
          </Button>
          <Button type="submit" variant="contained" disabled={saving || loading} sx={modalPrimaryBtnSx}>
            {saving ? "Saving..." : "Save"}
          </Button>
        </>
      }
    >
      {loading ? (
        <Box sx={{ display: "flex", justifyContent: "center", py: 4 }}>
          <CircularProgress size={24} />
        </Box>
      ) : (
        <>
          <ModalField label="Name">
            <TextField
              fullWidth
              autoFocus
              placeholder="Enter name..."
              value={name}
              onChange={(e) => setName(e.target.value)}
              error={nameError}
              helperText={nameError ? "Enter a name" : undefined}
              slotProps={{ htmlInput: { maxLength: 40 } }}
            />
          </ModalField>
          <ModalField label="Leave type">
            <TextField
              select
              fullWidth
              value={type}
              onChange={(e) => setType(e.target.value)}
              slotProps={{
                select: {
                  displayEmpty: true,
                  renderValue: (v: any) =>
                    v ? LEAVE_TYPES[v] ?? v : <Box component="span" sx={{ color: "#a2a5aa" }}>Select leave type</Box>,
                },
              }}
            >
              {Object.entries(LEAVE_TYPES).map(([key, label]) => (
                <MenuItem key={key} value={key}>
                  {label}
                </MenuItem>
              ))}
            </TextField>
          </ModalField>
        </>
      )}
    </ModalShell>
  );
};

export default LeaveCategoryForm;
