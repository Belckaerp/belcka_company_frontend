"use client";
import React, { useState } from "react";
import { Box, Button, Divider, IconButton, Stack, Tooltip } from "@mui/material";
import { createColumnHelper } from "@tanstack/react-table";
import { IconPencil, IconPlus, IconTrash } from "@tabler/icons-react";
import toast from "react-hot-toast";
import { useSession } from "next-auth/react";
import { User } from "next-auth";
import api from "@/utils/axios";
import { useServerTable } from "@/hooks/useServerTable";
import TablePaginationFooter from "@/app/components/common/TablePaginationFooter";
import { usePersistentColumnVisibility } from "@/hooks/usePersistentColumnVisibility";
import InventoryTable from "@/app/components/apps/inventory-new/shared/InventoryTable";
import ColumnVisibilityButton from "@/app/components/apps/inventory-new/shared/ColumnVisibilityButton";
import { selectColumn } from "@/app/components/apps/inventory-new/shared/selectColumn";
import SearchField from "@/app/components/apps/surveys/shared/SearchField";
import { ConfirmModal, modalDangerBtnSx } from "@/app/components/apps/surveys/shared/FormModal";
import { actionSx, dangerActionSx, tableHeadSx, toolbarButtonSx, toolbarRowSx, toolbarSearchSx } from "@/app/components/apps/surveys/shared/listStyle";
import TaskCategoryForm from "./form";

// System Administration › General › Task categories, in the client's list look (as Leave categories): a toolbar with
// search (Delete while rows are selected), Columns and Add category, then the table (Name | Actions) and the paging
// footer. Edit and Delete are direct row buttons (task categories are deleted, with their sub categories; there is no
// archive); add / edit open the client's centred modal. Same APIs as before (task-categories/get, create, update, delete).

type TaskCategory = {
  id: number;
  name: string;
  company_id?: number;
};

const columnHelper = createColumnHelper<TaskCategory>();

