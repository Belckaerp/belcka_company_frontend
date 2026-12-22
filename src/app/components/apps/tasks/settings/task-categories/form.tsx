"use client";

import React, { useEffect, useState } from "react";
import { Box, Button, CircularProgress, TextField } from "@mui/material";
import toast from "react-hot-toast";
import api from "@/utils/axios";
import { ModalField, ModalShell, modalPrimaryBtnSx, modalTextBtnSx } from "@/app/components/apps/surveys/shared/FormModal";

// Add / edit a task category in the client's centred modal: Name. Same APIs as the old drawers:
// task-categories/get?id= to load, task-categories/create and task-categories/update (POST) with { id?, name, company_id }.

type Props = {
  open: boolean;
  /** null: add a new category */
  categoryId: number | null;
  companyId?: number | string | null;
  onClose: () => void;
  onSaved: () => void;
};

const TaskCategoryForm: React.FC<Props> = ({ open, categoryId, companyId, onClose, onSaved }) => {
  const isEdit = !!categoryId;
  const [name, setName] = useState("");
  const [rowCompanyId, setRowCompanyId] = useState<number | string | null | undefined>(companyId);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [triedSave, setTriedSave] = useState(false);

  useEffect(() => {
    if (!open) return;
    setTriedSave(false);
    setName("");
    setRowCompanyId(companyId);
    if (!categoryId) return;
    let cancelled = false;
    setLoading(true);
    api
      .get(`task-categories/get?company_id=${companyId}&id=${categoryId}`)
      .then((res) => {
        const row = res.data?.info?.[0];
        if (cancelled) return;
        if (!row) {
          toast.error("Category not found");
          return;
        }
        setName(row.name || "");
        setRowCompanyId(row.company_id || companyId);
      })
      .catch((err) => {
        console.error("Failed to fetch task category", err);
        if (!cancelled) toast.error(err?.response?.data?.message || "Failed to load category");
      })
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [open, categoryId, companyId]);

  const nameError = triedSave && !name.trim();

  const save = async () => {
    setTriedSave(true);
    if (!name.trim()) return;
    setSaving(true);
    try {
      const payload = { ...(isEdit && { id: categoryId }), name: name.trim(), company_id: rowCompanyId };
      const res = await api.post(isEdit ? "task-categories/update" : "task-categories/create", payload);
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
      title={isEdit ? "Edit task category" : "Add task category"}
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
        <ModalField label="Name">
          <TextField
            fullWidth
            autoFocus
            placeholder="Enter name..."
            value={name}
            onChange={(e) => setName(e.target.value)}
            error={nameError}
            helperText={nameError ? "Enter a name" : undefined}
          />
        </ModalField>
      )}
    </ModalShell>
  );
};

export default TaskCategoryForm;
