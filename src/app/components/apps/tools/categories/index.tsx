"use client";
import React, { useEffect, useState } from "react";
import {
  Drawer,
  Box,
  IconButton,
  Typography,
  Button,
  CircularProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Stack,
  Tooltip,
} from "@mui/material";
import {
  IconArrowLeft,
  IconEdit,
  IconTrash,
  IconPlus,
  IconX,
} from "@tabler/icons-react";
import api from "@/utils/axios";
import toast from "react-hot-toast";
import { modalFooterSx } from "@/utils/theme/compactTokens";

interface ToolCategoriesDrawerProps {
  open: boolean;
  onClose: () => void;
  companyId?: number | null;
  onWorkUpdated?: () => void;
}

const ToolCategoriesDrawer: React.FC<ToolCategoriesDrawerProps> = ({
  open,
  onClose,
  companyId,
  onWorkUpdated,
}) => {
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const [openDialog, setOpenDialog] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [categoryName, setCategoryName] = useState("");

  const [deleteDialog, setDeleteDialog] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const fetchCategories = async () => {
    if (!companyId) return;
    setLoading(true);
    try {
      const res = await api.get(`tool-categories/get?company_id=${companyId}`);
      if (res.data?.info) {
        setCategories(res.data.info);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      fetchCategories();
    }
  }, [open, companyId]);

  const handleAddEdit = async () => {
    if (!categoryName.trim()) {
      toast.error("Category name is required");
      return;
    }

    setIsSaving(true);
    try {
      const payload = {
        company_id: companyId,
        name: categoryName,
        ...(editingId && { id: editingId }),
      };

      const endpoint = editingId
        ? "tool-categories/update"
        : "tool-categories/create";
      const res = await api.post(endpoint, payload);

      if (res.data?.IsSuccess) {
        toast.success(res.data.message || "Saved successfully");
        setOpenDialog(false);
        onWorkUpdated?.();
        fetchCategories();
      } else {
        toast.error(res.data?.message || "Failed to save");
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Something went wrong");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingId) return;
    try {
      const payload = {
        ids: deletingId.toString(),
      };
      const res = await api.post("tool-categories/delete", payload);
      if (res.data?.IsSuccess) {
        toast.success(res.data.message || "Deleted successfully");
        setDeleteDialog(false);
        fetchCategories();
      } else {
        toast.error(res.data?.message || "Failed to delete");
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Something went wrong");
    }
  };

  const openAdd = () => {
    setEditingId(null);
    setCategoryName("");
    setOpenDialog(true);
  };

  const openEdit = (item: any) => {
    setEditingId(item.id);
    setCategoryName(item.name);
    setOpenDialog(true);
  };

  const openDelete = (id: number) => {
    setDeletingId(id);
    setDeleteDialog(true);
  };

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      PaperProps={{
        sx: {
          width: 460,
          maxWidth: "100%",
          display: "flex",
          flexDirection: "column",
        },
      }}
    >
      <Box
        display="flex"
        alignItems="center"
        justifyContent="space-between"
        gap={1}
        px={2.5}
        py={1.5}
        borderBottom="1px solid"
        borderColor="divider"
      >
        <Box display="flex" alignItems="center" gap={1} minWidth={0}>
          <IconButton size="small" onClick={onClose} aria-label="Back">
            <IconArrowLeft size={18} />
          </IconButton>
          <Typography fontSize="1rem" fontWeight={500} color="text.primary" noWrap>
            Tool categories{categories.length ? ` (${categories.length})` : ""}
          </Typography>
        </Box>
        <Box display="flex" alignItems="center" gap={0.5}>
          <Button
            variant="contained"
            size="small"
            startIcon={<IconPlus size={16} />}
            onClick={openAdd}
          >
            Add category
          </Button>
          <IconButton size="small" onClick={onClose} aria-label="Close">
            <IconX size={18} />
          </IconButton>
        </Box>
      </Box>

      <Box sx={{ flex: 1, overflowY: "auto", px: 2.5, py: 1.5 }}>
        {loading ? (
          <Box display="flex" justifyContent="center" py={4}>
            <CircularProgress size={24} />
          </Box>
        ) : categories.length === 0 ? (
          <Typography className="f-14" color="text.secondary" textAlign="center" py={4}>
            No categories yet. Add one to group your tools.
          </Typography>
        ) : (
          <Box
            sx={{
              border: "1px solid",
              borderColor: "divider",
              borderRadius: "8px",
              bgcolor: "background.paper",
              overflow: "hidden",
            }}
          >
            {categories.map((row, i) => (
              <Box
                key={row.id}
                display="flex"
                alignItems="center"
                justifyContent="space-between"
                gap={1}
                pl={1.5}
                pr={0.75}
                py={0.5}
                sx={{
                  borderTop: i === 0 ? "none" : "1px solid",
                  borderColor: "divider",
                  "&:hover": { bgcolor: "action.hover" },
                }}
              >
                <Typography fontSize="0.875rem" noWrap>
                  {row.name}
                </Typography>
                <Stack direction="row" spacing={0.25} flexShrink={0}>
                  <Tooltip title="Edit">
                    <IconButton
                      onClick={() => openEdit(row)}
                      color="primary"
                      size="small"
                      aria-label={`Edit ${row.name}`}
                    >
                      <IconEdit size={16} />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="Delete">
                    <IconButton
                      onClick={() => openDelete(row.id)}
                      color="error"
                      size="small"
                      aria-label={`Delete ${row.name}`}
                    >
                      <IconTrash size={16} />
                    </IconButton>
                  </Tooltip>
                </Stack>
              </Box>
            ))}
          </Box>
        )}
      </Box>

      {/* Add / Edit Dialog */}
      <Dialog
        open={openDialog}
        onClose={() => setOpenDialog(false)}
        fullWidth
        maxWidth="xs"
      >
        <DialogTitle>
          {editingId ? "Edit category" : "Add category"}
        </DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            margin="dense"
            size="small"
            label="Category name"
            type="text"
            fullWidth
            variant="outlined"
            inputProps={{ maxLength: 50 }}
            value={categoryName}
            onChange={(e) => setCategoryName(e.target.value)}
          />
        </DialogContent>
        <DialogActions disableSpacing sx={modalFooterSx}>
          <Button onClick={() => setOpenDialog(false)} variant="outlined">
            Close
          </Button>
          <Button
            onClick={handleAddEdit}
            variant="contained"
            disabled={isSaving}
          >
            {isSaving ? "Saving..." : "Save"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete Dialog */}
      <Dialog
        open={deleteDialog}
        onClose={() => setDeleteDialog(false)}
        fullWidth
        maxWidth="xs"
      >
        <DialogTitle>Delete category</DialogTitle>
        <DialogContent>
          <Typography className="f-14" color="text.secondary">
            Are you sure you want to delete this category?
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialog(false)} color="inherit" variant="outlined">
            Cancel
          </Button>
          <Button onClick={handleDelete} color="error" variant="contained">
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </Drawer>
  );
};

export default ToolCategoriesDrawer;
