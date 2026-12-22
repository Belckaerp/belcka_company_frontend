'use client';
import React, {useEffect, useState} from 'react';
import {Avatar, Box, Button, Stack, Typography} from '@mui/material';
import {
    IconArrowUpRight,
    IconCalendar,
    IconChevronRight,
    IconClipboardCheck,
    IconClock,
    IconFileText,
    IconShieldCheck,
    IconUserPlus,
    IconUsers,
} from '@tabler/icons-react';
import {useRouter} from 'next/navigation';
import {DateTime} from 'luxon';
import api from '@/utils/axios';
import HrEmployeeDrawer from '@/app/components/apps/hr-employee-drawer';

type Person = {user_id: number; name: string; trade: string | null; image: string | null};
type LeaveRow = Person & {leave_type: string; start_date: string; end_date: string};
type Overview = {
    today: string;
    employees: number;
    on_leave_today: number;
    on_leave_list: LeaveRow[];
    documents_expired: number;
    documents_expiring: number;
    pending_leaves: number;
    pending_contracts: number;
    missing_documents: number;
    missing_list: (Person & {missing: string[]})[];
    upcoming_leave: LeaveRow[];
};

const ROUTES = {
    employees: '/apps/hr/employees',
    leaves: '/apps/leaves/list',
    documents: '/apps/hr/documents-contracts',
    approvals: '/apps/hr/approvals',
};

const TONES = {
    blue: {bg: 'primary.light', color: 'primary.main'},
    red: {bg: '#fbeaec', color: '#c74b56'},
    amber: {bg: '#fdf1dc', color: '#a77310'},
};

const panelSx = {border: 1, borderColor: 'divider', borderRadius: '13px', bgcolor: 'background.paper', overflow: 'hidden', minWidth: 0} as const;
const shortDate = (iso: string) => DateTime.fromISO(iso).toFormat('d LLL');

