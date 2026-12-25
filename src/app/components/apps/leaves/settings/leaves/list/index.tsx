"use client";
import React, { useState } from "react";
import { Box, Button, Divider, IconButton, Stack, Tooltip } from "@mui/material";
import { createColumnHelper } from "@tanstack/react-table";
import { IconArchive, IconPencil, IconPlus, IconShield } from "@tabler/icons-react";
import { usePathname, useRouter } from "next/navigation";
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
import { actionSx, pillSx, tableHeadSx, toolbarButtonSx, toolbarRowSx, toolbarSearchSx } from "@/app/components/apps/surveys/shared/listStyle";
import LeaveCategoryForm, { LEAVE_TYPES } from "../form";
import ArchiveLeave from "../archive";

// System Administration › General › Leave categories, in the client's list look (as Expense categories):
// a toolbar with search (Archive while rows are selected), Columns, Leave limit, Archived and Add category, then the
// table (Name | Type | Actions) and the paging footer. Edit and Archive are direct row buttons; add / edit open the
// client's centred modal. Same APIs as before (company-leaves/get, create, update, archive, archive-list).
// The old gear opened the leave-limit drawer: that setting is its own page now, so the button opens it there.

export type LeaveList = {
  id: number;
  name: string;
  type: string;
  company_name?: string;
};

const columnHelper = createColumnHelper<LeaveList>();

