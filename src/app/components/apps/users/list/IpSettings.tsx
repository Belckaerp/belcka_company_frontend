"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Autocomplete, Avatar, Box, Button, Divider, IconButton, Stack, TextField, Tooltip, Typography } from "@mui/material";
import { createColumnHelper } from "@tanstack/react-table";
import { IconInfoCircle, IconPencil, IconPlus, IconTrash } from "@tabler/icons-react";
import { useSession } from "next-auth/react";
import { User } from "next-auth";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";
import api from "@/utils/axios";
import { userMatchesSearch } from "@/utils/userSearch";
import { uniqueOptionsFromRows, useVisibleFilterOptions } from "@/utils/uniqueFilterOptions";
import { useServerTable } from "@/hooks/useServerTable";
import TablePaginationFooter from "@/app/components/common/TablePaginationFooter";
import InventoryTable from "@/app/components/apps/inventory-new/shared/InventoryTable";
import SearchField from "@/app/components/apps/surveys/shared/SearchField";
import { ConfirmModal, ModalField, ModalShell, modalPrimaryBtnSx, modalTextBtnSx } from "@/app/components/apps/surveys/shared/FormModal";
import {
  actionSx,
  dangerActionSx,
  pillSx,
  subLineSx,
  tableHeadSx,
  toolbarButtonSx,
  toolbarRowSx,
  toolbarSearchSx,
} from "@/app/components/apps/surveys/shared/listStyle";

// System Administration › General › IP settings, in the client's list look (as Clients): a toolbar with search,
// a user filter and Add IP address, a note on what the list does, the table (IP address | User | Also assigned to |
// Actions) and the paging footer. Edit and Delete are direct row buttons; add / edit open the client's centred modal.
// Same APIs and rules as before: user/get-allowed-ips, add-allowed-ip, update-allowed-ip, delete-allowed-ip.

type CompanyUser = { id: number; name: string; trade_name?: string | null };

type AllowedIpRow = {
  id: number;
  user_id: number;
  company_id: number;
  ip_address: string;
  user_name?: string;
  user_image?: string | null;
  user_thumb_image?: string | null;
  shared_users?: { user_id: number; user_name: string }[];
  shared_user_count?: number;
};

const IPV4_REGEX = /^(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}$/;
const IPV6_REGEX =
  /^(([0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,7}:|([0-9a-fA-F]{1,4}:){1,6}:[0-9a-fA-F]{1,4}|([0-9a-fA-F]{1,4}:){1,5}(:[0-9a-fA-F]{1,4}){1,2}|([0-9a-fA-F]{1,4}:){1,4}(:[0-9a-fA-F]{1,4}){1,3}|([0-9a-fA-F]{1,4}:){1,3}(:[0-9a-fA-F]{1,4}){1,4}|([0-9a-fA-F]{1,4}:){1,2}(:[0-9a-fA-F]{1,4}){1,5}|[0-9a-fA-F]{1,4}:((:[0-9a-fA-F]{1,4}){1,6})|:((:[0-9a-fA-F]{1,4}){1,7}|:)|fe80:(:[0-9a-fA-F]{0,4}){0,4}%[0-9a-zA-Z]{1,}|::(ffff(:0{1,4}){0,1}:){0,1}((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])|([0-9a-fA-F]{1,4}:){1,4}:((25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9])\.){3,3}(25[0-5]|(2[0-4]|1{0,1}[0-9]){0,1}[0-9]))$/;
export const isValidIpInput = (value: string) => {
  const ip = value.trim();
  return IPV4_REGEX.test(ip) || IPV6_REGEX.test(ip);
};

// Red row action (client's danger colours), next to the blue Edit.
// User filter in the toolbar: 36px, as the search box next to it.
const userFilterSx = {
  width: { xs: "100%", sm: 220 },
  "& .MuiInputBase-root": { minHeight: 36, py: "0 !important", pl: "10px" },
  "&& .MuiInputBase-input": { fontSize: "14px", letterSpacing: "normal", py: "6px" },
  "&& .MuiInputBase-input::placeholder": { color: "#a2a5aa", opacity: 1 },
};
const filterUsers = (list: CompanyUser[], query: string) =>
  query.trim() ? list.filter((u) => userMatchesSearch(u, query)) : list;