const IconTile = ({icon: Icon, tone = 'blue', size = 34}: {icon: typeof IconUsers; tone?: keyof typeof TONES; size?: number}) => (
    <Box sx={{width: size, height: size, flexShrink: 0, borderRadius: '8px', bgcolor: TONES[tone].bg, color: TONES[tone].color, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
        <Icon size={19} />
    </Box>
);

const PanelTitle = ({title, action}: {title: string; action?: {label: string; onClick: () => void}}) => (
    <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{minHeight: 55, px: 2.1, py: 1.5, borderBottom: 1, borderColor: 'divider'}}>
        <Typography sx={{fontSize: '1.02rem', fontWeight: 500}}>{title}</Typography>
        {action && (
            <Button size="small" endIcon={<IconChevronRight size={16} />} onClick={action.onClick} sx={{textTransform: 'none', fontWeight: 500, minWidth: 0, p: 0}}>
                {action.label}
            </Button>
        )}
    </Stack>
);

const PersonCell = ({p, sub, onClick}: {p: Person; sub?: string; onClick: () => void}) => (
    <Stack direction="row" alignItems="center" gap={1.25} onClick={onClick} sx={{flex: 1, minWidth: 0, cursor: 'pointer', '&:hover .hr-name': {color: 'primary.main'}}}>
        <Avatar src={p.image ?? undefined} sx={{width: 32, height: 32, fontSize: 14}}>
            {p.name.charAt(0)}
        </Avatar>
        <Box sx={{minWidth: 0}}>
            <Typography className="hr-name" noWrap sx={{fontSize: '0.86rem', fontWeight: 500}}>
                {p.name}
            </Typography>
            <Typography noWrap sx={{fontSize: '0.75rem', color: 'text.secondary'}}>
                {sub ?? p.trade ?? 'Employee'}
            </Typography>
        </Box>
    </Stack>
);

const MiniRow = ({children}: {children: React.ReactNode}) => (
    <Stack direction="row" alignItems="center" gap={1.25} sx={{px: 2, py: 1.25, minHeight: 55, borderBottom: 1, borderColor: 'divider', '&:last-of-type': {borderBottom: 0}, fontSize: '0.82rem'}}>
        {children}
    </Stack>
);

const Empty = ({text}: {text: string}) => (
    <Typography sx={{px: 2, py: 3, fontSize: '0.85rem', color: 'text.secondary', textAlign: 'center'}}>{text}</Typography>
);

const HrOverview = () => {
    const router = useRouter();
    const [o, setO] = useState<Overview | null>(null);
    // Clicking a person opens the same employee details drawer as HR > Employees.
    const [drawerUserId, setDrawerUserId] = useState<number | null>(null);

    const load = () => {
        api.get('hr-overview/get')
            .then((res) => setO(res.data.info))
            .catch(() => undefined);
    };

    useEffect(load, []);

    const go = (href: string) => () => router.push(href);
    const profile = (id: number) => () => setDrawerUserId(id);

    if (!o) return null;

    const pending = o.pending_leaves + o.pending_contracts;
    const available = Math.max(0, o.employees - o.on_leave_today);
    const availablePct = o.employees ? (available / o.employees) * 100 : 0;
    const stats = [
        {label: 'Employees', value: o.employees, detail: 'Active employee records', icon: IconUsers, href: ROUTES.employees},
        {label: 'On leave today', value: o.on_leave_today, detail: 'Approved leave', icon: IconCalendar, href: ROUTES.leaves},
        {label: 'Documents to review', value: o.documents_expired + o.documents_expiring, detail: `${o.documents_expired} expired · ${o.documents_expiring} expiring`, icon: IconShieldCheck, href: ROUTES.documents},
        {label: 'Awaiting approval', value: pending, detail: 'Leave and contracts', icon: IconClipboardCheck, href: ROUTES.approvals},
    ];
    const attention = [
        {label: 'Expired documents', desc: 'Review document validity', count: o.documents_expired, icon: IconShieldCheck, tone: 'red' as const, href: ROUTES.documents},
        {label: 'Expiring within 30 days', desc: 'Upcoming renewal dates', count: o.documents_expiring, icon: IconClock, tone: 'amber' as const, href: ROUTES.documents},
        {label: 'Pending approvals', desc: 'Leave and contract requests', count: pending, icon: IconClipboardCheck, tone: 'blue' as const, href: ROUTES.approvals},
        {label: 'Missing documents', desc: 'Employees with no certificate or signed contract', count: o.missing_documents, icon: IconFileText, tone: 'amber' as const, href: ROUTES.employees},
    ];

    return (
        <Box sx={{p: {xs: 2, md: 2.5}}}>
            <Stack direction="row" alignItems="center" justifyContent="space-between" gap={1.5} mb={2.5}>
                <Box>
                    <Typography sx={{fontSize: '1.5rem', fontWeight: 500, letterSpacing: '-0.35px'}}>HR Overview</Typography>
                    <Typography sx={{fontSize: '0.86rem', color: 'text.secondary', mt: 0.5}}>{DateTime.fromISO(o.today).toFormat('cccc, d LLLL yyyy')}</Typography>
                </Box>
                <Button variant="contained" startIcon={<IconUserPlus size={17} />} onClick={go(ROUTES.employees)}>
                    Add employee
                </Button>
            </Stack>

            <Box sx={{display: 'grid', gap: 1.5, gridTemplateColumns: {xs: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(4, minmax(0, 1fr))'}, mb: 2.25}}>
                {stats.map((s) => (
                    <Box
                        key={s.label}
                        onClick={go(s.href)}
                        sx={{...panelSx, p: '15px 17px', display: 'flex', flexDirection: 'column', gap: 0.4, minHeight: 148, cursor: 'pointer', transition: 'border-color .15s, background .15s', '&:hover': {borderColor: 'primary.main', bgcolor: 'primary.light'}}}
                    >
                        <Stack direction="row" alignItems="center" justifyContent="space-between" mb={0.9}>
                            <IconTile icon={s.icon} />
                            <Box sx={{color: 'text.secondary', display: 'flex'}}>
                                <IconArrowUpRight size={16} />
                            </Box>
                        </Stack>
                        <Typography sx={{color: '#596275', fontSize: '0.88rem'}}>{s.label}</Typography>
                        <Typography sx={{fontSize: '1.85rem', fontWeight: 600, lineHeight: 1.2, fontVariantNumeric: 'tabular-nums'}}>{s.value}</Typography>
                        <Typography sx={{color: 'text.secondary', fontSize: '0.78rem'}}>{s.detail}</Typography>
                    </Box>
                ))}
            </Box>

            <Box sx={{display: 'grid', gap: 1.9, gridTemplateColumns: {xs: '1fr', lg: '1.12fr 1fr'}, alignItems: 'start'}}>
                <Box sx={panelSx}>
                    <PanelTitle title="Needs attention" />
                    {attention.map((a) => (
                        <Stack
                            key={a.label}
                            direction="row"
                            alignItems="center"
                            gap={1.5}
                            onClick={go(a.href)}
                            sx={{px: 2, py: 1.5, minHeight: 64, cursor: 'pointer', borderBottom: 1, borderColor: 'divider', '&:last-of-type': {borderBottom: 0}, '&:hover': {bgcolor: 'primary.light'}}}
                        >
                            <IconTile icon={a.icon} tone={a.tone} size={36} />
                            <Box sx={{flex: 1, minWidth: 0}}>
                                <Typography sx={{fontSize: '0.9rem', fontWeight: 500}}>{a.label}</Typography>
                                <Typography noWrap sx={{fontSize: '0.78rem', color: 'text.secondary'}}>
                                    {a.desc}
                                </Typography>
                            </Box>
                            <Typography sx={{fontSize: '1.15rem', fontWeight: 500}}>{a.count}</Typography>
                            <Box sx={{color: 'text.secondary', display: 'flex'}}>
                                <IconChevronRight size={17} />
                            </Box>
                        </Stack>
                    ))}
                </Box>

                <Box sx={panelSx}>
                    <PanelTitle title="Workforce availability" action={{label: 'View leaves', onClick: go(ROUTES.leaves)}} />
                    <Box sx={{px: 2.1, pt: 1.75, pb: 2.1}}>
                        <Typography sx={{fontSize: '1.8rem', fontWeight: 500, lineHeight: 1.2}}>{available}</Typography>
                        <Typography sx={{fontSize: '0.84rem', color: 'text.secondary'}}>Not on approved leave</Typography>
                        <Box sx={{height: 9, display: 'flex', overflow: 'hidden', borderRadius: '6px', bgcolor: 'divider', mt: 1.25, mb: 0.6}}>
                            <Box sx={{width: `${availablePct}%`, bgcolor: '#3c9778'}} />
                            <Box sx={{width: `${100 - availablePct}%`, bgcolor: o.employees ? '#e8b85b' : 'transparent'}} />
                        </Box>
                        <Stack direction="row" gap={2.4} flexWrap="wrap">
                            {[
                                {label: 'Available', value: available, color: '#3c9778'},
                                {label: 'On leave', value: o.on_leave_today, color: '#e8b85b'},
                            ].map((l) => (
                                <Stack key={l.label} direction="row" alignItems="center" gap={0.75} sx={{fontSize: '0.8rem', color: 'text.secondary'}}>
                                    <Box sx={{width: 8, height: 8, borderRadius: '50%', bgcolor: l.color}} />
                                    {l.label}
                                    <Box component="b" sx={{color: 'text.primary', fontWeight: 500}}>
                                        {l.value}
                                    </Box>
                                </Stack>
                            ))}
                        </Stack>
                    </Box>
                    <Box sx={{px: 2.1, py: 1.25, borderTop: 1, borderBottom: 1, borderColor: 'divider'}}>
                        <Typography sx={{fontSize: '0.9rem', fontWeight: 500}}>On leave today</Typography>
                    </Box>
                    {o.on_leave_list.length ? (
                        o.on_leave_list.map((l) => (
                            <MiniRow key={l.user_id}>
                                <PersonCell p={l} onClick={profile(l.user_id)} />
                                <Box sx={{borderRadius: '5px', px: 1, py: 0.5, fontSize: '0.77rem', fontWeight: 600, bgcolor: '#e5edfb', color: '#315a9b', whiteSpace: 'nowrap'}}>{l.leave_type}</Box>
                            </MiniRow>
                        ))
                    ) : (
                        <Empty text="No approved absences today" />
                    )}
                </Box>

                <Box sx={panelSx}>
                    <PanelTitle title="Upcoming leave" action={{label: 'Calendar', onClick: go(ROUTES.leaves)}} />
                    {o.upcoming_leave.length ? (
                        o.upcoming_leave.map((l, i) => (
                            <MiniRow key={`${l.user_id}-${i}`}>
                                <PersonCell p={l} sub={l.leave_type} onClick={profile(l.user_id)} />
                                <Typography sx={{fontSize: '0.82rem', whiteSpace: 'nowrap'}}>
                                    {shortDate(l.start_date)} – {shortDate(l.end_date)}
                                </Typography>
                            </MiniRow>
                        ))
                    ) : (
                        <Empty text="No upcoming leave in the next 30 days" />
                    )}
                </Box>

                <Box sx={panelSx}>
                    <PanelTitle title="Missing documents" action={{label: 'View all', onClick: go(ROUTES.employees)}} />
                    {o.missing_list.length ? (
                        o.missing_list.map((p) => (
                            <MiniRow key={p.user_id}>
                                <PersonCell p={p} onClick={profile(p.user_id)} />
                                <Stack
                                    direction="row"
                                    alignItems="center"
                                    gap={0.6}
                                    title={p.missing.join(', ')}
                                    onClick={profile(p.user_id)}
                                    sx={{cursor: 'pointer', borderRadius: '6px', px: 1.1, py: 0.75, bgcolor: '#fff1d9', color: '#a6650a', fontSize: '0.79rem', fontWeight: 600, whiteSpace: 'nowrap'}}
                                >
                                    <IconFileText size={15} />
                                    {p.missing.length} missing
                                </Stack>
                            </MiniRow>
                        ))
                    ) : (
                        <Empty text="No missing document records" />
                    )}
                </Box>
            </Box>
            <HrEmployeeDrawer userId={drawerUserId} onClose={() => setDrawerUserId(null)} onChanged={load} />
        </Box>
    );
};

export default HrOverview;
