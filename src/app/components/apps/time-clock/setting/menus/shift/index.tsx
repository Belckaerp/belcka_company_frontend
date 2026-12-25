"use client";
import React, { useEffect, useMemo, useState } from "react";
import { Box, Button, Divider, IconButton, Stack, Tooltip } from "@mui/material";
import { createColumnHelper, getCoreRowModel, getPaginationRowModel, useReactTable } from "@tanstack/react-table";
import { IconArchive, IconPencil, IconPlus } from "@tabler/icons-react";
import toast from "react-hot-toast";
import api from "@/utils/axios";
import IOSSwitch from "@/app/components/common/IOSSwitch";
import InventoryTable from "@/app/components/apps/inventory-new/shared/InventoryTable";
import TablePaginationFooter from "@/app/components/common/TablePaginationFooter";
import SearchField from "@/app/components/apps/surveys/shared/SearchField";
import { ConfirmModal, modalPrimaryBtnSx, modalOutlinedBtnSx } from "@/app/components/apps/surveys/shared/FormModal";
import { actionSx, pillSx, subLineSx, tableHeadSx, toolbarRowSx, toolbarSearchSx } from "@/app/components/apps/surveys/shared/listStyle";
import { normalizeStartWorkAllowedFrom } from "@/app/components/apps/time-tracking/startWorkWindow";
import ShiftForm from "./shift-form";
import ArchiveShifts from "./archive";
import ShiftHeading from "./heading";

// System Administration › General › Shifts, in the client's design: heading with Archived and Add shift, search,
// then the table (Shift | Start time | End time | Break | Working time | Status | Actions) and the paging footer.
// Add / edit open the shift modal (shift-form.tsx); same APIs as before.

interface Shift {
    id: number;
    name: string;
    days: string;
    start: string;
    end: string;
    earliestStart: string | null;
    breakMinutes: number;
    enabled: boolean;
}

interface ShiftListsProps {
    onClose?: () => void;
}

const columnHelper = createColumnHelper<Shift>();
const cellSx = { fontSize: ".875rem", color: "#11142d" };

const toMinutes = (v?: string | null) => {
    const [h, m] = String(v ?? "").split(":").map(Number);
    return Number.isFinite(h) && Number.isFinite(m) ? h * 60 + m : 0;
};
const span = (from?: string | null, to?: string | null) => (toMinutes(to) - toMinutes(from) + 1440) % 1440;
const hm = (minutes: number) => `${Math.floor(minutes / 60)}h ${minutes % 60}m`;