const TaskCategoryList = () => {
  const [data, setData] = useState<TaskCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedRowIds, setSelectedRowIds] = useState<Set<number>>(new Set());

  // Add / edit (formFor: null = closed, 0 = add, id = edit)
  const [formFor, setFormFor] = useState<number | null>(null);
  // Delete (one row or the selected rows)
  const [toDelete, setToDelete] = useState<number[]>([]);
  const [deleting, setDeleting] = useState(false);

  const session = useSession();
  const company = session.data?.user as User & { company_id?: number | null; id?: string };
  const { columnVisibility, onColumnVisibilityChange } = usePersistentColumnVisibility({
    storageKey: `cv_${company?.company_id}_${company?.id}_task_categories`,
    enabled: !!company?.id,
  });

  const fetchTaskCategories = async () => {
    if (!company?.company_id) return;
    setLoading(true);
    try {
      let url = `task-categories/get?company_id=${company.company_id}&page=${pagination.pageIndex + 1}&limit=${pagination.pageSize}`;
      if (searchTerm) url += `&search=${encodeURIComponent(searchTerm)}`;
      const res = await api.get(url);
      if (res.data) {
        setData(res.data.info || []);
        setPageCount(res.data.data?.totalPages || 0);
        setTotalRows(res.data.data?.totalItems || 0);
      }
    } catch (err) {
      console.error("Failed to fetch task categories", err);
    } finally {
      setLoading(false);
    }
  };

  const remove = async () => {
    setDeleting(true);
    try {
      const res = await api.post("task-categories/delete", { ids: toDelete.join(",") });
      toast.success(res.data.message);
      setSelectedRowIds((prev) => {
        const next = new Set(prev);
        toDelete.forEach((id) => next.delete(id));
        return next;
      });
      await fetchTaskCategories();
    } catch {
      toast.error("Failed to delete");
    } finally {
      setDeleting(false);
      setToDelete([]);
    }
  };

  const columns = [
    selectColumn(data, selectedRowIds, setSelectedRowIds),
    columnHelper.accessor("name", {
      id: "name",
      header: () => "Name",
      cell: ({ row }) => (
        <Box component="span" sx={{ fontSize: ".875rem", fontWeight: 500, color: "#11142d" }}>
          {row.original.name ?? "-"}
        </Box>
      ),
    }),
    columnHelper.display({
      id: "actions",
      header: () => "Actions",
      meta: { width: 100 },
      cell: ({ row }) => (
        <Stack direction="row" gap="4px">
          <Tooltip title="Edit">
            <IconButton aria-label={`Edit ${row.original.name}`} onClick={() => setFormFor(row.original.id)} sx={actionSx}>
              <IconPencil size={16} />
            </IconButton>
          </Tooltip>
          <Tooltip title="Delete">
            <IconButton aria-label={`Delete ${row.original.name}`} onClick={() => setToDelete([row.original.id])} sx={dangerActionSx}>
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
    fetchData: fetchTaskCategories,
    debounceDependencies: [searchTerm, company?.company_id],
    state: { columnVisibility },
    onColumnVisibilityChange,
  });

  return (
    <Box sx={{ height: "calc(100vh - var(--page-offset, 100px))", display: "flex", flexDirection: "column" }}>
      {/* Toolbar: search (and Delete while rows are selected); Columns and Add category on the right */}
      <Stack direction={{ xs: "column", sm: "row" }} alignItems={{ xs: "stretch", sm: "center" }} justifyContent="space-between" gap={1} sx={toolbarRowSx}>
        <Stack direction="row" alignItems="center" gap="7px" flexWrap="wrap">
          <SearchField iconStart placeholder="Search..." value={searchTerm} onChange={setSearchTerm} sx={toolbarSearchSx} />
        </Stack>
        <Stack direction="row" alignItems="center" justifyContent="end" gap="7px" flexWrap="wrap">
          {selectedRowIds.size > 0 && (
            <Button
              variant="outlined"
              startIcon={<IconTrash size={16} />}
              onClick={() => setToDelete(Array.from(selectedRowIds))}
              sx={[modalDangerBtnSx, { "&&&": { height: 35, minHeight: 35, py: 0, px: "12px" } }]}
            >
              Delete {selectedRowIds.size}
            </Button>
          )}
          <ColumnVisibilityButton table={table} label="Columns" sx={toolbarButtonSx} />
          <Button variant="contained" startIcon={<IconPlus size={16} />} onClick={() => setFormFor(0)} sx={toolbarButtonSx}>
            Add category
          </Button>
        </Stack>
      </Stack>
      <Divider />

      <Box
        sx={{
          display: "flex",
          flexDirection: "column",
          flex: 1,
          minHeight: 130,
          "& .MuiTableCell-root": { px: "12px" },
          "&& thead .header-checkbox": { height: "auto !important", width: "auto !important", p: "0 !important" },
          "& table": { minWidth: 420 },
          ...tableHeadSx,
        }}
      >
        <InventoryTable table={table} loading={loading} rowCount={data.length} onRowClick={(row: TaskCategory) => setFormFor(row.id)} />
      </Box>
      <Divider />
      <TablePaginationFooter selectedCount={selectedRowIds.size} table={table} totalRows={totalRows} />

      {/* Add / edit */}
      <TaskCategoryForm
        open={formFor !== null}
        categoryId={formFor || null}
        companyId={company?.company_id}
        onClose={() => setFormFor(null)}
        onSaved={fetchTaskCategories}
      />

      {/* Delete one or the selected categories */}
      <ConfirmModal
        open={toDelete.length > 0}
        title={toDelete.length > 1 ? `Delete ${toDelete.length} task categories?` : "Delete task category?"}
        message={
          toDelete.length > 1 ? (
            "These task categories and their sub categories will be deleted."
          ) : (
            <>
              Delete <b>{data.find((d) => d.id === toDelete[0])?.name ?? "this category"}</b>? Its sub categories will be deleted too.
            </>
          )
        }
        confirmLabel="Delete"
        confirmColor="error"
        busy={deleting}
        onClose={() => setToDelete([])}
        onConfirm={remove}
      />
    </Box>
  );
};

export default TaskCategoryList;
