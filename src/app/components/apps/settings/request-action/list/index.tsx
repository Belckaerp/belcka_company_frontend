'use client';
import React, { useEffect, useMemo, useState } from 'react';
import {
    Alert,
    Avatar,
    Box,
    Button,
    IconButton,
    InputAdornment,
    Skeleton,
    Stack,
    Typography,
    TextField,
    Tooltip,
    Paper,
    MenuItem,
    Select,
    ToggleButton,
    ToggleButtonGroup,
} from '@mui/material';

import {
    IconAlertTriangle,
    IconBeach,
    IconCircleCheck,
    IconLayoutList,
    IconBriefcase,
    IconCalendarEvent,
    IconCash,
    IconChartPie,
    IconChevronDown,
    IconChevronRight,
    IconClockEdit,
    IconClockPlus,
    IconCoin,
    IconCreditCard,
    IconEye,
    IconFileInvoice,
    IconInfoCircle,
    IconLink,
    IconLock,
    IconLockOpen,
    IconPencil,
    IconSearch,
    IconSettings,
    IconShieldCheck,
    IconTicket,
    IconTrash,
    IconUser,
    IconUsers,
    IconUsersGroup,
} from '@tabler/icons-react';
import { actionSx } from '@/app/components/apps/surveys/shared/listStyle';
import SearchField from '@/app/components/apps/surveys/shared/SearchField';
import { ModalShell, modalOutlinedBtnSx, modalPrimaryBtnSx } from '@/app/components/apps/surveys/shared/FormModal';
import api from '@/utils/axios';
import { useSession } from 'next-auth/react';
import { User } from "next-auth";
import PermissionGuard from '@/app/auth/PermissionGuard';
import { AxiosResponse } from 'axios';
import toast from 'react-hot-toast';
import { userMatchesSearch } from '@/utils/userSearch';

// Every request type an admin can give view / approve permission for.
// `name` is what admins see; `slug` is the key the backend and mobile app use, so it never changes.
// `actionOnly` types are Time Clock actions, not requests: a user is allowed (Approver) or not, there are no viewers.
// They are the same settings as System Administration › General › Timesheet actions.
const REQUEST_TYPES: {
    name: string;
    description: string;
    slug: string;
    module: string;
    icon: React.ElementType;
    actionOnly?: boolean;
}[] = [
    {
        name: 'Timesheet changes',
        description: 'A user adds or edits hours, pricework or adjustments on a timesheet',
        slug: 'timesheet_request',
        module: 'bookkeeper',
        icon: IconClockPlus,
    },
    { name: 'Edit hours', description: 'Edit hours on a timesheet directly, without a request', slug: 'timesheet_edit_hours', module: 'bookkeeper', icon: IconClockEdit, actionOnly: true },
    { name: 'Lock timesheets', description: 'Lock timesheets in Time Clock', slug: 'timesheet_lock', module: 'bookkeeper', icon: IconLock, actionOnly: true },
    { name: 'Unlock timesheets', description: 'Unlock locked timesheets in Time Clock', slug: 'timesheet_unlock', module: 'bookkeeper', icon: IconLockOpen, actionOnly: true },
    { name: 'Mark as paid', description: 'Mark timesheets as paid in Time Clock', slug: 'timesheet_paid', module: 'bookkeeper', icon: IconCash, actionOnly: true },
    { name: 'Mark as paid by invoice', description: 'Mark timesheets as paid by invoice in Time Clock', slug: 'timesheet_paid_by_invoice', module: 'bookkeeper', icon: IconFileInvoice, actionOnly: true },
    { name: 'Delete timesheets', description: 'Delete hours, pricework, expenses and penalties in a date range. Paid records stay', slug: 'timesheet_delete', module: 'bookkeeper', icon: IconTrash, actionOnly: true },
    {
        name: 'Leave',
        description: 'A user applies for leave or changes a leave',
        slug: 'leave_request',
        module: 'hr',
        icon: IconBeach,
    },
    {
        name: 'Bank & billing details',
        description: 'A user changes their bank or billing details',
        slug: 'billing_info_request',
        module: 'hr',
        icon: IconCreditCard,
    },
    {
        name: 'Pay rate change',
        description: "A change to a user's pay rate",
        slug: 'rate_request',
        module: 'bookkeeper',
        icon: IconCoin,
    },
    // Penalties and penalty appeals are one type; the old `penalty_request` setting is no longer offered.
    {
        name: 'Penalties & appeals',
        description: 'Penalties on timesheets and appeals against them',
        slug: 'penalty_appeal_request',
        module: 'bookkeeper',
        icon: IconAlertTriangle,
    },
    {
        name: 'Team size increase',
        description: "A request to raise a team's member limit",
        slug: 'team_cap_request',
        module: 'admin',
        icon: IconUsersGroup,
    },
    {
        name: 'Project capacity change',
        description: "A request to change a project's capacity limit",
        slug: 'project_cap_request',
        module: 'commercial',
        icon: IconBriefcase,
    },
    {
        name: 'Weekend work',
        description: 'A request to let workers work on a project on Saturday or Sunday',
        slug: 'project_weekend_work_request',
        module: 'commercial',
        icon: IconCalendarEvent,
    },
];

// Product modules the request types belong to (client's design), in this order. They group the
// "By request type" view and feed the module filter.
const REQUEST_MODULES = [
    { key: 'commercial', label: 'Commercial', icon: IconChartPie },
    { key: 'bookkeeper', label: 'Bookkeeper', icon: IconTicket },
    { key: 'hr', label: 'HR', icon: IconUsers },
    { key: 'admin', label: 'Admin General', icon: IconSettings },
];

const moduleOf = (slug: string) => REQUEST_TYPES.find((type) => type.slug === slug)?.module;
const isActionOnly = (slug?: string) => Boolean(REQUEST_TYPES.find((type) => type.slug === slug)?.actionOnly);

const LIST_COLUMNS = { xs: '1fr', md: 'minmax(260px, 1.3fr) minmax(200px, 1fr) minmax(160px, 0.8fr) 48px' };

// A user's access to one request type (client's design): approvers also view; viewers only view.
type Access = 'None' | 'Approver' | 'Viewer';
const accessOf = (userId: number, approveIds: number[], viewIds: number[]): Access =>
    approveIds.includes(userId) ? 'Approver' : viewIds.includes(userId) ? 'Viewer' : 'None';
