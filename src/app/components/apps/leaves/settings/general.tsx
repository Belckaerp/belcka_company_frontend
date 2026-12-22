'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Autocomplete, Avatar, Box, Button, Divider, IconButton, InputAdornment, Stack, TextField, Tooltip, Typography } from '@mui/material';
import { IconCheck, IconInfoCircle, IconPlus, IconTrash } from '@tabler/icons-react';
import { createColumnHelper, getCoreRowModel, getPaginationRowModel, useReactTable } from '@tanstack/react-table';
import api from '@/utils/axios';
import { useSession } from 'next-auth/react';
import { User } from 'next-auth';
import toast from 'react-hot-toast';
import InventoryTable from '@/app/components/apps/inventory-new/shared/InventoryTable';
import TablePaginationFooter from '@/app/components/common/TablePaginationFooter';
import SearchField from '@/app/components/apps/surveys/shared/SearchField';
import { ConfirmModal, ModalField, ModalShell, modalPrimaryBtnSx, modalTextBtnSx } from '@/app/components/apps/surveys/shared/FormModal';
import { dangerActionSx, subLineSx, tableHeadSx, toolbarButtonSx, toolbarRowSx, toolbarSearchSx } from '@/app/components/apps/surveys/shared/listStyle';
import { PolicyToggleRow, policyHintSx, policyInputSx } from '@/app/components/common/PolicyCard';

// System Administration › General › Leave limit, laid out as Pay rates: one settings row (the on/off switch, the
// default limit and Save changes), then the custom limits per employee as the same list as Pay rates (search, Add user,
// note, table with the limit editable in the row, pagination footer). Everything saves at once, as before
// (setting/leaves-general-settings, with removed_user_ids for the custom limits taken away).

interface UserLimitEntry {
    user_id: number | null;
    user_name?: string;
    user_image?: string;
    limit: number | string;
}

interface LeaveLimitSetting {
    is_leave_limit: boolean;
    leave_limit: number | string;
    user_limits: UserLimitEntry[];
}

interface GeneralSettingProps {
    onSaveSuccess?: () => void;
}

type Row = { id: number; name: string; image: string | null; subtitle: string | null; limit: number | string };

const LINE = '1px solid #e0e3e6';
const columnHelper = createColumnHelper<Row>();
const unitSx = { '& .MuiTypography-root': { fontSize: '.8rem', color: '#777e89' } };

const clampLimit = (value: string): number => {
    const num = parseInt(value, 10);
    if (isNaN(num) || num < 0) return 0;
    if (num > 365) return 365;
    return num;
};

// Same values as what was saved (numbers compared as numbers, order of the custom limits ignored).
const snapshot = (s: LeaveLimitSetting) =>
    JSON.stringify({
        on: !!s.is_leave_limit,
        limit: Number(s.leave_limit),
        users: s.user_limits.map((u) => [Number(u.user_id), Number(u.limit)]).sort((a, b) => a[0] - b[0]),
    });

const initials = (name: string) =>
    name
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((p) => p[0]?.toUpperCase())
        .join('');

