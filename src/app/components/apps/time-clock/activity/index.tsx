"use client";

// Bookkeeper Activities as a page of its own (Finance → Bookkeeper → Activity tab).
// Same data as the activities drawer (time-clock/bookkeeper-history), shown as a list like Pricework / Expense.
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Avatar,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  FormGroup,
  IconButton,
  InputAdornment,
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
import { IconFilter, IconSearch, IconX } from "@tabler/icons-react";
import {
  ColumnDef,
  PaginationState,
  getCoreRowModel,
  useReactTable,
} from "@tanstack/react-table";
import Image from "next/image";
import { useSession } from "next-auth/react";
import { User } from "next-auth";
import { useTranslation } from "react-i18next";
import { format } from "date-fns";
import api from "@/utils/axios";
import { flexRender } from "@/utils/flexRender";
import DateRangePickerBox from "@/app/components/common/DateRangePickerBox";
import TablePaginationFooter from "@/app/components/common/TablePaginationFooter";
import DiffChanges from "@/app/components/common/DiffChanges";
import ActivityTagBadge from "@/app/components/common/ActivityTagBadge";
import CustomCheckbox from "@/app/components/forms/theme-elements/CustomCheckbox";
import SkeletonLoader from "@/app/components/SkeletonLoader";
import { presentOptions, useVisibleFilterOptions } from "@/utils/uniqueFilterOptions";

type ActivityRow = {
  id: number;
  user_id?: number | null;
  user_name?: string | null;
  user_thumb_image?: string | null;
  request_type?: number | null;
  type_name?: string | null;
  message?: string | null;
  note?: string | null;
  action_by?: string | null;
  date?: string | null;
  time?: string | null;
  diff_data?: any[] | null;
};

const ACTIVITY_TYPES = [
  { value: "timesheet", label: "Timesheet" },
  { value: "worklog", label: "Worklog" },
  { value: "penalty", label: "Penalty" },
  { value: "expense", label: "Expense" },
  { value: "leave", label: "Leave" },
  { value: "pricework", label: "Pricework" },
  { value: "adjustment", label: "Adjustment" },
  { value: "billing_info", label: "Billing info" },
  { value: "rate", label: "Rate" },
  { value: "user", label: "Personal Info" },
  { value: "checklog", label: "User checklog" },
] as const;

// History request types (request_type) each activity type filter covers (same map as the API).
const ACTIVITY_TYPE_REQUEST_TYPES: Record<string, number[]> = {
  timesheet: [101, 146],
  worklog: [102],
  penalty: [118, 124],
  expense: [111],
  leave: [110],
  pricework: [121, 144, 146],
  checklog: [146],
  adjustment: [126],
  billing_info: [103],
  rate: [105],
  user: [104],
};

// Badge colour per activity type (same colours as the activities drawer).
const typeColor = (requestType?: number | null) => {
  switch (requestType) {
    case 101:
      return "#C62828";
    case 104:
    case 126:
      return "#0066ff";
    case 111:
      return "#A600FF";
    case 102:
      return "#FF7F00";
    case 118:
    case 124:
      return "#D84315";
    case 121:
    case 144:
      return "#32A852";
    case 110:
      return "#949090";
    case 103:
      return "#4CBC6D";
    case 105:
      return "#f5c21bf8";
    default:
      return "#ff3737";
  }
};

// Billing-info history can carry an unreadable "[object Object]" message.
const activityMessage = (row: ActivityRow) =>
  row.request_type === 103 &&
  row.message?.includes("changed from [object Object]")
    ? "Requested to update billing information"
    : row.message || "";

type ColumnLayout = { width?: number | string; align?: "left" | "center" };
const columnLayout = (meta: unknown) => (meta ?? {}) as ColumnLayout;

const PAGE_SIZE = 500;

