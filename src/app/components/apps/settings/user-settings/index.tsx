"use client";
import api from "@/utils/axios";
import { Box, Button, TextField } from "@mui/material";
import { IconCheck } from "@tabler/icons-react";
import { modalPrimaryBtnSx } from "@/app/components/apps/surveys/shared/FormModal";
import { policyInputSx, policyLabelSx } from "@/app/components/common/PolicyCard";
import {
    AccessListCard,
    AddAccessModal,
    SettingsCard,
    settingsColumnSx,
} from "@/app/components/apps/permission-access/AccessListCard";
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

const UserSettings = () => {
    const [users, setUsers] = useState<any[]>([]);
    const [data, setData] = useState<any>([]);
    const [openModal, setOpenModal] = useState<boolean>(false);
    const [loading, setLoading] = useState<boolean>(false);
    const [visibilityDays, setVisibilityDays] = useState("");
    const [loadingVisibility, setLoadingVisibility] = useState(false);
    const [savingVisibility, setSavingVisibility] = useState(false);
    // what is saved, so Save changes is on only after a change, and "✓ Saved" after saving
    const [savedDays, setSavedDays] = useState("");
    const [justSaved, setJustSaved] = useState(false);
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
                const days = parseVisibilityDays(res.data.data?.last_working_date_visibility);
                setVisibilityDays(days);
                setSavedDays(days);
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
                setSavedDays(days);
                setVisibilityDays(days);
                setJustSaved(true);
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

    const handleSave = async (selectedUser: string, permission: string) => {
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

    const daysChanged = visibilityDays.trim() !== savedDays;

    // System Administration › Permission Sets › Other Permissions › Users Permissions, in the look of the General pages:
    // a "Last worked as of" card (Save in its footer) and the access list card.
    return (
        <Box sx={settingsColumnSx}>
            <SettingsCard
                title="Last worked as of"
                description="Show a user's last worked date after this many days. Leave empty to show all dates."
                footer={
                    <>
                        <Box component="span" sx={{display: "flex", alignItems: "center", gap: "7px", color: "#777e89", fontSize: ".8rem"}}>
                            {justSaved && !daysChanged && (
                                <>
                                    <IconCheck size={16} stroke={2} />
                                    Saved
                                </>
                            )}
                        </Box>
                        <Button
                            variant="contained"
                            disableElevation
                            onClick={handleSaveVisibility}
                            disabled={!daysChanged || savingVisibility || loadingVisibility}
                            sx={[modalPrimaryBtnSx, {"&.Mui-disabled": {bgcolor: "primary.main", color: "#fff", opacity: 0.4}}]}
                        >
                            {savingVisibility ? "Saving..." : "Save changes"}
                        </Button>
                    </>
                }
            >
                <Box component="label" sx={policyLabelSx}>
                    Days
                    <TextField
                        type="number"
                        size="small"
                        fullWidth
                        placeholder="e.g. 2"
                        value={visibilityDays}
                        disabled={loadingVisibility}
                        inputProps={{min: 1, step: 1}}
                        onChange={(event) => setVisibilityDays(event.target.value)}
                        sx={policyInputSx}
                    />
                </Box>
            </SettingsCard>

            <AccessListCard
                description="Users who can open Users permissions, with view-only or view & edit access."
                users={data}
                addDisabled={loading}
                onAdd={() => setOpenModal(true)}
                onChange={(item, next) => handlePermissionChange(String(item.user_id), next)}
                onRemove={(item) => handleDeleteUser(String(item.id))}
            />

            <AddAccessModal
                open={openModal}
                users={users}
                busy={loading}
                onClose={() => setOpenModal(false)}
                onSave={(userId, perm) => handleSave(userId, perm)}
            />
        </Box>
    );
};

export default UserSettings;
