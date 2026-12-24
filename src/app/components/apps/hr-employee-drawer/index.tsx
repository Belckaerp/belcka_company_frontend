'use client';
import React, {useCallback, useEffect, useRef, useState} from 'react';
import {Avatar, Box, Button, Checkbox, CircularProgress, Drawer, IconButton, Stack, Typography} from '@mui/material';
import {useSession} from 'next-auth/react';
import {User} from 'next-auth';
import {
    IconAlertTriangle,
    IconCalendar,
    IconChevronDown,
    IconChevronRight,
    IconFileCertificate,
    IconFileText,
    IconHeartbeat,
    IconHistory,
    IconMail,
    IconPencil,
    IconPhone,
    IconPlus,
    IconShieldCheck,
    IconUser,
    IconX,
} from '@tabler/icons-react';
import {DateTime} from 'luxon';
import toast from 'react-hot-toast';
import api from '@/utils/axios';
import {AddLeaveDialog, AssignContractDialog, LeaveLimitDialog, UploadDocumentDialog} from './dialogs';
import {EmergencyForm, PersonalForm} from './edit-forms';
import HealthInfo from '@/app/components/apps/user-profile-setting/health-info';

type Details = {
    user_id: number;
    name: string;
    first_name: string;
    last_name: string;
    trade_id: number | null;
    team_id: number | null;
    group_id: number | null;
    image: string | null;
    status: string;
    email: string | null;
    phone: string | null;
    trade: string | null;
    team: string | null;
    supervisor: string | null;
    group: string | null;
    right_to_work_checked: boolean;
    emergency_contact: {name: string; first_name: string; last_name: string; phone: string | null; email: string | null; relationship: string | null} | null;
    missing_documents: string[];
    documents: {id: number; name: string; number: string | null; valid_until: string | null; status: string}[];
    contracts: {id: number; title: string; signed_at: string | null; expires_at: string | null; status: string}[];
    leave: {
        limits_enabled: boolean;
        limit: number | null;
        paid_used: number;
        remaining: number | null;
        paid: number;
        unpaid: number;
        pending: number;
        requests: {id: number; name: string; start_date: string; end_date: string; status: string}[];
        total_requests: number;
    };
    activity: {kind: string; title: string; date: string | null}[];
};

const TONE: Record<string, {bg: string; color: string}> = {
    green: {bg: '#e3f2e9', color: '#30775b'},
    amber: {bg: '#fff0d4', color: '#956208'},
    red: {bg: '#fae6e9', color: '#b74653'},
    blue: {bg: '#e5edfb', color: '#315a9b'},
};
const toneOf = (status: string) =>
    /expired|rejected|missing|removed/i.test(status) ? 'red' : /pending|expiring|waiting/i.test(status) ? 'amber' : /approved|valid|active|checked/i.test(status) ? 'green' : 'blue';

const dateText = (iso: string | null, withYear = true) => (iso ? DateTime.fromISO(iso).toFormat(withYear ? 'dd LLL yyyy' : 'dd LLL') : '—');
const days = (n: number | null) => (n == null ? '—' : `${Number.isInteger(n) ? n : n.toFixed(2)}`);

const Badge = ({status}: {status: string}) => {
    const t = TONE[toneOf(status)];
    return (
        <Box component="span" sx={{display: 'inline-flex', borderRadius: '5px', px: 1, py: 0.5, fontSize: '0.75rem', fontWeight: 600, whiteSpace: 'nowrap', bgcolor: t.bg, color: t.color}}>
            {status}
        </Box>
    );
};