const BookkeeperActivityList = () => {
  const { t } = useTranslation();
  const session = useSession();
  const user = session.data?.user as User & { company_id?: number | null };

  const [rows, setRows] = useState<ActivityRow[]>([]);
  const [totalRows, setTotalRows] = useState(0);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: PAGE_SIZE,
  });

  const [search, setSearch] = useState("");
  const [startDate, setStartDate] = useState<Date | null>(null);
  const [endDate, setEndDate] = useState<Date | null>(null);
  const [types, setTypes] = useState<string[]>([]);
  const [draftTypes, setDraftTypes] = useState<string[]>([]);
  const [filterOpen, setFilterOpen] = useState(false);

  const hasFilters = types.length > 0;

  // The filter only offers the activity types present in the loaded rows.
  const typeOptions = useVisibleFilterOptions(
    presentOptions(
      [...ACTIVITY_TYPES],
      rows.flatMap((row) =>
        Object.entries(ACTIVITY_TYPE_REQUEST_TYPES)
          .filter(([, requestTypes]) => requestTypes.includes(Number(row.request_type)))
          .map(([type]) => ({ type })),
      ),
      (option) => option.value,
      (row) => row.type,
    ),
    hasFilters,
    (option) => option.value,
  );

  // Only the latest request may fill the table (fast typing or filter changes
  // can make an older, slower answer arrive last).
  const requestIdRef = useRef(0);

  const fetchActivities = useCallback(async () => {
    if (!user?.company_id) return;
    const requestId = ++requestIdRef.current;
    setLoading(true);
    try {
      const res = await api.get("time-clock/bookkeeper-history", {
        params: {
          company_id: user.company_id,
          page: pagination.pageIndex + 1,
          limit: pagination.pageSize,
          ...(types.length ? { types: types.join(",") } : {}),
          ...(search.trim() ? { search: search.trim() } : {}),
          ...(startDate && endDate
            ? {
                start_date: format(startDate, "dd/MM/yyyy"),
                end_date: format(endDate, "dd/MM/yyyy"),
              }
            : {}),
        },
      });
      if (requestId !== requestIdRef.current) return;
      if (res.data?.IsSuccess) {
        setRows(res.data.info || []);
        setTotalRows(res.data.data?.totalItems || 0);
      } else {
        setRows([]);
        setTotalRows(0);
      }
    } catch (err) {
      if (requestId !== requestIdRef.current) return;
      console.error("Failed to fetch bookkeeper activities", err);
      setRows([]);
      setTotalRows(0);
    } finally {
      if (requestId === requestIdRef.current) setLoading(false);
    }
  }, [user?.company_id, pagination, types, startDate, endDate, search]);

  // Search is typed, so wait a moment before asking the server.
  useEffect(() => {
    const timer = setTimeout(fetchActivities, 300);
    return () => clearTimeout(timer);
  }, [fetchActivities]);

  // A new search or filter starts again from the first page.
  const resetPage = () =>
    setPagination((prev) => ({ ...prev, pageIndex: 0 }));

  // One line per value; a long value ends in "…" and shows in full on hover.
  const cellText = (value?: string | null) =>
    value ? (
      <Tooltip title={value} arrow placement="top-start">
        <Typography className="f-14" noWrap>
          {value}
        </Typography>
      </Tooltip>
    ) : (
      <Typography className="f-14" color="text.secondary">
        -
      </Typography>
    );

  // Fixed column widths: the table fills the page evenly and Activity takes the width that is left.
  const columns = useMemo<ColumnDef<ActivityRow>[]>(
    () => [
      {
        id: "date",
        header: t("Date"),
        meta: { width: 150 },
        cell: ({ row }) => (
          <Typography className="f-14" noWrap>
            {row.original.date || "-"}
            {row.original.time && (
              <Box component="span" color="text.secondary" ml={0.75}>
                {row.original.time}
              </Box>
            )}
          </Typography>
        ),
      },
      {
        id: "user",
        header: t("User"),
        meta: { width: "18%" },
        cell: ({ row }) => {
          const name = row.original.user_name?.trim() || "-";
          return (
            <Stack direction="row" alignItems="center" spacing={1.5} minWidth={0}>
              <Avatar
                src={row.original.user_thumb_image || undefined}
                alt={name}
                sx={{ width: 32, height: 32, fontSize: 13, flexShrink: 0 }}
              >
                {name.charAt(0).toUpperCase()}
              </Avatar>
              <Typography className="f-14" noWrap>
                {name}
              </Typography>
            </Stack>
          );
        },
      },
      {
        id: "type",
        header: t("Type"),
        meta: { width: 150 },
        cell: ({ row }) =>
          row.original.type_name ? (
            <ActivityTagBadge
              color={typeColor(row.original.request_type)}
              label={row.original.type_name}
            />
          ) : (
            cellText(null)
          ),
      },
      {
        id: "message",
        header: t("Activity"),
        cell: ({ row }) => cellText(activityMessage(row.original)),
      },
      {
        id: "note",
        header: t("Note"),
        meta: { width: "14%" },
        cell: ({ row }) => cellText(row.original.note),
      },
      {
        id: "action_by",
        header: t("By"),
        meta: { width: "14%" },
        cell: ({ row }) => cellText(row.original.action_by),
      },
      {
        id: "changes",
        header: t("Changes"),
        meta: { width: 90, align: "center" },
        cell: ({ row }) =>
          row.original.diff_data?.length ? (
            <DiffChanges diffs={row.original.diff_data} variant="icon" />
          ) : (
            cellText(null)
          ),
      },
    ],
    [t],
  );

  const table = useReactTable({
    data: rows,
    columns,
    state: { pagination },
    onPaginationChange: setPagination,
    manualPagination: true,
    pageCount: Math.max(1, Math.ceil(totalRows / pagination.pageSize)),
    getCoreRowModel: getCoreRowModel(),
    getRowId: (row, index) => String(row.id ?? index),
  });

  const openFilter = () => {
    setDraftTypes(types);
    setFilterOpen(true);
  };

  const applyFilter = (next: string[]) => {
    setTypes(next);
    resetPage();
    setFilterOpen(false);
  };

  const typeLabel = (value: string) =>
    ACTIVITY_TYPES.find((item) => item.value === value)?.label ?? value;

  return (
    <Box
      sx={{
        height: "calc(100vh - var(--page-offset, 100px))",
        display: "flex",
        flexDirection: "column",
      }}
    >
      {/* Toolbar: same order and sizes as the Pricework / Expense lists */}
      <Stack
        direction={{ xs: "column", sm: "row" }}
        alignItems={{ sm: "center" }}
        gap={1}
        flexWrap="wrap"
        mx={2}
        my={1}
      >
        <DateRangePickerBox
          from={startDate}
          to={endDate}
          onChange={({ from, to }) => {
            setStartDate(from);
            setEndDate(to);
            resetPage();
          }}
        />
        <TextField
          size="small"
          placeholder={t("Search...")}
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            resetPage();
          }}
          InputProps={{
            endAdornment: (
              <InputAdornment position="end">
                <IconSearch size={16} />
              </InputAdornment>
            ),
          }}
          sx={{ width: { xs: "100%", sm: 220 } }}
        />
        <Tooltip title={t("Filter activities")} arrow>
          <Button
            variant="contained"
            size="small"
            onClick={openFilter}
            sx={{ minWidth: 32, px: 0 }}
            aria-label="Open filters"
          >
            <IconFilter size={18} />
          </Button>
        </Tooltip>
        {hasFilters && (
          <Tooltip title={t("Clear filters")} arrow>
            <Button
              color="error"
              variant="outlined"
              size="small"
              onClick={() => applyFilter([])}
              sx={{ minWidth: 32, px: 0 }}
              aria-label="Clear filters"
            >
              <IconX size={18} />
            </Button>
          </Tooltip>
        )}
        {types.map((type) => (
          <Chip
            key={type}
            size="small"
            label={t(typeLabel(type))}
            onDelete={() => applyFilter(types.filter((item) => item !== type))}
          />
        ))}
      </Stack>

      <TableContainer sx={{ flex: 1, minHeight: 0, overflow: "auto" }}>
        {/* keep-column-widths: this table sets its own column widths (fixed layout). */}
        <Table
          stickyHeader
          className="keep-column-widths"
          aria-label="bookkeeper activities table"
          sx={{ tableLayout: "fixed", minWidth: 1100 }}
        >
          <TableHead>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <TableCell
                    key={header.id}
                    align={columnLayout(header.column.columnDef.meta).align}
                    sx={{
                      width: columnLayout(header.column.columnDef.meta).width,
                      paddingTop: "8px",
                      paddingBottom: "8px",
                      whiteSpace: "nowrap",
                      bgcolor: "background.paper",
                    }}
                  >
                    {flexRender(
                      header.column.columnDef.header,
                      header.getContext(),
                    )}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableHead>
          <TableBody>
            {loading ? (
              <SkeletonLoader
                columns={columns.map((col) => ({ name: String(col.id) }))}
                rowCount={10}
              />
            ) : rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={columns.length}>
                  <Box
                    sx={{
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "center",
                      height: "calc(50vh - 100px)",
                      gap: 1,
                    }}
                  >
                    <Image
                      src="/images/no-data.png"
                      alt="No data"
                      width={200}
                      height={200}
                      style={{ maxWidth: "100%", maxHeight: "100%" }}
                    />
                    <Typography className="f-14" color="text.secondary">
                      {hasFilters || search || startDate
                        ? t("No activities found for the selected filters.")
                        : t("No activities yet.")}
                    </Typography>
                  </Box>
                </TableCell>
              </TableRow>
            ) : (
              table.getRowModel().rows.map((row) => (
                <TableRow hover key={row.id}>
                  {row.getVisibleCells().map((cell) => (
                    <TableCell
                      key={cell.id}
                      align={columnLayout(cell.column.columnDef.meta).align}
                      sx={{ verticalAlign: "middle", overflow: "hidden" }}
                    >
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>

      <TablePaginationFooter table={table} totalRows={totalRows} />

      <Dialog
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          {t("Filter Activities")}
          <IconButton
            size="small"
            onClick={() => setFilterOpen(false)}
            aria-label="Close"
          >
            <IconX size={18} />
          </IconButton>
        </DialogTitle>
        <DialogContent dividers>
          <FormGroup>
            {typeOptions.map((option) => (
              <FormControlLabel
                key={option.value}
                sx={{ m: 0 }}
                control={
                  <CustomCheckbox
                    checked={draftTypes.includes(option.value)}
                    onChange={() =>
                      setDraftTypes((prev) =>
                        prev.includes(option.value)
                          ? prev.filter((item) => item !== option.value)
                          : [...prev, option.value],
                      )
                    }
                  />
                }
                label={t(option.label)}
              />
            ))}
          </FormGroup>
        </DialogContent>
        <DialogActions sx={{ justifyContent: "space-between" }}>
          <Button
            color="inherit"
            disabled={draftTypes.length === 0}
            onClick={() => applyFilter([])}
          >
            {t("Clear")}
          </Button>
          <Button variant="contained" onClick={() => applyFilter(draftTypes)}>
            {t("Apply")}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default BookkeeperActivityList;
