'use client';
import React, {useState} from 'react';
import {
    Alert,
    Box,
    Button,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    IconButton,
    ListItemIcon,
    Menu,
    MenuItem,
    Stack,
    TextField,
    Tooltip,
    Typography,
} from '@mui/material';
import {createColumnHelper, getCoreRowModel, useReactTable} from '@tanstack/react-table';
import {IconCopy, IconDotsVertical, IconPencil, IconShieldLock, IconTrash} from '@tabler/icons-react';
import toast from 'react-hot-toast';
import api from '@/utils/axios';
import InventoryTable from '@/app/components/apps/inventory-new/shared/InventoryTable';
import {actionSx, pillSx, subLineSx, tableHeadSx} from '@/app/components/apps/surveys/shared/listStyle';
import {apiMessage, SetSummary} from './lib';

/** New empty set, or copy of one set. Opens the editor when created. */
export const CopySetDialog = ({
    open,
    source,
    onClose,
    onCreated,
}: {
    open: boolean;
    source: SetSummary | null;
    onClose: () => void;
    onCreated: (id: number) => void;
}) => {
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [saving, setSaving] = useState(false);

    React.useEffect(() => {
        if (open) {
            setName(source ? `${source.name} copy` : '');
            setDescription('');
        }
    }, [open, source]);

    const create = async () => {
        if (!name.trim()) {
            toast.error('Enter a set name');
            return;
        }
        setSaving(true);
        try {
            const copyFrom = source ? source.id : null;
            const res = await api.post('permission-sets/create', {name: name.trim(), description: description.trim() || null, copy_from_id: copyFrom});
            toast.success(res.data.message || 'Set created');
            onCreated(res.data.info.id);
        } catch (error) {
            toast.error(apiMessage(error, 'Could not create the set'));
        } finally {
            setSaving(false);
        }
    };

    return (
        <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
            <DialogTitle>{source ? `Copy “${source.name}”` : 'New permission set'}</DialogTitle>
            <DialogContent>
                <Typography variant="body2" color="text.secondary" mb={2}>
                    {source
                        ? `The new set starts with the same Web (${source.web_count}) and App (${source.app_count}) permissions. You can change them on the next screen.`
                        : 'The new set starts with no permissions. You can turn them on on the next screen.'}
                </Typography>
                <Stack gap={2}>
                    <TextField size="small" label="Set name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Site Supervisor" autoFocus />
                    <TextField size="small" label="Description" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Who is this set for?" />
                </Stack>
            </DialogContent>
            <DialogActions sx={{px: 3, pb: 2}}>
                <Button color="inherit" onClick={onClose}>
                    Cancel
                </Button>
                <Button variant="contained" onClick={create} disabled={saving}>
                    Create and edit
                </Button>
            </DialogActions>
        </Dialog>
    );
};

