'use client';
import React, {useCallback, useEffect, useState} from 'react';
import {Avatar, Box, Button, InputAdornment, MenuItem, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography} from '@mui/material';
import {IconChevronRight, IconExternalLink, IconFileText, IconPlus, IconSearch} from '@tabler/icons-react';
import {useRouter} from 'next/navigation';
import {useSession} from 'next-auth/react';
import {User} from 'next-auth';
import toast from 'react-hot-toast';
import api from '@/utils/axios';
import {DEFAULT_PAGE_SIZE, PaginationFooter} from '@/app/components/common/TablePaginationFooter';
import IOSSwitch from '@/app/components/common/IOSSwitch';
import HrEmployeeDrawer from '@/app/components/apps/hr-employee-drawer';
import {ContractTemplateRow} from '@/app/components/apps/contracts/contracts-api';

type Overview = {waiting_to_sign: number; awaiting_approval: number};
type EmployeeContract = {
    id: number;
    user_id: number;
    user_name: string | null;
    user_thumb_image: string | null;
    template_title: string | null;
    signed_at: string | null;
    expires_at: string | null;
    status: 'Waiting to sign' | 'Pending approval' | 'Approved' | 'Rejected';
};

const STATUS_OPTIONS = [
    {value: '', label: 'All statuses'},
    {value: 'waiting', label: 'Waiting to sign'},
    {value: 'pending', label: 'Pending approval'},
    {value: 'approved', label: 'Approved'},
    {value: 'rejected', label: 'Rejected'},
];

const BADGE: Record<string, {bg: string; color: string}> = {
    Approved: {bg: '#e3f2e9', color: '#30775b'},
    'Pending approval': {bg: '#fff0d4', color: '#956208'},
    'Waiting to sign': {bg: '#fff0d4', color: '#956208'},
    Rejected: {bg: '#fae6e9', color: '#b74653'},
};

const Badge = ({status}: {status: string}) => {
    const tone = BADGE[status] ?? {bg: '#e5edfb', color: '#315a9b'};
    return (
        <Box component="span" sx={{display: 'inline-flex', borderRadius: '5px', px: 1, py: 0.5, fontSize: '0.77rem', fontWeight: 600, whiteSpace: 'nowrap', bgcolor: tone.bg, color: tone.color}}>
            {status}
        </Box>
    );
};

const Progress = ({value, total}: {value: number; total: number}) => (
    <Stack direction="row" alignItems="center" gap={1.1} sx={{minWidth: 110, fontSize: '0.78rem', color: 'text.secondary'}}>
        <Box sx={{flex: 1, height: 7, borderRadius: '6px', bgcolor: '#e5e8eb', overflow: 'hidden', minWidth: 48}}>
            <Box sx={{height: '100%', width: `${total ? (value / total) * 100 : 0}%`, bgcolor: 'primary.main', borderRadius: '6px'}} />
        </Box>
        {value}/{total}
    </Stack>
);

const headSx = {bgcolor: '#f3f5f6', fontSize: '0.8rem', fontWeight: 600, color: 'text.primary', whiteSpace: 'nowrap', py: 1.25} as const;
const cellSx = {fontSize: '0.85rem', py: 1} as const;

