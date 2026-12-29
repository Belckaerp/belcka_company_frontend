'use client';
import { pageTabsSx } from "@/utils/theme/compactTokens";
import React, {useEffect, useMemo, useState} from 'react';
import {
    Avatar,
    Box,
    Button,
    Chip,
    Divider,
    Grid,
    InputAdornment,
    LinearProgress,
    MenuItem,
    Select,
    Stack,
    Tab,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Tabs,
    TextField,
    Tooltip,
    Typography,
} from '@mui/material';
import Drawer, {PopupHeader} from '@/app/components/common/CenterDrawer';
import {IconDeviceMobile, IconEye, IconPencil, IconSearch, IconShieldLock, IconWorld} from '@tabler/icons-react';
import toast from 'react-hot-toast';
import {getCoreRowModel, getPaginationRowModel, useReactTable} from '@tanstack/react-table';
import TablePaginationFooter from '@/app/components/common/TablePaginationFooter';
import api from '@/utils/axios';
import {AccessUser, apiMessage, Layout, SetSummary} from './lib';
import {useUserAccessControls} from './user-access-controls';
import Image from 'next/image';
import CustomCheckbox from '@/app/components/forms/theme-elements/CustomCheckbox';
import SkeletonLoader from '@/app/components/SkeletonLoader';

const initials = (name: string) =>
    name
        .split(' ')
        .map((x) => x[0])
        .join('')
        .slice(0, 2)
        .toUpperCase();

const NO_COLUMNS: never[] = [];

/** Read-only Web / App view of what a user really has (their user_permissions), with their set. */
const ViewDrawer = ({user, set, onClose, onEditSet}: {user: AccessUser | null; set: SetSummary | null; onClose: () => void; onEditSet: (id: number) => void}) => {
    const [layout, setLayout] = useState<Layout | null>(null);
    const [tab, setTab] = useState<'web' | 'app'>('web');

    useEffect(() => {
        setTab('web');
        if (!user || layout) return;
        api.get('permission-sets/layout')
            .then((res) => setLayout(res.data.info))
            .catch((error) => toast.error(apiMessage(error, 'Could not load the permissions')));
    }, [user, layout]);

    // Groups with the permissions the user has (Web: department, App: section).
    const webIds = new Set(user?.web_permission_ids ?? []);
    const appIds = new Set(user?.app_permission_ids ?? []);
    const groups = layout
        ? tab === 'web'
            ? layout.web.map((dep) => ({
                  id: dep.id,
                  name: dep.name,
                  items: [...dep.items, ...dep.subs.flatMap((s) => s.items)].filter((i) => webIds.has(i.permission_id)),
              }))
            : layout.app.map((section) => ({id: section.id, name: section.name, items: section.items.filter((i) => appIds.has(i.permission_id))}))
        : [];
    const shown = groups.filter((g) => g.items.length);

    return (
        <Drawer anchor="right" open={!!user} onClose={onClose} sx={{'& .MuiDrawer-paper': {width: {xs: '100%', sm: 440}, backgroundColor: '#fff'}}}>
            {user && (
                <Box sx={{height: '100%', minHeight: 0, display: 'flex', flexDirection: 'column'}}>
                    {/* Header: user */}
                    <PopupHeader
                        start={
                            <Avatar src={user.image ?? undefined} sx={{width: 40, height: 40, fontSize: 15, flexShrink: 0}}>
                                {initials(user.name)}
                            </Avatar>
                        }
                        title={user.name}
                        subtitle={user.trade_name ?? '—'}
                        onClose={onClose}
                    />

                    {/* Set summary */}
                    <Box px={3} pt={2.5} flexShrink={0}>
                        <Box sx={{border: 1, borderColor: 'divider', borderRadius: 2, p: 2, bgcolor: 'grey.50'}}>
                            <Stack direction="row" alignItems="center" justifyContent="space-between" gap={1}>
                                <Stack direction="row" alignItems="center" gap={1.25} minWidth={0}>
                                    <Box sx={{width: 36, height: 36, borderRadius: 1.5, bgcolor: 'primary.light', color: 'primary.main', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0}}>
                                        <IconShieldLock size={20} />
                                    </Box>
                                    <Box minWidth={0}>
                                        <Typography variant="caption" color="text.secondary">
                                            Permission set
                                        </Typography>
                                        <Typography fontWeight={600} noWrap>
                                            {set?.name ?? 'No set'}
                                        </Typography>
                                    </Box>
                                </Stack>
                                {set && (
                                    <Button size="small" variant="outlined" startIcon={<IconPencil size={16} />} onClick={() => onEditSet(set.id)} sx={{flexShrink: 0}}>
                                        Edit set
                                    </Button>
                                )}
                            </Stack>
                            <Stack direction="row" gap={1} mt={1.5}>
                                <Chip size="small" icon={<IconWorld size={14} />} label={`Web · ${user.web_count}`} />
                                <Chip size="small" icon={<IconDeviceMobile size={14} />} label={`App · ${user.app_count}`} />
                            </Stack>
                            {!set && (
                                <Typography variant="body2" color="text.secondary" mt={1.5}>
                                    Not on a set yet, so the user keeps the permissions given before. Choose a set from the dropdown in the list to replace them.
                                </Typography>
                            )}
                        </Box>
                    </Box>

                    <Tabs
                        value={tab}
                        onChange={(_, v) => setTab(v)}
                        variant="fullWidth"
                        sx={[pageTabsSx, {flexShrink: 0, mx: 3, mt: 2, borderBottom: 1, borderColor: 'divider', px: 0}]}
                    >
                        <Tab value="web" label={`Web (${user.web_count})`} disableRipple />
                        <Tab value="app" label={`App (${user.app_count})`} disableRipple />
                    </Tabs>

                    {/* Permissions the user has */}
                    <Box sx={{flex: 1, minHeight: 0, overflowY: 'auto', px: 3, py: 2}}>
                        {!layout ? (
                            <LinearProgress />
                        ) : !shown.length ? (
                            <Typography variant="body2" color="text.secondary" textAlign="center" py={4}>
                                No {tab === 'web' ? 'web' : 'app'} access.
                            </Typography>
                        ) : (
                            <Stack gap={1.5}>
                                {shown.map((g) => (
                                    <Box key={g.id} sx={{border: 1, borderColor: 'divider', borderRadius: 2, p: 1.75}}>
                                        <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1.25}>
                                            <Typography variant="subtitle2" fontWeight={600}>
                                                {g.name}
                                            </Typography>
                                            <Typography variant="caption" color="text.secondary">
                                                {g.items.length}
                                            </Typography>
                                        </Stack>
                                        <Stack direction="row" flexWrap="wrap" gap={0.75}>
                                            {g.items.map((i) => (
                                                <Chip key={i.permission_id} size="small" variant="outlined" color="primary" label={i.name} />
                                            ))}
                                        </Stack>
                                    </Box>
                                ))}
                            </Stack>
                        )}
                    </Box>
                </Box>
            )}
        </Drawer>
    );
};

