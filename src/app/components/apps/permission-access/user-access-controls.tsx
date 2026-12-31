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
    ListItemIcon,
    MenuItem,
    Select,
    Stack,
    TableCell,
    Tooltip,
    Typography,
} from '@mui/material';
import {IconAlertTriangle, IconHelpCircle, IconMapPin, IconShieldOff, IconTrash, IconUserShield, IconX} from '@tabler/icons-react';
import {User} from 'next-auth';
import {useSession} from 'next-auth/react';
import toast from 'react-hot-toast';
import CustomTextField from '@/app/components/forms/theme-elements/CustomTextField';
import CustomSelect from '@/app/components/forms/theme-elements/CustomSelect';
import api from '@/utils/axios';

// The User Access columns (penalty and geofence settings) and the bulk actions on the selected users
// (admin, penalty / geofence setting, remove account) for the Permission Access → Users list.
// Same APIs and rules as System Administration → Admin General → User Access. Multiple check-in and check-in are
// App permissions of the user's set (Permission Sets → App permissions → Users).

type AccessRow = {
    id: number;
    name: string;
    user_role_id: number;
    is_company_owner?: boolean;
    supervisor_team_id?: number | null;
    supervisor_team_name?: string | null;
    is_autostop_work_penalty?: boolean;
    is_outside_boundary_penalty?: boolean;
    is_location_restricted?: boolean;
    is_start_inside_boundary?: boolean;
    is_stop_inside_boundary?: boolean;
};

type SettingField =
    | 'is_autostop_work_penalty'
    | 'is_outside_boundary_penalty'
    | 'is_location_restricted'
    | 'is_start_inside_boundary'
    | 'is_stop_inside_boundary';

// What user/update-geofence-penalty-settings expects for each field user/get-user-lists returns.
const API_KEYS: Record<SettingField, string> = {
    is_autostop_work_penalty: 'auto_stop_work_penalty',
    is_outside_boundary_penalty: 'stop_work_outside_penalty',
    is_location_restricted: 'geofence_main_setting',
    is_start_inside_boundary: 'start_work_within_geofence',
    is_stop_inside_boundary: 'stop_work_within_geofence',
};

// A setting group is one dropdown over several flags; each option sets all of the group's flags, the first is all off.
type GroupOption = {value: string; label: string; flags: Partial<Record<SettingField, boolean>>};
type SettingGroup = {id: 'penalty' | 'geofence'; title: string; help: string; options: GroupOption[]};

// Geofence: start / stop within geofence only apply while the main setting is on, so Off clears them too and every
// other option turns the main setting on.
const SETTING_GROUPS: SettingGroup[] = [
    {
        id: 'penalty',
        title: 'Penalty Setting',
        help: 'Auto stop: automatically stop work penalty. Outside area: stop work outside of working area penalty.',
        options: [
            {value: 'none', label: 'None', flags: {is_autostop_work_penalty: false, is_outside_boundary_penalty: false}},
            {value: 'autostop', label: 'Auto stop', flags: {is_autostop_work_penalty: true, is_outside_boundary_penalty: false}},
            {value: 'outside', label: 'Outside area', flags: {is_autostop_work_penalty: false, is_outside_boundary_penalty: true}},
            {value: 'both', label: 'Both', flags: {is_autostop_work_penalty: true, is_outside_boundary_penalty: true}},
        ],
    },
    {
        id: 'geofence',
        title: 'Geofence Setting',
        help: 'Start work / Stop work: only allow to start / stop work within the geofence boundary.',
        options: [
            {value: 'off', label: 'Off', flags: {is_location_restricted: false, is_start_inside_boundary: false, is_stop_inside_boundary: false}},
            {value: 'start', label: 'Start work', flags: {is_location_restricted: true, is_start_inside_boundary: true, is_stop_inside_boundary: false}},
            {value: 'stop', label: 'Stop work', flags: {is_location_restricted: true, is_start_inside_boundary: false, is_stop_inside_boundary: true}},
            {value: 'both', label: 'Both', flags: {is_location_restricted: true, is_start_inside_boundary: true, is_stop_inside_boundary: true}},
        ],
    },
];

