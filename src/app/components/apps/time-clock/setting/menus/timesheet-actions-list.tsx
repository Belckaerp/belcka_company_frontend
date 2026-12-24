"use client";

import React, { useMemo, useState } from "react";
import { Avatar, Box, Button, Divider, IconButton, Stack, Tooltip, Typography } from "@mui/material";
import { IconAlertTriangle, IconCheck, IconInfoCircle, IconPlus, IconTrash } from "@tabler/icons-react";
import { createColumnHelper, getCoreRowModel, useReactTable } from "@tanstack/react-table";
import { useTranslation } from "react-i18next";
import InventoryTable from "@/app/components/apps/inventory-new/shared/InventoryTable";
import { selectColumn } from "@/app/components/apps/inventory-new/shared/selectColumn";
import CustomCheckbox from "@/app/components/forms/theme-elements/CustomCheckbox";
import SearchField from "@/app/components/apps/surveys/shared/SearchField";
import { ConfirmModal, ModalShell, modalDangerBtnSx, modalPrimaryBtnSx, modalTextBtnSx } from "@/app/components/apps/surveys/shared/FormModal";
import { actionSx, dangerActionSx, subLineSx, tableHeadSx, toolbarButtonSx, toolbarRowSx, toolbarSearchSx } from "@/app/components/apps/surveys/shared/listStyle";
import { policyNoteSx } from "@/app/components/common/PolicyCard";

// System Administration › General › Timesheet actions, full width as the other new-UI lists: search and Add users,
// a note, the users table (select box first as on the other lists, one tick per action, Remove), and "✓ Saved" + Save changes.
// Selected rows can be removed together (Remove N); every remove is asked first.
// The state and the save stay in BookkeeperSetting (request-action/timesheet-actions); this only draws it.

export type TimesheetActionKey = "edit_hours" | "lock" | "unlock" | "paid" | "paid_by_invoice" | "delete";
export interface TimesheetAction {
  key: TimesheetActionKey;
  label: string;
}
export interface TimesheetUser {
  id: number;
  name: string;
  image: string | null;
  subtitle: string | null;
}
type Row = TimesheetUser & Record<TimesheetActionKey, boolean>;

interface Props {
  actions: readonly TimesheetAction[];
  options: TimesheetUser[];
  rows: (Record<TimesheetActionKey, boolean> & { id: number })[];
  adminCount: number;
  loadState: "loading" | "ready" | "error";
  onRetry: () => void;
  onAdd: (ids: number[]) => void;
  onToggle: (userId: number, key: TimesheetActionKey, value: boolean) => void;
  onRemove: (userId: number) => void;
  saving: boolean;
  dirty: boolean;
  justSaved: boolean;
  onSave: () => void;
}

const LINE = "1px solid #e0e3e6";
const DANGER = "#b74653";
const columnHelper = createColumnHelper<Row>();

const initials = (name: string) =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");

