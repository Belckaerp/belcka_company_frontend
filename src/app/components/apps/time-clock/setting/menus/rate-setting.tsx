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
import IOSSwitch from "@/app/components/common/IOSSwitch";
import { useTranslation } from "react-i18next";

const SECTION_SX = {
  border: 1,
  borderColor: "divider",
  borderRadius: 2,
  bgcolor: "background.paper",
} as const;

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
        setEnabled(res.data.info.pay_rate_permission);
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

  const permittedUsers = data.filter((item: any) => item?.permission !== null);

  return (
    <Box sx={{ p: { xs: 2, md: 3 }, overflow: "auto" }}>
      <Stack gap={2} sx={{ maxWidth: 860, mx: "auto" }}>
        {/* On/off + currency */}
        <Box sx={SECTION_SX}>
          <Stack
            direction="row"
            alignItems="center"
            justifyContent="space-between"
            gap={2}
            sx={{ p: 2.5 }}
          >
            <Box>
              <Typography variant="h6" fontWeight={600}>
                {t('Enable pay rates')}
              </Typography>
            </Box>
            {enabled !== null && (
              <IOSSwitch
                color="primary"
                checked={enabled}
                onChange={handleToggle}
                disabled={loading}
              />
            )}
          </Stack>
          <Stack
            direction={{ xs: "column", sm: "row" }}
            alignItems={{ xs: "flex-start", sm: "center" }}
            justifyContent="space-between"
            gap={1.5}
            sx={{ px: 2.5, py: 2, borderTop: 1, borderColor: "divider" }}
            className={enabled ? "" : "disabled_location"}
          >
            <Box>
              <Typography variant="body2" fontWeight={600}>
                {t('Pay rate currency')}
              </Typography>
              <Typography variant="body2" color="text.secondary" mt={0.25}>
                {t('Select the currency in which you pay your employees')}
              </Typography>
            </Box>
            <Select
              size="small"
              sx={{ width: 220, flexShrink: 0 }}
              value={currency ?? ""}
              onChange={(e: any) => handleCurrencyChange(e)}
              inputProps={{ "aria-label": t('Pay rate currency') }}
            >
              <MenuItem value={1}>{t('£ - British Pound Sterling')}</MenuItem>
              <MenuItem value={2}>{t('$ - USD Dollar')}</MenuItem>
            </Select>
          </Stack>
        </Box>

        {/* Who can see / edit pay rates */}
        <Box
          sx={{ ...SECTION_SX, p: 0 }}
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
                {t('Admin Permissions')}
              </Typography>
              <Typography variant="body2" color="text.secondary" mt={0.5}>
                {t('Select which admin or users will have permissions to the pay rate, and what level of permission')}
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
              {t('Add')}
            </Button>
          </Stack>

          {permittedUsers.length === 0 ? (
            <Typography
              variant="body2"
              color="text.secondary"
              sx={{ px: 2.5, py: 3, borderTop: 1, borderColor: "divider" }}
            >
              {loading ? t('Loading...') : t('No users added yet.')}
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
                    value={user.permission}
                    onChange={(e) =>
                      handlePermissionChange(user.user_id, e.target.value)
                    }
                    sx={{ width: 140, flexShrink: 0 }}
                    inputProps={{ "aria-label": `Access for ${user.name}` }}
                  >
                    <MenuItem value="view">{t('View only')}</MenuItem>
                    <MenuItem value="view_edit">{t('View & Edit')}</MenuItem>
                  </Select>
                </Stack>
                <Tooltip title={t('Remove access')}>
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
      </Stack>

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
            {t('Add user access')}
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
            <InputLabel>{t('Select User')}</InputLabel>
            <Select
              value={selectedUser || ""}
              onChange={(e) => setSelectedUser(e.target.value)}
              label={t('Select User')}
            >
              {users.map((user) => (
                <MenuItem key={user.id} value={user.id}>
                  {user.name}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <FormControl fullWidth margin="normal">
            <InputLabel>{t('Permission')}</InputLabel>
            <Select
              value={permission}
              onChange={(e) => setPermission(e.target.value)}
              label={t('Permission')}
            >
              <MenuItem value="view">{t('Only view')}</MenuItem>
              <MenuItem value="view_edit">{t('View & Edit')}</MenuItem>
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => setOpenModal(false)}
            variant="outlined"
            color="primary"
          >
            {t('Cancel')}
          </Button>
          <Button
            onClick={handleSave}
            variant="contained"
            color="primary"
            disabled={loading || !selectedUser}
          >
            {loading ? t('Saving...') : t('Save')}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default RateSetting;