const GeneralSetting: React.FC<GeneralSettingProps> = ({ onSaveSuccess }) => {
    const session = useSession();
    const user = session.data?.user as User & { company_id?: number | null };

    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [users, setUsers] = useState<any[]>([]);
    const [removedUserIds, setRemovedUserIds] = useState<number[]>([]);

    const [setting, setSetting] = useState<LeaveLimitSetting>({
        is_leave_limit: false,
        leave_limit: 20,
        user_limits: [],
    });
    const [saved, setSaved] = useState<string | null>(null);
    const [justSaved, setJustSaved] = useState(false);

    // List: search, Add user window, remove confirmation.
    const [search, setSearch] = useState('');
    const [addOpen, setAddOpen] = useState(false);
    const [addUser, setAddUser] = useState<any | null>(null);
    const [addLimit, setAddLimit] = useState<string>('20');
    const [toRemove, setToRemove] = useState<number[]>([]);

    useEffect(() => {
        fetchSettings();
        if (user?.company_id) {
            fetchUsers();
        }
    }, [user?.company_id]);

    const fetchSettings = async () => {
        setLoading(true);
        setRemovedUserIds([]);
        try {
            const res = await api.get(`setting/leaves-general-settings`);
            if (res.data?.IsSuccess && res.data?.data) {
                const loaded = {
                    ...res.data.data,
                    user_limits: res.data.data.user_limits ?? [],
                };
                setSetting(loaded);
                setSaved(snapshot(loaded));
            }
        } catch (err) {
            console.error('Failed to fetch leave settings:', err);
            toast.error('Failed to load leave settings');
        } finally {
            setLoading(false);
        }
    };

    const fetchUsers = async () => {
        try {
            const res = await api.get(`user/list`, {
                params: { company_id: user.company_id },
            });
            if (res.data?.IsSuccess) {
                const rawUsers = res.data.info || [];
                const normalized = rawUsers.map((u: any) => ({
                    ...u,
                    id: Number(u.id),
                    name: u.name || `${u.first_name ?? ''} ${u.last_name ?? ''}`.trim(),
                }));
                setUsers(normalized);
            }
        } catch (err) {
            console.error('Failed to fetch users:', err);
        }
    };

    const change = (updates: Partial<LeaveLimitSetting>) => {
        setSetting((prev) => ({ ...prev, ...updates }));
        setJustSaved(false);
    };

    const setUserLimit = (userId: number, value: string | number) => {
        setSetting((prev) => ({
            ...prev,
            user_limits: prev.user_limits.map((u) => (Number(u.user_id) === userId ? { ...u, limit: value } : u)),
        }));
        setJustSaved(false);
    };

    const removeUsers = (ids: number[]) => {
        setRemovedUserIds((prev) => [...new Set([...prev, ...ids])]);
        setSetting((prev) => ({ ...prev, user_limits: prev.user_limits.filter((u) => !ids.includes(Number(u.user_id))) }));
        setJustSaved(false);
    };

    const addUserLimit = () => {
        if (!addUser) return;
        const id = Number(addUser.id);
        setRemovedUserIds((prev) => prev.filter((x) => x !== id));
        setSetting((prev) => ({
            ...prev,
            user_limits: [...prev.user_limits, { user_id: id, user_name: addUser.name, limit: clampLimit(addLimit) }],
        }));
        setJustSaved(false);
        closeAdd();
    };

    const closeAdd = () => {
        setAddOpen(false);
        setAddUser(null);
        setAddLimit(String(setting.leave_limit ?? 20));
    };

    const usersById = useMemo(() => new Map(users.map((u) => [Number(u.id), u])), [users]);

    const rows: Row[] = useMemo(
        () =>
            setting.user_limits
                .filter((u) => u.user_id !== null && u.user_id !== undefined)
                .map((u) => {
                    const id = Number(u.user_id);
                    const info = usersById.get(id);
                    return {
                        id,
                        name: info?.name || u.user_name || `#${id}`,
                        image: info?.user_thumb_image || info?.user_image || u.user_image || null,
                        subtitle: info?.trade_name || null,
                        limit: u.limit,
                    };
                }),
        [setting.user_limits, usersById],
    );

    const shownRows = useMemo(() => {
        const q = search.trim().toLowerCase();
        return q ? rows.filter((r) => `${r.name} ${r.subtitle ?? ''}`.toLowerCase().includes(q)) : rows;
    }, [rows, search]);

    // Users without a custom limit yet, for the Add user window.
    const addable = useMemo(() => {
        const taken = new Set(setting.user_limits.map((u) => Number(u.user_id)));
        return users.filter((u) => !taken.has(Number(u.id)));
    }, [users, setting.user_limits]);

    const dirty = saved !== null && snapshot(setting) !== saved;

    const handleSave = async () => {
        const hasInvalidLimit = setting.user_limits.some((u) => u.user_id === null);

        const hasOutOfRangeLimit =
            Number(setting.leave_limit) < 0 ||
            Number(setting.leave_limit) > 365 ||
            setting.user_limits.some((u) => Number(u.limit) < 0 || Number(u.limit) > 365);

        if (hasInvalidLimit) {
            toast.error('Please select a user for every custom limit row');
            return;
        }

        if (hasOutOfRangeLimit) {
            toast.error('Leave limits must be between 0 and 365');
            return;
        }

        setSaving(true);
        try {
            const payload = {
                is_leave_limit: setting.is_leave_limit,
                leave_limit: Number(setting.leave_limit),
                user_limits: setting.user_limits.map((u) => ({
                    user_id: u.user_id,
                    limit: Number(u.limit),
                })),
                removed_user_ids: removedUserIds,
            };

            const res = await api.post(`setting/leaves-general-settings`, payload);
            if (res.data?.IsSuccess) {
                toast.success('Leave settings saved!');
                setSaved(snapshot(setting));
                setRemovedUserIds([]);
                setJustSaved(true);
                onSaveSuccess?.();
            } else {
                toast.error(res.data?.message || 'Failed to save settings');
            }
        } catch (err) {
            toast.error('Error saving settings');
        } finally {
            setSaving(false);
        }
    };

    const off = !setting.is_leave_limit ? { opacity: 0.55, pointerEvents: 'none' as const } : {};

    const columns = [
        columnHelper.accessor('name', {
            header: () => 'User',
            cell: ({ row }) => (
                <Stack direction="row" alignItems="center" gap="10px" sx={{ minWidth: 0 }}>
                    <Avatar alt={row.original.name} src={row.original.image ?? undefined} sx={{ width: 30, height: 30, fontSize: '.8rem', m: '0 !important' }}>
                        {row.original.name ? row.original.name.charAt(0) : ''}
                    </Avatar>
                    <Box component="span" sx={{ fontSize: '.875rem', fontWeight: 500, color: '#11142d', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {row.original.name}
                    </Box>
                </Stack>
            ),
        }),
        columnHelper.display({
            id: 'limit',
            header: () => 'Leave limit',
            meta: { width: 200 },
            cell: ({ row }) => (
                <TextField
                    value={row.original.limit}
                    onChange={(e) => setUserLimit(row.original.id, e.target.value.replace(/\D/g, ''))}
                    onBlur={() => setUserLimit(row.original.id, clampLimit(String(row.original.limit)))}
                    disabled={saving}
                    sx={[policyInputSx, { width: 160, '& .MuiOutlinedInput-root': { height: 34, bgcolor: '#fff' } }]}
                    slotProps={{
                        htmlInput: { inputMode: 'numeric', maxLength: 3, 'aria-label': `Leave limit for ${row.original.name}` },
                        input: { endAdornment: <InputAdornment position="end" sx={unitSx}>days / year</InputAdornment> },
                    }}
                />
            ),
        }),
        columnHelper.display({
            id: 'actions',
            header: () => 'Actions',
            meta: { width: 100 },
            cell: ({ row }) => (
                <Tooltip title="Delete">
                    <span>
                        <IconButton aria-label={`Delete limit for ${row.original.name}`} disabled={saving} onClick={() => setToRemove([row.original.id])} sx={dangerActionSx}>
                            <IconTrash size={16} />
                        </IconButton>
                    </span>
                </Tooltip>
            ),
        }),
    ];

    const table = useReactTable({
        data: shownRows,
        columns,
        getCoreRowModel: getCoreRowModel(),
        getPaginationRowModel: getPaginationRowModel(),
        initialState: { pagination: { pageSize: 500 } },
        getRowId: (r) => String(r.id),
    });

    return (
        <>
            <Box sx={{ height: 'calc(100vh - var(--page-offset, 100px))', display: 'flex', flexDirection: 'column' }}>
                {/* Settings, full width in one row: the on/off switch, then the default limit */}
                <Stack
                    direction={{ xs: 'column', lg: 'row' }}
                    alignItems={{ xs: 'stretch', lg: 'center' }}
                    gap={{ xs: '12px', lg: '32px' }}
                    sx={{ px: '17px', py: '12px' }}
                >
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                        <PolicyToggleRow
                            label="Enable leave limit"
                            description="You'll be notified when a limit is exceeded."
                            checked={!!setting.is_leave_limit}
                            disabled={loading || saving}
                            onChange={(checked) => change({ is_leave_limit: checked })}
                        />
                    </Box>
                    <Box sx={[{ display: 'flex', alignItems: 'center', gap: '12px', pl: { lg: '32px' }, borderLeft: { lg: LINE } }, off]}>
                        <Box>
                            <Typography component="label" htmlFor="leave-default-limit" sx={{ display: 'block', fontSize: '.85rem', fontWeight: 500, color: '#11142d', whiteSpace: 'nowrap' }}>
                                Default limit (all employees)
                            </Typography>
                            <Typography sx={policyHintSx()}>Applies to users without a custom limit</Typography>
                        </Box>
                        <TextField
                            id="leave-default-limit"
                            value={setting.leave_limit}
                            onChange={(e) => change({ leave_limit: e.target.value.replace(/\D/g, '') })}
                            onBlur={() => change({ leave_limit: clampLimit(String(setting.leave_limit)) })}
                            disabled={loading || saving}
                            placeholder="Enter leave limit"
                            sx={[policyInputSx, { width: 180, ml: { xs: 'auto', lg: 0 } }]}
                            slotProps={{
                                htmlInput: { inputMode: 'numeric', maxLength: 3 },
                                input: { endAdornment: <InputAdornment position="end" sx={unitSx}>days / year</InputAdornment> },
                            }}
                        />
                    </Box>
                    {/* Save: "Unsaved changes" / "✓ Saved", then Save changes (the switch, the default and the list save together) */}
                    <Stack direction="row" alignItems="center" justifyContent="flex-end" gap="12px" sx={{ pl: { lg: '32px' }, borderLeft: { lg: LINE }, flexShrink: 0 }}>
                        {dirty ? (
                            <Box component="span" sx={{ color: '#a47108', fontSize: '.8rem', whiteSpace: 'nowrap' }}>Unsaved changes</Box>
                        ) : (
                            justSaved && (
                                <Stack direction="row" alignItems="center" gap="6px" component="span" sx={{ color: '#777e89', fontSize: '.8rem' }}>
                                    <IconCheck size={16} stroke={2} />
                                    Saved
                                </Stack>
                            )
                        )}
                        <Button
                            variant="contained"
                            disableElevation
                            onClick={handleSave}
                            disabled={!dirty || saving}
                            sx={[toolbarButtonSx, { whiteSpace: 'nowrap', '&.Mui-disabled': { bgcolor: 'primary.main', color: '#fff', opacity: 0.4 } }]}
                        >
                            {saving ? 'Saving...' : 'Save changes'}
                        </Button>
                    </Stack>
                </Stack>
                <Divider />

                {/* Custom limits per employee: toolbar, note, table (as the other lists) */}
                <Box sx={[{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }, off]}>
                    <Stack direction={{ xs: 'column', sm: 'row' }} alignItems={{ xs: 'stretch', sm: 'center' }} justifyContent="space-between" gap={1} sx={toolbarRowSx}>
                        <SearchField iconStart placeholder="Search users" value={search} onChange={setSearch} sx={toolbarSearchSx} />
                            <Button
                                variant="contained"
                                startIcon={<IconPlus size={16} />}
                                onClick={() => {
                                    setAddLimit(String(setting.leave_limit ?? 20));
                                    setAddOpen(true);
                                }}
                                disabled={saving || !setting.is_leave_limit}
                                sx={toolbarButtonSx}
                            >
                                Add user
                            </Button>
                    </Stack>
                    <Divider />
                    <Stack direction="row" alignItems="center" gap="8px" sx={{ px: '17px', py: '9px', bgcolor: '#f8f8f8', color: '#777e89', fontSize: '.8rem', lineHeight: 1.5 }}>
                        <IconInfoCircle size={16} style={{ flexShrink: 0 }} />
                        <span>Custom limits per employee: they override the default limit for the users listed here.</span>
                    </Stack>
                    <Divider />
                    <Box
                        sx={{
                            display: 'flex',
                            flexDirection: 'column',
                            flex: 1,
                            minHeight: 130,
                            '& .MuiTableCell-root': { px: '12px' },
                            '& table': { minWidth: 560 },
                            ...tableHeadSx,
                        }}
                    >
                        <InventoryTable table={table} loading={loading} rowCount={shownRows.length} />
                    </Box>
                    <Divider />
                    <TablePaginationFooter table={table} totalRows={shownRows.length} />
                </Box>
            </Box>

            {/* Add a custom limit: the employee and their limit (starts at the default) */}
            <ModalShell
                open={addOpen}
                title="Add user"
                subtitle="Give an employee their own leave limit instead of the default."
                onClose={closeAdd}
                width={480}
                footer={
                    <>
                        <Button onClick={closeAdd} sx={modalTextBtnSx}>
                            Close
                        </Button>
                        <Button variant="contained" onClick={addUserLimit} disabled={!addUser} sx={modalPrimaryBtnSx}>
                            Add
                        </Button>
                    </>
                }
            >
                <ModalField label="Employee">
                    <Autocomplete
                        options={addable}
                        value={addUser}
                        onChange={(_, val) => setAddUser(val)}
                        getOptionLabel={(opt: any) => opt.name || ''}
                        isOptionEqualToValue={(opt: any, val: any) => opt.id === val.id}
                        noOptionsText="No users found"
                        renderOption={(props, opt: any) => {
                            const { key, ...rest } = props as any;
                            return (
                                <Box component="li" key={opt.id} {...rest} sx={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                    <Avatar src={opt.user_thumb_image || opt.user_image || undefined} sx={{ width: 26, height: 26, fontSize: 11 }}>
                                        {initials(opt.name || '')}
                                    </Avatar>
                                    <Box sx={{ minWidth: 0 }}>
                                        <Typography noWrap sx={{ fontSize: '.85rem' }}>{opt.name}</Typography>
                                        {opt.trade_name && <Typography noWrap sx={subLineSx}>{opt.trade_name}</Typography>}
                                    </Box>
                                </Box>
                            );
                        }}
                        renderInput={(params) => <TextField {...params} placeholder="Select employee" />}
                    />
                </ModalField>
                <ModalField label="Leave limit" hint="0 to 365 days per year">
                    <TextField
                        fullWidth
                        value={addLimit}
                        onChange={(e) => setAddLimit(e.target.value.replace(/\D/g, ''))}
                        onBlur={() => setAddLimit(String(clampLimit(addLimit)))}
                        slotProps={{
                            htmlInput: { inputMode: 'numeric', maxLength: 3 },
                            input: { endAdornment: <InputAdornment position="end" sx={unitSx}>days / year</InputAdornment> },
                        }}
                    />
                </ModalField>
            </ModalShell>

            {/* Delete a custom limit: asked first. Nothing is saved until Save changes. */}
            <ConfirmModal
                open={toRemove.length > 0}
                title="Delete custom limit?"
                message={`${rows.find((r) => r.id === toRemove[0])?.name ?? 'This employee'} will use the default limit again.`}
                confirmLabel="Delete"
                confirmColor="error"
                onClose={() => setToRemove([])}
                onConfirm={() => {
                    removeUsers(toRemove);
                    setToRemove([]);
                }}
            >
                <Typography sx={[subLineSx, { mt: '8px' }]}>Click Save changes to apply it.</Typography>
            </ConfirmModal>
        </>
    );
};

export default GeneralSetting;
