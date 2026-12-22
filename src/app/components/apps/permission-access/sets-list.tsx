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
    LinearProgress,
    ListItemIcon,
    Menu,
    MenuItem,
    Stack,
    TextField,
    Tooltip,
    Typography,
} from '@mui/material';
import {IconChevronRight, IconCopy, IconDotsVertical, IconShieldLock, IconTrash} from '@tabler/icons-react';
import toast from 'react-hot-toast';
import api from '@/utils/axios';
import {actionSx, pillSx, subLineSx} from '@/app/components/apps/surveys/shared/listStyle';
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

// Tiny soft pill next to the user count (Admins / Default).
const badgeSx = (tone: 'amber' | 'green') => ({...pillSx(tone), px: '6px', py: '1px', fontSize: '0.7rem'});

// Permission Sets as the client's navigation cards: icon, name, chevron. Click opens the editor;
// the ⋮ menu keeps Copy and Delete (not in the design). "New set" is in the page heading.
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

    return (
        <Box>
            {loading && !sets.length ? (
                <LinearProgress />
            ) : (
                <Box
                    sx={{
                        display: 'grid',
                        gap: '10px',
                        p: {xs: '10px', sm: '17px'},
                        alignContent: 'start',
                        gridTemplateColumns: {xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(3, 1fr)', lg: 'repeat(4, 1fr)'},
                    }}
                >
                    {sets.map((s) => (
                        <Box
                            key={s.id}
                            role="button"
                            tabIndex={0}
                            title={s.description || undefined}
                            onClick={() => onOpen(s.id)}
                            onKeyDown={(e) => {
                                if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
                                    e.preventDefault();
                                    onOpen(s.id);
                                }
                            }}
                            sx={{
                                minHeight: 84,
                                p: '17px 14px',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '12px',
                                border: '1px solid #e0e3e6',
                                borderRadius: '10px',
                                bgcolor: '#fff',
                                cursor: 'pointer',
                                transition: 'border-color .15s',
                                '&:hover, &:focus-visible': {borderColor: 'primary.main', bgcolor: 'primary.light', outline: 'none'},
                            }}
                        >
                            <Box
                                sx={{
                                    width: 32,
                                    height: 32,
                                    flexShrink: 0,
                                    borderRadius: '8px',
                                    bgcolor: 'primary.light',
                                    color: 'primary.main',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                }}
                            >
                                <IconShieldLock size={18} />
                            </Box>
                            <Box sx={{flex: 1, minWidth: 0}}>
                                <Typography sx={{fontSize: '.875rem', fontWeight: 500, lineHeight: 1.4, color: '#11142d', wordBreak: 'break-word'}}>{s.name}</Typography>
                                <Stack direction="row" alignItems="center" gap="6px" flexWrap="wrap" sx={subLineSx}>
                                    <span>
                                        {s.user_count} user{s.user_count === 1 ? '' : 's'}
                                    </span>
                                    {s.is_locked && <Box component="span" sx={badgeSx('amber')}>Admins</Box>}
                                    {s.is_default && <Box component="span" sx={badgeSx('green')}>Default</Box>}
                                </Stack>
                            </Box>
                            <IconButton
                                size="small"
                                aria-label={`More actions for ${s.name}`}
                                onClick={(e) => {
                                    // The card itself opens the editor.
                                    e.stopPropagation();
                                    setMenu({anchor: e.currentTarget, set: s});
                                }}
                                onKeyDown={(e) => e.stopPropagation()}
                                sx={actionSx}
                            >
                                <IconDotsVertical size={17} />
                            </IconButton>
                            <Box sx={{display: 'flex', color: '#a2a5aa', flexShrink: 0}}>
                                <IconChevronRight size={17} />
                            </Box>
                        </Box>
                    ))}
                </Box>
            )}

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