const ShiftLists: React.FC<ShiftListsProps> = () => {
    const [shifts, setShifts] = useState<Shift[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState("");
    // Add / edit modal: null = closed, 0 = add, id = edit
    const [editId, setEditId] = useState<number | null>(null);
    const [toArchive, setToArchive] = useState<Shift | null>(null);
    const [archiving, setArchiving] = useState(false);
    const [archiveDrawerOpen, setArchiveDrawerOpen] = useState(false);

    const fetchShifts = async () => {
        try {
            const response = await api.get("/setting/get-shift-settings");
            if (response.data?.IsSuccess) {
                setShifts(
                    response.data.info.map((shift: any) => ({
                        id: shift.id,
                        name: shift.name,
                        days:
                            shift.days
                                .filter((day: any) => day.status)
                                .map((day: any) => day.name.charAt(0).toUpperCase() + day.name.slice(1, 3))
                                .join(", ") || "Every weekday",
                        start: String(shift.start_time ?? "").slice(0, 5),
                        end: String(shift.end_time ?? "").slice(0, 5),
                        earliestStart: normalizeStartWorkAllowedFrom(shift.start_work_allowed_from),
                        breakMinutes: (shift.shift_breaks ?? []).reduce(
                            (sum: number, b: any) => sum + span(b.break_start_time, b.break_end_time),
                            0,
                        ),
                        enabled: Boolean(shift.status),
                    })),
                );
            }
        } catch (error) {
            console.error("Error fetching shifts:", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchShifts();
    }, []);

    const toggleShift = async (shift: Shift) => {
        const previous = shifts;
        setShifts((old) => old.map((s) => (s.id === shift.id ? { ...s, enabled: !s.enabled } : s)));
        try {
            await api.post("/setting/change-shift-status", { shift_id: shift.id, status: !shift.enabled });
        } catch (error) {
            console.error("Error toggling shift status:", error);
            setShifts(previous);
        }
    };

    const archive = async () => {
        if (!toArchive) return;
        setArchiving(true);
        try {
            const response = await api.post("shift/archive", { shift_id: toArchive.id });
            if (response.data.IsSuccess) toast.success(response.data.message);
            await fetchShifts();
        } catch (error) {
            console.error(error);
        } finally {
            setArchiving(false);
            setToArchive(null);
        }
    };

    const filteredShifts = useMemo(
        () => shifts.filter((s) => s.name.toLowerCase().includes(searchQuery.trim().toLowerCase())),
        [shifts, searchQuery],
    );

    const columns = [
        columnHelper.accessor("name", {
            id: "name",
            header: () => "Shift",
            cell: ({ row }) => (
                <Box sx={{ display: "flex", flexDirection: "column", minWidth: 0 }}>
                    <Box component="span" sx={{ ...cellSx, fontWeight: 600, textTransform: "capitalize" }}>
                        {row.original.name}
                    </Box>
                    <Box component="span" sx={subLineSx}>{row.original.days}</Box>
                </Box>
            ),
        }),
        columnHelper.accessor("start", {
            id: "start",
            header: () => "Start time",
            meta: { width: 130 },
            cell: ({ row }) => (
                <Box sx={{ display: "flex", flexDirection: "column" }}>
                    <Box component="span" sx={cellSx}>{row.original.start || "-"}</Box>
                    {row.original.earliestStart && (
                        <Box component="span" sx={subLineSx}>from {row.original.earliestStart}</Box>
                    )}
                </Box>
            ),
        }),
        columnHelper.accessor("end", {
            id: "end",
            header: () => "End time",
            meta: { width: 120 },
            cell: ({ row }) => <Box component="span" sx={cellSx}>{row.original.end || "-"}</Box>,
        }),
        columnHelper.accessor("breakMinutes", {
            id: "break",
            header: () => "Break",
            meta: { width: 110 },
            cell: ({ row }) => (
                <Box component="span" sx={cellSx}>
                    {row.original.breakMinutes ? `${row.original.breakMinutes} min` : "No break"}
                </Box>
            ),
        }),
        columnHelper.display({
            id: "working",
            header: () => "Working time",
            meta: { width: 130 },
            cell: ({ row }) => (
                <Box component="span" sx={cellSx}>
                    {hm(Math.max(0, span(row.original.start, row.original.end) - row.original.breakMinutes))}
                </Box>
            ),
        }),
        columnHelper.accessor("enabled", {
            id: "status",
            header: () => "Status",
            meta: { width: 160 },
            cell: ({ row }) => (
                <Stack direction="row" alignItems="center" gap="8px">
                    <IOSSwitch
                        checked={row.original.enabled}
                        onChange={() => toggleShift(row.original)}
                        inputProps={{ "aria-label": `Toggle ${row.original.name} shift` }}
                    />
                    <Box component="span" sx={pillSx(row.original.enabled ? "green" : "grey")}>
                        {row.original.enabled ? "Active" : "Inactive"}
                    </Box>
                </Stack>
            ),
        }),
        columnHelper.display({
            id: "actions",
            header: () => "Actions",
            meta: { width: 100 },
            cell: ({ row }) => (
                <Stack direction="row" gap="4px">
                    <Tooltip title="Edit">
                        <IconButton aria-label={`Edit ${row.original.name}`} onClick={() => setEditId(row.original.id)} sx={actionSx}>
                            <IconPencil size={16} />
                        </IconButton>
                    </Tooltip>
                    <Tooltip title="Archive">
                        <IconButton aria-label={`Archive ${row.original.name}`} onClick={() => setToArchive(row.original)} sx={actionSx}>
                            <IconArchive size={16} />
                        </IconButton>
                    </Tooltip>
                </Stack>
            ),
        }),
    ];

    const table = useReactTable({
        data: filteredShifts,
        columns,
        getCoreRowModel: getCoreRowModel(),
        getPaginationRowModel: getPaginationRowModel(),
        initialState: { pagination: { pageSize: 50 } },
        getRowId: (r) => String(r.id),
    });

    return (
        <Box sx={{ height: "calc(100vh - var(--page-offset, 100px))", display: "flex", flexDirection: "column" }}>
            <ShiftHeading title="Shifts" text="Define the schedules available for projects.">
                <Button
                    variant="outlined"
                    startIcon={<IconArchive size={16} />}
                    onClick={() => setArchiveDrawerOpen(true)}
                    sx={[modalOutlinedBtnSx, { "&&&": { py: "8px" } }]}
                >
                    Archived
                </Button>
                <Button variant="contained" startIcon={<IconPlus size={16} />} onClick={() => setEditId(0)} sx={modalPrimaryBtnSx}>
                    Add shift
                </Button>
            </ShiftHeading>

            {/* Toolbar: search */}
            <Stack direction="row" alignItems="center" sx={toolbarRowSx}>
                <SearchField iconStart placeholder="Search shifts..." value={searchQuery} onChange={setSearchQuery} sx={toolbarSearchSx} />
            </Stack>
            <Divider />

            <Box
                sx={{
                    display: "flex",
                    flexDirection: "column",
                    flex: 1,
                    minHeight: 130,
                    "& .MuiTableCell-root": { px: "12px" },
                    "& table": { minWidth: 820 },
                    ...tableHeadSx,
                }}
            >
                <InventoryTable
                    table={table}
                    loading={loading}
                    rowCount={filteredShifts.length}
                    onRowClick={(row: Shift) => setEditId(row.id)}
                />
            </Box>
            <Divider />
            <TablePaginationFooter table={table} totalRows={filteredShifts.length} />

            {/* Add / edit shift */}
            <ShiftForm open={editId !== null} shiftId={editId || null} onClose={() => setEditId(null)} onSaved={fetchShifts} />

            <ConfirmModal
                open={toArchive !== null}
                title="Archive shift?"
                message={`${toArchive?.name ?? "This shift"} moves to Archived, where you can restore it.`}
                confirmLabel="Archive"
                busy={archiving}
                onClose={() => setToArchive(null)}
                onConfirm={archive}
            />

            <ArchiveShifts open={archiveDrawerOpen} onClose={() => setArchiveDrawerOpen(false)} onWorkUpdated={fetchShifts} />
        </Box>
    );
};

export default ShiftLists;