const flagEntries = (option: GroupOption) => Object.entries(option.flags) as [SettingField, boolean][];

// The option matching the user's flags; anything else (e.g. start / stop left on with the main setting off) shows as off.
const optionOf = (row: AccessRow, group: SettingGroup) =>
    group.options.find((o) => flagEntries(o).every(([field, value]) => Boolean(row[field]) === value)) ?? group.options[0];

const optionByValue = (group: SettingGroup, value: string) => group.options.find((o) => o.value === value) ?? group.options[0];

const payloadOf = (option: GroupOption) => Object.fromEntries(flagEntries(option).map(([field, value]) => [API_KEYS[field], value]));

type AdminAction = 'make' | 'remove';

const ADMIN_OPTIONS: {value: AdminAction; label: string}[] = [
    {value: 'make', label: 'Make admin'},
    {value: 'remove', label: 'Remove admin'},
];

const isAdminRow = (row: AccessRow) => Number(row.user_role_id) === 1;

const closeIconSx = {position: 'absolute', right: 8, top: 8, color: (theme: any) => theme.palette.grey[500]} as const;

type GroupActionDialogProps = {
    open: boolean;
    title: string;
    description: React.ReactNode;
    placeholder: string;
    options: {value: string; label: string}[];
    value: string;
    saving: boolean;
    onChange: (value: string) => void;
    onClose: () => void;
    onApply: () => void;
    children?: React.ReactNode;
};

export const GroupActionDialog = ({open, title, description, placeholder, options, value, saving, onChange, onClose, onApply, children}: GroupActionDialogProps) => (
    <Dialog open={open} onClose={() => !saving && onClose()} maxWidth="xs" fullWidth>
        <DialogTitle>
            {title}
            <IconButton size="small" aria-label="close" onClick={onClose} disabled={saving} sx={closeIconSx}>
                <IconX size={18} />
            </IconButton>
        </DialogTitle>
        <DialogContent>
            <Typography color="textSecondary" mb={2}>
                {description}
            </Typography>
            <CustomSelect value={value} onChange={(e: any) => onChange(String(e.target.value))} fullWidth displayEmpty disabled={saving}>
                <MenuItem value="" disabled>
                    {placeholder}
                </MenuItem>
                {options.map((o) => (
                    <MenuItem key={o.value} value={o.value}>
                        {o.label}
                    </MenuItem>
                ))}
            </CustomSelect>
            {children}
        </DialogContent>
        <DialogActions>
            <Button onClick={onClose} variant="outlined" color="error" disabled={saving}>
                Cancel
            </Button>
            <Button onClick={onApply} variant="contained" color="primary" disabled={!value || saving}>
                {saving ? 'Updating...' : 'Apply'}
            </Button>
        </DialogActions>
    </Dialog>
);

/**
 * Loads the User Access data and returns the table pieces: header cells, the cells of a user's row, the bulk actions
 * and the dialogs. onUsersChanged runs after a change that alters a user's set or list (admin made / removed, archived).
 */
