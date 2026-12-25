'use client';
import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {
    Box,
    Button,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    IconButton,
    MenuItem,
    Stack,
    TableCell,
    Tooltip,
    Typography,
} from '@mui/material';
import {IconHelpCircle, IconX} from '@tabler/icons-react';
import {User} from 'next-auth';
import {useSession} from 'next-auth/react';
import toast from 'react-hot-toast';
import IOSSwitch from '@/app/components/common/IOSSwitch';
import CustomTextField from '@/app/components/forms/theme-elements/CustomTextField';
import CustomSelect from '@/app/components/forms/theme-elements/CustomSelect';
import api from '@/utils/axios';

// The User Access columns (multiple check-in, check-in, admin, penalty and geofence settings, remove account) for the
// Permission Access → Users list. Same APIs and rules as System Administration → Admin General → User Access.

type AccessRow = {
    id: number;
    name: string;
    user_role_id: number;
    is_multi_task?: boolean;
    is_check_in?: boolean;
    is_company_owner?: boolean;
    supervisor_team_id?: number | null;
    supervisor_team_name?: string | null;
    is_autostop_work_penalty?: boolean;
    is_outside_boundary_penalty?: boolean;
    is_location_restricted?: boolean;
    is_start_inside_boundary?: boolean;
    is_stop_inside_boundary?: boolean;
};

type GeofenceField =
    | 'is_autostop_work_penalty'
    | 'is_outside_boundary_penalty'
    | 'is_location_restricted'
    | 'is_start_inside_boundary'
    | 'is_stop_inside_boundary';

type Section = 'penalty' | 'geofence';

const SECTION_TITLES: Record<Section, string> = {penalty: 'Penalty Setting', geofence: 'Geofence Setting'};

// `apiKey` is what user/update-geofence-penalty-settings expects, `field` is what user/get-user-lists returns.
// Start/stop within geofence only apply while the geofence main setting is on; turning main off clears them.
type GeofenceSetting = {id: string; section: Section; apiKey: string; field: GeofenceField; shortLabel: string; label: string; requiresMain?: boolean};

const GEOFENCE_SETTINGS: GeofenceSetting[] = [
    {id: 'autoStopWorkPenalty', section: 'penalty', apiKey: 'auto_stop_work_penalty', field: 'is_autostop_work_penalty', shortLabel: 'Auto stop', label: 'Automatically stop work penalty'},
    {id: 'stopWorkOutsidePenalty', section: 'penalty', apiKey: 'stop_work_outside_penalty', field: 'is_outside_boundary_penalty', shortLabel: 'Outside area', label: 'Stop work outside of working area penalty'},
    {id: 'geofenceMainSetting', section: 'geofence', apiKey: 'geofence_main_setting', field: 'is_location_restricted', shortLabel: 'Geofence', label: 'Geofence main setting'},
    {id: 'startWorkWithinGeofence', section: 'geofence', apiKey: 'start_work_within_geofence', field: 'is_start_inside_boundary', shortLabel: 'Start work', label: 'Only allow to start work within geofence boundary', requiresMain: true},
    {id: 'stopWorkWithinGeofence', section: 'geofence', apiKey: 'stop_work_within_geofence', field: 'is_stop_inside_boundary', shortLabel: 'Stop work', label: 'Only allow to stop work within geofence boundary', requiresMain: true},
];

const SECTIONS: Section[] = ['penalty', 'geofence'];

const closeIconSx = {position: 'absolute', right: 8, top: 8, color: (theme: any) => theme.palette.grey[500]} as const;

/**
 * Loads the User Access data and returns the table pieces: header cells (two header rows), the cells of a user's row,
 * and the dialogs. onUsersChanged runs after a change that alters a user's set or list (admin made / removed, archived).
 */
