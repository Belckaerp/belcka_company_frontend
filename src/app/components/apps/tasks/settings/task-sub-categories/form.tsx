"use client";

import React, { useEffect, useState } from "react";
import { Box, Button, CircularProgress, MenuItem, TextField } from "@mui/material";
import toast from "react-hot-toast";
import api from "@/utils/axios";
import { ModalField, ModalShell, modalPrimaryBtnSx, modalTextBtnSx } from "@/app/components/apps/surveys/shared/FormModal";

// Add / edit a task sub category in the client's centred modal: Name and its Category (both required, as the API
// asks). Same APIs as the old drawers: task-categories/get for the categories, task-sub-categories/get?id= to load,
// task-sub-categories/create and task-sub-categories/update (POST) with { id?, name, category_id, company_id }.

type Props = {
  open: boolean;
  /** null: add a new sub category */
  subCategoryId: number | null;
  companyId?: number | string | null;
  onClose: () => void;
  onSaved: () => void;
};

type Category = { id: number; name: string };

const TaskSubCategoryForm: React.FC<Props> = ({ open, subCategoryId, companyId, onClose, onSaved }) => {
  const isEdit = !!subCategoryId;
  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState<number | "">("");
  const [categories, setCategories] = useState<Category[]>([]);
  const [rowCompanyId, setRowCompanyId] = useState<number | string | null | undefined>(companyId);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [triedSave, setTriedSave] = useState(false);

  useEffect(() => {
    if (!open) return;
    setTriedSave(false);
    setName("");
    setCategoryId("");
    setRowCompanyId(companyId);
    if (!companyId) return;
    let cancelled = false;
    setLoading(true);
    const loadCategories = api
      .get(`task-categories/get?company_id=${companyId}`)
      .then((res) => !cancelled && setCategories(res.data?.info || []))
      .catch((err) => console.error("Failed to fetch categories", err));
    const loadRow = subCategoryId
      ? api
          .get(`task-sub-categories/get?company_id=${companyId}&id=${subCategoryId}`)
          .then((res) => {
            const row = res.data?.info?.[0];
            if (cancelled || !row) return;
            setName(row.name || "");
            setCategoryId(row.category_id ? Number(row.category_id) : "");
            setRowCompanyId(row.company_id || companyId);
          })
          .catch((err) => console.error("Failed to fetch sub category", err))
      : Promise.resolve();
    Promise.all([loadCategories, loadRow]).finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [open, subCategoryId, companyId]);

  const nameError = triedSave && !name.trim();
  const categoryError = triedSave && !categoryId;

  const save = async () => {
    setTriedSave(true);
    if (!name.trim() || !categoryId) return;
    setSaving(true);
    try {
      const payload = { ...(isEdit && { id: subCategoryId }), name: name.trim(), category_id: categoryId, company_id: rowCompanyId };
      const res = await api.post(isEdit ? "task-sub-categories/update" : "task-sub-categories/create", payload);
      if (res.data?.IsSuccess == true) {
        toast.success(res.data.message);
        onSaved();
        onClose();
      } else {
        toast.error(res.data?.message || "Failed to save sub category");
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
      title={isEdit ? "Edit sub category" : "Add sub category"}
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
            />
          </ModalField>
          <ModalField label="Category">
            <TextField
              select
              fullWidth
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value === "" ? "" : Number(e.target.value))}
              error={categoryError}
              helperText={categoryError ? "Select a category" : undefined}
              slotProps={{
                select: {
                  displayEmpty: true,
                  MenuProps: { slotProps: { paper: { sx: { maxHeight: 320 } } } },
                  renderValue: (v: any) =>
                    v ? categories.find((c) => c.id === v)?.name ?? "" : <Box component="span" sx={{ color: "#a2a5aa" }}>Select category</Box>,
                },
              }}
            >
              {categories.length === 0 && (
                <MenuItem disabled value="">
                  No categories yet: add one in Task categories
                </MenuItem>
              )}
              {categories.map((c) => (
                <MenuItem key={c.id} value={c.id}>
                  {c.name}
                </MenuItem>
              ))}
            </TextField>
          </ModalField>
        </>
      )}
    </ModalShell>
  );
};

export default TaskSubCategoryForm;
