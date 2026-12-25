"use client";
import React, { useState } from "react";
import { Box, Button, Divider, IconButton, Stack, Tooltip } from "@mui/material";
import { createColumnHelper } from "@tanstack/react-table";
import { IconArchive, IconPencil, IconPlus } from "@tabler/icons-react";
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
import { actionSx, tableHeadSx, toolbarButtonSx, toolbarRowSx, toolbarSearchSx } from "@/app/components/apps/surveys/shared/listStyle";
import HolidayForm, { formatHolidayDate } from "../form";
import ArchiveHoliday from "../archive";

// System Administration › General › Holidays, in the client's list look (as Leave categories): a toolbar with search
// (Archive while rows are selected), Columns, Archived and Add holiday, then the table (Title | Start date | End date |
// Total days | Added by | Actions) and the paging footer. Edit and Archive are direct row buttons; add / edit open the
// client's centred modal. Same APIs as before (holiday/get, add, edit, archive, archive-list).

export type HolidayItem = {
  id: number;
  company_id: number;
  company_name: string;
  added_by: number;
  added_by_name: string;
  title: string;
  start_date: string;
  end_date: string;
  total_day: string;
  is_archived: boolean;
  created_at: string;
  updated_at: string;
};

const columnHelper = createColumnHelper<HolidayItem>();
const cellSx = { fontSize: ".875rem", color: "#11142d" };

const HolidayList = () => {
  const [data, setData] = useState<HolidayItem[]>([]);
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
    storageKey: `cv_${user?.company_id}_${user?.id}_settings_holidays`,
    enabled: !!user?.id,
  });

  const fetchHolidays = async () => {
    if (!user?.company_id) return;
    setLoading(true);
    try {
      let url = `holiday/get?company_id=${user.company_id}&page=${pagination.pageIndex + 1}&limit=${pagination.pageSize}`;
      if (searchTerm) url += `&search=${encodeURIComponent(searchTerm)}`;
      const res = await api.get(url);
      if (res.data?.info) {
        setData(res.data.info);
        setPageCount(res.data.data?.totalPages || 0);
        setTotalRows(res.data.data?.totalItems || 0);
      }
    } catch (err) {
      console.error("Failed to fetch holidays", err);
    } finally {
      setLoading(false);
    }
  };

  const archive = async () => {
    setArchiving(true);
    try {
      const res = await api.post("holiday/archive", { holiday_ids: toArchive.join(",") });
      toast.success(res.data.message);
      setSelectedRowIds((prev) => {
        const next = new Set(prev);
        toArchive.forEach((id) => next.delete(id));
        return next;
      });
      await fetchHolidays();
    } catch {
      toast.error("Failed to archive holiday");
    } finally {
      setArchiving(false);
      setToArchive([]);
    }
  };

  const columns = [
    selectColumn(data, selectedRowIds, setSelectedRowIds),
    columnHelper.accessor("title", {
      id: "title",
      header: () => "Title",
      cell: ({ row }) => (
        <Box component="span" sx={{ ...cellSx, fontWeight: 500 }}>
          {row.original.title ?? "-"}
        </Box>
      ),
    }),
    columnHelper.accessor("start_date", {
      id: "start_date",
      header: () => "Start date",
      meta: { width: 140 },
      cell: ({ row }) => <Box component="span" sx={cellSx}>{formatHolidayDate(row.original.start_date)}</Box>,
    }),
    columnHelper.accessor("end_date", {
      id: "end_date",
      header: () => "End date",
      meta: { width: 140 },
      cell: ({ row }) => <Box component="span" sx={cellSx}>{formatHolidayDate(row.original.end_date)}</Box>,
    }),
    columnHelper.accessor("total_day", {
      id: "total_day",
      header: () => "Total days",
      meta: { width: 120 },
      cell: ({ row }) => <Box component="span" sx={cellSx}>{row.original.total_day ?? "-"}</Box>,
    }),
    columnHelper.accessor("added_by_name", {
      id: "added_by_name",
      header: () => "Added by",
      meta: { width: 200 },
      cell: ({ row }) => <Box component="span" sx={cellSx}>{row.original.added_by_name ?? "-"}</Box>,
    }),
    columnHelper.display({
      id: "actions",
      header: () => "Actions",
      meta: { width: 100 },
      cell: ({ row }) => (
        <Stack direction="row" gap="4px">
          <Tooltip title="Edit">
            <IconButton aria-label={`Edit ${row.original.title}`} onClick={() => setFormFor(row.original.id)} sx={actionSx}>
              <IconPencil size={16} />
            </IconButton>
          </Tooltip>
          <Tooltip title="Archive">
            <IconButton aria-label={`Archive ${row.original.title}`} onClick={() => setToArchive([row.original.id])} sx={actionSx}>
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
    fetchData: fetchHolidays,
    debounceDependencies: [searchTerm, user?.company_id],
    state: { columnVisibility },
    onColumnVisibilityChange,
  });

  return (
    <Box sx={{ height: "calc(100vh - var(--page-offset, 100px))", display: "flex", flexDirection: "column" }}>
      {/* Toolbar: search (and Archive while rows are selected); Columns, Archived and Add holiday on the right */}
      <Stack direction={{ xs: "column", sm: "row" }} alignItems={{ xs: "stretch", sm: "center" }} justifyContent="space-between" gap={1} sx={toolbarRowSx}>
        <Stack direction="row" alignItems="center" gap="7px" flexWrap="wrap">
          <SearchField iconStart placeholder="Search..." value={searchTerm} onChange={setSearchTerm} sx={toolbarSearchSx} />
        </Stack>
        <Stack direction="row" alignItems="center" justifyContent="end" gap="7px" flexWrap="wrap">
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
            Add holiday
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
          "& table": { minWidth: 820 },
          ...tableHeadSx,
        }}
      >
        <InventoryTable table={table} loading={loading} rowCount={data.length} onRowClick={(row: HolidayItem) => setFormFor(row.id)} />
      </Box>
      <Divider />
      <TablePaginationFooter selectedCount={selectedRowIds.size} table={table} totalRows={totalRows} />

      {/* Add / edit */}
      <HolidayForm
        open={formFor !== null}
        holidayId={formFor || null}
        companyId={user?.company_id}
        onClose={() => setFormFor(null)}
        onSaved={fetchHolidays}
      />

      {/* Archived holidays */}
      <ArchiveHoliday open={archiveDrawerOpen} onClose={() => setArchiveDrawerOpen(false)} onWorkUpdated={fetchHolidays} />

      {/* Archive one or the selected holidays */}
      <ConfirmModal
        open={toArchive.length > 0}
        title={toArchive.length > 1 ? `Archive ${toArchive.length} holidays?` : "Archive holiday?"}
        message={
          toArchive.length > 1
            ? "They move to Archived, where you can restore them."
            : `${data.find((d) => d.id === toArchive[0])?.title ?? "This holiday"} moves to Archived, where you can restore it.`
        }
        confirmLabel="Archive"
        busy={archiving}
        onClose={() => setToArchive([])}
        onConfirm={archive}
      />
    </Box>
  );
};

export default HolidayList;
