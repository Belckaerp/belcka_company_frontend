"use client";
import api from "@/utils/axios";
import { userMatchesSearch } from "@/utils/userSearch";
import {
  Avatar,
  Box,
  Button,
  IconButton,
  MenuItem,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tooltip,
  Typography,
} from "@mui/material";
import { IconPlus, IconTrash } from "@tabler/icons-react";
import { User } from "next-auth";
import { useSession } from "next-auth/react";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import SearchField from "@/app/components/apps/surveys/shared/SearchField";
import { ModalShell, modalOutlinedBtnSx, modalPrimaryBtnSx } from "@/app/components/apps/surveys/shared/FormModal";
import { dangerActionSx } from "@/app/components/apps/surveys/shared/listStyle";

// Procurement › Settings › Product permissions, in the client's Procurement settings look (.pa-toolbar, .pa-register):
// a toolbar with search and Add user, a table of the users who have a product permission (User | Permission | Actions)
// and a "N users" footer. Add opens the client's centred modal. Same APIs and behaviour as before.

const LINE = "#e0e3e6";
const MUTED = "#777e89";
const TEXT = "#11142d";

const PERMISSIONS = [
  { value: "view", label: "View only" },
  { value: "view_edit", label: "View & Edit" },
];

// Toolbar (client's .pa-toolbar): 61px, 12px 18px; search 235px; primary button 36px.
const toolbarSx = { display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap", minHeight: 61, p: "12px 18px", borderBottom: `1px solid ${LINE}`, flexShrink: 0 };
const searchSx = {
  width: { xs: "100%", sm: 235 },
  "& .MuiInputBase-root": { height: 36, pl: "13px", borderRadius: "9px" },
  "&& .MuiOutlinedInput-notchedOutline": { borderColor: LINE },
  "&& .MuiInputBase-input": { fontSize: "14px", lineHeight: 1.5, letterSpacing: "normal", py: "6px", px: "2px" },
  "&& .MuiInputBase-input::placeholder": { color: "#a2a5aa", opacity: 1 },
};
// Table (client's .pa-register): grey 47px heading, 59px rows, 13px cell padding.
const tableSx = {
  "--table-row-height": "59px",
  "& th": { bgcolor: "#f3f5f6", height: 47, p: "8px 17px 8px 13px", fontSize: "0.83rem", fontWeight: 600, letterSpacing: "normal", color: TEXT, borderBottom: `1px solid ${LINE}`, whiteSpace: "nowrap" },
  "& td": { p: "9px 13px", fontSize: "0.85rem", color: TEXT, borderBottom: `1px solid ${LINE}` },
};
// Selects: 34px in a row, 40px in the modal; 7px corners, light grey border (client's select).
const selectSx = (height: number) => ({
  height,
  borderRadius: "7px",
  fontSize: "0.85rem",
  "& .MuiOutlinedInput-notchedOutline": { borderColor: "#dce0e4" },
  "&.Mui-focused .MuiOutlinedInput-notchedOutline": { borderWidth: "1px", borderColor: "primary.main" },
});
const labelSx = { fontSize: "0.85rem !important", fontWeight: "500 !important", color: TEXT, lineHeight: 1.5, mb: "0 !important" };
// Row delete: red bin, light red on hover (direct, no ⋮ menu).
// Disabled blue button (client's .button.primary:disabled): the same blue, faded, white text.
const disabledPrimarySx = { "&.Mui-disabled": { bgcolor: "primary.main", color: "#fff", opacity: 0.4 } };

const ProductSetting = () => {
  const [users, setUsers] = useState<any[]>([]);
  const [data, setData] = useState<any>([]);
  const [openModal, setOpenModal] = useState<boolean>(false);
  const [selectedUser, setSelectedUser] = useState<string | null>(null);
  const [permission, setPermission] = useState<string>("view");
  const [loading, setLoading] = useState<boolean>(false);
  const [enabled, setEnabled] = useState<boolean>(true);
  const [search, setSearch] = useState("");

  const [, setTimeZone] = useState<any>(0);
  const { data: session } = useSession();
  const user = session?.user as User & { company_id?: string | null } & {
    currency_id?: number | null;
  };

  // Get all users
  const fetchCompanyUsers = async () => {
    try {
      const res = await api.get(`get-company-resources?company_id=${user.company_id}&flag=usersList`);
      if (res.data) {
        setUsers(res.data.info);
      }
    } catch (err) {
      console.error("Failed to fetch users", err);
    }
  };

  useEffect(() => {
    fetchCompanyUsers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user.company_id]);

  // Fetch users with pay rates
  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await api.get(`setting/payrate-users?company_id=${user.company_id}`);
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.company_id]);

  useEffect(() => {
    if (openModal) {
      setSelectedUser("");
    }
  }, [openModal]);

  const handleSave = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!selectedUser) return;
    try {
      const payload = {
        user_id: selectedUser,
        company_id: user.company_id,
        user_permission: permission,
        type: "product",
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
    }
  };

  const handlePermissionChange = async (userId: string, newPermission: string) => {
    const updatedData = data.map((user: any) => (user.id === userId ? { ...user, product_permission: newPermission } : user));
    setData(updatedData);
    try {
      const payload = {
        user_id: userId,
        company_id: user.company_id,
        user_permission: newPermission,
        type: "product",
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
        type: "product",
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.company_id]);

  const withPermission = data.filter((item: any) => item?.product_permission !== null);
  const q = search.trim().toLowerCase();
  const rows = withPermission.filter((item: any) => !q || userMatchesSearch(item, q));

  return (
    <Box
      // while pay rate permissions are off for the company, the list is greyed out and cannot be changed (as before)
      sx={{ display: "flex", flexDirection: "column", flex: 1, minHeight: 0, opacity: enabled ? 1 : 0.6, pointerEvents: enabled ? "auto" : "none" }}
    >
      {/* Toolbar: search, Add user */}
      <Box sx={toolbarSx}>
        <SearchField iconStart placeholder="Search users" value={search} onChange={setSearch} sx={searchSx} />
        <Typography sx={{ fontSize: "0.8rem", color: MUTED, ml: 1, display: { xs: "none", md: "block" } }}>
          Who can see and change products, and at what level
        </Typography>
        <Box sx={{ flex: 1 }} />
        <Button
          variant="contained"
          startIcon={<IconPlus size={17} />}
          onClick={() => setOpenModal(true)}
          disabled={!enabled}
          sx={[modalPrimaryBtnSx, { "&&&": { minHeight: 36 } }]}
        >
          Add user
        </Button>
      </Box>

      {/* Users with a product permission */}
      <TableContainer sx={{ flex: 1, minHeight: 0, overflow: "auto" }}>
        <Table stickyHeader aria-label="Product permissions" sx={tableSx}>
          <TableHead>
            <TableRow>
              <TableCell>User</TableCell>
              <TableCell sx={{ width: 220 }}>Permission</TableCell>
              <TableCell sx={{ width: 120 }}>Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((row: any) => (
              <TableRow key={row.id} hover>
                <TableCell>
                  <Stack direction="row" alignItems="center" gap="10px">
                    <Avatar alt={row.name} src={row.user_image || undefined} sx={{ width: 32, height: 32, m: "0 !important", fontSize: "0.85rem", bgcolor: "primary.light", color: "primary.main" }}>
                      {row.name ? row.name.charAt(0) : ""}
                    </Avatar>
                    <Box component="span" sx={{ fontWeight: "600 !important", ml: "0 !important" }}>
                      {row.name}
                    </Box>
                  </Stack>
                </TableCell>
                <TableCell>
                  <Select
                    size="small"
                    value={row?.product_permission || ""}
                    onChange={(e) => handlePermissionChange(row.user_id, e.target.value)}
                    inputProps={{ "aria-label": `Permission for ${row.name}` }}
                    sx={[selectSx(34), { width: 170 }]}
                  >
                    {PERMISSIONS.map((p) => (
                      <MenuItem key={p.value} value={p.value}>
                        {p.label}
                      </MenuItem>
                    ))}
                  </Select>
                </TableCell>
                <TableCell>
                  <Tooltip title="Remove">
                    <span>
                      <IconButton aria-label={`Remove ${row.name}`} disabled={loading} onClick={() => handleDeleteUser(row.id)} sx={dangerActionSx}>
                        <IconTrash size={16} />
                      </IconButton>
                    </span>
                  </Tooltip>
                </TableCell>
              </TableRow>
            ))}
            {!rows.length && (
              <TableRow>
                <TableCell colSpan={3} sx={{ "&&": { height: 120, textAlign: "center", color: MUTED } }}>
                  {q ? `No user matches “${search.trim()}”.` : "No users added yet"}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Footer (client's "1 stores") */}
      <Box sx={{ minHeight: 52, px: "18px", display: "flex", alignItems: "center", borderTop: `1px solid ${LINE}`, fontSize: "0.8125rem", color: MUTED, flexShrink: 0 }}>
        {withPermission.length} {withPermission.length === 1 ? "user" : "users"}
      </Box>

      {/* Add user (client's centred modal) */}
      <ModalShell
        open={openModal}
        title="Add user"
        subtitle="Select which admin or users will have permissions to the product, and what level of permission"
        onClose={() => setOpenModal(false)}
        onSubmit={handleSave}
        busy={loading}
        contentSx={{ borderBottom: "1px solid #e0e3e6" }}
        footer={
          <>
            <Button variant="outlined" onClick={() => setOpenModal(false)} sx={[modalOutlinedBtnSx, { "&&&": { py: "8px" } }]}>
              Close
            </Button>
            <Button type="submit" variant="contained" disabled={loading || !selectedUser} sx={[modalPrimaryBtnSx, disabledPrimarySx]}>
              {loading ? "Saving..." : "Save changes"}
            </Button>
          </>
        }
      >
        <Box sx={{ display: "flex", flexDirection: "column", gap: "6px" }}>
          <Typography component="label" id="pp-user-label" sx={labelSx}>
            User
          </Typography>
          <Select
            fullWidth
            displayEmpty
            value={selectedUser || ""}
            onChange={(e) => setSelectedUser(e.target.value)}
            inputProps={{ "aria-labelledby": "pp-user-label" }}
            renderValue={(v) => (v ? users.find((u) => String(u.id) === String(v))?.name ?? "" : <Box component="span" sx={{ color: "#a2a5aa" }}>Select user</Box>)}
            sx={selectSx(40)}
          >
            {users
              .filter((user) => user.role_id !== 1)
              .map((user) => (
                <MenuItem key={user.id} value={user.id}>
                  {user.name}
                </MenuItem>
              ))}
          </Select>
        </Box>
        <Box sx={{ display: "flex", flexDirection: "column", gap: "6px" }}>
          <Typography component="label" id="pp-permission-label" sx={labelSx}>
            Permission
          </Typography>
          <Select fullWidth value={permission} onChange={(e) => setPermission(e.target.value)} inputProps={{ "aria-labelledby": "pp-permission-label" }} sx={selectSx(40)}>
            {PERMISSIONS.map((p) => (
              <MenuItem key={p.value} value={p.value}>
                {p.label}
              </MenuItem>
            ))}
          </Select>
        </Box>
      </ModalShell>
    </Box>
  );
};

export default ProductSetting;