// HR > Documents & Contracts > Contracts: templates and every employee's contract, as in the new design.
const ContractsPanel = () => {
    const router = useRouter();
    const session = useSession();
    const user = session.data?.user as User & {company_id?: number | null};
    const companyId = Number(user?.company_id) || 0;

    const [overview, setOverview] = useState<Overview | null>(null);
    const [approvedCount, setApprovedCount] = useState(0);
    const [templates, setTemplates] = useState<ContractTemplateRow[]>([]);
    const [view, setView] = useState<'templates' | 'employees'>('templates');
    const [search, setSearch] = useState('');
    const [status, setStatus] = useState('');
    const [contracts, setContracts] = useState<EmployeeContract[]>([]);
    const [total, setTotal] = useState(0);
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(DEFAULT_PAGE_SIZE);
    const [loading, setLoading] = useState(true);
    const [drawerUserId, setDrawerUserId] = useState<number | null>(null);

    useEffect(() => {
        if (!companyId) return;
        const params = {company_id: companyId};
        Promise.all([
            api.get('contracts/overview', {params}),
            api.get('contracts/templates', {params}),
            // overview.signed_valid also counts signed copies still awaiting approval; this card is approved only.
            api.get('contracts/employee-contracts', {params: {...params, status: 'approved', limit: 1}}),
        ])
            .then(([o, t, a]) => {
                setOverview(o.data?.info ?? null);
                setTemplates(Array.isArray(t.data?.info) ? t.data.info : []);
                setApprovedCount(Number(a.data?.info?.total ?? 0));
            })
            .catch(() => undefined)
            .finally(() => setLoading(false));
    }, [companyId]);

    const loadContracts = useCallback(() => {
        if (!companyId || view !== 'employees') return;
        api.get('contracts/employee-contracts', {params: {company_id: companyId, search: search.trim() || undefined, status: status || undefined, page, limit}})
            .then((res) => {
                setContracts(res.data?.info?.items ?? []);
                setTotal(Number(res.data?.info?.total ?? 0));
            })
            .catch(() => undefined);
    }, [companyId, view, search, status, page, limit]);

    useEffect(() => {
        const timer = setTimeout(loadContracts, 250);
        return () => clearTimeout(timer);
    }, [loadContracts]);

    const toggleRequired = async (t: ContractTemplateRow, isRequired: boolean) => {
        setTemplates((rows) => rows.map((row) => (row.id === t.id ? {...row, is_required: isRequired} : row)));
        try {
            await api.post(`contracts/templates/${t.id}/update`, {is_required: isRequired});
            toast.success(isRequired ? 'Users must now sign this contract before they can start work.' : 'Users are asked to sign, but can start work without it.');
        } catch {
            setTemplates((rows) => rows.map((row) => (row.id === t.id ? {...row, is_required: !isRequired} : row)));
        }
    };

    const term = search.trim().toLowerCase();
    const shownTemplates = templates.filter((t) => !term || `${t.title} ${t.groups.map((g) => g.name).join(' ')}`.toLowerCase().includes(term));
    const pagedTemplates = shownTemplates.slice((page - 1) * limit, page * limit);

    const metrics = [
        {label: 'Signed and approved', value: approvedCount},
        {label: 'Waiting to sign', value: overview?.waiting_to_sign ?? 0},
        {label: 'Pending approval', value: overview?.awaiting_approval ?? 0},
        {label: 'Contract templates', value: templates.length},
    ];

    return (
        <Box sx={{display: 'flex', flexDirection: 'column', minHeight: 0, flex: 1}}>
            <Stack direction="row" gap={1.5} flexWrap="wrap" sx={{px: 2, py: 1.6, borderBottom: 1, borderColor: 'divider'}}>
                {metrics.map((m) => (
                    <Box key={m.label} sx={{flex: 1, minWidth: 125, border: 1, borderColor: 'divider', borderRadius: '8px', px: 1.6, py: 1.25, display: 'flex', flexDirection: 'column', gap: 0.6}}>
                        <Typography sx={{fontSize: '0.8rem', color: 'text.secondary'}}>{m.label}</Typography>
                        <Typography sx={{fontSize: '1.35rem', fontWeight: 500, lineHeight: 1.2}}>{m.value}</Typography>
                    </Box>
                ))}
            </Stack>

            <Stack direction="row" alignItems="center" gap={1} flexWrap="wrap" sx={{px: 2, py: 1.25, borderBottom: 1, borderColor: 'divider'}}>
                <Stack direction="row" role="tablist" sx={{p: '3px', gap: '2px', border: 1, borderColor: 'divider', borderRadius: '8px'}}>
                    {([
                        {value: 'templates', label: 'Templates'},
                        {value: 'employees', label: 'Employee contracts'},
                    ] as const).map((item) => (
                        <Button
                            key={item.value}
                            role="tab"
                            aria-selected={view === item.value}
                            onClick={() => {
                                setView(item.value);
                                setSearch('');
                                setStatus('');
                                setPage(1);
                            }}
                            disableRipple
                            sx={{textTransform: 'none', minWidth: 0, px: 1.25, py: 0.4, borderRadius: '5px', fontSize: '0.82rem', fontWeight: view === item.value ? 500 : 400, color: view === item.value ? 'primary.main' : 'text.secondary', bgcolor: view === item.value ? 'primary.light' : 'transparent'}}
                        >
                            {item.label}
                        </Button>
                    ))}
                </Stack>
                <TextField
                    size="small"
                    placeholder="Search..."
                    value={search}
                    onChange={(e) => (setSearch(e.target.value), setPage(1))}
                    sx={{width: 240}}
                    InputProps={{startAdornment: <InputAdornment position="start"><IconSearch size={17} /></InputAdornment>}}
                />
                {view === 'employees' && (
                    <TextField select size="small" value={status} onChange={(e) => (setStatus(e.target.value), setPage(1))} sx={{minWidth: 160}} SelectProps={{displayEmpty: true}} inputProps={{'aria-label': 'Contract status'}}>
                        {STATUS_OPTIONS.map((o) => (
                            <MenuItem key={o.value} value={o.value}>
                                {o.label}
                            </MenuItem>
                        ))}
                    </TextField>
                )}
                <Box sx={{flex: 1}} />
                <Button variant="outlined" onClick={() => router.push('/apps/contract-approvals')} sx={{textTransform: 'none'}}>
                    Open approvals
                </Button>
                <Button variant="contained" startIcon={<IconPlus size={16} />} onClick={() => router.push('/apps/contracts/templates/new')} sx={{textTransform: 'none'}}>
                    New template
                </Button>
            </Stack>

            <TableContainer sx={{flex: 1, minHeight: 0, overflow: 'auto'}}>
                <Table stickyHeader size="small">
                    {view === 'templates' ? (
                        <>
                            <TableHead>
                                <TableRow>
                                    {['Template', 'Groups', 'Version', 'Signed', 'Last published', 'Required to start work', 'Action'].map((h) => (
                                        <TableCell key={h} sx={headSx}>
                                            {h}
                                        </TableCell>
                                    ))}
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {!loading && shownTemplates.length === 0 && (
                                    <TableRow>
                                        <TableCell colSpan={7} align="center" sx={{py: 6, color: 'text.secondary'}}>
                                            No contract templates
                                        </TableCell>
                                    </TableRow>
                                )}
                                {pagedTemplates.map((t) => (
                                    <TableRow key={t.id} hover>
                                        <TableCell sx={cellSx}>
                                            <Button
                                                startIcon={<IconFileText size={17} />}
                                                onClick={() => router.push(`/apps/contracts/templates/${t.id}`)}
                                                sx={{textTransform: 'none', p: 0, minWidth: 0, fontWeight: 500, justifyContent: 'flex-start'}}
                                            >
                                                {t.title}
                                            </Button>
                                        </TableCell>
                                        <TableCell sx={cellSx}>{t.groups.length ? t.groups.map((g) => g.name).join(', ') : '—'}</TableCell>
                                        <TableCell sx={cellSx}>{t.latest_version ? `v${t.latest_version.version_no}` : 'Draft'}</TableCell>
                                        <TableCell sx={cellSx}>
                                            <Progress value={t.signed_count} total={t.signed_count + t.pending_count} />
                                        </TableCell>
                                        <TableCell sx={cellSx}>{t.latest_version?.published_at ?? '—'}</TableCell>
                                        <TableCell sx={cellSx}>
                                            <IOSSwitch checked={Boolean(t.is_required)} onChange={(e) => toggleRequired(t, e.target.checked)} inputProps={{'aria-label': `Required to start work: ${t.title}`}} />
                                        </TableCell>
                                        <TableCell sx={cellSx}>
                                            <Button size="small" endIcon={<IconChevronRight size={16} />} onClick={() => router.push(`/apps/contracts/templates/${t.id}`)} sx={{textTransform: 'none', minWidth: 0, px: 0.5}}>
                                                Edit
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </>
                    ) : (
                        <>
                            <TableHead>
                                <TableRow>
                                    {['Employee', 'Contract', 'Signed', 'Expires', 'Status', 'Action'].map((h) => (
                                        <TableCell key={h} sx={headSx}>
                                            {h}
                                        </TableCell>
                                    ))}
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {contracts.length === 0 && (
                                    <TableRow>
                                        <TableCell colSpan={6} align="center" sx={{py: 6, color: 'text.secondary'}}>
                                            No employee contracts
                                        </TableCell>
                                    </TableRow>
                                )}
                                {contracts.map((c) => (
                                    <TableRow key={c.id} hover>
                                        <TableCell sx={cellSx}>
                                            <Stack direction="row" alignItems="center" gap={1.1}>
                                                <Avatar src={c.user_thumb_image ?? undefined} sx={{width: 28, height: 28, fontSize: '0.8rem'}}>
                                                    {(c.user_name ?? '?').charAt(0)}
                                                </Avatar>
                                                <Typography sx={{fontSize: '0.86rem', fontWeight: 500}}>{c.user_name ?? '—'}</Typography>
                                            </Stack>
                                        </TableCell>
                                        <TableCell sx={cellSx}>{c.template_title ?? '—'}</TableCell>
                                        <TableCell sx={cellSx}>{c.signed_at ?? '—'}</TableCell>
                                        <TableCell sx={cellSx}>{c.expires_at ?? '—'}</TableCell>
                                        <TableCell sx={cellSx}>
                                            <Badge status={c.status} />
                                        </TableCell>
                                        <TableCell sx={cellSx}>
                                            <Button size="small" endIcon={<IconExternalLink size={14} />} onClick={() => setDrawerUserId(c.user_id)} sx={{textTransform: 'none', minWidth: 0, px: 0.5}}>
                                                View
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </>
                    )}
                </Table>
            </TableContainer>

            {/* page is 1-based here; the shared footer is 0-based. Templates are paged on the client, employee contracts by the API. */}
            <PaginationFooter
                page={page - 1}
                pageSize={limit}
                totalRows={view === 'templates' ? shownTemplates.length : total}
                onPageChange={(p) => setPage(p + 1)}
                onPageSizeChange={(n) => (setLimit(n), setPage(1))}
                sx={{borderTop: 1, borderColor: 'divider'}}
            />

            <HrEmployeeDrawer userId={drawerUserId} onClose={() => setDrawerUserId(null)} onChanged={loadContracts} />
        </Box>
    );
};

export default ContractsPanel;