const TimesheetActionsList: React.FC<Props> = ({
  actions,
  options,
  rows,
  adminCount,
  loadState,
  onRetry,
  onAdd,
  onToggle,
  onRemove,
  saving,
  dirty,
  justSaved,
  onSave,
}) => {
  const { t } = useTranslation();
  const [search, setSearch] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const [addSearch, setAddSearch] = useState("");
  const [picked, setPicked] = useState<number[]>([]);
  // Ticked rows (first column), and the users asked about before removing.
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [toRemove, setToRemove] = useState<number[]>([]);

  const optionsById = useMemo(() => new Map(options.map((o) => [o.id, o])), [options]);
  const allRows: Row[] = useMemo(
    () =>
      rows
        .map((r) => {
          const user = optionsById.get(r.id);
          return user ? { ...user, ...r } : null;
        })
        .filter((r): r is Row => Boolean(r)),
    [rows, optionsById],
  );
  const shownRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return q ? allRows.filter((r) => `${r.name} ${r.subtitle ?? ""}`.toLowerCase().includes(q)) : allRows;
  }, [allRows, search]);

  // Users not on the list yet, for the Add users window.
  const addable = useMemo(() => {
    const inList = new Set(rows.map((r) => r.id));
    const q = addSearch.trim().toLowerCase();
    return options.filter((o) => !inList.has(o.id) && (!q || `${o.name} ${o.subtitle ?? ""}`.toLowerCase().includes(q)));
  }, [options, rows, addSearch]);

  const activeCount = rows.filter((r) => actions.some((a) => r[a.key])).length;
  const anyDelete = rows.some((r) => r.delete);

  const columns = [
    selectColumn(shownRows, selected, setSelected),
    columnHelper.accessor("name", {
      header: () => t("User"),
      meta: { width: 280 },
      cell: ({ row }) => {
        const r = row.original;
        const noAction = !actions.some((a) => r[a.key]);
        return (
          <Stack direction="row" alignItems="center" gap="10px" sx={{ minWidth: 0, opacity: noAction ? 0.6 : 1 }}>
            <Avatar src={r.image ?? undefined} sx={{ width: 32, height: 32, fontSize: 12 }}>
              {initials(r.name)}
            </Avatar>
            <Box sx={{ minWidth: 0 }}>
              <Typography noWrap sx={{ fontSize: ".875rem", fontWeight: 500, color: "#11142d" }}>
                {r.name}
              </Typography>
              <Typography noWrap sx={[subLineSx, noAction && { color: "#a47108" }]}>
                {noAction ? t("No actions, removed when you save") : r.subtitle}
              </Typography>
            </Box>
          </Stack>
        );
      },
    }),
    ...actions.map((action) =>
      columnHelper.display({
        id: action.key,
        meta: { width: 120 },
        header: () => (
          <Box component="span" sx={{ color: action.key === "delete" ? DANGER : "inherit" }}>
            {t(action.label)}
          </Box>
        ),
        cell: ({ row }) => (
          <CustomCheckbox
            checked={row.original[action.key]}
            onChange={(e) => onToggle(row.original.id, action.key, e.target.checked)}
            disabled={saving}
            inputProps={{ "aria-label": `${row.original.name} ${t(action.label)}` }}
          />
        ),
      }),
    ),
    columnHelper.display({
      id: "actions",
      header: () => t("Actions"),
      meta: { width: 90 },
      cell: ({ row }) => (
        <Tooltip title={t("Remove")}>
          <span>
            <IconButton aria-label={`${t("Remove")} ${row.original.name}`} disabled={saving} onClick={() => setToRemove([row.original.id])} sx={dangerActionSx}>
              <IconTrash size={16} />
            </IconButton>
          </span>
        </Tooltip>
      ),
    }),
  ];

  const table = useReactTable({ data: shownRows, columns, getCoreRowModel: getCoreRowModel(), getRowId: (r) => String(r.id) });

  const closeAdd = () => {
    setAddOpen(false);
    setAddSearch("");
    setPicked([]);
  };

  return (
    <>
      <Box sx={{ height: "calc(100vh - var(--page-offset, 100px))", display: "flex", flexDirection: "column" }}>
        <Stack direction={{ xs: "column", sm: "row" }} alignItems={{ xs: "stretch", sm: "center" }} justifyContent="space-between" gap={1} sx={toolbarRowSx}>
          <SearchField iconStart placeholder={t("Search users")} value={search} onChange={setSearch} sx={toolbarSearchSx} />
          <Stack direction="row" gap={1} justifyContent="flex-end">
            {selected.size > 0 && (
              <Button
                variant="outlined"
                startIcon={<IconTrash size={16} />}
                onClick={() => setToRemove(Array.from(selected))}
                disabled={saving}
                sx={[modalDangerBtnSx, { "&&&": { height: 35, minHeight: 35, py: 0, px: "12px" } }]}
              >
                {t("Remove")} {selected.size}
              </Button>
            )}
            <Button
              variant="contained"
              startIcon={<IconPlus size={16} />}
              onClick={() => setAddOpen(true)}
              disabled={saving || loadState !== "ready"}
              sx={toolbarButtonSx}
            >
              {t("Add users")}
            </Button>
          </Stack>
        </Stack>
        <Divider />
        <Stack direction="row" alignItems="center" gap="8px" sx={{ px: "17px", py: "9px", bgcolor: "#f8f8f8", color: "#777e89", fontSize: ".8rem", lineHeight: 1.5 }}>
          <IconInfoCircle size={16} style={{ flexShrink: 0 }} />
          <span>
            {t("Choose who can edit hours, lock, unlock, mark as paid, mark as paid by invoice and delete timesheets in Time Clock")}
            {". "}
            {t("Admins can always do everything")}
            {rows.length === 0 && ` · ${t("No users added, only Admins can edit hours, lock, unlock, mark as paid, mark as paid by invoice or delete timesheets")}`}
          </span>
        </Stack>
        <Divider />

        {loadState === "error" ? (
          <Stack alignItems="center" justifyContent="center" gap={1.5} sx={{ flex: 1, color: "#777e89", fontSize: ".875rem" }}>
            {t("Could not load users, please try again")}
            <Button variant="outlined" onClick={onRetry} sx={toolbarButtonSx}>
              {t("Retry")}
            </Button>
          </Stack>
        ) : (
          <Box
            sx={{
              display: "flex",
              flexDirection: "column",
              flex: 1,
              minHeight: 130,
              "& .MuiTableCell-root": { px: "12px" },
              "& table": { minWidth: 860 },
              ...tableHeadSx,
            }}
          >
            <InventoryTable table={table} loading={loadState === "loading"} rowCount={shownRows.length} />
          </Box>
        )}

        {anyDelete && (
          <Box sx={{ px: "17px", pb: "10px" }}>
            <Box sx={policyNoteSx}>
              <IconAlertTriangle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>
                {/* Two keys: i18n keys can't contain "." */}
                {t("Delete removes all hours, pricework, expenses and penalties in the selected date range")}
                {". "}
                {t("Paid records can't be deleted, and there is no undo")}
                {"."}
              </span>
            </Box>
          </Box>
        )}

        {/* Footer: count and "✓ Saved" on the left, Save changes on the right */}
        <Box sx={{ borderTop: LINE, p: "12px 17px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px", flexShrink: 0 }}>
          <Stack direction="row" alignItems="center" gap="12px" sx={{ color: "#777e89", fontSize: ".8rem" }}>
            <span>
              {t("{{count}} users", { count: activeCount })}
              {selected.size > 0 && ` · ${selected.size} ${t("selected")}`}
            </span>
            {dirty ? (
              <Box component="span" sx={{ color: "#a47108" }}>{t("Unsaved changes")}</Box>
            ) : (
              justSaved && (
                <Stack direction="row" alignItems="center" gap="6px" component="span">
                  <IconCheck size={16} stroke={2} />
                  {t("Saved")}
                </Stack>
              )
            )}
          </Stack>
          <Button
            variant="contained"
            disableElevation
            onClick={onSave}
            disabled={!dirty || saving}
            sx={[modalPrimaryBtnSx, { "&.Mui-disabled": { bgcolor: "primary.main", color: "#fff", opacity: 0.4 } }]}
          >
            {saving ? t("Saving...") : t("Save changes")}
          </Button>
        </Box>
      </Box>

      {/* Remove one user, or everyone: asked first. Nothing is saved until Save changes. */}
      <ConfirmModal
        open={toRemove.length > 0}
        title={toRemove.length > 1 ? t("Remove {{count}} users?", { count: toRemove.length }) : t("Remove user?")}
        message={
          toRemove.length > 1
            ? t("They will no longer be able to edit hours, lock, unlock, mark as paid, mark as paid by invoice or delete timesheets.")
            : `${optionsById.get(toRemove[0])?.name ?? ""} ${t("will no longer be able to edit hours, lock, unlock, mark as paid, mark as paid by invoice or delete timesheets.")}`
        }
        confirmLabel={t("Remove")}
        confirmColor="error"
        onClose={() => setToRemove([])}
        onConfirm={() => {
          toRemove.forEach((id) => onRemove(id));
          setSelected((prev) => new Set([...prev].filter((id) => !toRemove.includes(id))));
          setToRemove([]);
        }}
      >
        <Typography sx={[subLineSx, { mt: "8px" }]}>{t("Click Save changes to apply it.")}</Typography>
      </ConfirmModal>

      {/* Add users: tick one or more, they join the list with Edit hours, Lock, Unlock and Paid on */}
      <ModalShell
        open={addOpen}
        title={t("Add users")}
        subtitle={t("New users can edit hours, lock, unlock, mark as paid and mark as paid by invoice. Tick Delete for them on the list if needed.")}
        onClose={closeAdd}
        width={480}
        footer={
          <>
            <Button onClick={closeAdd} sx={modalTextBtnSx}>
              {t("Close")}
            </Button>
            <Button
              variant="contained"
              disabled={!picked.length}
              onClick={() => {
                onAdd(picked);
                closeAdd();
              }}
              sx={modalPrimaryBtnSx}
            >
              {t("Add users")}{picked.length ? ` (${picked.length})` : ""}
            </Button>
          </>
        }
      >
        <SearchField iconStart fullWidth placeholder={t("Search users")} value={addSearch} onChange={setAddSearch} />
        <Box sx={{ mt: "10px", border: LINE, borderRadius: "9px", maxHeight: 340, overflowY: "auto" }}>
          {addable.length === 0 ? (
            <Typography sx={{ p: "18px", textAlign: "center", color: "#777e89", fontSize: ".85rem" }}>{t("No users found")}</Typography>
          ) : (
            addable.map((o, i) => {
              const on = picked.includes(o.id);
              return (
                <Box
                  key={o.id}
                  component="label"
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    gap: "10px",
                    px: "12px",
                    py: "8px",
                    cursor: "pointer",
                    borderTop: i ? LINE : "none",
                    bgcolor: on ? "#f5f7fc" : "transparent",
                    "&:hover": { bgcolor: "#f5f7fc" },
                  }}
                >
                  <CustomCheckbox
                    checked={on}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setPicked((prev) => (e.target.checked ? [...prev, o.id] : prev.filter((id) => id !== o.id)))}
                  />
                  <Avatar src={o.image ?? undefined} sx={{ width: 28, height: 28, fontSize: 11 }}>
                    {initials(o.name)}
                  </Avatar>
                  <Box sx={{ minWidth: 0 }}>
                    <Typography noWrap sx={{ fontSize: ".85rem", color: "#11142d" }}>
                      {o.name}
                    </Typography>
                    {o.subtitle && (
                      <Typography noWrap sx={subLineSx}>
                        {o.subtitle}
                      </Typography>
                    )}
                  </Box>
                </Box>
              );
            })
          )}
        </Box>
        {adminCount > 0 && (
          <Typography sx={[subLineSx, { mt: "8px" }]}>{t("Admins are not listed: they can always do everything.")}</Typography>
        )}
      </ModalShell>
    </>
  );
};

export default TimesheetActionsList;