export const useUserAccessControls = (onUsersChanged: () => void) => {
    const {data: session, update} = useSession();
    const user = session?.user as User & {id: number; company_id?: number | string | null; user_role_id?: number | null};

    const [rows, setRows] = useState<AccessRow[]>([]);
    const [isAdmin, setIsAdmin] = useState(false);
    const [bulkAdmin, setBulkAdmin] = useState<{action: AdminAction; users: AccessRow[]} | null>(null);
    const [adminSaving, setAdminSaving] = useState(false);
    const [settingSavingKey, setSettingSavingKey] = useState<string | null>(null);
    const [bulkSetting, setBulkSetting] = useState<{group: SettingGroup; selectedIds: number[]; value: string} | null>(null);
    const [bulkSaving, setBulkSaving] = useState(false);
    const [bulkArchive, setBulkArchive] = useState<AccessRow[] | null>(null);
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

    // Make admin: the selected users who aren't admins (any admin can). Remove admin: the selected admins except the
    // company owner (only the company owner can).
    const openBulkAdmin = (action: AdminAction, selectedIds: number[]) => {
        const selectedRows = selectedIds.map((id) => byId.get(Number(id))).filter((r): r is AccessRow => !!r);
        const users =
            action === 'make'
                ? selectedRows.filter((r) => !isAdminRow(r))
                : selectedRows.filter((r) => isAdminRow(r) && !r.is_company_owner);
        if (!users.length) {
            toast(action === 'make' ? 'The selected user(s) are already admins' : 'No removable admins in the selection');
            return;
        }
        setBulkAdmin({action, users});
    };

    // One OTP from the company owner makes all of them admin.
    const makeAdmins = async (userIds: number[]) => {
        const payload = {company_id: user.company_id, user_ids: userIds};
        const res = await api.post('company/make-admin', payload);
        if (!res.data?.requires_otp) return Boolean(res.data?.IsSuccess);

        setBulkAdmin(null);
        const otp = await askOtp(res.data.message || `Please verify OTP from ${res.data.company_created_by_name || 'Company Owner'}.`);
        if (otp === null) return false;
        if (!otp.trim()) {
            toast.error('OTP is required');
            return false;
        }
        const verifyRes = await api.post('company/make-admin', {...payload, otp: otp.trim()});
        if (!verifyRes.data.IsSuccess) {
            toast.error(verifyRes.data.message || 'Invalid OTP');
            return false;
        }
        toast.success(verifyRes.data.message);
        return true;
    };

    // remove-admin takes one user: one call per admin.
    const removeAdmins = async (userIds: number[]) => {
        let removed = 0;
        for (const userId of userIds) {
            try {
                const res = await api.post('company/remove-admin', {company_id: user.company_id, user_id: userId});
                if (res.data.IsSuccess) removed += 1;
                else toast.error(res.data.message);
            } catch (error) {
                console.error('Failed to remove admin', error);
            }
        }
        if (removed) toast.success(`${removed} admin(s) removed`);
        return removed > 0;
    };

    const handleBulkAdmin = async () => {
        if (!bulkAdmin || !user?.company_id) return;
        const {action, users} = bulkAdmin;
        const userIds = users.map((r) => r.id);
        setAdminSaving(true);
        let changed = false;
        try {
            changed = action === 'make' ? await makeAdmins(userIds) : await removeAdmins(userIds);
            setBulkAdmin(null);
        } catch (error) {
            console.error('Failed to update admins', error);
        } finally {
            setAdminSaving(false);
            if (changed) {
                await refreshLoggedInUserRole();
                refreshAfterUserChange();
            }
        }
    };

    const handleSetSetting = async (target: AccessRow, group: SettingGroup, option: GroupOption) => {
        if (!user?.company_id || settingSavingKey) return;
        const previous = rows;
        setSettingSavingKey(`${target.id}-${group.id}`);
        patchRows([target.id], () => option.flags);
        try {
            const res = await api.post('user/update-geofence-penalty-settings', {
                user_id: Number(target.id),
                company_id: Number(user.company_id),
                ...payloadOf(option),
            });
            if (!res.data?.IsSuccess) {
                setRows(previous);
                toast.error(res.data?.message || 'Failed to update setting');
                return;
            }
            toast.success(res.data.message || 'Setting updated');
        } catch (error) {
            setRows(previous);
            console.error(`Failed to update ${group.id} setting`, error);
        } finally {
            setSettingSavingKey(null);
        }
    };

    // Bulk scope: the selected users not already on that option.
    const handleBulkSetting = async () => {
        if (!bulkSetting || !user?.company_id) return;
        const {group, selectedIds} = bulkSetting;
        const option = optionByValue(group, bulkSetting.value);
        const userIds = selectedIds
            .map((id) => byId.get(Number(id)))
            .filter((r): r is AccessRow => !!r && optionOf(r, group).value !== option.value)
            .map((r) => r.id);
        if (!userIds.length) {
            toast(`${group.title} is already "${option.label}" for the selected user(s)`);
            setBulkSetting(null);
            return;
        }
        const previous = rows;
        setBulkSaving(true);
        patchRows(userIds, () => option.flags);
        try {
            const res = await api.post('user/update-geofence-penalty-settings', {
                user_ids: userIds,
                company_id: Number(user.company_id),
                ...payloadOf(option),
            });
            if (!res.data?.IsSuccess) {
                setRows(previous);
                toast.error(res.data?.message || 'Failed to update setting');
                return;
            }
            toast.success(res.data.message || 'Setting updated');
            setBulkSetting(null);
        } catch (error) {
            setRows(previous);
            console.error(`Failed to bulk update ${group.id} setting`, error);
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

    // Company owners can't be removed. One user goes through the single remove (it asks a supervisor's replacement);
    // for several, supervisors of a team with members are refused by the API (its message is shown).
    const openBulkArchive = (selectedIds: number[]) => {
        const users = selectedIds.map((id) => byId.get(Number(id))).filter((r): r is AccessRow => !!r && !r.is_company_owner);
        if (!users.length) {
            toast.error('The company owner cannot be removed');
            return;
        }
        if (users.length === 1) setUserToArchive(users[0]);
        else setBulkArchive(users);
    };

    const handleBulkArchive = async () => {
        if (!bulkArchive) return;
        setArchiveLoading(true);
        try {
            const response = await api.post('user/archive-user', {
                user_ids: bulkArchive.map((r) => r.id).join(','),
                company_id: user.company_id,
            });
            if (response.data?.IsSuccess === false) {
                toast.error(response.data.message || 'Failed to remove users');
                return;
            }
            toast.success(response.data.message);
            setBulkArchive(null);
            refreshAfterUserChange();
        } catch (error: any) {
            console.error('Failed to archive users', error);
            toast.error(error.response?.data?.message || 'Failed to remove users');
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

    const headCellSx = {paddingTop: '8px', paddingBottom: '8px'} as const;

    /** Header cells: one per setting group; sortLabel turns the title into the list's sort toggle. */
    const header = (sortLabel: (key: string, label: React.ReactNode) => React.ReactNode) =>
        SETTING_GROUPS.map((group, index) => (
            // The last cell must not take the spare width.
            <TableCell key={group.id} sx={{...headCellSx, ...(index === SETTING_GROUPS.length - 1 && {width: 'auto'})}}>
                <Stack direction="row" alignItems="center" spacing={0.5}>
                    {sortLabel(
                        group.id,
                        <Typography variant="subtitle2" noWrap>
                            {group.title}
                        </Typography>,
                    )}
                    <Tooltip title={group.help} arrow placement="top">
                        <Box component="span" sx={{display: 'flex', color: 'text.secondary', cursor: 'help'}}>
                            <IconHelpCircle size={16} />
                        </Box>
                    </Tooltip>
                </Stack>
            </TableCell>
        ));

    const settingRank = useCallback(
        (userId: number, groupId: string) => {
            const item = byId.get(Number(userId));
            const group = SETTING_GROUPS.find((g) => g.id === groupId);
            return item && group ? group.options.indexOf(optionOf(item, group)) : -1;
        },
        [byId],
    );

    const settingOptionOf = useCallback(
        (userId: number, groupId: string, fallback?: Omit<AccessRow, 'user_role_id'>) => {
            const item = byId.get(Number(userId)) ?? (fallback ? {...fallback, user_role_id: 0} : undefined);
            const group = SETTING_GROUPS.find((g) => g.id === groupId);
            return item && group ? optionOf(item, group).value : '';
        },
        [byId],
    );

    const columnCount = SETTING_GROUPS.length;

    /**
     * The User Access cells of one user. A user missing from the User Access list (suspended / left company) shows
     * their saved settings from `fallback` in a disabled dropdown, or dashes without one.
     */
    const rowCells = (userId: number, fallback?: Omit<AccessRow, 'user_role_id'>) => {
        const listed = byId.get(Number(userId));
        const item = listed ?? (fallback ? {...fallback, user_role_id: 0} : undefined);
        if (!item) {
            return Array.from({length: columnCount}, (_, i) => <TableCell key={i}>-</TableCell>);
        }

        return (
            <>
                {SETTING_GROUPS.map((group) => (
                    <TableCell key={group.id}>
                        <Select
                            size="small"
                            value={optionOf(item, group).value}
                            disabled={!listed || !isAdmin || settingSavingKey === `${item.id}-${group.id}`}
                            onChange={(event) => handleSetSetting(item, group, optionByValue(group, event.target.value))}
                            inputProps={{'aria-label': `${group.title} for ${item.name}`}}
                            sx={{minWidth: 140}}
                        >
                            {group.options.map((o) => (
                                <MenuItem key={o.value} value={o.value}>
                                    {o.label}
                                </MenuItem>
                            ))}
                        </Select>
                    </TableCell>
                ))}
            </>
        );
    };

    /** Group Action menu items for the selected users: admin, penalty / geofence setting and remove account. */
    const groupActions = (selectedIds: number[], closeMenu: () => void) => {
        const selectedRows = selectedIds.map((id) => byId.get(Number(id))).filter((r): r is AccessRow => !!r);
        const shown: Record<AdminAction, boolean> = {
            make: isAdmin && selectedRows.some((r) => !isAdminRow(r)),
            remove: isCompanyOwner && selectedRows.some((r) => isAdminRow(r) && !r.is_company_owner),
        };
        const run = (action: () => void) => () => {
            closeMenu();
            action();
        };
        return [
            ...ADMIN_OPTIONS.filter((o) => shown[o.value]).map((o) => (
                <MenuItem key={o.value} disabled={adminSaving} onClick={run(() => openBulkAdmin(o.value, selectedIds))}>
                    <ListItemIcon>{o.value === 'make' ? <IconUserShield width={18} /> : <IconShieldOff width={18} />}</ListItemIcon>
                    {o.label}
                </MenuItem>
            )),
            ...(isAdmin
                ? SETTING_GROUPS.map((group) => (
                      <MenuItem key={group.id} disabled={bulkSaving} onClick={run(() => setBulkSetting({group, selectedIds, value: ''}))}>
                          <ListItemIcon>{group.id === 'penalty' ? <IconAlertTriangle width={18} /> : <IconMapPin width={18} />}</ListItemIcon>
                          {group.title}
                      </MenuItem>
                  ))
                : []),
            ...(canRemoveAccount && selectedRows.some((r) => !r.is_company_owner)
                ? [
                      <MenuItem key="remove-account" disabled={archiveLoading} onClick={run(() => openBulkArchive(selectedIds))}>
                          <ListItemIcon>
                              <IconTrash width={18} />
                          </ListItemIcon>
                          Suspend
                      </MenuItem>,
                  ]
                : []),
        ];
    };

    const dialogs = (
        <>
            <GroupActionDialog
                open={Boolean(bulkSetting)}
                title={bulkSetting?.group.title ?? ''}
                description={
                    <>
                        For <strong>{bulkSetting?.selectedIds.length}</strong> selected user(s).
                    </>
                }
                placeholder={`Select ${bulkSetting?.group.title.toLowerCase() ?? 'option'}`}
                options={bulkSetting?.group.options ?? []}
                value={bulkSetting?.value ?? ''}
                saving={bulkSaving}
                onChange={(value) => setBulkSetting((prev) => (prev ? {...prev, value} : prev))}
                onClose={() => setBulkSetting(null)}
                onApply={handleBulkSetting}
            >
                {bulkSetting?.group.id === 'geofence' && bulkSetting.value === 'off' && (
                    <Typography color="textSecondary" mt={1.5}>
                        Start work and Stop work within geofence will also be turned off for these users.
                    </Typography>
                )}
            </GroupActionDialog>

            <Dialog open={Boolean(bulkArchive)} onClose={() => !archiveLoading && setBulkArchive(null)}>
                <DialogTitle>
                    Suspend Users
                    <IconButton size="small" aria-label="close" onClick={() => setBulkArchive(null)} disabled={archiveLoading} sx={closeIconSx}>
                        <IconX size={18} />
                    </IconButton>
                </DialogTitle>
                <DialogContent>
                    <Typography color="textSecondary" fontWeight={500}>
                        Suspend <strong>{bulkArchive?.length}</strong> users
                        {bulkArchive && bulkArchive.length <= 5 && <>: {bulkArchive.map((r) => r.name).join(', ')}</>}?
                    </Typography>
                    <Typography color="textSecondary" mt={1}>
                        They will be removed from their teams and can no longer work in this company. Their history and activity are kept and they
                        can be restored later.
                    </Typography>
                    {bulkArchive?.some((r) => r.supervisor_team_id) && (
                        <Typography color="textSecondary" mt={1}>
                            Some of these users supervise a team. Assign a new supervisor to their team first, or suspend them one at a time.
                        </Typography>
                    )}
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setBulkArchive(null)} variant="outlined" color="error" disabled={archiveLoading}>
                        Cancel
                    </Button>
                    <Button onClick={handleBulkArchive} variant="contained" color="primary" disabled={archiveLoading}>
                        {archiveLoading ? 'Suspending...' : 'Suspend'}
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

            <Dialog open={Boolean(bulkAdmin)} onClose={() => !adminSaving && setBulkAdmin(null)}>
                <DialogTitle>
                    Confirmation
                    <IconButton size="small" aria-label="close" onClick={() => setBulkAdmin(null)} disabled={adminSaving} sx={closeIconSx}>
                        <IconX size={18} />
                    </IconButton>
                </DialogTitle>
                <DialogContent>
                    <Typography>
                        {bulkAdmin?.action === 'make' ? 'Make' : 'Remove'} <strong>{bulkAdmin?.users.length}</strong> user(s)
                        {bulkAdmin && bulkAdmin.users.length <= 5 && <> ({bulkAdmin.users.map((r) => r.name).join(', ')})</>}{' '}
                        {bulkAdmin?.action === 'make' ? 'admin' : 'as admin'}?
                    </Typography>
                    {bulkAdmin?.action === 'make' && (
                        <Typography color="textSecondary" mt={1}>
                            An OTP will be sent to the company owner to verify.
                        </Typography>
                    )}
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setBulkAdmin(null)} variant="outlined" color="error" disabled={adminSaving}>
                        Cancel
                    </Button>
                    <Button onClick={handleBulkAdmin} color="primary" variant="contained" disabled={adminSaving}>
                        {adminSaving ? 'Updating...' : 'Yes, Confirm'}
                    </Button>
                </DialogActions>
            </Dialog>

            <Dialog open={Boolean(userToArchive) && !supervisorReplacementOpen} onClose={() => !archiveLoading && setUserToArchive(null)}>
                <DialogTitle>
                    Suspend User
                    <IconButton size="small" aria-label="close" onClick={() => setUserToArchive(null)} disabled={archiveLoading} sx={closeIconSx}>
                        <IconX size={18} />
                    </IconButton>
                </DialogTitle>
                <DialogContent>
                    <Typography color="textSecondary" fontWeight={500}>
                        Suspend <strong>{userToArchive?.name}</strong>?
                    </Typography>
                    <Typography color="textSecondary" mt={1}>
                        They will be removed from their team and can no longer work in this company. Their history and activity are kept and they
                        can be restored later.
                    </Typography>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setUserToArchive(null)} variant="outlined" color="error" disabled={archiveLoading}>
                        Cancel
                    </Button>
                    <Button onClick={handleArchive} variant="contained" color="primary" disabled={archiveLoading}>
                        {archiveLoading ? 'Suspending...' : 'Suspend'}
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
                        The user you are suspending is currently the supervisor of <strong>{userToArchive?.supervisor_team_name || 'a team'}</strong>.
                        Please assign a new supervisor for this team before suspending.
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
                        {archiveLoading ? 'Suspending...' : 'Confirm & Suspend'}
                    </Button>
                </DialogActions>
            </Dialog>
        </>
    );

    return {header, rowCells, columnCount, settingRank, settingGroups: SETTING_GROUPS, settingOptionOf, groupActions, dialogs, reload: load};
};