const columnHelper = createColumnHelper<AllowedIpRow>();

const IpSettings: React.FC = () => {
  const { t } = useTranslation();
  const { data: session } = useSession();
  const companyId = (session?.user as User & { company_id?: string | number | null })?.company_id;

  const [companyUsers, setCompanyUsers] = useState<CompanyUser[]>([]);
  const [rows, setRows] = useState<AllowedIpRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [filterUser, setFilterUser] = useState<CompanyUser | null>(null);

  // Add / edit (editing: null while adding)
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AllowedIpRow | null>(null);
  const [formUser, setFormUser] = useState<CompanyUser | null>(null);
  const [ipInput, setIpInput] = useState("");
  const [saving, setSaving] = useState(false);

  // Delete
  const [toDelete, setToDelete] = useState<AllowedIpRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  // User filter options only from the loaded rows (trade from the company users for search).
  const filterUserOptions = useVisibleFilterOptions<CompanyUser>(
    useMemo(
      () =>
        uniqueOptionsFromRows(rows, "user_id", "user_name").map((o) => ({
          id: Number(o.id),
          name: o.name,
          trade_name: companyUsers.find((u) => Number(u.id) === Number(o.id))?.trade_name ?? null,
        })),
      [rows, companyUsers],
    ),
    !!filterUser,
  );

  const nameOf = (row: AllowedIpRow) =>
    row.user_name || companyUsers.find((u) => Number(u.id) === Number(row.user_id))?.name || `User #${row.user_id}`;

  useEffect(() => {
    if (!companyId) return;
    api
      .get(`get-company-resources?company_id=${companyId}&flag=usersList`)
      .then((res) => setCompanyUsers(res.data?.info || []))
      .catch((error) => {
        console.error("Failed to fetch company users", error);
        toast.error(t("Failed to load company users"));
      });
  }, [companyId]);

  const fetchRows = async () => {
    if (!companyId) return;
    setLoading(true);
    try {
      const res = await api.get("user/get-allowed-ips", {
        params: {
          company_id: Number(companyId),
          page: pagination.pageIndex + 1,
          limit: pagination.pageSize,
          ...(filterUser ? { user_id: Number(filterUser.id) } : {}),
          ...(search.trim() ? { search: search.trim() } : {}),
        },
      });
      if (res.data?.IsSuccess) {
        setRows(res.data.info || []);
        setTotalRows(Number(res.data.data?.totalItems) || 0);
        setPageCount(Number(res.data.data?.totalPages) || 0);
      } else {
        setRows([]);
        setTotalRows(0);
        toast.error(res.data?.message || t("Failed to load allowed IP addresses"));
      }
    } catch (error) {
      console.error("Failed to fetch allowed IPs", error);
      setRows([]);
      setTotalRows(0);
      toast.error(t("Failed to load allowed IP addresses"));
    } finally {
      setLoading(false);
    }
  };

  const openAdd = () => {
    setEditing(null);
    setIpInput("");
    setFormUser(filterUser);
    setFormOpen(true);
  };

  const openEdit = (row: AllowedIpRow) => {
    setEditing(row);
    setIpInput(row.ip_address);
    setFormUser(companyUsers.find((u) => Number(u.id) === Number(row.user_id)) || { id: row.user_id, name: nameOf(row) });
    setFormOpen(true);
  };

  const ipError = ipInput.trim() !== "" && !isValidIpInput(ipInput);

  const save = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!companyId || !formUser) {
      toast.error(t("Please select a user"));
      return;
    }
    const ip_address = ipInput.trim();
    if (!isValidIpInput(ip_address)) {
      toast.error(t("Invalid IP address"));
      return;
    }
    setSaving(true);
    try {
      const body = { user_id: Number(formUser.id), company_id: Number(companyId), ip_address };
      const res = editing
        ? await api.post("user/update-allowed-ip", { id: editing.id, ...body })
        : await api.post("user/add-allowed-ip", body);
      if (res.data?.IsSuccess) {
        toast.success(res.data.message);
        setFormOpen(false);
        await fetchRows();
      } else {
        toast.error(res.data?.message || t("Failed to save IP address"));
      }
    } catch (error: any) {
      console.error("Failed to save allowed IP", error);
      toast.error(error?.response?.data?.message || t("Failed to save IP address"));
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!companyId || !toDelete) return;
    setDeleting(true);
    try {
      const res = await api.post("user/delete-allowed-ip", {
        id: toDelete.id,
        user_id: Number(toDelete.user_id),
        company_id: Number(companyId),
      });
      if (res.data?.IsSuccess) {
        toast.success(res.data.message);
        setToDelete(null);
        await fetchRows();
      } else {
        toast.error(res.data?.message || t("Failed to delete IP address"));
      }
    } catch (error: any) {
      console.error("Failed to delete allowed IP", error);
      toast.error(error?.response?.data?.message || t("Failed to delete IP address"));
    } finally {
      setDeleting(false);
    }
  };

  const columns = [
    columnHelper.accessor("ip_address", {
      header: () => t("IP address"),
      enableSorting: false,
      meta: { width: 220 },
      cell: ({ row }) => {
        const shared = row.original.shared_users || [];
        return (
          <Box sx={{ minWidth: 0 }}>
            <Typography sx={{ fontSize: ".875rem", fontWeight: 500, color: "#11142d", fontFamily: "inherit" }}>
              {row.original.ip_address}
            </Typography>
            {shared.length > 0 && (
              <Typography sx={[subLineSx, { color: "primary.main" }]}>
                {t("{{count}} users share this IP", { count: shared.length + 1 })}
              </Typography>
            )}
          </Box>
        );
      },
    }),
    columnHelper.accessor("user_name", {
      id: "user",
      header: () => t("User"),
      enableSorting: false,
      meta: { width: 260 },
      cell: ({ row }) => {
        const name = nameOf(row.original);
        return (
          <Stack direction="row" alignItems="center" gap="10px" sx={{ minWidth: 0 }}>
            <Avatar
              alt={name}
              src={row.original.user_thumb_image || row.original.user_image || undefined}
              sx={{ width: 30, height: 30, fontSize: ".8rem", m: "0 !important" }}
            >
              {name.charAt(0)}
            </Avatar>
            <Box component="span" sx={{ fontSize: ".875rem", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {name}
            </Box>
          </Stack>
        );
      },
    }),
    columnHelper.display({
      id: "shared",
      header: () => t("Also assigned to"),
      cell: ({ row }) => {
        const shared = row.original.shared_users || [];
        if (!shared.length) return <Box component="span" sx={{ color: "#777e89" }}>-</Box>;
        return (
          <Stack direction="row" gap="5px" flexWrap="wrap" sx={{ py: "4px" }}>
            {shared.map((s) => (
              <Box component="span" key={`${row.original.id}-${s.user_id}`} sx={pillSx("blue")}>
                {s.user_name || `User #${s.user_id}`}
              </Box>
            ))}
          </Stack>
        );
      },
    }),
    columnHelper.display({
      id: "actions",
      header: () => t("Actions"),
      meta: { width: 100 },
      cell: ({ row }) => (
        <Stack direction="row" gap="4px">
          <Tooltip title={t("Edit")}>
            <IconButton aria-label={t("Edit IP address")} onClick={() => openEdit(row.original)} sx={actionSx}>
              <IconPencil size={16} />
            </IconButton>
          </Tooltip>
          <Tooltip title={t("Delete")}>
            <IconButton aria-label={t("Delete IP address")} onClick={() => setToDelete(row.original)} sx={dangerActionSx}>
              <IconTrash size={16} />
            </IconButton>
          </Tooltip>
        </Stack>
      ),
    }),
  ];

  const { table, pagination, setPageCount, totalRows, setTotalRows } = useServerTable({
    data: rows,
    columns,
    fetchData: fetchRows,
    debounceDependencies: [search, filterUser?.id, companyId],
    enableSorting: false,
  });

  return (
    <Box sx={{ height: "calc(100vh - var(--page-offset, 100px))", display: "flex", flexDirection: "column" }}>
      {/* Toolbar: search and a user filter on the left, Add IP address on the right */}
      <Stack direction={{ xs: "column", sm: "row" }} alignItems={{ xs: "stretch", sm: "center" }} justifyContent="space-between" gap={1} sx={toolbarRowSx}>
        <Stack direction={{ xs: "column", sm: "row" }} alignItems={{ xs: "stretch", sm: "center" }} gap="7px">
          <SearchField iconStart placeholder={t("Search IP or user")} value={search} onChange={setSearch} sx={toolbarSearchSx} />
          <Autocomplete
            size="small"
            options={filterUserOptions}
            value={filterUser}
            onChange={(_, value) => setFilterUser(value)}
            getOptionLabel={(o) => o.name || ""}
            getOptionKey={(o) => String(o.id)}
            isOptionEqualToValue={(o, v) => Number(o.id) === Number(v.id)}
            filterOptions={(list, state) => filterUsers(list, state.inputValue)}
            renderInput={(params) => <TextField {...params} placeholder={t("All users")} />}
            sx={userFilterSx}
          />
        </Stack>
        <Button variant="contained" startIcon={<IconPlus size={16} />} onClick={openAdd} sx={toolbarButtonSx}>
          {t("Add IP address")}
        </Button>
      </Stack>
      <Divider />

      {/* What the list does: web Start Work only; a user with no IPs may start work from anywhere */}
      <Stack direction="row" alignItems="center" gap="8px" sx={{ px: "17px", py: "9px", bgcolor: "#f8f8f8", color: "#777e89", fontSize: ".8rem", lineHeight: 1.5 }}>
        <IconInfoCircle size={16} style={{ flexShrink: 0 }} />
        <span>
          {t("Only web Start Work checks these IP addresses; the mobile app is not restricted.")}{" "}
          {t("A user with no IP address here can start work from any IP.")}
        </span>
      </Stack>
      <Divider />

      <Box
        sx={{
          display: "flex",
          flexDirection: "column",
          flex: 1,
          minHeight: 130,
          "& .MuiTableCell-root": { px: "12px" },
          "& table": { minWidth: 760 },
          ...tableHeadSx,
        }}
      >
        <InventoryTable table={table} loading={loading} rowCount={rows.length} onRowClick={(row: AllowedIpRow) => openEdit(row)} />
      </Box>
      <Divider />
      <TablePaginationFooter table={table} totalRows={totalRows} />

      {/* Add / edit IP address */}
      <ModalShell
        open={formOpen}
        title={editing ? t("Edit IP address") : t("Add IP address")}
        subtitle={t("The user can start work on the web only from their listed IP addresses.")}
        onClose={() => setFormOpen(false)}
        onSubmit={save}
        busy={saving}
        width={500}
        footer={
          <>
            <Button onClick={() => setFormOpen(false)} disabled={saving} sx={modalTextBtnSx}>
              {t("Close")}
            </Button>
            <Button type="submit" variant="contained" disabled={saving || !formUser || !ipInput.trim() || ipError} sx={modalPrimaryBtnSx}>
              {saving ? t("Saving...") : t("Save")}
            </Button>
          </>
        }
      >
        <ModalField label={t("User")} hint={editing ? t("The user cannot be changed. Delete the IP and add it again for someone else.") : undefined}>
          <Autocomplete
            options={companyUsers}
            value={formUser}
            onChange={(_, value) => setFormUser(value)}
            getOptionLabel={(o) => o.name || ""}
            getOptionKey={(o) => String(o.id)}
            isOptionEqualToValue={(o, v) => Number(o.id) === Number(v.id)}
            filterOptions={(list, state) => filterUsers(list, state.inputValue)}
            disabled={saving || !!editing}
            renderInput={(params) => <TextField {...params} placeholder={t("Type to search users")} />}
          />
        </ModalField>
        <ModalField label={t("IP address")} hint={ipError ? undefined : t("IPv4 or IPv6, for example 86.17.116.132")}>
          <TextField
            fullWidth
            placeholder="86.17.116.132"
            value={ipInput}
            disabled={saving}
            onChange={(e) => setIpInput(e.target.value)}
            error={ipError}
            helperText={ipError ? t("Invalid IP address") : undefined}
          />
        </ModalField>
      </ModalShell>

      {/* Delete */}
      <ConfirmModal
        open={!!toDelete}
        title={t("Delete IP address")}
        message={
          toDelete ? (
            <>
              {t("Remove")} <b>{toDelete.ip_address}</b> {t("from")} <b>{nameOf(toDelete)}</b>?
            </>
          ) : null
        }
        confirmLabel={t("Delete")}
        busy={deleting}
        onClose={() => setToDelete(null)}
        onConfirm={remove}
      />
    </Box>
  );
};

export default IpSettings;
