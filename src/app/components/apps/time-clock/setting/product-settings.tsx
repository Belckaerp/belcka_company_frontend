"use client";
import api from "@/utils/axios";
import {
  Box,
  Button,
  MenuItem,
  Select,
  Stack,
  Typography,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  InputLabel,
  IconButton,
  Avatar,
  Tooltip,
} from "@mui/material";
import { IconPlus, IconX, IconTrash } from "@tabler/icons-react";
import { User } from "next-auth";
import { useSession } from "next-auth/react";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";

const SECTION_SX = {
  border: 1,
  borderColor: "divider",
  borderRadius: 2,
  bgcolor: "background.paper",
} as const;

const ProductSetting = () => {
  const [users, setUsers] = useState<any[]>([]);
  const [data, setData] = useState<any>([]);
  const [openModal, setOpenModal] = useState<boolean>(false);
  const [selectedUser, setSelectedUser] = useState<string | null>(null);
  const [permission, setPermission] = useState<string>("view");
  const [loading, setLoading] = useState<boolean>(false);
  const [enabled, setEnabled] = useState<boolean>(true);

  const [timeZone, setTimeZone] = useState<any>(0);
  const { data: session, update } = useSession();
  const user = session?.user as User & { company_id?: string | null } & {
    currency_id?: number | null;
  };

  // Get all users
  const fetchCompanyUsers = async () => {
    try {
      const res = await api.get(
        `get-company-resources?company_id=${user.company_id}&flag=usersList`,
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
        `setting/payrate-users?company_id=${user.company_id}`,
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
    } finally {
    }
  };

  const handlePermissionChange = async (
    userId: string,
    newPermission: string,
  ) => {
    const updatedData = data.map((user: any) =>
      user.id === userId
        ? { ...user, product_permission: newPermission }
        : user,
    );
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
  }, [user?.company_id]);

  const permittedUsers = data.filter(
    (item: any) => item?.product_permission !== null,
  );

  return (
    <Box sx={{ p: { xs: 2, md: 3 }, overflow: "auto" }}>
      <Box
        sx={{ ...SECTION_SX, maxWidth: 860, mx: "auto" }}
        className={enabled ? "" : "disabled_location"}
      >
        <Stack
          direction="row"
          alignItems="flex-start"
          justifyContent="space-between"
          gap={2}
          sx={{ p: 2.5, pb: 2 }}
        >
          <Box>
            <Typography variant="h6" fontWeight={600}>
              Product Permissions
            </Typography>
            <Typography variant="body2" color="text.secondary" mt={0.5}>
              Select which admin or users will have permissions to the
              product, and what level of permission.
            </Typography>
          </Box>
          <Button
            variant="contained"
            startIcon={<IconPlus size={16} />}
            color="primary"
            onClick={() => setOpenModal(true)}
            disabled={loading}
            sx={{ flexShrink: 0 }}
          >
            Add user
          </Button>
        </Stack>

        {permittedUsers.length === 0 ? (
          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ px: 2.5, py: 3, borderTop: 1, borderColor: "divider" }}
          >
            {loading ? "Loading..." : "No users added yet."}
          </Typography>
        ) : (
          permittedUsers.map((user: any) => (
            <Stack
              key={user.id}
              direction="row"
              alignItems="center"
              gap={1.5}
              sx={{ px: 2.5, py: 1.25, borderTop: 1, borderColor: "divider" }}
            >
              <Avatar
                alt={user.name}
                src={user.user_image}
                sx={{ width: 32, height: 32, fontSize: 13 }}
              >
                {user.name ? user.name.charAt(0) : ""}
              </Avatar>
              {/* Phones: the access select goes under the name so the name is not cut */}
              <Stack
                direction={{ xs: "column", sm: "row" }}
                alignItems={{ xs: "flex-start", sm: "center" }}
                gap={{ xs: 0.75, sm: 1.5 }}
                sx={{ flex: 1, minWidth: 0 }}
              >
                <Typography
                  variant="body2"
                  fontWeight={500}
                  sx={{ flex: 1, minWidth: 0, maxWidth: "100%" }}
                  noWrap
                >
                  {user.name}
                </Typography>
                <Select
                  size="small"
                  value={user?.product_permission || ""}
                  onChange={(e) =>
                    handlePermissionChange(user.user_id, e.target.value)
                  }
                  sx={{ width: 140, flexShrink: 0 }}
                  inputProps={{ "aria-label": `Access for ${user.name}` }}
                >
                  <MenuItem value="view">View only</MenuItem>
                  <MenuItem value="view_edit">View & Edit</MenuItem>
                </Select>
              </Stack>
              <Tooltip title="Remove access">
                <span>
                  <IconButton
                    size="small"
                    disabled={loading}
                    aria-label="Remove access"
                    onClick={() => handleDeleteUser(user.id)}
                    sx={{
                      color: "text.secondary",
                      "&:hover": { color: "error.main" },
                    }}
                  >
                    <IconTrash size={18} />
                  </IconButton>
                </span>
              </Tooltip>
            </Stack>
          ))
        )}
      </Box>

      {/* Modal for adding users */}
      <Dialog
        open={openModal}
        onClose={() => setOpenModal(false)}
        className="permission_dialog"
      >
        <DialogTitle component="div"
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <Typography variant="h6" fontWeight={600}>
            Add user access
          </Typography>
          <IconButton
            aria-label="close"
            size="small"
            onClick={() => setOpenModal(false)}
          >
            <IconX size={18} />
          </IconButton>
        </DialogTitle>
        <DialogContent>
          <FormControl fullWidth margin="normal">
            <InputLabel>Select User</InputLabel>
            <Select
              value={selectedUser || ""}
              onChange={(e) => setSelectedUser(e.target.value)}
              label="Select User"
            >
              {users
                .filter((user) => user.role_id !== 1)
                .map((user) => (
                  <MenuItem key={user.id} value={user.id}>
                    {user.name}
                  </MenuItem>
                ))}
            </Select>
          </FormControl>

          <FormControl fullWidth margin="normal">
            <InputLabel>Permission</InputLabel>
            <Select
              value={permission}
              onChange={(e) => setPermission(e.target.value)}
              label="Permission"
            >
              <MenuItem value="view">Only view</MenuItem>
              <MenuItem value="view_edit">View & Edit</MenuItem>
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => setOpenModal(false)}
            variant="outlined"
            color="primary"
          >
            Cancel
          </Button>
          <Button
            onClick={handleSave}
            variant="contained"
            color="primary"
            disabled={loading || !selectedUser}
          >
            {loading ? "Saving..." : "Save"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default ProductSetting;
