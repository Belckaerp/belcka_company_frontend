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
    TextField,
    CircularProgress,
    Tooltip,
} from "@mui/material";
import { IconPlus, IconX, IconTrash } from "@tabler/icons-react";
import { User } from "next-auth";
import { useSession } from "next-auth/react";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";

const parseVisibilityDays = (value?: string | number | null): string => {
    if (value === null || value === undefined || value === "") return "";
    const raw = String(value).trim().toLowerCase();
    const legacy: Record<string, number> = {
        "1_day": 1,
        "1_week": 7,
        "1_month": 30,
        "1_year": 365,
    };
    if (legacy[raw]) return String(legacy[raw]);
    const match = raw.match(/^(\d+)(?:_days?)?$/);
    return match ? match[1] : "";
};

// A bordered section card, like the other settings pages.
const SECTION_SX = { border: 1, borderColor: "divider", borderRadius: 2, bgcolor: "background.paper", p: 2.5 } as const;

const UserSettings = () => {
    const [users, setUsers] = useState<any[]>([]);
    const [data, setData] = useState<any>([]);
    const [openModal, setOpenModal] = useState<boolean>(false);
    const [selectedUser, setSelectedUser] = useState<string | null>(null);
    const [permission, setPermission] = useState<string>("view");
    const [loading, setLoading] = useState<boolean>(false);
    const [visibilityDays, setVisibilityDays] = useState("");
    const [loadingVisibility, setLoadingVisibility] = useState(false);
    const [savingVisibility, setSavingVisibility] = useState(false);
    const { data: session } = useSession();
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

    // Fetch users who have Users module permission access
    const fetchUsers = async () => {
        setLoading(true);
        try {
            const res = await api.get(
                `setting/permission-setting-users?company_id=${user.company_id}&permission_for=users`
            );
            if (res.data.IsSuccess) {
                setData(res.data.info);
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

    const fetchLastWorkingDateVisibility = async () => {
        setLoadingVisibility(true);
        try {
            const res = await api.get("setting/general-settings");
            if (res.data?.IsSuccess) {
                setVisibilityDays(
                    parseVisibilityDays(res.data.data?.last_working_date_visibility),
                );
            }
        } catch (err) {
            console.error("Failed to fetch last working date visibility", err);
        } finally {
            setLoadingVisibility(false);
        }
    };

    useEffect(() => {
        fetchLastWorkingDateVisibility();
    }, []);

    const handleSaveVisibility = async () => {
        const days = visibilityDays.trim();
        if (days && (!/^\d+$/.test(days) || Number(days) < 1)) {
            toast.error("Enter a valid number of days");
            return;
        }

        setSavingVisibility(true);
        try {
            const res = await api.post("/team/update-last-working-date-visibility", {
                last_working_date_visibility: days ? Number(days) : null,
            });
            if (res.data?.IsSuccess) {
                toast.success(
                    res.data.message || "Last worked as of updated",
                );
            } else {
                toast.error(res.data?.message || "Failed to update visibility");
            }
        } catch (err) {
            console.error(err);
            toast.error("Failed to update last worked as of");
        } finally {
            setSavingVisibility(false);
        }
    };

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
                permission_for: "users",
            };
            const response = await api.post("setting/user-permission-setting", payload);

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
            String(user.user_id ?? user.id) === String(userId)
                ? { ...user, permission: newPermission }
                : user
        );
        setData(updatedData);
        try {
            const payload = {
                user_id: userId,
                company_id: user.company_id,
                user_permission: newPermission,
                permission_for: "users",
            };
            const response = await api.post("setting/user-permission-setting", payload);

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
                permission_for: "users",
            };
            const response = await api.post(`setting/delete-permission-user`, payload);
            if (response.data.IsSuccess) {
                toast.success(response.data.message);
                fetchUsers();
            }
        } catch (err) {
            console.error("Error deleting user", err);
        }
        setLoading(false);
    };

    return (
        <Box sx={{ p: { xs: 2, md: 3 }, overflow: "auto" }}>
            <Stack gap={2} sx={{ maxWidth: 860, mx: "auto" }}>
                {/* Last worked date */}
                <Box sx={SECTION_SX}>
                    <Typography variant="h6" fontWeight={600}>
                        Last worked as of
                    </Typography>
                    <Typography variant="body2" color="text.secondary" mt={0.5} mb={2}>
                        Show a user&apos;s last worked date after this many days.
                        Leave empty to show all dates.
                    </Typography>
                    {loadingVisibility ? (
                        <CircularProgress size={24} />
                    ) : (
                        <Stack direction="row" alignItems="center" gap={1} maxWidth={320}>
                            <TextField
                                type="number"
                                size="small"
                                fullWidth
                                label="Days"
                                placeholder="e.g. 2"
                                value={visibilityDays}
                                inputProps={{ min: 1, step: 1 }}
                                onChange={(event) => setVisibilityDays(event.target.value)}
                            />
                            <Button
                                variant="contained"
                                color="primary"
                                onClick={handleSaveVisibility}
                                disabled={savingVisibility}
                            >
                                {savingVisibility ? "Saving..." : "Save"}
                            </Button>
                        </Stack>
                    )}
                </Box>

                {/* Who can open Users permissions */}
                <Box sx={{ ...SECTION_SX, p: 0 }}>
                    <Stack
                        direction="row"
                        alignItems="flex-start"
                        justifyContent="space-between"
                        gap={2}
                        sx={{ p: 2.5, pb: 2 }}
                    >
                        <Box>
                            <Typography variant="h6" fontWeight={600}>
                                Access list
                            </Typography>
                            <Typography variant="body2" color="text.secondary" mt={0.5}>
                                Select users who can open Users permissions and assign either
                                view-only or view &amp; edit access.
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

                    {data.length === 0 ? (
                        <Typography
                            variant="body2"
                            color="text.secondary"
                            sx={{ px: 2.5, py: 3, borderTop: 1, borderColor: "divider" }}
                        >
                            No users added yet.
                        </Typography>
                    ) : (
                        data.map((user: any) => (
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
                                <Typography variant="body2" fontWeight={500} sx={{ flex: 1, minWidth: 0, maxWidth: "100%" }} noWrap>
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
                                            sx={{ color: "text.secondary", "&:hover": { color: "error.main" } }}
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
                    <Typography variant="h6" fontWeight={600}>Add user access</Typography>
                    <IconButton aria-label="close" size="small" onClick={() => setOpenModal(false)}>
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
                            {users.map((user) => (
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
                    <Button onClick={() => setOpenModal(false)} variant="outlined" color="primary">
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

export default UserSettings;