const UsersTab = ({sets, onChanged, onEditSet}: {sets: SetSummary[]; onChanged: () => void; onEditSet: (id: number) => void}) => {
    const [users, setUsers] = useState<AccessUser[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [viewing, setViewing] = useState<AccessUser | null>(null);
    const [saving, setSaving] = useState(false);
    const [selected, setSelected] = useState<Set<number>>(new Set());
    const [hoveredRow, setHoveredRow] = useState<number | null>(null);

    const setById = useMemo(() => new Map(sets.map((s) => [s.id, s])), [sets]);
    const assignable = useMemo(() => sets.filter((s) => s.type !== 'admin'), [sets]);

    const load = () => {
        setLoading(true);
        api.get('permission-sets/users/get')
            .then((res) => setUsers(res.data.info || []))
            .catch((error) => toast.error(apiMessage(error, 'Could not load users')))
            .finally(() => setLoading(false));
    };

    useEffect(load, []);

    // A removed user leaves the selection.
    useEffect(() => {
        setSelected((prev) => {
            const ids = new Set(users.map((u) => u.id));
            const next = new Set([...prev].filter((id) => ids.has(id)));
            return next.size === prev.size ? prev : next;
        });
    }, [users]);

    // User Access columns (penalty / geofence) and bulk actions (admin, penalty / geofence, remove account); a change to admin or an archive
    // changes the user's set or the list, so both lists reload.
    const access = useUserAccessControls(() => {
        load();
        onChanged();
    });

    // Memoised: a new array every render makes the table reset its page every render (endless re-render loop).
    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        if (!q) return users;
        return users.filter((u) => [u.name, u.trade_name, setById.get(u.permission_set_id ?? 0)?.name].some((v) => v?.toLowerCase().includes(q)));
    }, [users, search, setById]);

    // Paged like the Users screen (same footer: rows count, page size, first / previous / next / last).
    const [pagination, setPagination] = useState({pageIndex: 0, pageSize: 500});
    const table = useReactTable({
        data: filtered,
        columns: NO_COLUMNS,
        state: {pagination},
        // Page goes back to 1 on a new search (below); keep the page after an assignment.
        autoResetPageIndex: false,
        onPaginationChange: setPagination,
        getCoreRowModel: getCoreRowModel(),
        getPaginationRowModel: getPaginationRowModel(),
        getRowId: (row) => String(row.id),
    });
    const pageRows = table.getRowModel().rows.map((r) => r.original);
    const listedIds = useMemo(() => filtered.map((u) => u.id), [filtered]);
    const selectedIds = useMemo(() => [...selected], [selected]);
    const listedSelected = listedIds.filter((id) => selected.has(id)).length;
    const allListedSelected = listedIds.length > 0 && listedSelected === listedIds.length;

    // Select all: the users listed (all pages of the search).
    const toggleAll = () =>
        setSelected((prev) => {
            const next = new Set(prev);
            listedIds.forEach((id) => (allListedSelected ? next.delete(id) : next.add(id)));
            return next;
        });

    const toggleOne = (id: number) =>
        setSelected((prev) => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });

    useEffect(() => {
        setPagination((p) => ({...p, pageIndex: 0}));
    }, [search]);

    const assign = async (setId: number, userIds: number[]) => {
        setSaving(true);
        try {
            const res = await api.post('permission-sets/assign', {set_id: setId, user_ids: userIds});
            toast.success(res.data.message || 'Set assigned');
            setUsers((prev) => prev.map((u) => (userIds.includes(u.id) ? {...u, permission_set_id: setId} : u)));
            load(); // the new set changed what they have: fresh Web / App counts
            onChanged();
        } catch (error) {
            toast.error(apiMessage(error, 'Could not assign the set'));
        } finally {
            setSaving(false);
        }
    };

    // Same table as the other lists (Users, Removed users): toolbar, header / cell padding, checkbox shown on hover.
    const headCellSx = {paddingTop: '8px', paddingBottom: '8px'} as const;
    const headLabel = (label: string) => (
        <Typography variant="subtitle2" noWrap>
            {label}
        </Typography>
    );
    const columnCount = 7 + access.columnCount;

    return (
        <Box sx={{flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column'}}>
            <Stack className="list-toolbar" justifyContent="space-between" direction={{xs: 'column', sm: 'row'}} spacing={{xs: 1, sm: 2, md: 4}}>
                <Grid display="flex" gap={1} alignItems="center">
                    <TextField
                        id="search"
                        type="text"
                        size="small"
                        variant="outlined"
                        placeholder="Search..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        slotProps={{
                            input: {
                                endAdornment: (
                                    <InputAdornment position="end">
                                        <IconSearch size="16" />
                                    </InputAdornment>
                                ),
                            },
                        }}
                    />
                </Grid>

                <Stack direction="row" alignItems="center" justifyContent="flex-end" flexWrap="wrap" mb={1} mr={1} gap={1}>
                    {selected.size > 0 && access.bulkActions(selectedIds)}
                </Stack>
            </Stack>

            <Divider />

            <TableContainer sx={{flex: 1, minHeight: 0, overflowX: 'auto', overflowY: 'auto'}}>
                <Table stickyHeader aria-label="users table">
                    <TableHead>
                        <TableRow>
                            <TableCell sx={{...headCellSx, width: 30}}>
                                <Stack direction="row" alignItems="center">
                                    <CustomCheckbox
                                        className="header-checkbox"
                                        checked={allListedSelected}
                                        indeterminate={listedSelected > 0 && !allListedSelected}
                                        disabled={!listedIds.length}
                                        onChange={toggleAll}
                                    />
                                </Stack>
                            </TableCell>
                            <TableCell sx={headCellSx}>{headLabel('Name')}</TableCell>
                            <TableCell sx={headCellSx}>{headLabel('Trade')}</TableCell>
                            <TableCell sx={{...headCellSx, minWidth: 200}}>{headLabel('Permission set')}</TableCell>
                            <TableCell sx={headCellSx}>{headLabel('Web')}</TableCell>
                            <TableCell sx={headCellSx}>{headLabel('App')}</TableCell>
                            {access.header}
                            <TableCell sx={{...headCellSx, width: 120}} />
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {loading && !users.length ? (
                            <SkeletonLoader columns={Array.from({length: columnCount}, (_, i) => ({name: String(i), width: 'auto'}))} rowCount={10} />
                        ) : !filtered.length ? (
                            <TableRow>
                                <TableCell colSpan={columnCount}>
                                    <Box sx={{display: 'flex', alignItems: 'center', justifyContent: 'center', height: 'calc(50vh - 100px)'}}>
                                        <Image src="/images/no-data.png" alt="No data" style={{maxWidth: '100%', maxHeight: '100%'}} width={200} height={200} />
                                    </Box>
                                </TableCell>
                            </TableRow>
                        ) : (
                            pageRows.map((u) => {
                                const set = setById.get(u.permission_set_id ?? 0) ?? null;
                                const isChecked = selected.has(u.id);
                                const showCheckbox = isChecked || hoveredRow === u.id;
                                return (
                                    <TableRow
                                        key={u.id}
                                        hover
                                        onMouseEnter={() => setHoveredRow(u.id)}
                                        onMouseLeave={() => setHoveredRow(null)}
                                        sx={{'& > td': {padding: '8px 10px'}}}
                                    >
                                        <TableCell>
                                            <Stack direction="row" alignItems="center" sx={{pl: 1}}>
                                                <CustomCheckbox
                                                    checked={isChecked}
                                                    onChange={() => toggleOne(u.id)}
                                                    sx={{
                                                        opacity: showCheckbox ? 1 : 0,
                                                        pointerEvents: showCheckbox ? 'auto' : 'none',
                                                        transition: 'opacity 0.2s ease',
                                                    }}
                                                />
                                            </Stack>
                                        </TableCell>
                                        <TableCell>
                                            <Stack direction="row" alignItems="center" spacing={2}>
                                                <Avatar src={u.image ?? undefined} alt={u.name} sx={{width: 32, height: 32, fontSize: 12}}>
                                                    {initials(u.name)}
                                                </Avatar>
                                                <Typography
                                                    className="f-14"
                                                    color="textPrimary"
                                                    sx={{maxWidth: 190, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'}}
                                                >
                                                    {u.name}
                                                </Typography>
                                            </Stack>
                                        </TableCell>
                                        <TableCell>
                                            <Typography className="f-14" color="textPrimary">
                                                {u.trade_name ?? '-'}
                                            </Typography>
                                        </TableCell>
                                        <TableCell>
                                            {u.is_admin ? (
                                                <Tooltip title="Company admins always have the Admin set. Select the user and use Admin → Remove admin to change it.">
                                                    <Chip size="small" color="error" variant="outlined" label={set?.name ?? 'Admin'} />
                                                </Tooltip>
                                            ) : (
                                                <Select
                                                    size="small"
                                                    fullWidth
                                                    displayEmpty
                                                    value={u.permission_set_id ?? ''}
                                                    disabled={saving}
                                                    onChange={(e) => assign(Number(e.target.value), [u.id])}
                                                    inputProps={{'aria-label': `Set for ${u.name}`}}
                                                >
                                                    {!u.permission_set_id && (
                                                        <MenuItem value="" disabled>
                                                            No set
                                                        </MenuItem>
                                                    )}
                                                    {assignable.map((s) => (
                                                        <MenuItem key={s.id} value={s.id}>
                                                            {s.name}
                                                        </MenuItem>
                                                    ))}
                                                </Select>
                                            )}
                                        </TableCell>
                                        <TableCell>
                                            <Typography className="f-14" color="textPrimary">
                                                {u.web_count}
                                            </Typography>
                                        </TableCell>
                                        <TableCell>
                                            <Typography className="f-14" color="textPrimary">
                                                {u.app_count}
                                            </Typography>
                                        </TableCell>
                                        {access.rowCells(u.id)}
                                        <TableCell align="right">
                                            <Button size="small" startIcon={<IconEye size={16} />} onClick={() => setViewing(u)}>
                                                View
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                );
                            })
                        )}
                    </TableBody>
                </Table>
            </TableContainer>

            <Divider />
            <Box sx={{padding: '10px'}} flexShrink={0}>
                <TablePaginationFooter selectedCount={selected.size} table={table} totalRows={filtered.length} />
            </Box>
            <Divider />

            {access.dialogs}

            <ViewDrawer
                user={viewing}
                set={viewing ? setById.get(viewing.permission_set_id ?? 0) ?? null : null}
                onClose={() => setViewing(null)}
                onEditSet={(id) => {
                    setViewing(null);
                    onEditSet(id);
                }}
            />
        </Box>
    );
};

export default UsersTab;