const IconTile = ({icon: Icon, tone = 'blue'}: {icon: typeof IconUser; tone?: keyof typeof TONE}) => (
    <Box sx={{width: 34, height: 34, flexShrink: 0, borderRadius: '8px', bgcolor: TONE[tone].bg, color: TONE[tone].color, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
        <Icon size={19} />
    </Box>
);

const Panel = ({icon, title, action, children, innerRef}: {icon: typeof IconUser; title: string; action?: React.ReactNode; children: React.ReactNode; innerRef?: React.Ref<HTMLDivElement>}) => (
    <Box ref={innerRef} sx={{border: 1, borderColor: 'divider', borderRadius: '12px', bgcolor: 'background.paper', overflow: 'hidden'}}>
        <Stack direction="row" alignItems="center" gap={1.25} sx={{px: 2, py: 1.5, borderBottom: 1, borderColor: 'divider', minHeight: 58}}>
            <IconTile icon={icon} />
            <Typography sx={{flex: 1, fontSize: '1rem', fontWeight: 500}}>{title}</Typography>
            {action}
        </Stack>
        {children}
    </Box>
);

const LinkButton = ({icon: Icon, label, onClick}: {icon: typeof IconUser; label: string; onClick: () => void}) => (
    <Button size="small" startIcon={<Icon size={15} />} onClick={onClick} sx={{textTransform: 'none', minWidth: 0, px: 0.75, fontWeight: 500}}>
        {label}
    </Button>
);

const ViewAll = ({total, shown, expanded, noun, onToggle}: {total: number; shown: number; expanded: boolean; noun: string; onToggle: () => void}) =>
    total > shown ? (
        <Box sx={{textAlign: 'center', pt: 1}}>
            <Button
                size="small"
                endIcon={<IconChevronDown size={15} style={{transform: expanded ? 'rotate(180deg)' : undefined}} />}
                onClick={onToggle}
                sx={{textTransform: 'none'}}
            >
                {expanded ? `Show fewer ${noun}` : `View all ${total} ${noun}`}
            </Button>
        </Box>
    ) : null;

const Field = ({label, value}: {label: string; value: React.ReactNode}) => (
    <Box sx={{minWidth: 0}}>
        <Typography sx={{fontSize: '0.75rem', color: 'text.secondary'}}>{label}</Typography>
        <Typography noWrap sx={{fontSize: '0.88rem', fontWeight: 500}}>
            {value || '—'}
        </Typography>
    </Box>
);

const SectionLabel = ({label, count, action}: {label: string; count?: number; action?: React.ReactNode}) => (
    <Stack direction="row" alignItems="center" gap={1} sx={{mb: 1}}>
        <Typography sx={{fontSize: '0.82rem', fontWeight: 500}}>{label}</Typography>
        {count !== undefined && (
            <Box component="span" sx={{fontSize: '0.72rem', bgcolor: 'action.hover', borderRadius: '10px', px: 0.8}}>
                {count}
            </Box>
        )}
        <Box sx={{flex: 1}} />
        {action}
    </Stack>
);

// HR > Employees: employee details as a bottom sheet (new design), opened from a row.
const HrEmployeeDrawer = ({userId, onClose, onChanged}: {userId: number | null; onClose: () => void; onChanged?: () => void}) => {
    const [data, setData] = useState<Details | null>(null);
    const [loading, setLoading] = useState(false);
    const [savingRtw, setSavingRtw] = useState(false);
    const session = useSession();
    const companyId = Number((session.data?.user as User & {company_id?: number})?.company_id) || 0;
    const [editing, setEditing] = useState<'personal' | 'emergency' | 'health' | null>(null);
    const [dialog, setDialog] = useState<'leave' | 'limit' | 'document' | 'contract' | null>(null);
    const [allLeaves, setAllLeaves] = useState(false);
    const [allDocs, setAllDocs] = useState(false);
    const [allActivity, setAllActivity] = useState(false);
    const [healthKey, setHealthKey] = useState(0);
    const docsRef = useRef<HTMLDivElement>(null);
    const leaveRef = useRef<HTMLDivElement>(null);

    const load = useCallback(() => {
        if (!userId) return;
        setLoading(true);
        api.get('hr-employee/get', {params: {user_id: userId}})
            .then((res) => setData(res.data?.info ?? null))
            .catch(() => setData(null))
            .finally(() => setLoading(false));
    }, [userId]);

    useEffect(() => {
        setData(null);
        setEditing(null);
        setAllLeaves(false);
        setAllDocs(false);
        setAllActivity(false);
        load();
    }, [load]);

    const saved = () => {
        setEditing(null);
        load();
        onChanged?.();
    };

    // Opens the uploaded file of a document (detail endpoint gives its URL).
    const openDocument = async (id: number) => {
        try {
            const res = await api.get('certificates/detail', {params: {company_id: companyId, id}});
            const url = res.data?.info?.file_url;
            if (url) window.open(url, '_blank', 'noopener,noreferrer');
            else toast.error('No file attached to this document.');
        } catch {
            // shown by the API interceptor
        }
    };

    const scrollTo = (ref: React.RefObject<HTMLDivElement | null>) => () => ref.current?.scrollIntoView({behavior: 'smooth', block: 'start'});

    const toggleRtw = async (checked: boolean) => {
        if (!data) return;
        setSavingRtw(true);
        try {
            const res = await api.post('user/right-to-work', {user_id: data.user_id, checked});
            toast.success(res.data?.message);
            setData({...data, right_to_work_checked: checked});
            onChanged?.();
        } catch {
            // shown by the API interceptor
        } finally {
            setSavingRtw(false);
        }
    };

    const d = data;
    const summary = d
        ? [
              {label: 'Right to Work', value: d.right_to_work_checked ? 'Checked' : 'To check', icon: IconShieldCheck, tone: d.right_to_work_checked ? 'green' : 'amber', onClick: scrollTo(docsRef)},
              {label: 'Documents', value: d.missing_documents.length ? `${d.missing_documents.length} missing` : 'Complete', icon: IconFileText, tone: d.missing_documents.length ? 'amber' : 'green', onClick: scrollTo(docsRef)},
              {label: 'Holiday balance', value: d.leave.remaining == null ? 'No limit' : `${days(d.leave.remaining)} days`, icon: IconCalendar, tone: 'blue', onClick: scrollTo(leaveRef)},
          ]
        : [];

    return (
        <Drawer
            anchor="bottom"
            open={Boolean(userId)}
            onClose={onClose}
            PaperProps={{
                // Full width, same as the Bookkeeper details drawer.
                sx: {
                    height: '90vh',
                    borderRadius: 0,
                    boxShadow: 'none',
                    borderTopLeftRadius: 12,
                    borderTopRightRadius: 12,
                    display: 'flex',
                    flexDirection: 'column',
                    overflow: 'hidden',
                },
            }}
        >
            <Box sx={{display: 'flex', justifyContent: 'center', pt: 1}}>
                <Box sx={{width: 44, height: 5, borderRadius: 3, bgcolor: 'divider'}} />
            </Box>
            {!d ? (
                <Box sx={{flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                    {loading ? <CircularProgress size={28} /> : <Typography color="text.secondary">Employee not found</Typography>}
                </Box>
            ) : (
                <>
                    <Box sx={{px: 3, pt: 1.5, pb: 2, borderBottom: 1, borderColor: 'divider', flexShrink: 0}}>
                        <Stack direction="row" alignItems="flex-start" gap={2}>
                            <Avatar src={d.image ?? undefined} sx={{width: 56, height: 56, fontSize: '1.2rem', bgcolor: 'primary.light', color: 'primary.main'}}>
                                {d.name
                                    .split(/\s+/)
                                    .slice(0, 2)
                                    .map((n) => n.charAt(0).toUpperCase())
                                    .join('')}
                            </Avatar>
                            <Box sx={{flex: 1, minWidth: 0}}>
                                <Stack direction="row" alignItems="center" gap={1}>
                                    <Typography sx={{fontSize: '1.35rem', fontWeight: 600}}>{d.name}</Typography>
                                    <Badge status={d.status} />
                                </Stack>
                                <Typography sx={{fontSize: '0.88rem'}}>{[d.trade, d.team].filter(Boolean).join(' · ') || '—'}</Typography>
                                <Typography sx={{fontSize: '0.78rem', color: 'text.secondary'}}>{d.group || ''}</Typography>
                            </Box>
                            <IconButton onClick={onClose} aria-label="Close">
                                <IconX size={20} />
                            </IconButton>
                        </Stack>
                        <Box sx={{display: 'grid', gridTemplateColumns: {xs: '1fr', md: 'repeat(3, 1fr)'}, gap: 1.25, mt: 2}}>
                            {summary.map((s) => (
                                <Stack
                                    key={s.label}
                                    direction="row"
                                    alignItems="center"
                                    gap={1.25}
                                    onClick={s.onClick}
                                    sx={{border: 1, borderColor: 'divider', borderRadius: '10px', px: 1.5, py: 1.25, cursor: 'pointer', '&:hover': {bgcolor: 'primary.light'}}}
                                >
                                    <IconTile icon={s.icon} tone={s.tone as keyof typeof TONE} />
                                    <Box sx={{flex: 1}}>
                                        <Typography sx={{fontSize: '0.75rem', color: 'text.secondary'}}>{s.label}</Typography>
                                        <Typography sx={{fontSize: '0.9rem', fontWeight: 600}}>{s.value}</Typography>
                                    </Box>
                                    <IconChevronRight size={17} />
                                </Stack>
                            ))}
                        </Box>
                    </Box>

                    <Box sx={{flex: 1, minHeight: 0, overflowY: 'auto', px: 3, py: 2, bgcolor: '#fafbfb'}}>
                        <Box sx={{display: 'grid', gridTemplateColumns: {xs: '1fr', lg: '1fr 1.25fr'}, gap: 2, alignItems: 'start'}}>
                            <Stack gap={2}>
                                <Panel icon={IconUser} title="Employee information" action={editing !== 'personal' ? <LinkButton icon={IconPencil} label="Edit" onClick={() => setEditing('personal')} /> : undefined}>
                                    {editing === 'personal' ? (
                                        <Box sx={{borderBottom: 1, borderColor: 'divider'}}>
                                            <PersonalForm
                                                companyId={companyId}
                                                values={{user_id: d.user_id, first_name: d.first_name, last_name: d.last_name, email: d.email, phone: d.phone, trade_id: d.trade_id, team_id: d.team_id, group_id: d.group_id, supervisor: d.supervisor}}
                                                onCancel={() => setEditing(null)}
                                                onSaved={saved}
                                            />
                                        </Box>
                                    ) : (
                                    <>
                                    <Stack gap={1} sx={{px: 2, py: 1.75, borderBottom: 1, borderColor: 'divider'}}>
                                        <Stack direction="row" alignItems="center" gap={1} sx={{fontSize: '0.86rem'}}>
                                            <IconMail size={16} /> {d.email || '—'}
                                        </Stack>
                                        <Stack direction="row" alignItems="center" gap={1} sx={{fontSize: '0.86rem'}}>
                                            <IconPhone size={16} /> {d.phone || '—'}
                                        </Stack>
                                    </Stack>
                                    <Box sx={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.75, px: 2, py: 1.75, borderBottom: 1, borderColor: 'divider'}}>
                                        <Field label="Company / group" value={d.group} />
                                        <Field label="Trade" value={d.trade} />
                                        <Field label="Team" value={d.team} />
                                        <Field label="Supervisor" value={d.supervisor} />
                                    </Box>
                                    </>
                                    )}
                                    <Box sx={{px: 2, py: 1.75}}>
                                        <Stack direction="row" alignItems="center" gap={1} sx={{mb: 1.25}}>
                                            <IconPhone size={16} />
                                            <Typography sx={{flex: 1, fontSize: '0.86rem', fontWeight: 500}}>Emergency contact</Typography>
                                            {editing !== 'emergency' && <LinkButton icon={d.emergency_contact ? IconPencil : IconPlus} label={d.emergency_contact ? 'Edit' : 'Add contact'} onClick={() => setEditing('emergency')} />}
                                        </Stack>
                                        {editing === 'emergency' ? (
                                            <EmergencyForm
                                                userId={d.user_id}
                                                values={d.emergency_contact}
                                                onCancel={() => setEditing(null)}
                                                onSaved={() => {
                                                    saved();
                                                    setHealthKey((k) => k + 1);
                                                }}
                                            />
                                        ) : d.emergency_contact ? (
                                            <Box sx={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.75}}>
                                                <Field label="Contact name" value={d.emergency_contact.name} />
                                                <Field label="Relationship" value={d.emergency_contact.relationship} />
                                                <Field label="Phone number" value={d.emergency_contact.phone} />
                                            </Box>
                                        ) : (
                                            <Typography sx={{fontSize: '0.82rem', color: 'text.secondary'}}>No emergency contact on file.</Typography>
                                        )}
                                    </Box>
                                </Panel>

                                <Panel innerRef={leaveRef} icon={IconCalendar} title="Leave & absences" action={<LinkButton icon={IconPlus} label="Add leave" onClick={() => setDialog('leave')} />}>
                                    <Box sx={{p: 2}}>
                                        <Stack direction="row" alignItems="center" gap={2} sx={{border: 1, borderColor: 'primary.light', bgcolor: '#f3f6fd', borderRadius: '10px', px: 1.75, py: 1.5}}>
                                            <Box>
                                                <Typography sx={{fontSize: '0.75rem', color: 'text.secondary'}}>Holiday remaining</Typography>
                                                <Typography sx={{fontSize: '1.6rem', fontWeight: 600, color: 'primary.main', lineHeight: 1.2}}>
                                                    {d.leave.remaining == null ? '—' : days(d.leave.remaining)}{' '}
                                                    <Box component="span" sx={{fontSize: '0.8rem', fontWeight: 400}}>
                                                        days
                                                    </Box>
                                                </Typography>
                                            </Box>
                                            <Box sx={{flex: 1}}>
                                                <Typography sx={{fontSize: '0.75rem', textAlign: 'right', mb: 0.5}}>
                                                    {d.leave.limit == null ? 'No leave limit' : `${days(d.leave.paid_used)} of ${days(d.leave.limit)} days used`}
                                                </Typography>
                                                <Box sx={{height: 6, borderRadius: 3, bgcolor: '#e3e8f4', overflow: 'hidden'}}>
                                                    <Box sx={{height: '100%', bgcolor: 'primary.main', width: `${d.leave.limit ? Math.min(100, (d.leave.paid_used / d.leave.limit) * 100) : 0}%`}} />
                                                </Box>
                                                <Box sx={{textAlign: 'center', mt: 0.5}}>
                                                    <LinkButton icon={IconPencil} label="Edit leave limit" onClick={() => setDialog('limit')} />
                                                </Box>
                                            </Box>
                                        </Stack>
                                        <Box sx={{display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 1.25, mt: 1.5}}>
                                            {[
                                                {label: 'Paid', value: d.leave.paid},
                                                {label: 'Unpaid', value: d.leave.unpaid},
                                                {label: 'Pending', value: d.leave.pending},
                                            ].map((x) => (
                                                <Box key={x.label} sx={{border: 1, borderColor: 'divider', borderRadius: '8px', px: 1.25, py: 1}}>
                                                    <Typography sx={{fontSize: '0.75rem', color: 'text.secondary'}}>{x.label}</Typography>
                                                    <Typography sx={{fontSize: '0.95rem', fontWeight: 600}}>
                                                        {days(x.value)}{' '}
                                                        {x.label !== 'Pending' && (
                                                            <Box component="span" sx={{fontSize: '0.75rem', fontWeight: 400, color: 'text.secondary'}}>
                                                                d
                                                            </Box>
                                                        )}
                                                    </Typography>
                                                </Box>
                                            ))}
                                        </Box>
                                        <Box sx={{mt: 2}}>
                                            <SectionLabel label="Leave requests" count={d.leave.total_requests} />
                                            {d.leave.requests.length ? (
                                                d.leave.requests.slice(0, allLeaves ? undefined : 3).map((r) => (
                                                    <Stack key={r.id} direction="row" alignItems="center" gap={1.25} sx={{py: 1, borderTop: 1, borderColor: 'divider'}}>
                                                        <IconCalendar size={16} />
                                                        <Box sx={{flex: 1}}>
                                                            <Typography sx={{fontSize: '0.85rem', fontWeight: 500}}>{r.name}</Typography>
                                                            <Typography sx={{fontSize: '0.75rem', color: 'text.secondary'}}>
                                                                {dateText(r.start_date)} – {dateText(r.end_date)}
                                                            </Typography>
                                                        </Box>
                                                        <Badge status={r.status} />
                                                    </Stack>
                                                ))
                                            ) : (
                                                <Typography sx={{fontSize: '0.82rem', color: 'text.secondary'}}>No leave requests.</Typography>
                                            )}
                                            <ViewAll total={d.leave.requests.length} shown={3} expanded={allLeaves} noun="requests" onToggle={() => setAllLeaves((v) => !v)} />
                                        </Box>
                                    </Box>
                                </Panel>
                            </Stack>

                            <Stack gap={2}>
                                <Panel innerRef={docsRef} icon={IconShieldCheck} title="Documents & compliance">
                                    <Stack direction="row" alignItems="center" gap={1.25} sx={{px: 2, py: 1.5}}>
                                        <IconTile icon={IconShieldCheck} tone={d.right_to_work_checked ? 'green' : 'amber'} />
                                        <Box sx={{flex: 1}}>
                                            <Typography sx={{fontSize: '0.88rem', fontWeight: 500}}>Right to Work</Typography>
                                            <Typography sx={{fontSize: '0.75rem', color: 'text.secondary'}}>Manual verification</Typography>
                                        </Box>
                                        <Stack direction="row" alignItems="center" gap={0.25}>
                                            <Checkbox size="small" checked={d.right_to_work_checked} disabled={savingRtw} onChange={(e) => toggleRtw(e.target.checked)} inputProps={{'aria-label': 'Right to Work checked'}} />
                                            <Typography sx={{fontSize: '0.82rem', color: d.right_to_work_checked ? '#30775b' : 'text.secondary'}}>{d.right_to_work_checked ? 'Checked' : 'To check'}</Typography>
                                        </Stack>
                                    </Stack>
                                    {d.missing_documents.length > 0 && (
                                        <Box sx={{mx: 2, mb: 1.5, border: 1, borderColor: '#f3d9a4', bgcolor: '#fff8ea', borderRadius: '8px', px: 1.5, py: 1}}>
                                            <Stack direction="row" alignItems="center" gap={1} sx={{color: '#956208', fontSize: '0.82rem', pb: 0.75, borderBottom: 1, borderColor: '#f3d9a4'}}>
                                                <IconAlertTriangle size={16} /> {d.missing_documents.length} missing document{d.missing_documents.length === 1 ? '' : 's'}
                                            </Stack>
                                            {d.missing_documents.map((m) => (
                                                <Stack key={m} direction="row" alignItems="center" sx={{pt: 0.75, fontSize: '0.8rem', color: '#956208'}}>
                                                    <Box sx={{flex: 1}}>{m}</Box>
                                                    <Button size="small" endIcon={<IconChevronRight size={14} />} onClick={() => setDialog(m === 'Signed contract' ? 'contract' : 'document')} sx={{textTransform: 'none', minWidth: 0, p: 0}}>
                                                        Attach
                                                    </Button>
                                                </Stack>
                                            ))}
                                        </Box>
                                    )}
                                    <Box sx={{px: 2, pb: 1.5}}>
                                        <SectionLabel label="Documents & qualifications" count={d.documents.length} action={<LinkButton icon={IconPlus} label="Add document" onClick={() => setDialog('document')} />} />
                                        {d.documents.length ? (
                                            d.documents.slice(0, allDocs ? undefined : 4).map((doc) => (
                                                <Stack key={doc.id} direction="row" alignItems="center" gap={1.25} onClick={() => openDocument(doc.id)} title="Open document" sx={{py: 1, borderTop: 1, borderColor: 'divider', cursor: 'pointer', '&:hover': {bgcolor: 'primary.light'}}}>
                                                    <IconTile icon={IconFileCertificate} />
                                                    <Box sx={{flex: 1, minWidth: 0}}>
                                                        <Typography noWrap sx={{fontSize: '0.85rem', fontWeight: 500}}>
                                                            {doc.name}
                                                        </Typography>
                                                        <Typography sx={{fontSize: '0.75rem', color: 'text.secondary'}}>{doc.valid_until ? `Valid until ${dateText(doc.valid_until)}` : 'No expiry'}</Typography>
                                                    </Box>
                                                    <Badge status={doc.status} />
                                                    <IconChevronRight size={16} />
                                                </Stack>
                                            ))
                                        ) : (
                                            <Typography sx={{fontSize: '0.82rem', color: 'text.secondary'}}>No documents uploaded.</Typography>
                                        )}
                                        <ViewAll total={d.documents.length} shown={4} expanded={allDocs} noun="documents" onToggle={() => setAllDocs((v) => !v)} />
                                    </Box>
                                    <Box sx={{px: 2, py: 1.5, borderTop: 1, borderColor: 'divider'}}>
                                        <SectionLabel label="Contracts" count={d.contracts.length} action={!d.contracts.length ? <LinkButton icon={IconPlus} label="Assign contract" onClick={() => setDialog('contract')} /> : undefined} />
                                        {d.contracts.length ? (
                                            d.contracts.map((c) => (
                                                <Stack key={c.id} direction="row" alignItems="center" gap={1.25} sx={{py: 1, borderTop: 1, borderColor: 'divider'}}>
                                                    <IconTile icon={IconFileText} />
                                                    <Box sx={{flex: 1, minWidth: 0}}>
                                                        <Typography noWrap sx={{fontSize: '0.85rem', fontWeight: 500}}>
                                                            {c.title}
                                                        </Typography>
                                                        <Typography sx={{fontSize: '0.75rem', color: 'text.secondary'}}>
                                                            {c.signed_at ? `Signed ${dateText(c.signed_at)}` : 'Not yet signed'}
                                                            {c.expires_at ? ` · Expires ${dateText(c.expires_at)}` : ''}
                                                        </Typography>
                                                    </Box>
                                                    <Badge status={c.status} />
                                                </Stack>
                                            ))
                                        ) : (
                                            <Typography sx={{fontSize: '0.82rem', color: 'text.secondary'}}>No contracts.</Typography>
                                        )}
                                    </Box>
                                </Panel>

                                <Panel icon={IconHistory} title="Recent activity">
                                    {d.activity.length ? (
                                        d.activity.slice(0, allActivity ? undefined : 3).map((a, i) => (
                                            <Stack key={i} direction="row" alignItems="center" gap={1.25} sx={{px: 2, py: 1.25, borderBottom: 1, borderColor: 'divider', '&:last-of-type': {borderBottom: 0}}}>
                                                <IconCalendar size={16} />
                                                <Box>
                                                    <Typography sx={{fontSize: '0.85rem', fontWeight: 500}}>{a.title}</Typography>
                                                    <Typography sx={{fontSize: '0.75rem', color: 'text.secondary'}}>{dateText(a.date)}</Typography>
                                                </Box>
                                            </Stack>
                                        ))
                                    ) : (
                                        <Typography sx={{px: 2, py: 2, fontSize: '0.82rem', color: 'text.secondary'}}>No recent activity.</Typography>
                                    )}
                                    <Box sx={{pb: 1}}>
                                        <ViewAll total={d.activity.length} shown={3} expanded={allActivity} noun="activities" onToggle={() => setAllActivity((v) => !v)} />
                                    </Box>
                                </Panel>
                            </Stack>
                        </Box>
                        <Box sx={{mt: 2}}>
                            <Panel icon={IconHeartbeat} title="Health info" action={editing !== 'health' ? <LinkButton icon={IconPencil} label="Edit" onClick={() => setEditing('health')} /> : undefined}>
                                <HealthInfo
                                    key={healthKey}
                                    userId={d.user_id}
                                    active={Boolean(userId)}
                                    canEdit
                                    editing={editing === 'health'}
                                    onCancel={() => setEditing(null)}
                                    onSaved={() => {
                                        setEditing(null);
                                        setHealthKey((k) => k + 1);
                                        load();
                                    }}
                                />
                            </Panel>
                        </Box>
                    </Box>

                    {[
                        {key: 'leave', C: AddLeaveDialog},
                        {key: 'limit', C: LeaveLimitDialog},
                        {key: 'document', C: UploadDocumentDialog},
                        {key: 'contract', C: AssignContractDialog},
                    ].map(({key, C}) => (
                        <C key={key} open={dialog === key} onClose={() => setDialog(null)} onSaved={saved} userId={d.user_id} userName={d.name} companyId={companyId} />
                    ))}
                </>
            )}
        </Drawer>
    );
};

export default HrEmployeeDrawer;