// view_users holds everyone who can view (approvers too); selected_users the approvers.
const withAccess = (users: { view_users: number[]; selected_users: number[] }, userId: number, access: Access) => ({
    view_users: [...users.view_users.filter((id) => id !== userId), ...(access === 'None' ? [] : [userId])],
    selected_users: [...users.selected_users.filter((id) => id !== userId), ...(access === 'Approver' ? [userId] : [])],
});

// None / Approver / Viewer picker of the edit modals (client's .req-role-select).
// Time Clock actions (`actionOnly`) offer None / Allowed: Allowed is saved as Approver.
const RoleSelect: React.FC<{ value: Access; onChange: (access: Access) => void; disabled?: boolean; label: string; actionOnly?: boolean }> = ({
    value,
    onChange,
    disabled,
    label,
    actionOnly,
}) => (
    <Select
        size="small"
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value as Access)}
        inputProps={{ 'aria-label': label }}
        sx={{
            minWidth: 115,
            height: 33,
            flexShrink: 0,
            fontSize: '0.85rem',
            bgcolor: '#fff',
            borderRadius: '6px',
            '& .MuiSelect-select': { py: '4px', pl: '10px' },
        }}
    >
        <MenuItem value="None">None</MenuItem>
        <MenuItem value="Approver">{actionOnly ? 'Allowed' : 'Approver'}</MenuItem>
        {!actionOnly && <MenuItem value="Viewer">Viewer</MenuItem>}
    </Select>
);

const roleRowSx = {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    px: '12px',
    py: '8px',
    minHeight: 50,
    borderBottom: '1px solid #e0e3e6',
    '&:last-child': { borderBottom: 0 },
};

// Avatars shown before "+N" in the Approvers / Viewers columns.
const MAX_AVATARS = 4;

// 26px initials avatar with a thin white ring, overlapping a little (client's design).
const AVATAR_SX = {
    width: 26,
    height: 26,
    fontSize: '0.78rem',
    fontWeight: 500,
    border: '1px solid',
    borderColor: 'background.paper',
    bgcolor: 'primary.light',
    color: 'primary.main',
};

const getInitials = (name: string) =>
    name
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase())
        .join('');

export interface RequestAction {
    id: number;
    request_name: string;
    slug: string;
    /** Users who can approve / reject (they can view too) */
    selected_users: string;
    /** Users who can only view */
    view_users: string;
    /** Set when the type still uses another type's users (no setting of its own yet) */
    inherited_from: string | null;
    created_at: string;
    updated_at: string;
    company_id: number | null;
}

interface RequestRow {
    request_name: string;
    slug: string;
    saved: RequestAction | null;
}

export interface UserData {
    id: number;
    name: string;
    email: string;
    user_image: string;
    can_approve: boolean;
    can_reject: boolean;
    trade_name?: string | null;
}

const toNumber = (value: unknown): number | null => {
    const numericValue = Number(value);
    return Number.isFinite(numericValue) ? numericValue : null;
};

const parseSelectedUserIds = (selectedUsers: unknown): number[] => {
    if (Array.isArray(selectedUsers)) {
        return selectedUsers
            .map((value) => toNumber(value))
            .filter((id): id is number => id !== null);
    }

    if (selectedUsers === null || selectedUsers === undefined) return [];

    if (typeof selectedUsers === 'number') {
        return Number.isFinite(selectedUsers) ? [selectedUsers] : [];
    }

    if (typeof selectedUsers !== 'string') return [];

    const trimmed = selectedUsers.trim();
    if (!trimmed) return [];

    try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
            return parsed
                .map((value) => toNumber(value))
                .filter((id): id is number => id !== null);
        }
        const parsedNumber = toNumber(parsed);
        return parsedNumber === null ? [] : [parsedNumber];
    } catch {
        return trimmed
            .split(',')
            .map((id) => toNumber(id.trim()))
            .filter((id): id is number => id !== null);
    }
};

