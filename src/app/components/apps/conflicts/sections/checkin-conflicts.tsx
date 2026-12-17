'use client';

import {
    Avatar,
    Box,
    Button,
    CircularProgress,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    Drawer,
    IconButton,
    Stack,
    TextField,
    Tooltip,
    Typography,
} from '@mui/material';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { IconCheck, IconChecks, IconChevronRight, IconMessage, IconRotate, IconSend, IconX } from '@tabler/icons-react';
import { format, parseISO } from 'date-fns';
import toast from 'react-hot-toast';

import api from '@/utils/axios';
import UserProfileLink from '@/app/components/common/UserProfileLink';

// Types (from /checkin-conflicts)
type Person = { id: number; name: string; image: string | null };
type Foreman = { id: number; name: string } | null;

export interface CheckinConflictDay {
    id: number | null;
    user_id: number;
    date: string;
    start_time: string | null;
    stop_time: string | null;
    checkins: number;
    status: number;
    outcome: string | null;
    resolved_at: string | null;
}

interface ChatMessage {
    id: number;
    sender_id: number;
    message: string;
    created_at: string;
    read_at: string | null;
    sender?: Person;
    is_mine?: boolean;
    is_employee?: boolean;
}

export interface CheckinConflictCard {
    user: Person;
    foreman: Foreman;
    conflict: CheckinConflictDay;
    days_in_period: number;
    open_days: number;
    last_message: ChatMessage | null;
    unread_count: number;
}

interface ChatInfo {
    user: Person | null;
    foreman: Foreman;
    conflict: CheckinConflictDay;
    is_still_conflict: boolean;
    days_without_checkin_30: number;
    can_resolve: boolean;
    messages: ChatMessage[];
}

type Period = 'today' | 'week' | 'month';
type StatusFilter = 'open' | 'resolved';
type ChatRef = { user_id: number; date: string };

const PERIODS: { value: Period; label: string; text: string }[] = [
    { value: 'today', label: 'Today', text: 'today' },
    { value: 'week', label: 'Last 7 days', text: 'in the last 7 days' },
    { value: 'month', label: 'Last 30 days', text: 'in the last 30 days' },
];

const RED = '#DC2626';
const RED_BG = '#FEF2F2';
const BLUE = '#2563EB';
const BLUE_BG = '#EFF6FF';
const POLL_MS = 10000;

// Helpers
const mkInitials = (name: string) =>
    (name || '?').split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2);
const dayLabel = (date: string, pattern = 'EEE d MMM') => format(parseISO(date), pattern);
const timeLabel = (iso: string) => format(new Date(iso), 'HH:mm');
const workday = (d: CheckinConflictDay) => `${d.start_time ?? '--:--'} → ${d.stop_time ?? '--:--'}`;
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

// Atoms
const Pill = React.memo(({ label, color = RED, bg = RED_BG }: { label: string; color?: string; bg?: string }) => (
    <Box component="span" sx={{
        display: 'inline-flex', alignItems: 'center', px: 1.25, py: 0.25, borderRadius: '20px',
        fontSize: '0.68rem', fontWeight: 500, color, bgcolor: bg, whiteSpace: 'nowrap',
    }}>
        {label}
    </Box>
));
Pill.displayName = 'Pill';

