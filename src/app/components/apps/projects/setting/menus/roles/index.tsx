"use client";
import React, { useState } from "react";
import {
  Box,
  Button,
  IconButton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import { createColumnHelper } from "@tanstack/react-table";
import { IconPencil, IconPlus, IconTrash } from "@tabler/icons-react";
import { useSession } from "next-auth/react";
import { User } from "next-auth";
import toast from "react-hot-toast";
import api from "@/utils/axios";
import { flexRender } from "@/utils/flexRender";
import CustomCheckbox from "@/app/components/forms/theme-elements/CustomCheckbox";
import SkeletonLoader from "@/app/components/SkeletonLoader";
import TablePaginationFooter from "@/app/components/common/TablePaginationFooter";
import { useServerTable } from "@/hooks/useServerTable";
import SearchField from "@/app/components/apps/surveys/shared/SearchField";
import {
  ConfirmModal,
  ModalShell,
  modalDangerBtnSx,
  modalOutlinedBtnSx,
  modalPrimaryBtnSx,
} from "@/app/components/apps/surveys/shared/FormModal";

// Project roles (System Administration › General › Roles, and the Role page of Project settings), in the client's
// look (.pa-toolbar, .pa-register): a toolbar with search and Add Role, a table (Name | Actions) and
// the paging footer. Add and edit open the client's centred modal; delete (the row's bin, or Remove for the selected
// rows) asks first. Labels say "role" only (Add Role, Name). Same APIs as before: project-roles/get (server search and paging), create, update and delete.

type Role = { id: number; name: string };

const LINE = "#e0e3e6";
const MUTED = "#777e89";
const TEXT = "#11142d";
const DANGER = "#b74653";

// Toolbar (client's .pa-toolbar): 61px, 12px 18px; search 235px; primary button 36px.
const toolbarSx = { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap", minHeight: 61, p: "12px 18px", borderBottom: `1px solid ${LINE}`, flexShrink: 0 };
const searchSx = {
  width: { xs: "100%", sm: 235 },
  "& .MuiInputBase-root": { height: 36, pl: "13px", borderRadius: "9px" },
  "&& .MuiOutlinedInput-notchedOutline": { borderColor: LINE },
  "&& .MuiInputBase-input": { fontSize: "0.86rem", lineHeight: 1.5, letterSpacing: "normal", py: "6px", px: "2px" },
  "&& .MuiInputBase-input::placeholder": { color: "#a2a5aa", opacity: 1 },
};
// Table (client's .pa-register): grey 47px heading, 59px rows, 13px cell padding, role names 500.
const tableSx = {
  // global.css makes body rows 61px unless the table says otherwise
  "--table-row-height": "59px",
  "&& .MuiCheckbox-root": { p: "0 !important" },
  "& th": { bgcolor: "#f3f5f6", height: 47, p: "8px 17px 8px 13px", fontSize: "0.83rem", fontWeight: 600, letterSpacing: "normal", color: TEXT, borderBottom: `1px solid ${LINE}`, whiteSpace: "nowrap" },
  "& td": { height: 59, p: "9px 13px", fontSize: "0.85rem", color: TEXT, borderBottom: `1px solid ${LINE}` },
};
// Row actions (client's .icon-button.pa-edit): 33px round; edit blue, delete red.
const editBtnSx = { width: 33, height: 33, p: 0, color: "primary.main", "&:hover": { bgcolor: "primary.light", color: "primary.main" } };
const deleteBtnSx = { width: 33, height: 33, p: 0, color: DANGER, "&:hover": { bgcolor: "#fbeff1", color: DANGER } };
// Modal field (client's .hr-form label + input): label .85rem 500, input 40px with 7px corners.
const fieldLabelSx = { fontSize: "0.85rem !important", fontWeight: "500 !important", color: TEXT, lineHeight: 1.5, mb: "0 !important" };
const fieldSx = {
  "&& .MuiOutlinedInput-root": { height: 40, borderRadius: "7px", bgcolor: "transparent" },
  "&& .MuiOutlinedInput-notchedOutline": { borderColor: "#dce0e4" },
  "&& .MuiOutlinedInput-root.Mui-focused .MuiOutlinedInput-notchedOutline": { borderWidth: "1px", borderColor: "primary.main" },
  "&& .MuiInputBase-input": { fontSize: "0.85rem", letterSpacing: "normal", p: "7px 10px" },
};
// Disabled blue button (client's .button.primary:disabled): the same blue, faded, white text.
const disabledPrimarySx = { "&.Mui-disabled": { bgcolor: "primary.main", color: "#fff", opacity: 0.4 } };

const columnHelper = createColumnHelper<Role>();

const ProjectRolesList = () => {
  const session = useSession();
  const company = session.data?.user as User & { company_id?: number | null };

  const [data, setData] = useState<Role[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [hoveredRow, setHoveredRow] = useState<number | null>(null);

  // Add / edit modal
  const [editorOpen, setEditorOpen] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [name, setName] = useState("");
  // name when the modal opened: Save stays off until it changes
  const [savedName, setSavedName] = useState("");
  const [saving, setSaving] = useState(false);

  // Delete confirmation (one row or the selected rows)
  const [deleteIds, setDeleteIds] = useState<number[]>([]);
  const [deleting, setDeleting] = useState(false);

  const fetchProjectRoles = async () => {
    setLoading(true);
    try {
      let url = `project-roles/get?company_id=${company?.company_id}&page=${pagination.pageIndex + 1}&limit=${pagination.pageSize}`;
      if (searchTerm) url += `&search=${encodeURIComponent(searchTerm)}`;
      const res = await api.get(url);
      if (res.data) {
        setData(res.data.info || []);
        setPageCount(res.data.data?.totalPages || 0);
        setTotalRows(res.data.data?.totalItems || 0);
      }
    } catch (err) {
      console.error("Failed to fetch project roles", err);
    }
    setLoading(false);
  };

  const openAdd = () => {
    setEditId(null);
    setName("");
    setSavedName("");
    setEditorOpen(true);
  };

  const openEdit = (role: Role) => {
    setEditId(role.id);
    setName(role.name ?? "");
    setSavedName(role.name ?? "");
    setEditorOpen(true);
  };

  const closeEditor = () => {
    if (!saving) setEditorOpen(false);
  };

  const handleSave = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      const result = editId
        ? await api.post("project-roles/update", { id: editId, name, company_id: company?.company_id })
        : await api.post("project-roles/create", { name, company_id: company?.company_id });
      if (result.data.IsSuccess == true) {
        toast.success(result.data.message);
        setEditorOpen(false);
        fetchProjectRoles();
      }
    } catch {
      // the API interceptor shows the error
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      const response = await api.post("project-roles/delete", { ids: deleteIds.join(",") });
      toast.success(response.data.message);
      setSelectedIds(new Set());
      await fetchProjectRoles();
    } catch {
      // the API interceptor shows the error
    } finally {
      setDeleting(false);
      setDeleteIds([]);
    }
  };

  const allChecked = data.length > 0 && data.every((r) => selectedIds.has(r.id));

  const columns = [
    columnHelper.display({
      id: "select",
      header: () => (
        // no .header-checkbox: its 34px height would make the heading row taller than the client's 47px
        <CustomCheckbox
          checked={allChecked}
          indeterminate={selectedIds.size > 0 && !allChecked}
          onChange={(e) => setSelectedIds(e.target.checked ? new Set(data.map((r) => r.id)) : new Set())}
        />
      ),
      cell: ({ row }) => {
        const role = row.original;
        const checked = selectedIds.has(role.id);
        const visible = checked || hoveredRow === role.id;
        return (
          <CustomCheckbox
            checked={checked}
            onClick={(e: React.MouseEvent) => e.stopPropagation()}
            onChange={() => {
              const next = new Set(selectedIds);
              if (checked) next.delete(role.id);
              else next.add(role.id);
              setSelectedIds(next);
            }}
            sx={{ opacity: visible ? 1 : 0, pointerEvents: visible ? "auto" : "none", transition: "opacity 0.2s ease" }}
          />
        );
      },
    }),
    columnHelper.accessor("name", {
      id: "name",
      header: "Name",
      enableSorting: true,
      cell: ({ row }) => (
        <Box component="strong" sx={{ fontWeight: "500 !important" }}>
          {row.original.name ?? "-"}
        </Box>
      ),
    }),
    columnHelper.display({
      id: "actions",
      header: "Actions",
      cell: ({ row }) => (
        // a click here never opens the row
        <Stack direction="row" alignItems="center" onClick={(e) => e.stopPropagation()}>
          <Tooltip title="Edit">
            <IconButton aria-label={`Edit ${row.original.name}`} onClick={() => openEdit(row.original)} sx={editBtnSx}>
              <IconPencil size={16} />
            </IconButton>
          </Tooltip>
          {/* Delete straight from the row (no ⋮ menu); it still asks first */}
          <Tooltip title="Delete">
            <IconButton aria-label={`Delete ${row.original.name}`} onClick={() => setDeleteIds([row.original.id])} sx={deleteBtnSx}>
              <IconTrash size={16} />
            </IconButton>
          </Tooltip>
        </Stack>
      ),
    }),
  ];

  const { table, pagination, setPageCount, totalRows, setTotalRows } = useServerTable({
    data,
    columns,
    fetchData: fetchProjectRoles,
    debounceDependencies: [searchTerm, company?.company_id],
  });

  const simpleColumns = columns.map((c) => ({ name: c.id ?? "", width: "auto" }));
  const deleteName = data.find((r) => r.id === deleteIds[0])?.name ?? "";

  return (
    <Box sx={{ height: "100%", display: "flex", flexDirection: "column", flex: 1, minHeight: 0, overflow: "hidden" }}>
      {/* Toolbar: search, Remove while rows are selected, Add Role */}
      <Box sx={toolbarSx}>
        <SearchField iconStart placeholder="Search roles" value={searchTerm} onChange={setSearchTerm} sx={searchSx} />
        {selectedIds.size > 0 && (
          <Button
            variant="outlined"
            startIcon={<IconTrash size={16} />}
            onClick={() => setDeleteIds(Array.from(selectedIds))}
            sx={[modalDangerBtnSx, { "&&&": { height: 36, minHeight: 36, py: 0 } }]}
          >
            Remove {selectedIds.size}
          </Button>
        )}
        <Box sx={{ flex: 1 }} />
        <Button variant="contained" startIcon={<IconPlus size={17} />} onClick={openAdd} sx={[modalPrimaryBtnSx, { "&&&": { minHeight: 36 } }]}>
          Add Role
        </Button>
      </Box>

      {/* Table */}
      <TableContainer sx={{ flex: 1, minHeight: 0, overflow: "auto" }}>
        <Table stickyHeader aria-label="Roles" sx={tableSx}>
          <TableHead>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  const sorted = header.column.getIsSorted();
                  const sortable = header.column.getCanSort();
                  return (
                    <TableCell
                      key={header.id}
                      sx={{
                        width: header.column.id === "actions" ? 120 : header.column.id === "select" ? 44 : "auto",
                        ...(header.column.id === "select" && { "&&": { pr: 0 } }),
                      }}
                    >
                      <Box
                        onClick={header.column.getToggleSortingHandler()}
                        sx={{ display: "flex", alignItems: "center", cursor: sortable ? "pointer" : "default", "&:hover .hoverIcon": { opacity: 1 } }}
                      >
                        {flexRender(header.column.columnDef.header, header.getContext())}
                        {sortable && (
                          <Box component="span" className="hoverIcon" ml={0.5} sx={{ opacity: sorted ? 1 : 0, transition: "opacity 0.2s", color: sorted ? TEXT : MUTED }}>
                            {sorted === "desc" ? "↓" : "↑"}
                          </Box>
                        )}
                      </Box>
                    </TableCell>
                  );
                })}
              </TableRow>
            ))}
          </TableHead>
          <TableBody>
            {loading ? (
              <SkeletonLoader columns={simpleColumns} rowCount={3} />
            ) : data.length === 0 ? (
              <TableRow>
                <TableCell colSpan={columns.length} sx={{ "&&": { height: 120, textAlign: "center", color: MUTED } }}>
                  {searchTerm ? `No role matches “${searchTerm.trim()}”.` : "No roles yet."}
                </TableCell>
              </TableRow>
            ) : (
              table.getRowModel().rows.map((row) => (
                <TableRow
                  key={row.id}
                  hover
                  // the client's rows open the editor
                  onClick={() => openEdit(row.original)}
                  onMouseEnter={() => setHoveredRow(row.original.id)}
                  onMouseLeave={() => setHoveredRow(null)}
                  sx={{ cursor: "pointer" }}
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id} sx={cell.column.id === "select" ? { "&&": { pr: 0 } } : undefined}>
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>
      <Box sx={{ borderTop: `1px solid ${LINE}`, flexShrink: 0 }}>
        <TablePaginationFooter table={table} totalRows={totalRows} selectedCount={selectedIds.size} />
      </Box>

      {/* Add / edit modal (client's .hr-modal) */}
      <ModalShell
        open={editorOpen}
        title={editId ? "Edit role" : "Add role"}
        onClose={closeEditor}
        onSubmit={handleSave}
        busy={saving}
        footer={
          <>
            <Button variant="outlined" onClick={closeEditor} disabled={saving} sx={[modalOutlinedBtnSx, { "&&&": { py: "8px" } }]}>
              Cancel
            </Button>
            <Button type="submit" variant="contained" disabled={saving || !name.trim() || name.trim() === savedName.trim()} sx={[modalPrimaryBtnSx, disabledPrimarySx]}>
              {saving ? "Saving..." : "Save changes"}
            </Button>
          </>
        }
      >
        <Box sx={{ display: "flex", flexDirection: "column", gap: "6px" }}>
          <Typography component="label" htmlFor="project-role-name" sx={fieldLabelSx}>
            Name
          </Typography>
          <TextField id="project-role-name" autoFocus fullWidth value={name} onChange={(e) => setName(e.target.value)} sx={fieldSx} />
        </Box>
      </ModalShell>

      {/* Delete confirmation */}
      <ConfirmModal
        open={deleteIds.length > 0}
        title={deleteIds.length > 1 ? "Delete roles" : "Delete role"}
        confirmLabel="Delete"
        busy={deleting}
        onClose={() => setDeleteIds([])}
        onConfirm={handleDelete}
        message={
          deleteIds.length > 1
            ? `Are you sure you want to delete ${deleteIds.length} roles?`
            : `Are you sure you want to delete "${deleteName}"?`
        }
      />
    </Box>
  );
};

export default ProjectRolesList;
