"use client";
import api from "@/utils/axios";
import { Avatar, Box, Button, Divider, IconButton, MenuItem, Select, Stack, TextField, Tooltip, Typography } from "@mui/material";
import { IconInfoCircle, IconPlus, IconTrash } from "@tabler/icons-react";
import { createColumnHelper, getCoreRowModel, getPaginationRowModel, getSortedRowModel, useReactTable } from "@tanstack/react-table";
import InventoryTable from "@/app/components/apps/inventory-new/shared/InventoryTable";
import TablePaginationFooter from "@/app/components/common/TablePaginationFooter";
import SearchField from "@/app/components/apps/surveys/shared/SearchField";
import { User } from "next-auth";
import { useSession } from "next-auth/react";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";
import { PolicyToggleRow, policySelectMenuProps, policySelectSx } from "@/app/components/common/PolicyCard";
import { ConfirmModal, ModalField, ModalShell, modalPrimaryBtnSx, modalTextBtnSx } from "@/app/components/apps/surveys/shared/FormModal";
import { actionSx, tableHeadSx, toolbarButtonSx, toolbarRowSx, toolbarSearchSx } from "@/app/components/apps/surveys/shared/listStyle";

// System Administration › General › Pay rates, full width as the other new-UI pages: one settings row (the on/off
// switch and the currency), then the access list as a list page (search, Add user, note, table, footer). Everything saves at once, as before
// (setting/save-general-setting, company/edit-company, setting/pay-rate-permission, setting/delete-payrate-user).

const LINE = "1px solid #e0e3e6";
type PayRateUser = { id: number; user_id: number; name: string; user_image?: string | null; permission: string | null };
const columnHelper = createColumnHelper<PayRateUser>();
const dangerActionSx = { ...actionSx, color: "#b74653", "&:hover": { bgcolor: "#fbeff1", color: "#b74653" } };