const Chip = ({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) => (
    <Box component="button" type="button" onClick={onClick} sx={{
        px: 1.5, py: 0.5, borderRadius: '20px', fontSize: '0.72rem', fontWeight: 500, cursor: 'pointer',
        border: `1px solid ${active ? BLUE : '#E5E7EB'}`, bgcolor: active ? BLUE_BG : '#fff',
        color: active ? BLUE : '#4B5563',
    }}>
        {label}
    </Box>
);

const UserAvatar = React.memo(({ name, image, size = 36 }: { name: string; image?: string | null; size?: number }) => (
    <Avatar src={image || ''} alt={name} sx={{
        width: size, height: size, fontSize: `${size * 0.022}rem`, fontWeight: 500,
        bgcolor: BLUE_BG, color: BLUE, flexShrink: 0,
    }}>
        {!image && mkInitials(name)}
    </Avatar>
));
UserAvatar.displayName = 'UserAvatar';

const DrawerHeader = ({ person, subtitle, onClose, action }: {
    person: Person | null; subtitle?: string; onClose: () => void; action?: React.ReactNode;
}) => (
    <Box sx={{
        display: 'flex', alignItems: 'center', gap: 1.5, px: 2.5, py: 2,
        borderBottom: '1px solid #E5E7EB', bgcolor: '#FAFAFA', flexShrink: 0,
    }}>
        <UserProfileLink userId={person?.id}>
            <UserAvatar name={person?.name ?? ''} image={person?.image} />
        </UserProfileLink>
        <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography sx={{ fontSize: '0.92rem', fontWeight: 500, color: '#111827' }} noWrap>{person?.name ?? '…'}</Typography>
            {subtitle && <Typography sx={{ fontSize: '0.7rem', color: '#6B7280' }} noWrap>{subtitle}</Typography>}
        </Box>
        {action}
        <Tooltip title="Close">
            <IconButton size="small" onClick={onClose} sx={{ bgcolor: '#F3F4F6', borderRadius: '8px', '&:hover': { bgcolor: '#E5E7EB' } }}>
                <IconX size={15} />
            </IconButton>
        </Tooltip>
    </Box>
);

// Last message state shown on a row: unread replies, or whether the employee has read ours.
const MessageStatus = ({ item }: { item: CheckinConflictCard }) => {
    const last = item.last_message;
    if (item.unread_count > 0) return <Pill label={`${item.unread_count} new`} color="#fff" bg={RED} />;
    if (!last) return <Typography sx={{ fontSize: '0.7rem', color: '#9CA3AF' }}>No messages</Typography>;
    if (last.sender_id === item.user.id) {
        return <Typography sx={{ fontSize: '0.7rem', color: '#6B7280' }}>Replied · {timeLabel(last.created_at)}</Typography>;
    }
    return (
        <Typography sx={{ fontSize: '0.7rem', color: last.read_at ? BLUE : '#6B7280' }}>
            {last.read_at ? `Read · ${timeLabel(last.read_at)}` : `Sent · ${timeLabel(last.created_at)}`}
        </Typography>
    );
};

// Row
const CheckinConflictRow = React.memo(({ item, periodText, onChat, onHistory }: {
    item: CheckinConflictCard; periodText: string; onChat: () => void; onHistory: () => void;
}) => (
    <Box onClick={onChat} sx={{
        display: 'flex', alignItems: 'flex-start', gap: 2, px: 2, py: 1.5, cursor: 'pointer',
        borderBottom: '1px solid #F3F4F6', '&:hover': { bgcolor: '#F9FAFB' },
    }}>
        <UserProfileLink userId={item.user.id}>
            <UserAvatar name={item.user.name} image={item.user.image} />
        </UserProfileLink>
        <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography sx={{ fontSize: '0.85rem', fontWeight: 500, color: '#111827' }}>{item.user.name}</Typography>
            <Typography sx={{ fontSize: '0.72rem', color: '#6B7280' }}>
                Foreman · {item.foreman?.name ?? 'No foreman'}
            </Typography>
            <Typography sx={{ fontSize: '0.72rem', color: '#6B7280' }}>
                {dayLabel(item.conflict.date, 'd MMM')} · {item.conflict.start_time ?? '--:--'} Start → {item.conflict.stop_time ?? '--:--'} Stop
            </Typography>
            <Stack direction="row" alignItems="center" spacing={1} sx={{ mt: 0.75 }} flexWrap="wrap" useFlexGap>
                <Pill label="0 check-ins all day" />
                {item.days_in_period > 1 && (
                    <Typography component="span" onClick={(e) => { e.stopPropagation(); onHistory(); }} sx={{
                        fontSize: '0.72rem', color: BLUE, cursor: 'pointer', '&:hover': { textDecoration: 'underline' },
                    }}>
                        {plural(item.days_in_period, 'workday')} without check-in {periodText}
                    </Typography>
                )}
                {item.conflict.status === 1 && <Pill label="Resolved" color="#047857" bg="#ECFDF5" />}
            </Stack>
        </Box>
        <Stack alignItems="flex-end" spacing={1} sx={{ flexShrink: 0 }}>
            <MessageStatus item={item} />
            <Button size="small" variant="outlined" startIcon={<IconMessage size={14} />}
                    onClick={(e) => { e.stopPropagation(); onChat(); }}
                    sx={{ textTransform: 'none', fontSize: '0.72rem', borderRadius: '8px', py: 0.25 }}>
                Open chat
            </Button>
        </Stack>
    </Box>
));
CheckinConflictRow.displayName = 'CheckinConflictRow';

// Chat drawer: the workday card, the messages and the composer. Polls while open.
const ChatDrawer = ({ chatRef, companyId, onClose, onHistory, onMessage, onStatusChanged }: {
    chatRef: ChatRef | null; companyId: number; onClose: () => void;
    onHistory: (userId: number) => void; onMessage: () => void; onStatusChanged: () => void;
}) => {
    const [info, setInfo] = useState<ChatInfo | null>(null);
    const [loading, setLoading] = useState(false);
    const [text, setText] = useState('');
    const [sending, setSending] = useState(false);
    const [resolveOpen, setResolveOpen] = useState(false);
    const [outcome, setOutcome] = useState('');
    const [saving, setSaving] = useState(false);
    const bottomRef = useRef<HTMLDivElement | null>(null);
    const lastCount = useRef(0);

    const load = useCallback(async (quiet = false) => {
        if (!chatRef) return;
        if (!quiet) setLoading(true);
        try {
            const res = await api.get('/checkin-conflicts/messages/get', { params: { company_id: companyId, ...chatRef } });
            if (res.data.IsSuccess) setInfo(res.data.info);
        } catch (err: any) {
            if (!quiet) toast.error(err?.response?.data?.message || 'Could not load the chat');
        } finally {
            if (!quiet) setLoading(false);
        }
    }, [chatRef, companyId]);

    useEffect(() => {
        setInfo(null);
        setText('');
        lastCount.current = 0;
        if (!chatRef) return;
        load();
        const timer = setInterval(() => load(true), POLL_MS);
        return () => clearInterval(timer);
    }, [chatRef, load]);

    useEffect(() => {
        const count = info?.messages.length ?? 0;
        if (count !== lastCount.current) {
            lastCount.current = count;
            bottomRef.current?.scrollIntoView({ block: 'end' });
        }
    }, [info]);

    const send = async () => {
        const message = text.trim();
        if (!message || !chatRef) return;
        setSending(true);
        try {
            const res = await api.post('/checkin-conflicts/messages/create', { company_id: companyId, ...chatRef, message });
            if (res.data.IsSuccess) {
                setText('');
                await load(true);
                onMessage();
            }
        } catch (err: any) {
            toast.error(err?.response?.data?.message || 'Message not sent');
        } finally {
            setSending(false);
        }
    };

    const setStatus = async (status: 0 | 1) => {
        if (!chatRef) return;
        setSaving(true);
        try {
            const res = await api.post('/checkin-conflicts/update', {
                company_id: companyId, ...chatRef, status, ...(status === 1 ? { outcome } : {}),
            });
            if (res.data.IsSuccess) {
                toast.success(status === 1 ? 'Conflict resolved' : 'Conflict reopened');
                setResolveOpen(false);
                setOutcome('');
                await load(true);
                onStatusChanged();
            }
        } catch (err: any) {
            toast.error(err?.response?.data?.message || 'Could not update the conflict');
        } finally {
            setSaving(false);
        }
    };

    const day = info?.conflict;
    const resolved = day?.status === 1;
    const action = info?.can_resolve ? (
        resolved ? (
            <Button size="small" variant="outlined" startIcon={<IconRotate size={14} />} disabled={saving}
                    onClick={() => setStatus(0)} sx={{ textTransform: 'none', fontSize: '0.72rem', borderRadius: '8px' }}>
                Reopen
            </Button>
        ) : (
            <Button size="small" variant="contained" color="success" startIcon={<IconCheck size={14} />}
                    onClick={() => setResolveOpen(true)} sx={{ textTransform: 'none', fontSize: '0.72rem', borderRadius: '8px', boxShadow: 'none' }}>
                Resolve
            </Button>
        )
    ) : null;

    return (
        <Drawer anchor="right" open={Boolean(chatRef)} onClose={onClose}
                PaperProps={{ sx: { width: { xs: '100%', sm: 480 }, borderTopLeftRadius: 18, borderBottomLeftRadius: 18, overflow: 'hidden' } }}>
            <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
                <DrawerHeader person={info?.user ?? null}
                              subtitle={info ? `Foreman · ${info.foreman?.name ?? 'No foreman'}` : undefined}
                              onClose={onClose} action={action} />

                <Box sx={{ flex: 1, overflowY: 'auto', bgcolor: '#F9FAFB', px: 2, py: 2 }}>
                    {loading && !info ? (
                        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}><CircularProgress size={22} /></Box>
                    ) : day ? (
                        <Stack spacing={1.5}>
                            <Typography sx={{ fontSize: '0.72rem', color: '#6B7280', textAlign: 'center' }}>
                                {dayLabel(day.date, 'EEEE d MMMM')}
                            </Typography>

                            {/* Workday details */}
                            <Box sx={{ bgcolor: '#fff', border: '1px solid #E5E7EB', borderRadius: '14px', p: 2 }}>
                                <Stack direction="row" alignItems="center" justifyContent="space-between">
                                    <Typography sx={{ fontSize: '0.85rem', fontWeight: 500, color: RED }}>Check-in conflict</Typography>
                                    {resolved && <Pill label="Resolved" color="#047857" bg="#ECFDF5" />}
                                </Stack>
                                <Typography sx={{ fontSize: '0.75rem', color: '#6B7280', mb: 1.5 }}>
                                    {dayLabel(day.date, 'd MMM yyyy')} · {info?.user?.name}
                                </Typography>
                                <Stack direction="row" spacing={4} sx={{ mb: 1.5 }}>
                                    <Box>
                                        <Typography sx={{ fontSize: '0.7rem', color: '#6B7280' }}>Start Work</Typography>
                                        <Typography sx={{ fontSize: '1rem', fontWeight: 500 }}>{day.start_time ?? '--:--'}</Typography>
                                    </Box>
                                    <Box>
                                        <Typography sx={{ fontSize: '0.7rem', color: '#6B7280' }}>Stop Work</Typography>
                                        <Typography sx={{ fontSize: '1rem', fontWeight: 500 }}>{day.stop_time ?? '--:--'}</Typography>
                                    </Box>
                                </Stack>
                                {info?.is_still_conflict
                                    ? <Pill label="0 apartment check-ins" />
                                    : <Pill label="A check-in was added later" color="#047857" bg="#ECFDF5" />}
                                <Typography sx={{ fontSize: '0.7rem', color: '#6B7280', mt: 1 }}>
                                    Created after Stop Work · workday completed
                                </Typography>
                                {(info?.days_without_checkin_30 ?? 0) > 0 && (
                                    <Typography onClick={() => info?.user && onHistory(info.user.id)} sx={{
                                        fontSize: '0.75rem', color: BLUE, mt: 1, cursor: 'pointer', '&:hover': { textDecoration: 'underline' },
                                    }}>
                                        {plural(info!.days_without_checkin_30, 'workday')} without check-in in 30 days · View history →
                                    </Typography>
                                )}
                                {resolved && day.outcome && (
                                    <Typography sx={{ fontSize: '0.75rem', color: '#374151', mt: 1 }}>Outcome: {day.outcome}</Typography>
                                )}
                            </Box>

                            {/* Messages */}
                            {info?.messages.map((m) => (
                                <Box key={m.id} sx={{ alignSelf: m.is_mine ? 'flex-end' : 'flex-start', maxWidth: '85%' }}>
                                    <Typography sx={{ fontSize: '0.68rem', color: '#6B7280', mb: 0.25, textAlign: m.is_mine ? 'right' : 'left' }}>
                                        {m.is_mine ? 'You' : m.sender?.name}{!m.is_employee && !m.is_mine ? ' · Manager' : ''}
                                    </Typography>
                                    <Box sx={{
                                        px: 1.5, py: 1, fontSize: '0.82rem', whiteSpace: 'pre-wrap', wordBreak: 'break-word',
                                        borderRadius: m.is_mine ? '14px 14px 4px 14px' : '14px 14px 14px 4px',
                                        bgcolor: m.is_mine ? '#DBEAFE' : '#fff', border: m.is_mine ? 'none' : '1px solid #E5E7EB',
                                        color: '#111827',
                                    }}>
                                        {m.message}
                                    </Box>
                                    <Stack direction="row" alignItems="center" spacing={0.5}
                                           justifyContent={m.is_mine ? 'flex-end' : 'flex-start'} sx={{ mt: 0.25 }}>
                                        <Typography sx={{ fontSize: '0.66rem', color: '#9CA3AF' }}>{timeLabel(m.created_at)}</Typography>
                                        {m.is_mine && (
                                            <Tooltip title={m.read_at ? `Read ${format(new Date(m.read_at), 'd MMM HH:mm')}` : 'Not read yet'}>
                                                <Stack direction="row" alignItems="center" spacing={0.25}
                                                       sx={{ color: m.read_at ? BLUE : '#9CA3AF' }}>
                                                    <IconChecks size={13} />
                                                    {m.read_at && <Typography sx={{ fontSize: '0.66rem' }}>Read {timeLabel(m.read_at)}</Typography>}
                                                </Stack>
                                            </Tooltip>
                                        )}
                                    </Stack>
                                </Box>
                            ))}
                            {info && info.messages.length === 0 && (
                                <Typography sx={{ fontSize: '0.75rem', color: '#9CA3AF', textAlign: 'center', py: 2 }}>
                                    No messages yet. The employee gets a notification when you write.
                                </Typography>
                            )}
                            <div ref={bottomRef} />
                        </Stack>
                    ) : null}
                </Box>

                {/* Composer */}
                <Box sx={{ display: 'flex', gap: 1, p: 1.5, borderTop: '1px solid #E5E7EB', bgcolor: '#fff' }}>
                    <TextField fullWidth size="small" multiline maxRows={4} placeholder="Write a message" value={text}
                               onChange={(e) => setText(e.target.value)}
                               onKeyDown={(e) => {
                                   if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); }
                               }}
                               inputProps={{ maxLength: 2000 }} />
                    <IconButton color="primary" onClick={send} disabled={sending || !text.trim()} aria-label="Send"
                                sx={{ bgcolor: BLUE_BG, borderRadius: '10px', alignSelf: 'flex-end' }}>
                        {sending ? <CircularProgress size={18} /> : <IconSend size={18} />}
                    </IconButton>
                </Box>
            </Box>

            <Dialog open={resolveOpen} onClose={() => setResolveOpen(false)} fullWidth maxWidth="xs">
                <DialogTitle sx={{ fontSize: '1rem', fontWeight: 500 }}>Resolve check-in conflict</DialogTitle>
                <DialogContent>
                    <Typography sx={{ fontSize: '0.8rem', color: '#6B7280', mb: 1.5 }}>
                        Record why the check-in was missed. The chat stays available.
                    </Typography>
                    <TextField fullWidth multiline minRows={3} size="small" placeholder="Forgot to check in; foreman confirmed the apartment"
                               value={outcome} onChange={(e) => setOutcome(e.target.value)} inputProps={{ maxLength: 2000 }} />
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setResolveOpen(false)} sx={{ textTransform: 'none' }}>Cancel</Button>
                    <Button variant="contained" color="success" disabled={saving} onClick={() => setStatus(1)}
                            sx={{ textTransform: 'none', boxShadow: 'none' }}>
                        Resolve
                    </Button>
                </DialogActions>
            </Dialog>
        </Drawer>
    );
};

