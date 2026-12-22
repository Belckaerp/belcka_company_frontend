'use client';
import React, {useCallback, useEffect, useState} from 'react';
import {
    Avatar,
    Box,
    Button,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    IconButton,
    InputAdornment,
    MenuItem,
    Stack,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    TextField,
    Typography,
} from '@mui/material';
import {IconCheck, IconChevronRight, IconClipboardCheck, IconSearch, IconX} from '@tabler/icons-react';
import {useRouter} from 'next/navigation';
import {DateTime} from 'luxon';
import toast from 'react-hot-toast';
import api from '@/utils/axios';
import {DEFAULT_PAGE_SIZE, PaginationFooter} from '@/app/components/common/TablePaginationFooter';
import HrEmployeeDrawer from '@/app/components/apps/hr-employee-drawer';

type Status = 'Pending' | 'Approved' | 'Rejected';
type Item = {
    key: string;
    source: 'leave' | 'contract';
    id: number;
    user_id: number;
    user_name: string;
    user_image: string | null;
    trade: string | null;
    type: 'Leave' | 'Contract';
    request: string;
    date: string | null;
    until: string | null;
    status: Status;
    detail: string | null;
};
type Counts = {pending: number; approved: number; rejected: number; all: number};

const STATUS_TABS = [
    {value: 'pending', label: 'Pending'},
    {value: 'approved', label: 'Approved'},
    {value: 'rejected', label: 'Rejected'},
    {value: 'all', label: 'All'},
] as const;

const BADGE: Record<Status, {bg: string; color: string}> = {
    Pending: {bg: '#fff0d4', color: '#956208'},
    Approved: {bg: '#e3f2e9', color: '#30775b'},
    Rejected: {bg: '#fae6e9', color: '#b74653'},
};

const dateText = (iso: string | null) => (iso ? DateTime.fromISO(iso).toFormat('dd LLL yyyy') : '—');
const headSx = {bgcolor: '#f3f5f6', fontSize: '0.8rem', fontWeight: 600, color: 'text.primary', whiteSpace: 'nowrap', py: 1.25} as const;
const cellSx = {fontSize: '0.85rem', py: 1} as const;

const Badge = ({status}: {status: Status}) => (
    <Box component="span" sx={{display: 'inline-flex', borderRadius: '5px', px: 1, py: 0.5, fontSize: '0.77rem', fontWeight: 600, whiteSpace: 'nowrap', bgcolor: BADGE[status].bg, color: BADGE[status].color}}>
        {status}
    </Box>
);