const RequestActionList = () => {
    const [savedData, setSavedData] = useState<RequestAction[]>([]);
    const [fetchLoading, setFetchLoading] = useState<boolean>(false);
    const [searchTerm, setSearchTerm] = useState('');
    // "type" lists request types with their users; "user" lists users with their access per type.
    const [viewMode, setViewMode] = useState<'type' | 'user'>('type');
    // Module filter ('all' or a REQUEST_MODULES key) and the module groups folded away on "By request type".
    const [moduleFilter, setModuleFilter] = useState('all');
    const [collapsedModules, setCollapsedModules] = useState<string[]>([]);

    // Edit dialog state
    const [editDialogOpen, setEditDialogOpen] = useState(false);
    const [editingRow, setEditingRow] = useState<RequestRow | null>(null);
    const [editLoading, setEditLoading] = useState(false);
    // view_users = everyone who can view (approve users included); selected_users = who can approve / reject
    const [editFormData, setEditFormData] = useState({
        request_name: '',
        slug: '',
        view_users: [] as number[],
        selected_users: [] as number[],
    });
    const [searchFilter, setSearchFilter] = useState('');
    // Users when the dialog opened, to know whether anything changed.
    const [initialFormUsers, setInitialFormUsers] = useState({ view_users: [] as number[], selected_users: [] as number[] });

    const [users, setUsers] = useState<UserData[]>([]);

    const session = useSession();
    const user = session.data?.user as User & { id: number } & { company_id?: string | null } & { user_role_id: number };

    // Fetch saved request actions
    const fetchSavedData = async () => {
        setFetchLoading(true);
        try {
            const res: AxiosResponse<any> = await api.get('request-action/list');
            if (res.data) {
                const data = res.data.info || res.data;
                // Normalize API response variants (`request_slug`, `user_ids`, legacy fields)
                const normalizedData: RequestAction[] = Array.isArray(data)
                    ? data.map((item: any) => {
                        const slug = String(item.slug ?? item.request_slug ?? '').trim();
                        const requestType = REQUEST_TYPES.find((type) => type.slug === slug);
                        const selectedUsers = item.selected_users ?? item.user_ids ?? '';
                        const selectedUsersString = Array.isArray(selectedUsers)
                            ? selectedUsers.join(',')
                            : String(selectedUsers);
                        const viewUsers = item.view_user_ids ?? '';

                        return {
                            ...item,
                            id: toNumber(item.id) ?? 0,
                            company_id: toNumber(item.company_id),
                            slug,
                            request_name: item.request_name ?? requestType?.name ?? slug,
                            selected_users: selectedUsersString,
                            view_users: Array.isArray(viewUsers) ? viewUsers.join(',') : String(viewUsers),
                            inherited_from: item.inherited_from ?? null,
                        };
                    })
                    : [];
                setSavedData(normalizedData);
            }
        } catch (err) {
            console.error('Failed to fetch request actions', err);
            toast.error('Failed to load request actions');
        }
        setFetchLoading(false);
    };

    const fetchUsers = async () => {
        try {
            const res = await api.get(`user/list`, {
                params: { company_id: user.company_id },
            });
            if (res.data?.IsSuccess) {
                const rawUsers = res.data.info || [];
                const normalized: UserData[] = rawUsers
                    .map((u: any) => {
                        const userId = toNumber(u.id);
                        if (userId === null) return null;

                        return {
                            ...u,
                            id: userId,
                            name: u.name || `${u.first_name ?? ''} ${u.last_name ?? ''}`.trim(),
                        };
                    })
                    .filter((u: UserData | null): u is UserData => u !== null);
                setUsers(normalized);
            }
        } catch (err) {
            console.error('Failed to fetch users:', err);
        }
    };

    useEffect(() => {
        fetchSavedData();
        fetchUsers();
    }, [user?.company_id, user?.id]);

    const usersById = useMemo(() => {
        return new Map(users.map((u) => [u.id, u.name]));
    }, [users]);

    const userDetailsById = useMemo(() => new Map(users.map((u) => [u.id, u])), [users]);

    // Get display names for selected users
    const getSelectedUserNames = (selectedIds: number[] | string) => {
        const ids = Array.isArray(selectedIds) ? selectedIds : parseSelectedUserIds(selectedIds);
        return ids
            .map((id) => usersById.get(id))
            .filter(Boolean)
            .join(', ');
    };

    const mergedRows = useMemo((): RequestRow[] => {
        return REQUEST_TYPES.map((type) => ({
            request_name: type.name,
            slug: type.slug,
            saved: savedData.find(
                (d) =>
                    d?.slug?.trim().toLowerCase() === type.slug.trim().toLowerCase() ||
                    d?.request_name?.trim().toLowerCase() === type.name.trim().toLowerCase(),
            ) ?? null,
        }));
    }, [savedData]);

    // Request types of the picked module (all of them for "All modules").
    const moduleRows = useMemo(
        () => mergedRows.filter((row) => moduleFilter === 'all' || moduleOf(row.slug) === moduleFilter),
        [mergedRows, moduleFilter],
    );

    const filteredRows = useMemo(() => {
        const s = searchTerm.toLowerCase();
        if (!s) return moduleRows;
        return moduleRows.filter(
            (row) =>
                row.request_name.toLowerCase().includes(s) ||
                (REQUEST_TYPES.find((type) => type.slug === row.slug)?.description ?? '').toLowerCase().includes(s) ||
                getSelectedUserNames(row.saved?.selected_users ?? '').toLowerCase().includes(s) ||
                getSelectedUserNames(row.saved?.view_users ?? '').toLowerCase().includes(s)
        );
    }, [moduleRows, searchTerm, usersById]);


    const handleEditClick = (row: RequestRow) => {
        setEditingRow(row);
        setSearchFilter('');
        const approveUserIds = parseSelectedUserIds(row.saved?.selected_users);
        const viewOnlyUserIds = parseSelectedUserIds(row.saved?.view_users);

        const viewUsers = [...new Set([...approveUserIds, ...viewOnlyUserIds])];
        setEditFormData({
            request_name: row.request_name,
            slug: row.slug,
            view_users: viewUsers,
            selected_users: approveUserIds,
        });
        setInitialFormUsers({ view_users: viewUsers, selected_users: approveUserIds });
        setEditDialogOpen(true);
    };

    const setUserAccess = (userId: number, access: Access) =>
        setEditFormData((prev) => ({ ...prev, ...withAccess(prev, userId, access) }));

    const savedId = editingRow?.saved?.inherited_from ? 0 : editingRow?.saved?.id ?? 0;
    const sameIds = (a: number[], b: number[]) => a.length === b.length && a.every((id) => b.includes(id));
    // Saving without a change would only turn an inherited type into its own setting, so it is not allowed.
    const hasChanges =
        !sameIds(editFormData.view_users, initialFormUsers.view_users) ||
        !sameIds(editFormData.selected_users, initialFormUsers.selected_users);
    // A type without its own setting needs at least one user; a saved setting can be cleared.
    const canSave = hasChanges && (editFormData.view_users.length > 0 || savedId > 0);

    // (b) Inheritance notes for the dialog.
    const editingInheritedFrom = editingRow?.saved?.inherited_from
        ? REQUEST_TYPES.find((type) => type.slug === editingRow.saved?.inherited_from)?.name ?? null
        : null;
    const editingFollowers = editingRow
        ? REQUEST_TYPES.filter((type) =>
              savedData.some((d) => d.slug === type.slug && d.inherited_from === editingRow.slug),
          ).map((type) => type.name)
        : [];

    const handleSaveEdit = async () => {
        if (!canSave) {
            toast.error('Please select at least one user');
            return;
        }

        setEditLoading(true);
        try {
            if (editFormData.view_users.length === 0) {
                // No users left: only admins handle this request type.
                await api.delete(`request-action/${savedId}`);
            } else {
                const payload = {
                    request_slug: editFormData.slug,
                    selected_users: editFormData.selected_users.join(','),
                    view_users: editFormData.view_users.join(','),
                };

                if (savedId) {
                    await api.put(`request-action/edit/${savedId}`, payload);
                } else {
                    await api.post('request-action/create', payload);
                }
            }

            toast.success('Request settings updated successfully!');
            setEditDialogOpen(false);
            setSearchFilter('');
            fetchSavedData();
        } catch (err: any) {
            toast.error(err?.response?.data?.message || 'Something went wrong. Please try again.');
        }
        setEditLoading(false);
    };

    // "By user" editor: one user's access to every request type of the module filter.
    const [userEditor, setUserEditor] = useState<{ user: UserData; draft: Record<string, Access>; initial: Record<string, Access> } | null>(null);
    const [userEditorSaving, setUserEditorSaving] = useState(false);

    const openUserEditor = (person: UserData) => {
        const initial: Record<string, Access> = {};
        mergedRows.forEach((row) => {
            initial[row.slug] = accessOf(
                person.id,
                parseSelectedUserIds(row.saved?.selected_users),
                parseSelectedUserIds(row.saved?.view_users),
            );
        });
        setUserEditor({ user: person, draft: { ...initial }, initial });
    };

    const userEditorChanged = userEditor
        ? mergedRows.filter((row) => userEditor.draft[row.slug] !== userEditor.initial[row.slug])
        : [];

    // Saves each changed request type with the same create / edit / delete calls as the type editor.
    const saveUserEditor = async () => {
        if (!userEditor || userEditorChanged.length === 0) return;
        setUserEditorSaving(true);
        try {
            for (const row of userEditorChanged) {
                const approveIds = parseSelectedUserIds(row.saved?.selected_users);
                const current = {
                    selected_users: approveIds,
                    view_users: [...new Set([...approveIds, ...parseSelectedUserIds(row.saved?.view_users)])],
                };
                const next = withAccess(current, userEditor.user.id, userEditor.draft[row.slug]);
                const id = row.saved?.inherited_from ? 0 : row.saved?.id ?? 0;
                if (next.view_users.length === 0) {
                    if (id) await api.delete(`request-action/${id}`);
                } else {
                    const payload = {
                        request_slug: row.slug,
                        selected_users: next.selected_users.join(','),
                        view_users: next.view_users.join(','),
                    };
                    if (id) await api.put(`request-action/edit/${id}`, payload);
                    else await api.post('request-action/create', payload);
                }
            }
            toast.success('Request settings updated successfully!');
            setUserEditor(null);
            fetchSavedData();
        } catch (err: any) {
            toast.error(err?.response?.data?.message || 'Something went wrong. Please try again.');
            fetchSavedData();
        }
        setUserEditorSaving(false);
    };

    // Filter users based on search input
    const filteredUsers = useMemo(() => {
        const query = searchFilter.trim().toLowerCase();
        const list = query ? users.filter((u) => userMatchesSearch(u, query)) : users;
        // users with access first (as when the modal opened, so rows don't jump while picking)
        const has = (id: number) => initialFormUsers.view_users.includes(id);
        return [...list].sort((a, b) => Number(has(b.id)) - Number(has(a.id)));
    }, [users, searchFilter, initialFormUsers]);

    // Avatars (up to MAX_AVATARS, then "+N"); hover shows every name. `dim` marks users
    // that come from another request type (not saved for this one yet).
    const renderUsers = (ids: number[], tone: 'approve' | 'view', dim = false, actionOnly = false) => {
        const people = ids
            .map((id) => userDetailsById.get(id))
            .filter((u): u is UserData => Boolean(u));

        if (people.length === 0) {
            return tone === 'approve' ? (
                <Tooltip
                    arrow
                    title={actionOnly ? 'No users allowed, so only admins can do this.' : 'No approvers picked, so only admins can see and approve these requests.'}
                >
                    <Stack
                        direction="row"
                        alignItems="center"
                        sx={{
                            width: 'fit-content',
                            gap: '5px',
                            px: '8px',
                            py: '3px',
                            borderRadius: '20px',
                            bgcolor: '#e9ecee',
                            color: 'text.secondary',
                        }}
                    >
                        <IconShieldCheck size={13} />
                        <Typography color="inherit" sx={{ fontSize: '0.76rem', lineHeight: 1.43 }}>
                            Only admins
                        </Typography>
                    </Stack>
                </Tooltip>
            ) : (
                <Tooltip arrow title="No viewers. Approvers can already see these requests, so add viewers only for people who should just watch.">
                    <Typography variant="body2" color="text.disabled" sx={{ width: 'fit-content' }}>
                        —
                    </Typography>
                </Tooltip>
            );
        }

        const shown = people.slice(0, MAX_AVATARS);
        const extra = people.length - shown.length;
        return (
            <Tooltip
                arrow
                placement="top-start"
                title={
                    <Box sx={{ py: 0.5 }}>
                        <Typography variant="caption" fontWeight={500} display="block" sx={{ mb: 0.5 }}>
                            {tone === 'approve' ? 'Approvers' : 'Viewers'} ({people.length})
                        </Typography>
                        {people.map((person) => (
                            <Typography key={person.id} variant="caption" display="block">
                                {person.name}
                            </Typography>
                        ))}
                    </Box>
                }
            >
                <Stack direction="row" alignItems="center" sx={{ width: 'fit-content', opacity: dim ? 0.6 : 1 }}>
                    <Stack direction="row" alignItems="center" sx={{ pl: '2px' }}>
                        {shown.map((person, index) => (
                            <Avatar
                                key={person.id}
                                src={person.user_image || undefined}
                                alt={person.name}
                                sx={{ ...AVATAR_SX, ml: index === 0 ? 0 : '-2px' }}
                            >
                                {getInitials(person.name)}
                            </Avatar>
                        ))}
                        {extra > 0 && (
                            <Avatar sx={{ ...AVATAR_SX, ml: '-2px', fontSize: '0.7rem', bgcolor: '#e9ecee', color: 'text.secondary' }}>
                                +{extra}
                            </Avatar>
                        )}
                    </Stack>
                    <Typography color="text.secondary" sx={{ ml: '10px', fontSize: '0.79rem' }} noWrap>
                        {people.length === 1 ? people[0].name : `${people.length} users`}
                    </Typography>
                </Stack>
            </Tooltip>
        );
    };

    // "By user": every user with access to at least one request type, and their access per type.
    const userAccessRows = useMemo(() => {
        const access = new Map<number, Record<string, 'approve' | 'view'>>();
        for (const row of moduleRows) {
            const approveIds = parseSelectedUserIds(row.saved?.selected_users);
            const viewIds = parseSelectedUserIds(row.saved?.view_users);
            for (const id of viewIds) {
                if (!access.has(id)) access.set(id, {});
                access.get(id)![row.slug] = 'view';
            }
            for (const id of approveIds) {
                if (!access.has(id)) access.set(id, {});
                access.get(id)![row.slug] = 'approve';
            }
        }
        const s = searchTerm.trim().toLowerCase();
        return [...access.entries()]
            .map(([id, perType]) => ({ user: userDetailsById.get(id), perType }))
            .filter((item): item is { user: UserData; perType: Record<string, 'approve' | 'view'> } => Boolean(item.user))
            .filter((item) => !s || userMatchesSearch(item.user, s))
            .sort((x, y) => x.user.name.localeCompare(y.user.name));
    }, [moduleRows, userDetailsById, searchTerm]);

    const renderTypeRow = (row: RequestRow) => {
        const approveIds = parseSelectedUserIds(row.saved?.selected_users);
        const viewOnlyIds = parseSelectedUserIds(row.saved?.view_users).filter((id) => !approveIds.includes(id));
        const inheritedFrom = row.saved?.inherited_from
            ? REQUEST_TYPES.find((type) => type.slug === row.saved?.inherited_from)?.name
            : null;
        const requestType = REQUEST_TYPES.find((type) => type.slug === row.slug);
        const TypeIcon = requestType?.icon ?? IconInfoCircle;
        return (
            <Box
                key={row.slug}
                role="button"
                tabIndex={0}
                onClick={() => handleEditClick(row)}
                onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleEditClick(row);
                    }
                }}
                sx={{
                    display: 'grid',
                    gridTemplateColumns: LIST_COLUMNS,
                    columnGap: 2,
                    rowGap: 1,
                    alignItems: 'center',
                    px: '15px',
                    py: '9px',
                    minHeight: inheritedFrom ? 75 : 58,
                    cursor: 'pointer',
                    borderBottom: '1px solid',
                    borderColor: 'divider',
                    transition: 'background-color 120ms',
                    '&:hover': { bgcolor: 'action.hover' },
                    '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: -2 },
                }}
            >
                <Stack direction="row" alignItems="center" sx={{ minWidth: 0, gap: '12px' }}>
                    <Box
                        sx={{
                            width: 39,
                            height: 39,
                            borderRadius: '12px',
                            flexShrink: 0,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            bgcolor: 'primary.light',
                            color: 'primary.main',
                        }}
                    >
                        <TypeIcon size={19} />
                    </Box>
                    <Box sx={{ minWidth: 0, display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '2px' }}>
                        <Typography fontWeight={500} color="text.primary" noWrap sx={{ fontSize: '0.88rem', maxWidth: '100%' }}>
                            {row.request_name}
                        </Typography>
                        {requestType?.description && (
                            <Typography color="text.secondary" component="div" sx={{ fontSize: '0.77rem', lineHeight: 1.35 }}>
                                {requestType.description}
                            </Typography>
                        )}
                        {inheritedFrom && (
                            <Tooltip arrow title={`Uses the ${inheritedFrom} users until you save this request type.`}>
                                <Stack
                                    direction="row"
                                    alignItems="center"
                                    sx={{
                                        mt: '3px',
                                        gap: '5px',
                                        px: '7px',
                                        py: '2px',
                                        borderRadius: '20px',
                                        width: 'fit-content',
                                        maxWidth: '100%',
                                        bgcolor: '#e9ecee',
                                        color: '#747d88',
                                    }}
                                >
                                    <IconLink size={12} />
                                    <Typography color="inherit" noWrap sx={{ fontSize: '0.7rem', lineHeight: 1.5 }}>
                                        Same users as {inheritedFrom}
                                    </Typography>
                                </Stack>
                            </Tooltip>
                        )}
                    </Box>
                </Stack>

                <Box sx={{ minWidth: 0 }}>
                    <Typography variant="caption" color="text.secondary" sx={{ display: { md: 'none' } }}>
                        Approvers
                    </Typography>
                    {renderUsers(approveIds, 'approve', Boolean(inheritedFrom), requestType?.actionOnly)}
                </Box>

                <Box sx={{ minWidth: 0 }}>
                    <Typography variant="caption" color="text.secondary" sx={{ display: { md: 'none' } }}>
                        Viewers
                    </Typography>
                    {renderUsers(viewOnlyIds, 'view', Boolean(inheritedFrom))}
                </Box>

                <Box sx={{ display: 'flex', justifyContent: { xs: 'flex-start', md: 'center' } }}>
                    <Tooltip arrow title={`Edit ${row.request_name}`}>
                        <IconButton
                            sx={actionSx}
                            aria-label={`Edit ${row.request_name}`}
                            onClick={(e) => {
                                e.stopPropagation();
                                handleEditClick(row);
                            }}
                        >
                            <IconPencil size={17} />
                        </IconButton>
                    </Tooltip>
                </Box>
            </Box>
        );
    };

    const renderColumnHeader = (icon: React.ReactNode, label: string, help: string) => (
        <Tooltip arrow title={help}>
            <Stack direction="row" spacing={0.75} alignItems="center" sx={{ width: 'fit-content', cursor: 'help' }}>
                {icon}
                <Typography variant="subtitle2" fontWeight={500}>{label}</Typography>
                <IconInfoCircle size={14} style={{ opacity: 0.5 }} />
            </Stack>
        </Tooltip>
    );


    return (
        <PermissionGuard permission="Settings">
            <Box px={2} pb={2} sx={{ height: 'calc(100vh - var(--page-offset, 100px))', display: 'flex', flexDirection: 'column', gap: 2 }}>
                {/* View switch + search */}
                <Stack
                    direction="row"
                    flexWrap={{ xs: 'wrap', md: 'nowrap' }}
                    alignItems="center"
                    sx={{ pt: 1, gap: '10px' }}
                >
                    <ToggleButtonGroup
                        exclusive
                        size="small"
                        value={viewMode}
                        onChange={(_, value) => value && setViewMode(value)}
                        aria-label="View"
                        sx={{
                            flexShrink: 0,
                            borderRadius: '10px',
                            '& .MuiToggleButton-root': {
                                textTransform: 'none',
                                gap: 1,
                                px: 2,
                                height: 37,
                                fontSize: '0.82rem',
                                whiteSpace: 'nowrap',
                                color: 'text.secondary',
                            },
                            '& .MuiToggleButton-root:first-of-type': { borderTopLeftRadius: '10px', borderBottomLeftRadius: '10px' },
                            '& .MuiToggleButton-root:last-of-type': { borderTopRightRadius: '10px', borderBottomRightRadius: '10px' },
                            '& .Mui-selected': { bgcolor: 'primary.light', color: 'primary.main', fontWeight: 500 },
                            '& .Mui-selected:hover': { bgcolor: 'primary.light' },
                        }}
                    >
                        <ToggleButton value="type">
                            <IconLayoutList size={16} />
                            By request type
                        </ToggleButton>
                        <ToggleButton value="user">
                            <IconUser size={16} />
                            By user
                        </ToggleButton>
                    </ToggleButtonGroup>
                    {/* Module filter: narrows both views to one product module */}
                    <Select
                        size="small"
                        value={moduleFilter}
                        onChange={(e) => {
                            setModuleFilter(e.target.value);
                            setCollapsedModules([]);
                        }}
                        inputProps={{ 'aria-label': 'Filter by module' }}
                        IconComponent={IconChevronDown}
                        sx={{
                            height: 36,
                            minWidth: 170,
                            flexShrink: 0,
                            borderRadius: '8px',
                            fontSize: '0.83rem',
                            '& .MuiSelect-icon': { width: 14, height: 14, right: 10, top: 'calc(50% - 7px)', color: 'text.secondary' },
                        }}
                    >
                        <MenuItem value="all" sx={{ fontSize: '0.83rem' }}>All modules ({REQUEST_TYPES.length})</MenuItem>
                        {REQUEST_MODULES.map((module) => (
                            <MenuItem key={module.key} value={module.key} sx={{ fontSize: '0.83rem' }}>
                                {module.label} ({REQUEST_TYPES.filter((type) => type.module === module.key).length})
                            </MenuItem>
                        ))}
                    </Select>
                    <Box sx={{ flex: 1, display: { xs: 'none', md: 'block' } }} />
                    <TextField
                        size="small"
                        placeholder={viewMode === 'type' ? 'Search request or user' : 'Search user'}
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        sx={{ width: { xs: '100%', md: 270 }, flexShrink: 0, '& .MuiInputBase-input': { fontSize: '0.86rem' } }}
                        InputProps={{
                            startAdornment: (
                                <InputAdornment position="start">
                                    <IconSearch size={16} />
                                </InputAdornment>
                            ),
                        }}
                    />
                </Stack>

                <Paper
                    variant="outlined"
                    sx={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden', borderRadius: '13px' }}
                >
                    {/* Who can do what */}
                    <Stack
                        direction="row"
                        flexWrap="wrap"
                        alignItems="center"
                        sx={{
                            gap: { xs: '8px', md: '18px' },
                            px: 2,
                            py: '10px',
                            flexShrink: 0,
                            borderBottom: '1px solid',
                            borderColor: 'divider',
                            color: 'text.secondary',
                            '& .MuiTypography-root': { fontSize: '0.78rem' },
                        }}
                    >
                        <Stack direction="row" alignItems="center" sx={{ gap: '6px' }}>
                            <IconShieldCheck size={15} />
                            <Typography color="inherit">Admin always sees and approves everything</Typography>
                        </Stack>
                        <Stack direction="row" alignItems="center" sx={{ gap: '6px' }}>
                            <IconCircleCheck size={15} />
                            <Typography color="inherit">Approver sees, approves or rejects, and gets notified</Typography>
                        </Stack>
                        <Stack direction="row" alignItems="center" sx={{ gap: '6px' }}>
                            <IconEye size={15} />
                            <Typography color="inherit">Viewer sees and gets notified, but can&apos;t approve</Typography>
                        </Stack>
                    </Stack>

                    {viewMode === 'type' ? (
                        <>
                            {/* Column header */}
                            <Box
                                sx={{
                                    display: { xs: 'none', md: 'grid' },
                                    gridTemplateColumns: LIST_COLUMNS.md,
                                    columnGap: 2,
                                    alignItems: 'center',
                                    px: '15px',
                                    py: 1,
                                    minHeight: 47,
                                    bgcolor: 'grey.100',
                                    borderBottom: '1px solid',
                                    borderColor: 'divider',
                                }}
                            >
                                <Typography variant="subtitle2" fontWeight={500}>Request type</Typography>
                                {renderColumnHeader(
                                    <Box sx={{ color: 'text.secondary', display: 'flex' }}><IconCircleCheck size={16} /></Box>,
                                    'Approvers',
                                    'See these requests, approve or reject them, and get notified.',
                                )}
                                {renderColumnHeader(
                                    <Box sx={{ color: 'text.secondary', display: 'flex' }}><IconEye size={16} /></Box>,
                                    'Viewers',
                                    'See these requests and get notified, but can’t approve or reject. Approvers don’t need to be added here.',
                                )}
                                <Box />
                            </Box>

                            {/* List body */}
                            <Box sx={{ flex: 1, overflowY: 'auto' }}>
                                {fetchLoading ? (
                                    Array.from({ length: 6 }).map((_, index) => (
                                        <Box
                                            key={index}
                                            sx={{
                                                display: 'grid',
                                                gridTemplateColumns: LIST_COLUMNS,
                                                columnGap: 2,
                                                rowGap: 1,
                                                alignItems: 'center',
                                                px: '15px',
                                                py: 1.5,
                                                borderBottom: '1px solid',
                                                borderColor: 'divider',
                                            }}
                                        >
                                            <Stack direction="row" spacing={1.5} alignItems="center">
                                                <Skeleton variant="rounded" width={36} height={36} />
                                                <Skeleton variant="text" width="60%" />
                                            </Stack>
                                            <Stack direction="row" spacing={0.5} alignItems="center">
                                                <Skeleton variant="circular" width={30} height={30} />
                                                <Skeleton variant="circular" width={30} height={30} />
                                                <Skeleton variant="circular" width={30} height={30} />
                                            </Stack>
                                            <Skeleton variant="text" width="30%" />
                                            <Box />
                                        </Box>
                                    ))
                                ) : filteredRows.length === 0 ? (
                                    <Box sx={{ p: 6, textAlign: 'center' }}>
                                        <Typography variant="body2" color="text.secondary">
                                            No request types or users match &ldquo;{searchTerm}&rdquo;
                                        </Typography>
                                    </Box>
                                ) : (
                                    REQUEST_MODULES.map((module) => {
                                        const rows = filteredRows.filter((row) => moduleOf(row.slug) === module.key);
                                        if (rows.length === 0) return null;
                                        const ModuleIcon = module.icon;
                                        const closed = collapsedModules.includes(module.key);
                                        return (
                                            <Box key={module.key}>
                                                {/* Module header: click to fold the module's request types */}
                                                <Box
                                                    component="button"
                                                    type="button"
                                                    aria-expanded={!closed}
                                                    onClick={() =>
                                                        setCollapsedModules((prev) =>
                                                            prev.includes(module.key)
                                                                ? prev.filter((key) => key !== module.key)
                                                                : [...prev, module.key],
                                                        )
                                                    }
                                                    sx={{
                                                        display: 'flex',
                                                        alignItems: 'center',
                                                        gap: 1,
                                                        width: '100%',
                                                        height: 36,
                                                        px: '14px',
                                                        border: 0,
                                                        borderBottom: '1px solid',
                                                        borderColor: 'divider',
                                                        bgcolor: 'grey.50',
                                                        color: 'text.secondary',
                                                        font: 'inherit',
                                                        fontSize: '0.77rem',
                                                        fontWeight: 500,
                                                        letterSpacing: '0.1px',
                                                        textTransform: 'uppercase',
                                                        textAlign: 'left',
                                                        cursor: 'pointer',
                                                        position: 'sticky',
                                                        top: 0,
                                                        zIndex: 1,
                                                        '&:hover': { bgcolor: 'primary.light', color: 'primary.main' },
                                                        '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: -2 },
                                                    }}
                                                >
                                                    {closed ? <IconChevronRight size={15} /> : <IconChevronDown size={15} />}
                                                    <ModuleIcon size={15} />
                                                    <Box component="span" sx={{ flex: 1 }}>{module.label}</Box>
                                                    <Box
                                                        component="span"
                                                        sx={{
                                                            px: '7px',
                                                            py: '2px',
                                                            borderRadius: '12px',
                                                            bgcolor: 'divider',
                                                            color: 'text.secondary',
                                                            fontSize: '0.74rem',
                                                            fontWeight: 500,
                                                            lineHeight: 1.4,
                                                        }}
                                                    >
                                                        {rows.length}
                                                    </Box>
                                                </Box>
                                                {/* A search always shows its matches, folded or not */}
                                                {(!closed || Boolean(searchTerm.trim())) && rows.map(renderTypeRow)}
                                            </Box>
                                        );
                                    })
                                )}
                            </Box>
                        </>
                    ) : (
                        // By user (client's design): User | Approver for | Viewer for, the request types as small tags.
                        <>
                            <Box
                                sx={{
                                    display: { xs: 'none', md: 'grid' },
                                    gridTemplateColumns: LIST_COLUMNS.md,
                                    columnGap: 2,
                                    alignItems: 'center',
                                    px: '15px',
                                    py: 1,
                                    minHeight: 47,
                                    bgcolor: 'grey.100',
                                    borderBottom: '1px solid',
                                    borderColor: 'divider',
                                }}
                            >
                                <Typography variant="subtitle2" fontWeight={500}>User</Typography>
                                <Typography variant="subtitle2" fontWeight={500}>Approver for</Typography>
                                <Typography variant="subtitle2" fontWeight={500}>Viewer for</Typography>
                                <Box />
                            </Box>
                            <Box sx={{ flex: 1, overflowY: 'auto' }}>
                                {fetchLoading ? (
                                    Array.from({ length: 5 }).map((_, index) => (
                                        <Box key={index} sx={{ px: 2, py: 1.5, borderBottom: '1px solid', borderColor: 'divider' }}>
                                            <Skeleton variant="text" width="40%" />
                                        </Box>
                                    ))
                                ) : userAccessRows.length === 0 ? (
                                    <Box sx={{ p: 6, textAlign: 'center' }}>
                                        <Typography variant="body2" color="text.secondary">
                                            {searchTerm
                                                ? <>No users match &ldquo;{searchTerm}&rdquo;</>
                                                : 'No users have been given access yet. Only admins handle requests.'}
                                        </Typography>
                                    </Box>
                                ) : (
                                    userAccessRows.map(({ user: person, perType }) => {
                                        const tags = (level: 'approve' | 'view') => {
                                            const list = moduleRows.filter((row) => perType[row.slug] === level);
                                            return list.length ? (
                                                <Stack direction="row" flexWrap="wrap" sx={{ gap: '4px' }}>
                                                    {list.map((row) => (
                                                        <Box
                                                            key={row.slug}
                                                            component="span"
                                                            title={REQUEST_MODULES.find((m) => m.key === moduleOf(row.slug))?.label}
                                                            sx={{
                                                                px: '7px',
                                                                py: '4px',
                                                                fontSize: '0.72rem',
                                                                lineHeight: 1.3,
                                                                borderRadius: '5px',
                                                                color: 'primary.main',
                                                                bgcolor: 'primary.light',
                                                            }}
                                                        >
                                                            {row.request_name}
                                                        </Box>
                                                    ))}
                                                </Stack>
                                            ) : (
                                                <Typography color="text.secondary">—</Typography>
                                            );
                                        };
                                        return (
                                            <Box
                                                key={person.id}
                                                role="button"
                                                tabIndex={0}
                                                onClick={() => openUserEditor(person)}
                                                onKeyDown={(e) => {
                                                    if (e.key === 'Enter' || e.key === ' ') {
                                                        e.preventDefault();
                                                        openUserEditor(person);
                                                    }
                                                }}
                                                sx={{
                                                    display: 'grid',
                                                    gridTemplateColumns: LIST_COLUMNS,
                                                    columnGap: 2,
                                                    rowGap: 1,
                                                    alignItems: 'center',
                                                    px: '15px',
                                                    py: '12px',
                                                    minHeight: 64,
                                                    cursor: 'pointer',
                                                    borderBottom: '1px solid',
                                                    borderColor: 'divider',
                                                    '&:hover': { bgcolor: 'grey.50' },
                                                }}
                                            >
                                                <Stack direction="row" alignItems="center" sx={{ gap: '10px', minWidth: 0 }}>
                                                    <Avatar src={person.user_image || undefined} sx={{ ...AVATAR_SX, width: 34, height: 34 }}>
                                                        {getInitials(person.name)}
                                                    </Avatar>
                                                    <Typography fontWeight={500} noWrap sx={{ fontSize: '0.875rem' }}>
                                                        {person.name}
                                                    </Typography>
                                                </Stack>
                                                <Box sx={{ minWidth: 0 }}>{tags('approve')}</Box>
                                                <Box sx={{ minWidth: 0 }}>{tags('view')}</Box>
                                                <Box sx={{ display: 'flex', justifyContent: { xs: 'flex-start', md: 'center' } }}>
                                                    <Tooltip arrow title={`Edit ${person.name}`}>
                                                        <IconButton
                                                            sx={actionSx}
                                                            aria-label={`Edit ${person.name}`}
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                openUserEditor(person);
                                                            }}
                                                        >
                                                            <IconPencil size={17} />
                                                        </IconButton>
                                                    </Tooltip>
                                                </Box>
                                            </Box>
                                        );
                                    })
                                )}
                            </Box>
                        </>
                    )}
                </Paper>

                {/* Edit a request type: each user None / Approver / Viewer (client's design) */}
                <ModalShell
                    open={editDialogOpen}
                    title={`Edit ${editingRow?.request_name ?? ''}`}
                    subtitle={REQUEST_TYPES.find((type) => type.slug === editingRow?.slug)?.description}
                    onClose={() => setEditDialogOpen(false)}
                    busy={editLoading}
                    width={600}
                    footer={
                        <>
                            <Button variant="outlined" onClick={() => setEditDialogOpen(false)} disabled={editLoading} sx={modalOutlinedBtnSx}>
                                Cancel
                            </Button>
                            <Button variant="contained" onClick={handleSaveEdit} disabled={editLoading || !canSave} sx={modalPrimaryBtnSx}>
                                {editLoading ? 'Saving...' : 'Save'}
                            </Button>
                        </>
                    }
                >
                    {editingInheritedFrom && (
                        <Alert severity="info" sx={{ py: 0.5 }}>
                            {editingRow?.request_name} uses the <b>{editingInheritedFrom}</b> users right now. When you
                            save, it gets its own users and will no longer change when {editingInheritedFrom} changes.
                        </Alert>
                    )}
                    {editingFollowers.length > 0 && (
                        <Alert severity="info" sx={{ py: 0.5 }}>
                            Changes here also apply to <b>{editingFollowers.join(', ')}</b>, because they use these
                            users until they are saved separately.
                        </Alert>
                    )}
                    <Stack direction="row" alignItems="center" justifyContent="space-between" gap={1} flexWrap="wrap">
                        <SearchField
                            iconStart
                            fullWidth
                            placeholder="Search users..."
                            value={searchFilter}
                            onChange={setSearchFilter}
                            sx={{ flex: 1, minWidth: 200, '& .MuiInputBase-root': { height: 38 } }}
                        />
                        <Typography sx={{ fontSize: '0.78rem', color: 'text.secondary' }} noWrap>
                            {isActionOnly(editingRow?.slug)
                                ? `${editFormData.selected_users.length} allowed`
                                : `${editFormData.selected_users.length} approvers · ${editFormData.view_users.length - editFormData.selected_users.length} viewers`}
                        </Typography>
                    </Stack>
                    <Box sx={{ border: '1px solid #e0e3e6', borderRadius: '8px', bgcolor: '#fff', maxHeight: 360, overflowY: 'auto' }}>
                        {filteredUsers.length > 0 ? (
                            filteredUsers.map((person) => (
                                <Box key={person.id} sx={roleRowSx}>
                                    <Avatar src={person.user_image || undefined} sx={{ ...AVATAR_SX, width: 28, height: 28 }}>
                                        {getInitials(person.name)}
                                    </Avatar>
                                    <Typography noWrap sx={{ flex: 1, minWidth: 0, fontSize: '0.84rem', fontWeight: 500 }}>
                                        {person.name}
                                    </Typography>
                                    <RoleSelect
                                        label={`Access for ${person.name}`}
                                        value={accessOf(person.id, editFormData.selected_users, editFormData.view_users)}
                                        onChange={(access) => setUserAccess(person.id, access)}
                                        actionOnly={isActionOnly(editingRow?.slug)}
                                    />
                                </Box>
                            ))
                        ) : (
                            <Box sx={{ p: 3, textAlign: 'center' }}>
                                <Typography variant="body2" color="text.secondary">
                                    {searchFilter ? 'No users found matching your search' : 'No users available'}
                                </Typography>
                            </Box>
                        )}
                    </Box>
                </ModalShell>

                {/* Edit one user's access to every request type ("By user") */}
                <ModalShell
                    open={Boolean(userEditor)}
                    title={`Edit access · ${userEditor?.user.name ?? ''}`}
                    onClose={() => setUserEditor(null)}
                    busy={userEditorSaving}
                    width={600}
                    footer={
                        <>
                            <Button variant="outlined" onClick={() => setUserEditor(null)} disabled={userEditorSaving} sx={modalOutlinedBtnSx}>
                                Cancel
                            </Button>
                            <Button
                                variant="contained"
                                onClick={saveUserEditor}
                                disabled={userEditorSaving || userEditorChanged.length === 0}
                                sx={modalPrimaryBtnSx}
                            >
                                {userEditorSaving ? 'Saving...' : 'Save'}
                            </Button>
                        </>
                    }
                >
                    {userEditor &&
                        REQUEST_MODULES.filter((m) => moduleFilter === 'all' || m.key === moduleFilter).map((module) => {
                            const rows = mergedRows.filter((row) => moduleOf(row.slug) === module.key);
                            if (!rows.length) return null;
                            return (
                                <Box key={module.key}>
                                    <Typography
                                        component="h3"
                                        sx={{ fontSize: '0.72rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.4px', color: 'text.secondary', mb: '6px' }}
                                    >
                                        {module.label}
                                    </Typography>
                                    <Box sx={{ border: '1px solid #e0e3e6', borderRadius: '8px', bgcolor: '#fff' }}>
                                        {rows.map((row) => {
                                            const type = REQUEST_TYPES.find((t) => t.slug === row.slug);
                                            const Icon = type?.icon ?? IconInfoCircle;
                                            const inheritedFrom = row.saved?.inherited_from
                                                ? REQUEST_TYPES.find((t) => t.slug === row.saved?.inherited_from)?.name
                                                : null;
                                            return (
                                                <Box key={row.slug} sx={roleRowSx}>
                                                    <Box
                                                        sx={{
                                                            width: 30,
                                                            height: 30,
                                                            borderRadius: '8px',
                                                            display: 'grid',
                                                            placeItems: 'center',
                                                            flexShrink: 0,
                                                            color: 'primary.main',
                                                            bgcolor: 'primary.light',
                                                        }}
                                                    >
                                                        <Icon size={16} />
                                                    </Box>
                                                    <Box sx={{ flex: 1, minWidth: 0 }}>
                                                        <Typography noWrap sx={{ fontSize: '0.84rem', fontWeight: 500 }}>
                                                            {row.request_name}
                                                        </Typography>
                                                        {inheritedFrom && (
                                                            <Typography noWrap sx={{ fontSize: '0.72rem', color: 'text.secondary' }}>
                                                                Same as {inheritedFrom}
                                                            </Typography>
                                                        )}
                                                    </Box>
                                                    <RoleSelect
                                                        label={`Access for ${row.request_name}`}
                                                        value={userEditor.draft[row.slug] ?? 'None'}
                                                        disabled={Boolean(inheritedFrom)}
                                                        actionOnly={type?.actionOnly}
                                                        onChange={(access) =>
                                                            setUserEditor((prev) =>
                                                                prev ? { ...prev, draft: { ...prev.draft, [row.slug]: access } } : prev,
                                                            )
                                                        }
                                                    />
                                                </Box>
                                            );
                                        })}
                                    </Box>
                                </Box>
                            );
                        })}
                    <Typography sx={{ fontSize: '0.78rem', color: 'text.secondary' }}>
                        Linked request types follow the users of the type they are linked to; edit that type instead.
                    </Typography>
                </ModalShell>

            </Box>
        </PermissionGuard>
    );
};

export default RequestActionList;