export const useUserAccessControls = (onUsersChanged: () => void) => {
    const {data: session, update} = useSession();
    const user = session?.user as User & {id: number; company_id?: number | string | null; user_role_id?: number | null};

    const [rows, setRows] = useState<AccessRow[]>([]);
    const [isAdmin, setIsAdmin] = useState(false);
    const [multiSavingId, setMultiSavingId] = useState<number | null>(null);
    const [checkinSavingId, setCheckinSavingId] = useState<number | null>(null);
    const [adminSavingId, setAdminSavingId] = useState<number | null>(null);
    const [geofenceSavingKey, setGeofenceSavingKey] = useState<string | null>(null);
    const [bulkGeofence, setBulkGeofence] = useState<{setting: GeofenceSetting; checked: boolean; userIds: number[]} | null>(null);
    const [bulkSaving, setBulkSaving] = useState(false);
    const [removeAdminUser, setRemoveAdminUser] = useState<AccessRow | null>(null);
    const [userToArchive, setUserToArchive] = useState<AccessRow | null>(null);
    const [archiveLoading, setArchiveLoading] = useState(false);
    const [supervisorReplacementOpen, setSupervisorReplacementOpen] = useState(false);
    const [newSupervisorId, setNewSupervisorId] = useState<number | ''>('');
    const [otpModalOpen, setOtpModalOpen] = useState(false);
    const [otpValue, setOtpValue] = useState('');
    const [otpMessage, setOtpMessage] = useState('Enter OTP');
    const [otpResolve, setOtpResolve] = useState<(otp: string | null) => void>();

    const byId = useMemo(() => new Map(rows.map((r) => [Number(r.id), r])), [rows]);
    const isCompanyOwner = Boolean(byId.get(Number(user?.id))?.is_company_owner);
    const canRemoveAccount = user?.user_role_id === 1;

    const load = useCallback(async () => {
        if (!user?.company_id) return;
        try {
            const res = await api.get('user/get-user-lists?page=1&limit=1000');
            const data = res.data?.info?.data || res.data?.info || res.data?.data || [];
            setRows(Array.isArray(data) ? data : []);
            setIsAdmin(Boolean(res.data?.is_admin));
        } catch (error) {
            console.error('Failed to load user access settings:', error);
            toast.error('Failed to load user access settings');
        }
    }, [user?.company_id]);

    useEffect(() => {
        load();
    }, [load]);

    const patchRows = (ids: number[], patch: (row: AccessRow) => Partial<AccessRow>) =>
        setRows((prev) => prev.map((r) => (ids.includes(Number(r.id)) ? {...r, ...patch(r)} : r)));

    const refreshAfterUserChange = () => {
        load();
        onUsersChanged();
    };

    const handleToggleMultiCheckin = async (target: AccessRow, checked: boolean) => {
        if (!user?.company_id || multiSavingId) return;
        const previous = rows;
        setMultiSavingId(target.id);
        patchRows([target.id], () => ({is_multi_task: checked}));
        try {
            const res = await api.post('setting/change-bulk-multi-task', {
                company_id: Number(user.company_id),
                users: [{id: Number(target.id), is_multi_task: checked}],
            });
            if (!res.data?.IsSuccess) {
                setRows(previous);
                toast.error(res.data?.message || 'Failed to update user check-in permission');
                return;
            }
            toast.success(res.data?.message || 'User check-in permission updated');
        } catch (error: any) {
            setRows(previous);
            toast.error(error?.response?.data?.message || 'Failed to update user check-in permission');
        } finally {
            setMultiSavingId(null);
        }
    };

    const handleToggleCheckin = async (target: AccessRow, checked: boolean) => {
        if (!user?.company_id || checkinSavingId) return;
        const previous = rows;
        setCheckinSavingId(target.id);
        patchRows([target.id], () => ({is_check_in: checked}));
        try {
            const res = await api.post('user/change-bulk-checkin', {
                company_id: Number(user.company_id),
                users: [{id: Number(target.id), is_check_in: checked}],
            });
            if (!res.data?.IsSuccess) {
                setRows(previous);
                toast.error(res.data?.message || 'Failed to update check-in');
                return;
            }
            toast.success(res.data.message);
        } catch (error) {
            setRows(previous);
            console.error('Failed to update check-in', error);
        } finally {
            setCheckinSavingId(null);
        }
    };

    const askOtp = (message = 'Enter OTP'): Promise<string | null> =>
        new Promise((resolve) => {
            setOtpValue('');
            setOtpMessage(message);
            setOtpResolve(() => resolve);
            setOtpModalOpen(true);
        });

    const closeOtpModal = (otp: string | null) => {
        setOtpModalOpen(false);
        otpResolve?.(otp);
        setOtpResolve(undefined);
    };

    // The signed-in user may have changed their own role: keep the session in step.
    const refreshLoggedInUserRole = async () => {
        try {
            const res = await api.get(`user/get-user-lists?user_id=${user.id}`);
            if (res.data?.info?.length) {
                await update({user: {...session?.user, user_role_id: res.data.info[0].user_role_id}});
            }
        } catch (err) {
            console.error('Failed to refresh logged in user role', err);
        }
    };

    const handleMakeAdmin = async (target: AccessRow) => {
        if (!isAdmin || adminSavingId) return;
        setAdminSavingId(target.id);
        let shouldRefresh = false;
        try {
            const payload = {company_id: user.company_id, user_id: target.id};
            const res = await api.post('company/make-admin', payload);

            if (res.data?.requires_otp) {
                setAdminSavingId(null);
                const otp = await askOtp(
                    res.data.message || `Please verify OTP from ${res.data.company_created_by_name || 'Company Owner'}.`,
                );
                if (otp === null) return;
                if (!otp.trim()) {
                    toast.error('OTP is required');
                    return;
                }
                setAdminSavingId(target.id);
                const verifyRes = await api.post('company/make-admin', {...payload, otp: otp.trim()});
                if (!verifyRes.data.IsSuccess) {
                    toast.error(verifyRes.data.message || 'Invalid OTP');
                    return;
                }
                toast.success(verifyRes.data.message);
                await refreshLoggedInUserRole();
                shouldRefresh = true;
                return;
            }

            if (res.data.IsSuccess) {
                toast.success(res.data.message);
                await refreshLoggedInUserRole();
                shouldRefresh = true;
            }
        } catch (error) {
            console.error(error);
        } finally {
            setAdminSavingId(null);
            if (shouldRefresh) refreshAfterUserChange();
        }
    };

    const handleRemoveAdmin = async () => {
        if (!removeAdminUser) return;
        setAdminSavingId(removeAdminUser.id);
        try {
            const res = await api.post('company/remove-admin', {company_id: user.company_id, user_id: removeAdminUser.id});
            if (res.data.IsSuccess) {
                toast.success(res.data.message);
                setRemoveAdminUser(null);
                await refreshLoggedInUserRole();
                refreshAfterUserChange();
            } else {
                toast.error(res.data.message);
            }
        } catch (error: any) {
            console.error(error);
            toast.error(error.response?.data?.message || 'Something went wrong!');
        } finally {
            setAdminSavingId(null);
        }
    };

    const handleToggleGeofence = async (target: AccessRow, setting: GeofenceSetting, checked: boolean) => {
        if (!user?.company_id || geofenceSavingKey) return;
        const clearsDependents = setting.field === 'is_location_restricted' && !checked;
        const previous = rows;
        setGeofenceSavingKey(`${target.id}-${setting.id}`);
        patchRows([target.id], () => ({
            [setting.field]: checked,
            ...(clearsDependents && {is_start_inside_boundary: false, is_stop_inside_boundary: false}),
        }));
        try {
            const res = await api.post('user/update-geofence-penalty-settings', {
                user_id: Number(target.id),
                company_id: Number(user.company_id),
                [setting.apiKey]: checked,
                ...(clearsDependents && {start_work_within_geofence: false, stop_work_within_geofence: false}),
            });
            if (!res.data?.IsSuccess) {
                setRows(previous);
                toast.error(res.data?.message || 'Failed to update setting');
                return;
            }
            toast.success(res.data.message || 'Setting updated');
        } catch (error) {
            setRows(previous);
            console.error('Failed to update geofence setting', error);
        } finally {
            setGeofenceSavingKey(null);
        }
    };

    // Select-all scope: the users listed (all pages of the search). Start/stop within geofence only apply to users
    // whose geofence main setting is on.
    const eligibleFor = (setting: GeofenceSetting, listedIds: number[]) =>
        listedIds
            .map((id) => byId.get(Number(id)))
            .filter((r): r is AccessRow => !!r && (!setting.requiresMain || !!r.is_location_restricted));

    const openBulkGeofence = (setting: GeofenceSetting, checked: boolean, listedIds: number[]) => {
        const userIds = eligibleFor(setting, listedIds)
            .filter((r) => Boolean(r[setting.field]) !== checked)
            .map((r) => r.id);
        if (userIds.length) setBulkGeofence({setting, checked, userIds});
    };

    const handleBulkGeofence = async () => {
        if (!bulkGeofence || !user?.company_id) return;
        const {setting, checked, userIds} = bulkGeofence;
        const clearsDependents = setting.field === 'is_location_restricted' && !checked;
        const previous = rows;
        setBulkSaving(true);
        patchRows(userIds, () => ({
            [setting.field]: checked,
            ...(clearsDependents && {is_start_inside_boundary: false, is_stop_inside_boundary: false}),
        }));
        try {
            const res = await api.post('user/update-geofence-penalty-settings', {
                user_ids: userIds,
                company_id: Number(user.company_id),
                [setting.apiKey]: checked,
                ...(clearsDependents && {start_work_within_geofence: false, stop_work_within_geofence: false}),
            });
            if (!res.data?.IsSuccess) {
                setRows(previous);
                toast.error(res.data?.message || 'Failed to update setting');
                return;
            }
            toast.success(res.data.message || 'Setting updated');
            setBulkGeofence(null);
        } catch (error) {
            setRows(previous);
            console.error('Failed to bulk update geofence setting', error);
        } finally {
            setBulkSaving(false);
        }
    };

    const handleArchive = async () => {
        if (!userToArchive) return;
        if (userToArchive.supervisor_team_id) {
            setSupervisorReplacementOpen(true);
            return;
        }
        setArchiveLoading(true);
        try {
            const response = await api.post('user/archive-user', {user_ids: String(userToArchive.id), company_id: user.company_id});
            toast.success(response.data.message);
            setUserToArchive(null);
            refreshAfterUserChange();
        } catch (error) {
            console.error('Failed to archive user', error);
        } finally {
            setArchiveLoading(false);
        }
    };

    const closeSupervisorReplacement = () => {
        setSupervisorReplacementOpen(false);
        setNewSupervisorId('');
        setUserToArchive(null);
    };

    const handleArchiveWithSupervisor = async () => {
        if (!userToArchive) return;
        if (!newSupervisorId) {
            toast.error('Please select a new supervisor');
            return;
        }
        setArchiveLoading(true);
        try {
            const response = await api.post('user/archive-user', {
                user_ids: userToArchive.id,
                company_id: user.company_id,
                supervisor_id: newSupervisorId,
                supervisor_team_id: userToArchive.supervisor_team_id,
            });
            toast.success(response.data.message);
            closeSupervisorReplacement();
            refreshAfterUserChange();
        } catch (error) {
            console.error('Failed to archive user with new supervisor', error);
        } finally {
            setArchiveLoading(false);
        }
    };

    /* ---------------------------------------------------------------- table pieces */

    const headCellSx = {whiteSpace: 'nowrap'} as const;

    /** First header row: plain columns span both rows, Penalty / Geofence span their settings. */
    const headerTop = (
        <>
            <TableCell rowSpan={2} sx={headCellSx}>Multiple checkin</TableCell>
            <TableCell rowSpan={2} sx={headCellSx}>Check-In</TableCell>
            <TableCell rowSpan={2} sx={headCellSx}>Admin</TableCell>
            {SECTIONS.map((section) => (
                <TableCell key={section} colSpan={GEOFENCE_SETTINGS.filter((s) => s.section === section).length} align="center" sx={headCellSx}>
                    {SECTION_TITLES[section]}
                </TableCell>
            ))}
            <TableCell rowSpan={2} sx={headCellSx}>Remove Account</TableCell>
        </>
    );

    /** Second header row: each penalty / geofence setting with its select-all switch for the listed users. */
    const headerBottom = (listedIds: number[], stickyTop = 0) =>
        GEOFENCE_SETTINGS.map((setting, index) => {
            const eligible = eligibleFor(setting, listedIds);
            const allOn = eligible.length > 0 && eligible.every((r) => r[setting.field]);
            return (
                // The last cell of this row must not take the spare width (that is the first row's last column).
                // stickyTop: this row sticks under the first header row.
                <TableCell
                    key={setting.id}
                    sx={{...headCellSx, top: stickyTop, ...(index === GEOFENCE_SETTINGS.length - 1 && {width: 'auto'})}}
                >
                    <Stack spacing={0.75} alignItems="flex-start">
                        <Stack direction="row" alignItems="center" spacing={0.5}>
                            <Typography variant="subtitle2" noWrap>
                                {setting.shortLabel}
                            </Typography>
                            <Tooltip title={setting.label} arrow placement="top">
                                <Box component="span" sx={{display: 'flex', color: 'text.secondary', cursor: 'help'}}>
                                    <IconHelpCircle size={16} />
                                </Box>
                            </Tooltip>
                        </Stack>
                        <Tooltip title={allOn ? 'Deselect All' : 'Select All'} arrow>
                            <span>
                                <IOSSwitch
                                    checked={allOn}
                                    disabled={!isAdmin || bulkSaving || eligible.length === 0}
                                    onChange={(event) => openBulkGeofence(setting, event.target.checked, listedIds)}
                                />
                            </span>
                        </Tooltip>
                    </Stack>
                </TableCell>
            );
        });

    const columnCount = 3 + GEOFENCE_SETTINGS.length + 1;

    /** The User Access cells of one user (a user missing from the User Access list shows dashes). */
    const rowCells = (userId: number) => {
        const item = byId.get(Number(userId));
        if (!item) {
            return Array.from({length: columnCount}, (_, i) => <TableCell key={i}>—</TableCell>);
        }

        const isUserAdmin = Number(item.user_role_id) === 1;
        const canChangeAdmin = isUserAdmin ? !item.is_company_owner && isCompanyOwner : isAdmin;
        const adminToggle = (
            <IOSSwitch
                checked={isUserAdmin}
                disabled={!canChangeAdmin || adminSavingId === item.id}
                onChange={(event) => (event.target.checked ? handleMakeAdmin(item) : setRemoveAdminUser(item))}
            />
        );

        return (
            <>
                <TableCell>
                    <IOSSwitch
                        checked={Boolean(item.is_multi_task)}
                        disabled={multiSavingId === item.id}
                        onChange={(event) => handleToggleMultiCheckin(item, event.target.checked)}
                    />
                </TableCell>
                <TableCell>
                    <IOSSwitch
                        checked={Boolean(item.is_check_in)}
                        disabled={!isAdmin || checkinSavingId === item.id}
                        onChange={(event) => handleToggleCheckin(item, event.target.checked)}
                    />
                </TableCell>
                <TableCell>
                    {item.is_company_owner ? (
                        <Tooltip title="Company owner" arrow>
                            <span>{adminToggle}</span>
                        </Tooltip>
                    ) : (
                        adminToggle
                    )}
                </TableCell>
                {GEOFENCE_SETTINGS.map((setting) => {
                    const locked = setting.requiresMain && !item.is_location_restricted;
                    return (
                        <TableCell key={setting.id}>
                            <IOSSwitch
                                checked={Boolean(item[setting.field])}
                                disabled={!isAdmin || locked || geofenceSavingKey === `${item.id}-${setting.id}`}
                                onChange={(event) => handleToggleGeofence(item, setting, event.target.checked)}
                            />
                        </TableCell>
                    );
                })}
                <TableCell>
                    {!canRemoveAccount || item.is_company_owner ? (
                        '-'
                    ) : (
                        <Button size="small" variant="outlined" color="error" onClick={() => setUserToArchive(item)}>
                            Remove
                        </Button>
                    )}
                </TableCell>
            </>
        );
    };

    const dialogs = (
        <>
            <Dialog open={Boolean(bulkGeofence)} onClose={() => !bulkSaving && setBulkGeofence(null)}>
                <DialogTitle>
                    Confirmation
                    <IconButton size="small" aria-label="close" onClick={() => setBulkGeofence(null)} disabled={bulkSaving} sx={closeIconSx}>
                        <IconX size={18} />
                    </IconButton>
                </DialogTitle>
                <DialogContent>
                    <Typography>
                        Turn <strong>{bulkGeofence?.checked ? 'ON' : 'OFF'}</strong> &quot;{bulkGeofence?.setting.label}&quot; for{' '}
                        <strong>{bulkGeofence?.userIds.length}</strong> user(s)?
                    </Typography>
                    {bulkGeofence?.setting.field === 'is_location_restricted' && !bulkGeofence.checked && (
                        <Typography color="textSecondary" mt={1}>
                            Start work and Stop work within geofence will also be turned off for these users.
                        </Typography>
                    )}
                    {bulkGeofence?.setting.requiresMain && bulkGeofence.checked && (
                        <Typography color="textSecondary" mt={1}>
                            Only users with the Geofence main setting on are included.
                        </Typography>
                    )}
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setBulkGeofence(null)} variant="outlined" color="error" disabled={bulkSaving}>
                        Cancel
                    </Button>
                    <Button onClick={handleBulkGeofence} variant="contained" color="primary" disabled={bulkSaving}>
                        {bulkSaving ? 'Updating...' : 'Yes, Confirm'}
                    </Button>
                </DialogActions>
            </Dialog>

            <Dialog fullWidth open={otpModalOpen} onClose={() => closeOtpModal(null)}>
                <DialogTitle>
                    <Typography color="text.primary" fontWeight={500} fontSize="1rem">
                        Verify OTP
                    </Typography>
                    <IconButton onClick={() => closeOtpModal(null)} sx={{position: 'absolute', right: 12, top: 8, backgroundColor: 'transparent'}}>
                        <IconX size={18} />
                    </IconButton>
                </DialogTitle>
                <DialogContent>
                    <Typography color="textSecondary" mb={2}>
                        {otpMessage}
                    </Typography>
                    <CustomTextField fullWidth value={otpValue} onChange={(e: any) => setOtpValue(e.target.value)} placeholder="Enter OTP" />
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => closeOtpModal(null)}>Cancel</Button>
                    <Button onClick={() => closeOtpModal(otpValue)} variant="contained" color="primary">
                        Submit
                    </Button>
                </DialogActions>
            </Dialog>

            <Dialog open={Boolean(removeAdminUser)} onClose={() => setRemoveAdminUser(null)}>
                <DialogTitle>
                    Confirmation
                    <IconButton size="small" aria-label="close" onClick={() => setRemoveAdminUser(null)} sx={closeIconSx}>
                        <IconX size={18} />
                    </IconButton>
                </DialogTitle>
                <DialogContent>
                    <Typography>Are you sure you want to remove {removeAdminUser?.name} as an admin?</Typography>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setRemoveAdminUser(null)} variant="outlined" color="error">
                        Cancel
                    </Button>
                    <Button onClick={handleRemoveAdmin} color="primary" variant="contained" disabled={adminSavingId === removeAdminUser?.id}>
                        {adminSavingId === removeAdminUser?.id ? 'Updating...' : 'Yes, Confirm'}
                    </Button>
                </DialogActions>
            </Dialog>

            <Dialog open={Boolean(userToArchive) && !supervisorReplacementOpen} onClose={() => setUserToArchive(null)}>
                <DialogTitle>
                    Confirm Deletion
                    <IconButton size="small" aria-label="close" onClick={() => setUserToArchive(null)} sx={closeIconSx}>
                        <IconX size={18} />
                    </IconButton>
                </DialogTitle>
                <DialogContent>
                    <Typography color="textSecondary" fontWeight={500}>
                        This will permanently erase all actions, history, and activity associated with <strong>{userToArchive?.name}</strong>. Once
                        deleted, the data cannot be recovered.
                        <br />
                        <br />
                        To remove the user without losing their information, please select the Remove option instead.
                    </Typography>
                </DialogContent>
                <DialogActions>
                    <Button disabled={archiveLoading} onClick={handleArchive} variant="outlined" color="primary">
                        Archive
                    </Button>
                </DialogActions>
            </Dialog>

            <Dialog open={supervisorReplacementOpen} onClose={closeSupervisorReplacement} maxWidth="sm" fullWidth>
                <DialogTitle sx={{m: 0, position: 'relative', overflow: 'visible'}}>
                    Assign New Supervisor
                    <IconButton size="small" aria-label="close" onClick={closeSupervisorReplacement} sx={closeIconSx}>
                        <IconX size={18} />
                    </IconButton>
                </DialogTitle>
                <DialogContent>
                    <Typography color="textSecondary" fontWeight={500} mb={2}>
                        The user you are archiving is currently the supervisor of <strong>{userToArchive?.supervisor_team_name || 'a team'}</strong>.
                        Please assign a new supervisor for this team before archiving.
                    </Typography>
                    <CustomSelect value={newSupervisorId} onChange={(e: any) => setNewSupervisorId(e.target.value)} fullWidth displayEmpty>
                        <MenuItem value="" disabled>
                            Select new supervisor
                        </MenuItem>
                        {rows
                            .filter((r) => Number(r.id) !== Number(userToArchive?.id))
                            .map((r) => (
                                <MenuItem key={r.id} value={r.id}>
                                    {r.name}
                                </MenuItem>
                            ))}
                    </CustomSelect>
                </DialogContent>
                <DialogActions>
                    <Button onClick={closeSupervisorReplacement} color="inherit">
                        Cancel
                    </Button>
                    <Button onClick={handleArchiveWithSupervisor} disabled={archiveLoading} variant="contained" color="primary">
                        Confirm & Archive
                    </Button>
                </DialogActions>
            </Dialog>
        </>
    );

    return {headerTop, headerBottom, rowCells, columnCount, dialogs};
};