const LeaveCategoryList = () => {
  const router = useRouter();
  const pathname = usePathname();
  const [data, setData] = useState<LeaveList[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedRowIds, setSelectedRowIds] = useState<Set<number>>(new Set());

  // Add / edit (formFor: null = closed, 0 = add, id = edit)
  const [formFor, setFormFor] = useState<number | null>(null);
  const [archiveDrawerOpen, setArchiveDrawerOpen] = useState(false);
  // Archive (one row or the selected rows)
  const [toArchive, setToArchive] = useState<number[]>([]);
  const [archiving, setArchiving] = useState(false);

  const session = useSession();
  const user = session.data?.user as User & { company_id?: number | null; id?: string };
  const { columnVisibility, onColumnVisibilityChange } = usePersistentColumnVisibility({
    storageKey: `cv_${user?.company_id}_${user?.id}_settings_leaves`,
    enabled: !!user?.id,
  });

  const fetchLeaves = async () => {
    if (!user?.company_id) return;
    setLoading(true);
    try {
      let url = `company-leaves/get?company_id=${user.company_id}&page=${pagination.pageIndex + 1}&limit=${pagination.pageSize}`;
      if (searchTerm) url += `&search=${encodeURIComponent(searchTerm)}`;
      const res = await api.get(url);
      if (res.data) {
        setData(res.data.info || []);
        setPageCount(res.data.data?.totalPages || 0);
        setTotalRows(res.data.data?.totalItems || 0);
      }
    } catch (err) {
      console.error("Failed to fetch leave", err);
    } finally {
      setLoading(false);
    }
  };

  const archive = async () => {
    setArchiving(true);
    try {
      const res = await api.post("company-leaves/archive", { leave_ids: toArchive.join(",") });
      toast.success(res.data.message);
      setSelectedRowIds((prev) => {
        const next = new Set(prev);
        toArchive.forEach((id) => next.delete(id));
        return next;
      });
      await fetchLeaves();
    } catch {
      toast.error("Failed to archive");
    } finally {
      setArchiving(false);
      setToArchive([]);
    }
  };

  const columns = [
    selectColumn(data, selectedRowIds, setSelectedRowIds),
    columnHelper.accessor("name", {
      id: "name",
      header: () => "Name",
      cell: ({ row }) => (
        <Box component="span" sx={{ fontSize: ".875rem", fontWeight: 500, color: "#11142d", textTransform: "capitalize" }}>
          {row.original.name ?? "-"}
        </Box>
      ),
    }),
    columnHelper.accessor("type", {
      id: "type",
      header: () => "Type",
      meta: { width: 160 },
      cell: ({ row }) => {
        const type = row.original.type;
        if (!type) return "-";
        return <Box component="span" sx={pillSx(type === "paid" ? "green" : "grey")}>{LEAVE_TYPES[type] ?? type}</Box>;
      },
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
          <Tooltip title="Archive">
            <IconButton aria-label={`Archive ${row.original.name}`} onClick={() => setToArchive([row.original.id])} sx={actionSx}>
              <IconArchive size={16} />
            </IconButton>
          </Tooltip>
        </Stack>
      ),
    }),
  ];

  const { table, pagination, setPageCount, totalRows, setTotalRows } = useServerTable({
    data,
    columns,
    fetchData: fetchLeaves,
    debounceDependencies: [searchTerm, user?.company_id],
    state: { columnVisibility },
    onColumnVisibilityChange,
  });

  return (
    <Box sx={{ height: "calc(100vh - var(--page-offset, 100px))", display: "flex", flexDirection: "column" }}>
      {/* Toolbar: search (and Archive while rows are selected); Columns, Leave limit, Archived and Add category on the right */}
      <Stack direction={{ xs: "column", sm: "row" }} alignItems={{ xs: "stretch", sm: "center" }} justifyContent="space-between" gap={1} sx={toolbarRowSx}>
        <Stack direction="row" alignItems="center" gap="7px" flexWrap="wrap">
          <SearchField iconStart placeholder="Search..." value={searchTerm} onChange={setSearchTerm} sx={toolbarSearchSx} />
        </Stack>
        <Stack direction="row" alignItems="center" justifyContent="end" gap="7px" flexWrap="wrap">
          <Button
            variant="outlined"
            startIcon={<IconShield size={16} />}
            onClick={() => router.replace(`${pathname}?page=leave-limit`, { scroll: false })}
            sx={toolbarButtonSx}
          >
            Leave limit
          </Button>
          <Button variant="outlined" startIcon={<IconArchive size={16} />} onClick={() => setArchiveDrawerOpen(true)} sx={toolbarButtonSx}>
            Archived
          </Button>
          {selectedRowIds.size > 0 && (
            <Button
              variant="outlined"
              startIcon={<IconArchive size={16} />}
              onClick={() => setToArchive(Array.from(selectedRowIds))}
              sx={[modalDangerBtnSx, { "&&&": { height: 35, minHeight: 35, py: 0 } }]}
            >
              Archive {selectedRowIds.size}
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
          "& table": { minWidth: 480 },
          ...tableHeadSx,
        }}
      >
        <InventoryTable table={table} loading={loading} rowCount={data.length} onRowClick={(row: LeaveList) => setFormFor(row.id)} />
      </Box>
      <Divider />
      <TablePaginationFooter selectedCount={selectedRowIds.size} table={table} totalRows={totalRows} />

      {/* Add / edit */}
      <LeaveCategoryForm
        open={formFor !== null}
        leaveId={formFor || null}
        companyId={user?.company_id}
        onClose={() => setFormFor(null)}
        onSaved={fetchLeaves}
      />

      {/* Archived categories */}
      <ArchiveLeave open={archiveDrawerOpen} onClose={() => setArchiveDrawerOpen(false)} onWorkUpdated={fetchLeaves} />

      {/* Archive one or the selected categories */}
      <ConfirmModal
        open={toArchive.length > 0}
        title={toArchive.length > 1 ? `Archive ${toArchive.length} leave categories?` : "Archive leave category?"}
        message={
          toArchive.length > 1
            ? "They move to Archived, where you can restore them."
            : `${data.find((d) => d.id === toArchive[0])?.name ?? "This category"} moves to Archived, where you can restore it.`
        }
        confirmLabel="Archive"
        busy={archiving}
        onClose={() => setToArchive([])}
        onConfirm={archive}
      />
    </Box>
  );
};

export default LeaveCategoryList;