// HR > Approvals: leave requests and signed contracts in one inbox (new design). Approve/Reject use the existing endpoints.
const HrApprovals = () => {
    const router = useRouter();
    const [status, setStatus] = useState<(typeof STATUS_TABS)[number]['value']>('pending');
    const [type, setType] = useState('');
    const [search, setSearch] = useState('');
    const [items, setItems] = useState<Item[]>([]);
    const [counts, setCounts] = useState<Counts>({pending: 0, approved: 0, rejected: 0, all: 0});
    const [total, setTotal] = useState(0);
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(DEFAULT_PAGE_SIZE);
    const [loading, setLoading] = useState(true);
    const [review, setReview] = useState<Item | null>(null);
    const [note, setNote] = useState('');
    const [busy, setBusy] = useState(false);
    const [drawerUserId, setDrawerUserId] = useState<number | null>(null);

    const load = useCallback(() => {
        setLoading(true);
        api.get('hr-approvals/get', {params: {status, type: type || undefined, search: search.trim() || undefined, page, limit}})
            .then((res) => {
                const info = res.data?.info ?? {};
                setItems(info.items ?? []);
                setCounts(info.counts ?? {pending: 0, approved: 0, rejected: 0, all: 0});
                setTotal(Number(info.total ?? 0));
            })
            .catch(() => undefined)
            .finally(() => setLoading(false));
    }, [status, type, search, page, limit]);

    useEffect(() => {
        const timer = setTimeout(load, 250);
        return () => clearTimeout(timer);
    }, [load]);

    const openReview = (item: Item) => {
        setNote('');
        setReview(item);
    };

    const decide = async (action: 'approve' | 'reject') => {
        if (!review) return;
        if (action === 'reject' && review.source === 'contract' && !note.trim()) {
            toast.error('Please say why the contract is rejected.');
            return;
        }
        setBusy(true);
        try {
            const res =
                review.source === 'leave'
                    ? await api.post(`user-leaves/${action}`, null, {params: {user_leave_id: review.id, note: note.trim() || undefined}})
                    : await api.post(`contracts/${review.id}/${action}`, action === 'approve' ? {note: note.trim() || undefined} : {reason: note.trim()});
            toast.success(res.data?.message || (action === 'approve' ? 'Approved' : 'Rejected'));
            setReview(null);
            load();
        } catch {
            // shown by the API interceptor
        } finally {
            setBusy(false);
        }
    };

    return (
        <Box sx={{height: 'calc(100vh - var(--page-offset, 100px))', display: 'flex', flexDirection: 'column', overflow: 'hidden'}}>
            <Stack direction="row" alignItems="center" justifyContent="space-between" gap={1.5} flexWrap="wrap" sx={{px: 2.4, py: 2.1, borderBottom: 1, borderColor: 'divider'}}>
                <Box>
                    <Typography sx={{fontSize: '1.25rem', fontWeight: 600, letterSpacing: '-0.25px', mb: 0.5}}>HR approvals</Typography>
                    <Typography sx={{fontSize: '0.86rem', color: 'text.secondary'}}>Leave requests and signed contracts waiting for review</Typography>
                </Box>
                <Stack direction="row" alignItems="center" gap={0.9} sx={{fontSize: '0.83rem', color: 'primary.main', px: 1.4, py: 0.9, bgcolor: 'primary.light', borderRadius: '8px'}}>
                    <IconClipboardCheck size={17} /> {counts.pending} pending
                </Stack>
            </Stack>

            <Stack direction="row" gap={0.9} sx={{px: 2, py: 1.1, borderBottom: 1, borderColor: 'divider'}}>
                {STATUS_TABS.map((t) => {
                    const active = status === t.value;
                    return (
                        <Button
                            key={t.value}
                            role="tab"
                            aria-selected={active}
                            onClick={() => (setStatus(t.value), setPage(1))}
                            disableRipple
                            sx={{textTransform: 'none', px: 1.75, py: 1, borderRadius: '7px', fontSize: '0.9rem', gap: 0.75, fontWeight: active ? 500 : 400, color: active ? 'primary.main' : 'text.secondary', bgcolor: active ? 'primary.light' : 'transparent'}}
                        >
                            {t.label}
                            <Box component="span" sx={{bgcolor: 'rgba(30, 77, 183, 0.08)', borderRadius: '20px', px: 0.9, py: '1px', fontSize: '0.8rem', color: 'primary.main'}}>
                                {counts[t.value]}
                            </Box>
                        </Button>
                    );
                })}
            </Stack>

            <Stack direction="row" alignItems="center" gap={1} flexWrap="wrap" sx={{px: 2, py: 1.25, borderBottom: 1, borderColor: 'divider'}}>
                <TextField
                    size="small"
                    placeholder="Search employee or request"
                    value={search}
                    onChange={(e) => (setSearch(e.target.value), setPage(1))}
                    sx={{width: 260}}
                    InputProps={{startAdornment: <InputAdornment position="start"><IconSearch size={17} /></InputAdornment>}}
                />
                <TextField select size="small" value={type} onChange={(e) => (setType(e.target.value), setPage(1))} sx={{minWidth: 150}} SelectProps={{displayEmpty: true}} inputProps={{'aria-label': 'Request type'}}>
                    <MenuItem value="">All types</MenuItem>
                    <MenuItem value="leave">Leave</MenuItem>
                    <MenuItem value="contract">Contract</MenuItem>
                </TextField>
            </Stack>

            <TableContainer sx={{flex: 1, minHeight: 0, overflow: 'auto'}}>
                <Table stickyHeader size="small">
                    <TableHead>
                        <TableRow>
                            {['Employee', 'Module', 'Type', 'Request', 'Date', 'Until', 'Status', 'Action'].map((h) => (
                                <TableCell key={h} sx={headSx}>
                                    {h}
                                </TableCell>
                            ))}
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {!loading && items.length === 0 && (
                            <TableRow>
                                <TableCell colSpan={8} align="center" sx={{py: 6, color: 'text.secondary'}}>
                                    No matching requests
                                </TableCell>
                            </TableRow>
                        )}
                        {items.map((item) => (
                            <TableRow key={item.key} hover sx={{cursor: 'pointer'}} onClick={() => openReview(item)}>
                                <TableCell sx={cellSx}>
                                    <Stack
                                        direction="row"
                                        alignItems="center"
                                        gap={1.25}
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            setDrawerUserId(item.user_id);
                                        }}
                                        sx={{'&:hover .appr-name': {color: 'primary.main'}}}
                                    >
                                        <Avatar src={item.user_image ?? undefined} sx={{width: 30, height: 30, fontSize: '0.85rem', bgcolor: '#777e89'}}>
                                            {item.user_name.charAt(0)}
                                        </Avatar>
                                        <Box sx={{minWidth: 0}}>
                                            <Typography className="appr-name" noWrap sx={{fontSize: '0.86rem', fontWeight: 500}}>
                                                {item.user_name}
                                            </Typography>
                                            <Typography noWrap sx={{fontSize: '0.75rem', color: 'text.secondary'}}>
                                                {item.trade || 'Employee'}
                                            </Typography>
                                        </Box>
                                    </Stack>
                                </TableCell>
                                <TableCell sx={cellSx}>HR</TableCell>
                                <TableCell sx={cellSx}>{item.type}</TableCell>
                                <TableCell sx={cellSx}>{item.request}</TableCell>
                                <TableCell sx={cellSx}>{dateText(item.date)}</TableCell>
                                <TableCell sx={cellSx}>{dateText(item.until)}</TableCell>
                                <TableCell sx={cellSx}>
                                    <Badge status={item.status} />
                                </TableCell>
                                <TableCell sx={cellSx}>
                                    <Button size="small" endIcon={<IconChevronRight size={14} />} onClick={(e) => (e.stopPropagation(), openReview(item))} sx={{textTransform: 'none', minWidth: 0, px: 0.5}}>
                                        {item.status === 'Pending' ? 'Review' : 'View'}
                                    </Button>
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </TableContainer>

            {/* page is 1-based here; the shared footer is 0-based. */}
            <PaginationFooter
                page={page - 1}
                pageSize={limit}
                totalRows={total}
                onPageChange={(p) => setPage(p + 1)}
                onPageSizeChange={(n) => (setLimit(n), setPage(1))}
                sx={{borderTop: 1, borderColor: 'divider'}}
            />

            <Dialog open={Boolean(review)} onClose={() => !busy && setReview(null)} fullWidth maxWidth="sm">
                <DialogTitle sx={{display: 'flex', alignItems: 'center', justifyContent: 'space-between'}}>
                    Review request
                    <IconButton size="small" onClick={() => setReview(null)} aria-label="Close">
                        <IconX size={18} />
                    </IconButton>
                </DialogTitle>
                {review && (
                    <DialogContent>
                        <Box component="dl" sx={{display: 'grid', gridTemplateColumns: '120px 1fr', rowGap: 1.25, columnGap: 2, m: 0, fontSize: '0.88rem', '& dt': {color: 'text.secondary'}, '& dd': {m: 0}}}>
                            <dt>Employee</dt>
                            <dd>{review.user_name}</dd>
                            <dt>Module</dt>
                            <dd>HR</dd>
                            <dt>Type</dt>
                            <dd>{review.type}</dd>
                            <dt>Request</dt>
                            <dd>{review.request}</dd>
                            <dt>{review.source === 'contract' ? 'Signed' : 'From'}</dt>
                            <dd>{dateText(review.date)}</dd>
                            <dt>{review.source === 'contract' ? 'Expires' : 'Until'}</dt>
                            <dd>{dateText(review.until)}</dd>
                            <dt>Status</dt>
                            <dd>
                                <Badge status={review.status} />
                            </dd>
                            <dt>Details</dt>
                            <dd>{review.detail || '—'}</dd>
                        </Box>
                        {review.status === 'Pending' && (
                            <TextField
                                fullWidth
                                multiline
                                minRows={2}
                                sx={{mt: 2}}
                                label={review.source === 'contract' ? 'Note (required to reject)' : 'Note (optional)'}
                                value={note}
                                onChange={(e) => setNote(e.target.value)}
                            />
                        )}
                    </DialogContent>
                )}
                <DialogActions>
                    {review?.status === 'Pending' ? (
                        <>
                            <Button variant="outlined" color="error" startIcon={<IconX size={15} />} disabled={busy} onClick={() => decide('reject')}>
                                Reject
                            </Button>
                            <Button variant="contained" startIcon={<IconCheck size={16} />} disabled={busy} onClick={() => decide('approve')}>
                                Approve
                            </Button>
                        </>
                    ) : (
                        <Button variant="outlined" onClick={() => setReview(null)}>
                            Close
                        </Button>
                    )}
                </DialogActions>
            </Dialog>

            <HrEmployeeDrawer userId={drawerUserId} onClose={() => setDrawerUserId(null)} onChanged={load} />
        </Box>
    );
};

export default HrApprovals;