// History drawer: every conflict day of one employee in the chosen period.
const HistoryDrawer = ({ userId, companyId, onClose, onOpenDay }: {
    userId: number | null; companyId: number; onClose: () => void; onOpenDay: (ref: ChatRef) => void;
}) => {
    const [period, setPeriod] = useState<Period>('month');
    const [info, setInfo] = useState<{ user: Person | null; foreman: Foreman; period: { from: string; to: string }; data: CheckinConflictDay[] } | null>(null);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (!userId) { setInfo(null); return; }
        let cancelled = false;
        setLoading(true);
        api.get('/checkin-conflicts/history', { params: { company_id: companyId, user_id: userId, period } })
            .then((res) => { if (!cancelled && res.data.IsSuccess) setInfo(res.data.info); })
            .catch((err) => toast.error(err?.response?.data?.message || 'Could not load the history'))
            .finally(() => { if (!cancelled) setLoading(false); });
        return () => { cancelled = true; };
    }, [userId, period, companyId]);

    return (
        <Drawer anchor="right" open={Boolean(userId)} onClose={onClose}
                PaperProps={{ sx: { width: { xs: '100%', sm: 440 }, borderTopLeftRadius: 18, borderBottomLeftRadius: 18, overflow: 'hidden' } }}>
            <DrawerHeader person={info?.user ?? null}
                          subtitle={info ? `Foreman · ${info.foreman?.name ?? 'No foreman'}` : undefined} onClose={onClose} />
            <Stack direction="row" spacing={1} sx={{ px: 2.5, pt: 1.5 }}>
                {PERIODS.map((p) => <Chip key={p.value} label={p.label} active={period === p.value} onClick={() => setPeriod(p.value)} />)}
            </Stack>
            {loading && !info ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}><CircularProgress size={22} /></Box>
            ) : info ? (
                <Box sx={{ overflowY: 'auto', flex: 1 }}>
                    <Typography sx={{ fontSize: '0.78rem', color: '#6B7280', px: 2.5, py: 1.5, borderBottom: '1px solid #F3F4F6' }}>
                        {plural(info.data.length, 'completed workday')} without any check-in · {dayLabel(info.period.from, 'd MMM')} – {dayLabel(info.period.to, 'd MMM')}
                    </Typography>
                    {info.data.map((d) => (
                        <Box key={d.date} onClick={() => onOpenDay({ user_id: d.user_id, date: d.date })} sx={{
                            px: 2.5, py: 1.5, borderBottom: '1px solid #F3F4F6', cursor: 'pointer', '&:hover': { bgcolor: '#F9FAFB' },
                        }}>
                            <Stack direction="row" justifyContent="space-between" alignItems="center">
                                <Typography sx={{ fontSize: '0.85rem', fontWeight: 500 }}>{dayLabel(d.date)}</Typography>
                                <Stack direction="row" spacing={1} alignItems="center">
                                    {d.status === 1 && <Pill label="Resolved" color="#047857" bg="#ECFDF5" />}
                                    <Typography sx={{ fontSize: '0.75rem', color: RED }}>0 check-ins</Typography>
                                    <IconChevronRight size={14} color="#9CA3AF" />
                                </Stack>
                            </Stack>
                            <Stack direction="row" spacing={4} sx={{ mt: 0.5 }}>
                                <Box>
                                    <Typography sx={{ fontSize: '0.68rem', color: '#6B7280' }}>Start Work</Typography>
                                    <Typography sx={{ fontSize: '0.9rem', fontWeight: 500 }}>{d.start_time ?? '--:--'}</Typography>
                                </Box>
                                <Box>
                                    <Typography sx={{ fontSize: '0.68rem', color: '#6B7280' }}>Stop Work</Typography>
                                    <Typography sx={{ fontSize: '0.9rem', fontWeight: 500 }}>{d.stop_time ?? '--:--'}</Typography>
                                </Box>
                            </Stack>
                        </Box>
                    ))}
                </Box>
            ) : null}
        </Drawer>
    );
};