const DeleteSetDialog = ({set, sets, onClose, onDeleted}: {set: SetSummary | null; sets: SetSummary[]; onClose: () => void; onDeleted: () => void}) => {
    const targets = sets.filter((s) => s.id !== set?.id && s.type !== 'admin');
    // 0 = no set: the users keep the permissions they have now
    const [moveTo, setMoveTo] = useState<number>(0);
    const [saving, setSaving] = useState(false);

    React.useEffect(() => {
        setMoveTo(targets.find((s) => s.is_default)?.id ?? 0);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [set?.id]);

    const remove = async () => {
        if (!set) return;
        setSaving(true);
        try {
            const res = await api.post('permission-sets/delete', {id: set.id, move_to_set_id: set.user_count && moveTo ? moveTo : null});
            toast.success(res.data.message || 'Set deleted');
            onDeleted();
        } catch (error) {
            toast.error(apiMessage(error, 'Could not delete the set'));
        } finally {
            setSaving(false);
        }
    };

    return (
        <Dialog open={!!set} onClose={onClose} maxWidth="xs" fullWidth>
            <DialogTitle>Delete “{set?.name}”?</DialogTitle>
            <DialogContent>
                {set?.user_count ? (
                    <Stack gap={2}>
                        <Alert severity="warning">
                            {set.user_count} user{set.user_count > 1 ? 's are' : ' is'} on this set. Choose where to move them.
                        </Alert>
                        <TextField select size="small" label="Move users to" value={moveTo} onChange={(e) => setMoveTo(Number(e.target.value))}>
                            <MenuItem value={0}>No set (keep their current permissions)</MenuItem>
                            {targets.map((s) => (
                                <MenuItem key={s.id} value={s.id}>
                                    {s.name}
                                </MenuItem>
                            ))}
                        </TextField>
                    </Stack>
                ) : (
                    <Typography variant="body2">No users are on this set.</Typography>
                )}
            </DialogContent>
            <DialogActions sx={{px: 3, pb: 2}}>
                <Button color="inherit" onClick={onClose}>
                    Cancel
                </Button>
                <Button color="error" variant="contained" onClick={remove} disabled={saving}>
                    Delete set
                </Button>
            </DialogActions>
        </Dialog>
    );
};

// Tiny soft pill next to the set name (Admins / Default).
const badgeSx = (tone: 'amber' | 'green') => ({...pillSx(tone), px: '6px', py: '1px', fontSize: '0.7rem'});

const columnHelper = createColumnHelper<SetSummary>();
const cellSx = {fontSize: '.875rem', color: '#11142d'};

// Permission Sets as a list (Name | Users | Web | App | Actions). Click a row (or Edit) to open the editor;
// the ⋮ menu keeps Copy and Delete. "New set" is in the page heading.
const SetsList = ({sets, loading, onOpen, onChanged}: {sets: SetSummary[]; loading: boolean; onOpen: (id: number) => void; onChanged: () => void}) => {
    const [copyOpen, setCopyOpen] = useState(false);
    const [copySource, setCopySource] = useState<SetSummary | null>(null);
    const [deleting, setDeleting] = useState<SetSummary | null>(null);
    const [menu, setMenu] = useState<{anchor: HTMLElement; set: SetSummary} | null>(null);

    const openCopy = (source: SetSummary | null) => {
        setCopySource(source);
        setCopyOpen(true);
    };

    const menuSet = menu?.set;

    const columns = [
        columnHelper.accessor('name', {
            id: 'name',
            header: () => 'Name',
            meta: {width: 300},
            cell: ({row}) => {
                const s = row.original;
                return (
                    <Stack direction="row" alignItems="center" gap="10px" sx={{minWidth: 0}}>
                        <Box
                            sx={{
                                width: 28,
                                height: 28,
                                flexShrink: 0,
                                borderRadius: '8px',
                                bgcolor: 'primary.light',
                                color: 'primary.main',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                            }}
                        >
                            <IconShieldLock size={16} />
                        </Box>
                        <Box sx={{minWidth: 0}}>
                            <Stack direction="row" alignItems="center" gap="6px" flexWrap="wrap">
                                <Box component="span" sx={{...cellSx, fontWeight: 500}}>
                                    {s.name}
                                </Box>
                                {s.is_locked && <Box component="span" sx={badgeSx('amber')}>Admins</Box>}
                                {s.is_default && <Box component="span" sx={badgeSx('green')}>Default</Box>}
                            </Stack>
                            {s.description && (
                                <Box sx={{...subLineSx, maxWidth: 240, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap'}}>{s.description}</Box>
                            )}
                        </Box>
                    </Stack>
                );
            },
        }),
        columnHelper.accessor('user_count', {
            id: 'users',
            header: () => 'Users',
            meta: {width: 90},
            cell: ({row}) => <Box component="span" sx={cellSx}>{row.original.user_count}</Box>,
        }),
        columnHelper.accessor('web_count', {
            id: 'web',
            header: () => 'Web',
            meta: {width: 90},
            cell: ({row}) => (
                <Box component="span" sx={cellSx} title={`${row.original.web_count} of ${row.original.web_total} Web permissions assigned`}>
                    {row.original.web_count}
                    <Box component="span" sx={{color: '#777e89'}}> / {row.original.web_total}</Box>
                </Box>
            ),
        }),
        columnHelper.accessor('app_count', {
            id: 'app',
            header: () => 'App',
            meta: {width: 90},
            cell: ({row}) => (
                <Box component="span" sx={cellSx} title={`${row.original.app_count} of ${row.original.app_total} App permissions assigned`}>
                    {row.original.app_count}
                    <Box component="span" sx={{color: '#777e89'}}> / {row.original.app_total}</Box>
                </Box>
            ),
        }),
        columnHelper.display({
            id: 'actions',
            header: () => 'Actions',
            // takes the rest of the row, so every column sits on the left with no gaps between them
            meta: {width: 'auto'},
            cell: ({row}) => (
                <Stack direction="row" gap="1px">
                    <Tooltip title="Edit">
                        <IconButton aria-label={`Edit ${row.original.name}`} onClick={() => onOpen(row.original.id)} sx={actionSx}>
                            <IconPencil size={15} />
                        </IconButton>
                    </Tooltip>
                    <IconButton aria-label={`More actions for ${row.original.name}`} onClick={(e) => setMenu({anchor: e.currentTarget, set: row.original})} sx={actionSx}>
                        <IconDotsVertical size={17} />
                    </IconButton>
                </Stack>
            ),
        }),
    ];

    const table = useReactTable({
        data: sets,
        columns,
        getCoreRowModel: getCoreRowModel(),
        getRowId: (r) => String(r.id),
    });

    return (
        <Box sx={{display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0}}>
            <Box
                sx={{
                    display: 'flex',
                    flexDirection: 'column',
                    flex: 1,
                    minHeight: 130,
                    '& .MuiTableCell-root': {px: '12px'},
                    '& table': {minWidth: 560},
                    ...tableHeadSx,
                }}
            >
                <InventoryTable table={table} loading={loading && !sets.length} rowCount={sets.length} onRowClick={(row: SetSummary) => onOpen(row.id)} />
            </Box>

            <Menu
                anchorEl={menu?.anchor}
                open={!!menu}
                onClose={() => setMenu(null)}
                anchorOrigin={{vertical: 'bottom', horizontal: 'right'}}
                transformOrigin={{vertical: 'top', horizontal: 'right'}}
            >
                <MenuItem
                    onClick={() => {
                        setMenu(null);
                        if (menuSet) openCopy(menuSet);
                    }}
                >
                    <ListItemIcon>
                        <IconCopy size={16} />
                    </ListItemIcon>
                    Copy
                </MenuItem>
                {/* The default set stays: another set has to be made the default before it can go. */}
                <Tooltip
                    placement="left"
                    title={menuSet && !menuSet.is_locked && menuSet.is_default ? 'This set is the default for new users. Make another set the default first.' : ''}
                >
                    <span>
                        <MenuItem
                            disabled={!menuSet || menuSet.is_locked || menuSet.is_default}
                            onClick={() => {
                                setMenu(null);
                                if (menuSet) setDeleting(menuSet);
                            }}
                            sx={{color: '#b74653'}}
                        >
                            <ListItemIcon sx={{color: 'inherit'}}>
                                <IconTrash size={16} />
                            </ListItemIcon>
                            Delete
                        </MenuItem>
                    </span>
                </Tooltip>
            </Menu>

            <CopySetDialog
                open={copyOpen}
                source={copySource}
                onClose={() => setCopyOpen(false)}
                onCreated={(id) => {
                    setCopyOpen(false);
                    onChanged();
                    onOpen(id);
                }}
            />
            <DeleteSetDialog
                set={deleting}
                sets={sets}
                onClose={() => setDeleting(null)}
                onDeleted={() => {
                    setDeleting(null);
                    onChanged();
                }}
            />
        </Box>
    );
};

export default SetsList;