const RateSetting = () => {
  const { t } = useTranslation();
  const [users, setUsers] = useState<any[]>([]);
  const [data, setData] = useState<any>([]);
  const [currency, setCurrency] = useState<number>();
  const [openModal, setOpenModal] = useState<boolean>(false);
  const [selectedUser, setSelectedUser] = useState<string | null>(null);
  const [permission, setPermission] = useState<string>("view");
  const [loading, setLoading] = useState<boolean>(false);
  const [enabled, setEnabled] = useState<boolean>(true);
  const [toRemove, setToRemove] = useState<any | null>(null);
  const [search, setSearch] = useState("");

  const [timeZone, setTimeZone] = useState<any>(0);
  const { data: session, update } = useSession();
  const user = session?.user as User & { company_id?: string | null } & {
    currency_id?: number | null;
  };

  // Get all users
  const fetchCompanyUsers = async () => {
    try {
      const res = await api.get(
        `get-company-resources?company_id=${user.company_id}&flag=usersList`
      );
      if (res.data) {
        setUsers(res.data.info);
      }
    } catch (err) {
      console.error("Failed to fetch users", err);
    }
  };

  useEffect(() => {
    fetchCompanyUsers();
  }, [user.company_id]);

  // Fetch users with pay rates
  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await api.get(
        `setting/payrate-users?company_id=${user.company_id}`
      );
      if (res.data.IsSuccess) {
        setData(res.data.info);
        setTimeZone(res.data.info[0]?.timezone_id);
      } else {
        toast.error(res.data.message);
      }
    } catch (err) {
      console.error("Failed to fetch users", err);
    }
    setLoading(false);
  };

  useEffect(() => {
    if (user?.company_id) {
      fetchUsers();
    }
  }, [user?.company_id]);

  useEffect(() => {
    if (openModal) {
      setSelectedUser("");
    }
  }, [openModal]);

  const handleSave = async () => {
    if (!selectedUser) return;
    try {
      const payload = {
        user_id: selectedUser,
        company_id: user.company_id,
        user_permission: permission,
      };
      const response = await api.post("setting/pay-rate-permission", payload);

      if (response.data.IsSuccess) {
        toast.success(response.data.message);
        setOpenModal(false);
        fetchUsers();
      } else {
        toast.error(response.data.message);
      }
    } catch (err) {
      console.error("Failed to save settings", err);
    } finally {
    }
  };

  const handlePermissionChange = async (
    userId: string,
    newPermission: string
  ) => {
    const updatedData = data.map((user: any) =>
      user.id === userId ? { ...user, permission: newPermission } : user
    );
    setData(updatedData);
    try {
      const payload = {
        user_id: userId,
        company_id: user.company_id,
        user_permission: newPermission,
      };
      const response = await api.post("setting/pay-rate-permission", payload);

      if (response.data.IsSuccess) {
        toast.success(response.data.message);
        fetchUsers();
      } else {
        fetchUsers();
      }
    } catch (err) {
      console.error("Error updating permission", err);
      fetchUsers();
    }
  };

  const handleDeleteUser = async (id: string) => {
    setLoading(true);
    try {
      const payload = {
        id: id,
      };
      const response = await api.post(`setting/delete-payrate-user`, payload);
      if (response.data.IsSuccess) {
        toast.success(response.data.message);
        fetchUsers();
      }
    } catch (err) {
      console.error("Error deleting user", err);
    }
    setLoading(false);
  };

  const handleCurrencyChange = async (
    e: React.ChangeEvent<{ value: unknown }>
  ) => {
    const selectedCurrency = e.target.value as string;
    setCurrency(Number(selectedCurrency));
    setLoading(true);
    const payload = {
      id: Number(user.company_id),
      currency_id: Number(selectedCurrency),
    };
    try {
      const response = await api.post("company/edit-company", payload);

      if (response.data.IsSuccess == true) {
        toast.success(response.data.message);
        setCurrency(Number(response.data.info.currency));
      }
    } catch (error) {
      console.error("API call failed:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleToggle = async () => {
    const newStatus = !enabled;
    setEnabled(newStatus);
    setLoading(true);
    const payload = {
      pay_rate_permission: newStatus,
      timeZone: timeZone,
    };

    try {
      const res = await api.post("setting/save-general-setting", payload);

      if (res.data.IsSuccess) {
        toast.success(res.data.message);
        // the API sends the saved value in data (not info); keep the new value if it is missing
        setEnabled(res.data.data?.pay_rate_permission ?? res.data.info?.pay_rate_permission ?? newStatus);
      }
    } catch (error) {
      console.error("Error updating status:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchGeneralSetting = async () => {
    try {
      const res = await api.get(`setting/general-settings`);
      if (res.data.IsSuccess && res.data.data) {
        setEnabled(!!res.data.data.pay_rate_permission);
        setTimeZone(res.data.data.timezone_id);
      }
    } catch (error) {
      console.error("Error fetching general setting:", error);
    }
  };

  useEffect(() => {
    if (user?.company_id) {
      fetchGeneralSetting();
    }
  }, [user?.company_id]);

  useEffect(() => {
    if (user?.company_id) {
      (async () => {
        try {
          const res = await api.get(
            `company/get-company?company_id=${user.company_id}`
          );
          if (res.data.IsSuccess && res.data.info.currency_id) {
            setCurrency(Number(res.data.info.currency_id));
          }
        } catch (err) {
          console.error("Failed to fetch company currency", err);
        }
      })();
    }
  }, [user?.company_id]);

  const accessUsers = data.filter((item: any) => item?.permission !== null);
  const shownUsers = accessUsers.filter((u: any) => !search.trim() || String(u.name ?? "").toLowerCase().includes(search.trim().toLowerCase()));
  const off = { opacity: enabled ? 1 : 0.55, pointerEvents: enabled ? "auto" : "none" } as const;

  const columns = [
    columnHelper.accessor("name", {
      id: "name",
      header: () => t("User"),
      cell: ({ row }) => (
        <Stack direction="row" alignItems="center" gap="10px" sx={{ minWidth: 0 }}>
          <Avatar alt={row.original.name} src={row.original.user_image ?? undefined} sx={{ width: 30, height: 30, fontSize: ".8rem", m: "0 !important" }}>
            {row.original.name ? row.original.name.charAt(0) : ""}
          </Avatar>
          <Box component="span" sx={{ fontSize: ".875rem", fontWeight: 500, color: "#11142d", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {row.original.name}
          </Box>
        </Stack>
      ),
    }),
    columnHelper.accessor("permission", {
      id: "permission",
      header: () => t("Permission"),
      enableSorting: false,
      meta: { width: 200 },
      cell: ({ row }) => (
        <Select
          value={row.original.permission}
          onChange={(e) => handlePermissionChange(row.original.user_id as any, e.target.value as string)}
          sx={[policySelectSx, { width: 160, height: 34 }]}
          MenuProps={policySelectMenuProps as any}
          inputProps={{ "aria-label": `${t("Permission")} ${row.original.name}` }}
        >
          <MenuItem value="view">{t("View only")}</MenuItem>
          <MenuItem value="view_edit">{t("View & Edit")}</MenuItem>
        </Select>
      ),
    }),
    columnHelper.display({
      id: "actions",
      header: () => t("Actions"),
      meta: { width: 100 },
      cell: ({ row }) => (
        <Tooltip title={t("Remove")}>
          <span>
            <IconButton aria-label={`${t("Remove")} ${row.original.name}`} disabled={loading} onClick={() => setToRemove(row.original)} sx={dangerActionSx}>
              <IconTrash size={16} />
            </IconButton>
          </span>
        </Tooltip>
      ),
    }),
  ];

  const table = useReactTable({
    data: shownUsers,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: 500 } },
  });

  return (
    <>
      <Box sx={{ height: "calc(100vh - var(--page-offset, 100px))", display: "flex", flexDirection: "column" }}>
        {/* Settings, full width in one row: the on/off switch, then the currency */}
        <Stack
          direction={{ xs: "column", md: "row" }}
          alignItems={{ xs: "stretch", md: "center" }}
          gap={{ xs: "12px", md: "32px" }}
          sx={{ px: "17px", py: "12px" }}
        >
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <PolicyToggleRow
              label={t("Enable pay rates")}
              description={t("Turn on to record pay rates for employees and use them in payroll.")}
              checked={!!enabled}
              disabled={loading}
              onChange={handleToggle}
            />
          </Box>
          <Box sx={[{ display: "flex", alignItems: "center", gap: "12px", pl: { md: "32px" }, borderLeft: { md: LINE } }, off]}>
            <Typography component="label" htmlFor="pay-rate-currency" sx={{ fontSize: ".85rem", fontWeight: 500, color: "#11142d", whiteSpace: "nowrap" }}>
              {t("Pay rate currency")}
            </Typography>
            <Select
              id="pay-rate-currency"
              value={currency ?? ""}
              onChange={(e: any) => handleCurrencyChange(e)}
              disabled={loading}
              sx={[policySelectSx, { width: { xs: "100%", md: 260 } }]}
              MenuProps={policySelectMenuProps as any}
              title={t("Select the currency in which you pay your employees")}
            >
              <MenuItem value={1}>{t("£ - British Pound Sterling")}</MenuItem>
              <MenuItem value={2}>{t("$ - USD Dollar")}</MenuItem>
            </Select>
          </Box>
        </Stack>
        <Divider />

        {/* Who can see / change pay rates: toolbar, note, table, footer (as the other lists) */}
        <Box sx={[{ display: "flex", flexDirection: "column", flex: 1, minHeight: 0 }, off]}>
          <Stack direction={{ xs: "column", sm: "row" }} alignItems={{ xs: "stretch", sm: "center" }} justifyContent="space-between" gap={1} sx={toolbarRowSx}>
            <SearchField iconStart placeholder={t("Search users")} value={search} onChange={setSearch} sx={toolbarSearchSx} />
            <Button variant="contained" startIcon={<IconPlus size={16} />} onClick={() => setOpenModal(true)} disabled={!enabled} sx={toolbarButtonSx}>
              {t("Add user")}
            </Button>
          </Stack>
          <Divider />
          <Stack direction="row" alignItems="center" gap="8px" sx={{ px: "17px", py: "9px", bgcolor: "#f8f8f8", color: "#777e89", fontSize: ".8rem", lineHeight: 1.5 }}>
            <IconInfoCircle size={16} style={{ flexShrink: 0 }} />
            <span>{t("Select which admin or users will have permissions to the pay rate, and what level of permission")}</span>
          </Stack>
          <Divider />
          <Box
            sx={{
              display: "flex",
              flexDirection: "column",
              flex: 1,
              minHeight: 130,
              "& .MuiTableCell-root": { px: "12px" },
              "& table": { minWidth: 560 },
              ...tableHeadSx,
            }}
          >
            <InventoryTable table={table} loading={loading && !data.length} rowCount={shownUsers.length} />
          </Box>
          <Divider />
          <TablePaginationFooter table={table} totalRows={shownUsers.length} />
        </Box>
      </Box>

      {/* Add a user and their permission */}
      <ModalShell
        open={openModal}
        title={t("Add user")}
        subtitle={t("Choose who can see pay rates and whether they can change them.")}
        onClose={() => setOpenModal(false)}
        busy={loading}
        width={480}
        footer={
          <>
            <Button onClick={() => setOpenModal(false)} sx={modalTextBtnSx}>
              {t("Close")}
            </Button>
            <Button variant="contained" onClick={handleSave} disabled={loading || !selectedUser} sx={modalPrimaryBtnSx}>
              {loading ? t("Saving...") : t("Save")}
            </Button>
          </>
        }
      >
        <ModalField label={t("User")}>
          <TextField select fullWidth value={selectedUser || ""} onChange={(e) => setSelectedUser(e.target.value)} slotProps={{
              select: {
                displayEmpty: true,
                renderValue: (v: any) =>
                  v ? users.find((u) => u.id === v)?.name ?? v : <Box component="span" sx={{ color: "#a2a5aa" }}>{t("Select user")}</Box>,
              },
            }}
          >
            {users.map((u) => (
              <MenuItem key={u.id} value={u.id}>
                {u.name}
              </MenuItem>
            ))}
          </TextField>
        </ModalField>
        <ModalField label={t("Permission")}>
          <TextField select fullWidth value={permission} onChange={(e) => setPermission(e.target.value)}>
            <MenuItem value="view">{t("Only view")}</MenuItem>
            <MenuItem value="view_edit">{t("View & Edit")}</MenuItem>
          </TextField>
        </ModalField>
      </ModalShell>

      {/* Remove a user from the list */}
      <ConfirmModal
        open={!!toRemove}
        title={t("Remove user")}
        message={
          <>
            {t("Remove")} <b>{toRemove?.name}</b> {t("from pay rate access?")}
          </>
        }
        confirmLabel={t("Remove")}
        busy={loading}
        onClose={() => setToRemove(null)}
        onConfirm={async () => {
          if (toRemove) await handleDeleteUser(toRemove.id);
          setToRemove(null);
        }}
      />
    </>
  );
};

export default RateSetting;