// Section
export default function CheckinConflicts({ companyId, searchTerm, onChanged }: {
    companyId: number; searchTerm: string; onChanged: () => void;
}) {
    const [period, setPeriod] = useState<Period>('today');
    const [status, setStatus] = useState<StatusFilter>('open');
    const [cards, setCards] = useState<CheckinConflictCard[]>([]);
    const [loading, setLoading] = useState(false);
    const [chatRef, setChatRef] = useState<ChatRef | null>(null);
    const [historyUserId, setHistoryUserId] = useState<number | null>(null);

    const fetchCards = useCallback(async (quiet = false) => {
        if (!quiet) setLoading(true);
        try {
            const res = await api.get('/checkin-conflicts/get', { params: { company_id: companyId, period, status } });
            if (res.data.IsSuccess) setCards(res.data.info.data);
        } catch (err: any) {
            if (!quiet) toast.error(err?.response?.data?.message || 'Could not load check-in conflicts');
        } finally {
            if (!quiet) setLoading(false);
        }
    }, [companyId, period, status]);

    useEffect(() => { fetchCards(); }, [fetchCards]);

    const visible = useMemo(() => {
        const words = searchTerm.trim().toLowerCase().split(/\s+/).filter(Boolean);
        return words.length ? cards.filter((c) => words.every((w) => c.user.name.toLowerCase().includes(w))) : cards;
    }, [cards, searchTerm]);

    const periodText = PERIODS.find((p) => p.value === period)!.text;

    const handleMessage = useCallback(() => fetchCards(true), [fetchCards]);
    const handleStatusChanged = useCallback(() => {
        fetchCards(true);
        onChanged();
    }, [fetchCards, onChanged]);

    return (
        <Box>
            <Stack direction="row" alignItems="center" spacing={1} sx={{ px: 2, py: 1.25, borderBottom: '1px solid #F3F4F6' }} flexWrap="wrap" useFlexGap>
                {PERIODS.map((p) => <Chip key={p.value} label={p.label} active={period === p.value} onClick={() => setPeriod(p.value)} />)}
                <Box sx={{ flex: 1 }} />
                <Chip label="Open" active={status === 'open'} onClick={() => setStatus('open')} />
                <Chip label="Resolved" active={status === 'resolved'} onClick={() => setStatus('resolved')} />
            </Stack>
            <Typography sx={{ px: 2, pt: 1, fontSize: '0.72rem', color: '#6B7280' }}>
                Completed workdays (Stop Work recorded) with 0 apartment check-ins
            </Typography>

            {loading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}><CircularProgress size={20} /></Box>
            ) : visible.length === 0 ? (
                <Typography sx={{ px: 2, py: 3, textAlign: 'center', fontSize: '0.8rem', color: '#9CA3AF' }}>
                    {status === 'open' ? `No open check-in conflicts ${periodText}` : `No resolved check-in conflicts ${periodText}`}
                </Typography>
            ) : (
                visible.map((item) => (
                    <CheckinConflictRow key={item.user.id} item={item} periodText={periodText}
                                        onChat={() => setChatRef({ user_id: item.user.id, date: item.conflict.date })}
                                        onHistory={() => setHistoryUserId(item.user.id)} />
                ))
            )}

            <ChatDrawer chatRef={chatRef} companyId={companyId}
                        onClose={() => { setChatRef(null); fetchCards(true); }}
                        onHistory={(userId) => setHistoryUserId(userId)}
                        onMessage={handleMessage} onStatusChanged={handleStatusChanged} />
            <HistoryDrawer userId={historyUserId} companyId={companyId} onClose={() => setHistoryUserId(null)}
                           onOpenDay={(ref) => { setHistoryUserId(null); setChatRef(ref); }} />
        </Box>
    );
}
