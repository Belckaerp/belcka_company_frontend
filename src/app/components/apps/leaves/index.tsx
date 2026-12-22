'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
    Avatar,
    Box,
    Button,
    Checkbox,
    Chip,
    CircularProgress,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    Divider,
    Drawer,
    FormControlLabel,
    FormGroup,
    IconButton,
    InputAdornment,
    ListItemIcon,
    Menu,
    MenuItem,
    Popover,
    Stack,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    TextField,
    Tooltip,
    Typography,
} from '@mui/material';
import {
    IconCalendar,
    IconChevronDown,
    IconChevronLeft,
    IconLayoutGrid,
    IconList,
    IconPencil,
    IconChevronRight,
    IconDotsVertical,
    IconNotes,
    IconPlus,
    IconSearch,
    IconX,
} from '@tabler/icons-react';
import {
    addDays,
    addMonths,
    endOfMonth,
    endOfWeek,
    format,
    isSameDay,
    isSameMonth,
    isValid,
    parse,
    parseISO,
    startOfDay,
    startOfMonth,
    startOfWeek,
    subMonths,
} from 'date-fns';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { User } from 'next-auth';
import {
    createColumnHelper,
    getCoreRowModel,
    useReactTable,
    VisibilityState} from '@tanstack/react-table';
import {flexRender} from '@/utils/flexRender';

import DateRangePickerBox from '@/app/components/common/DateRangePickerBox';
import api from '@/utils/axios';
import toast from 'react-hot-toast';
import AddLeave from '@/app/components/apps/time-clock/time-clock-details/leaves/add-leave';
import CustomCheckbox from '@/app/components/forms/theme-elements/CustomCheckbox';
import Link from 'next/link';
import { getUserDetailsHref } from '@/utils/userDetailsRoute';
import HrEmployeeDrawer from '@/app/components/apps/hr-employee-drawer';
import SkeletonLoader from '@/app/components/SkeletonLoader';
import Image from 'next/image';
import {
    readListingTableState,
    removeListingTableState,
    writeListingTableState,
} from '@/utils/listingTableStateStorage';
import ArchivedUserLeavesDrawer from '@/app/components/apps/leaves/archived-user-leaves';
import PermissionGuard from '@/app/auth/PermissionGuard';
import ActivityTagBadge from '@/app/components/common/ActivityTagBadge';
import TablePaginationFooter from '@/app/components/common/TablePaginationFooter';

const LEAVE_STORAGE_KEY = 'leave-module-range';
const LEAVE_LIST_PREFERENCES_COOKIE_PREFIX = 'leave-list-preferences';
const LEAVE_PAGE_SIZE_OPTIONS = [50, 100, 250, 500];

type LeaveListStoredPreferences = {
    search?: string;
    pagination?: {
        pageIndex?: number;
        pageSize?: number;
    };
};

const normalizeStoredLeavePagination = (
    value?: LeaveListStoredPreferences['pagination'],
) => ({
    pageIndex: Number.isInteger(value?.pageIndex) && Number(value?.pageIndex) >= 0
        ? Number(value?.pageIndex)
        : 0,
    pageSize: LEAVE_PAGE_SIZE_OPTIONS.includes(Number(value?.pageSize))
        ? Number(value?.pageSize)
        : 500,
});

type LeaveOverviewRow = {
    user_id: number;
    user_name: string;
    trade_name?: string | null;
    role_name?: string | null;
    user_image?: string | null;
    user_thumb_image?: string | null;
    is_working: boolean;
    is_on_break: boolean;
    current_break?: { break_start_time: string; break_end_time: string } | null;
    user_status_color: string;
    paid?: number;
    unpaid?: number;
    holiday?: number;
    total_absence_days?: number;
    [key: string]: any;
};

const columnHelper = createColumnHelper<LeaveOverviewRow>();

const LEAVE_TYPE_COLOR: Record<string, string> = {
    paid: '#4CBC6D',
    unpaid: '#2196F3',
};

const LEAVE_STATUS_COLOR: Record<string, string> = {
    pending: '#FFCC80',
};

const SUMMARY_COLUMNS = [
    { key: 'paid', label: 'Paid', leaveType: 'paid' },
    { key: 'unpaid', label: 'Unpaid', leaveType: 'unpaid' },
    { key: 'holiday', label: 'Holiday', aliases: ['holiday', 'public holiday'] },
] as const;

const parseLeaveDate = (value?: string | null) => {
    if (!value) return null;

    const parsers = [
        () => parseISO(value),
        () => parse(value, 'dd/MM/yyyy', new Date()),
        () => parse(value, 'dd/MMM/yyyy', new Date()),
        () => parse(value, 'dd MMM yyyy', new Date()),
        () => parse(value, 'yyyy-MM-dd', new Date()),
    ];

    for (const parser of parsers) {
        const date = parser();
        if (isValid(date)) return date;
    }

    const fallbackDate = new Date(value);
    return isValid(fallbackDate) ? fallbackDate : null;
};

const toApiDate = (date: Date) => format(date, 'dd/MM/yyyy');

type LeavesListCacheEntry = {
    data: any[];
    leaveTypes: any[];
};

const leavesListCache = new Map<string, LeavesListCacheEntry>();

const getLeavesRangeCacheKey = (start: Date, end: Date) =>
    `${toApiDate(start)}|${toApiDate(end)}`;

const isRequestAbortError = (error: unknown) => {
    const err = error as { name?: string; code?: string };
    return (
        err?.name === 'CanceledError' ||
        err?.name === 'AbortError' ||
        err?.code === 'ERR_CANCELED'
    );
};

const getLeaveType = (leave: any) =>
    String(
        leave?.leave_type ??
        leave?.type ??
        leave?.paid_type ??
        leave?.companyLeave?.type ??
        leave?.company_leave?.type ??
        '',
    ).toLowerCase();

const getLeaveStatusText = (leave: any) =>
    String(leave?.status_text ?? leave?.request_status_text ?? '').toLowerCase();

const isPendingLeave = (leave: any) => {
    const statusText = getLeaveStatusText(leave);

    return (
        Number(leave?.status) === 3 ||
        Number(leave?.request_status) === 3 ||
        statusText === 'pending' ||
        statusText.includes('pending')
    );
};

const isApprovedLeave = (leave: any) => {
    const statusText = getLeaveStatusText(leave);

    return Number(leave?.status) === 5 || statusText === 'approved';
};

const isCalendarLeave = (leave: any) => isApprovedLeave(leave) || isPendingLeave(leave);

const isAllDayLeave = (leave: any) => {
    const value = leave?.is_allday_leave;

    return !(value === false || value === 0 || value === '0' || value === 'false');
};

const getLeaveColor = (leave: any) => {
    if (isPendingLeave(leave)) return LEAVE_STATUS_COLOR.pending;

    return LEAVE_TYPE_COLOR[getLeaveType(leave)] || leave?.color || '#4CBC6D';
};

const getStatusColor = (leave: any) => {
    const statusText = getLeaveStatusText(leave);

    if (Number(leave?.status) === 5 || statusText === 'approved') return '#008000';
    if (Number(leave?.status) === 12 || statusText === 'rejected') return '#ff1744';
    return leave?.color || '#f59e0b';
};

const getLeaveDurationText = (leave: any) =>
    String(leave?.duration ?? '').trim().replace(/^\((.*)\)$/, '$1');

const getCalendarLeaveLabel = (leave: any) => {
    const label = leave.user_name || leave.leave_name || 'Leave';
    const duration = getLeaveDurationText(leave);

    return !isAllDayLeave(leave) && duration ? `${label} ${duration}` : label;
};

const getMonthDays = (month: Date) => {
    const monthStart = startOfMonth(month);
    const monthEnd = endOfMonth(month);
    const gridStart = startOfWeek(monthStart);
    const gridEnd = endOfWeek(monthEnd);
    const days: Date[] = [];

    for (let date = gridStart; date <= gridEnd; date = addDays(date, 1)) {
        days.push(date);
    }

    return days;
};

const loadDateRangeFromStorage = () => {
    try {
        const stored = localStorage.getItem(LEAVE_STORAGE_KEY);
        if (!stored) return null;

        const parsed = JSON.parse(stored);
        return {
            startDate: parsed.startDate ? new Date(parsed.startDate) : null,
            endDate: parsed.endDate ? new Date(parsed.endDate) : null,
            columnVisibility: parsed.columnVisibility || {},
        };
    } catch (error) {
        console.error('Error loading leave range:', error);
        return null;
    }
};

const saveDateRangeToStorage = (
    startDate: Date | null,
    endDate: Date | null,
    columnVisibility?: VisibilityState,
) => {
    try {
        localStorage.setItem(
            LEAVE_STORAGE_KEY,
            JSON.stringify({
                startDate: startDate ? startDate.toISOString() : null,
                endDate: endDate ? endDate.toISOString() : null,
                columnVisibility: columnVisibility ?? loadDateRangeFromStorage()?.columnVisibility ?? {},
            }),
        );
    } catch (error) {
        console.error('Error saving leave range:', error);
    }
};

const formatCount = (value: any) => {
    const numberValue = Number(value ?? 0);
    if (!numberValue) return '0';
    return Number.isInteger(numberValue) ? String(numberValue) : numberValue.toFixed(2);
};

// New-design day cell: "—" for none, a light-blue "N d" chip that opens the details when there are days.
const DayCount = ({ value, onClick }: { value: number; onClick: () => void }) =>
    value > 0 ? (
        <Box
            component="button"
            type="button"
            onClick={(event: React.MouseEvent) => {
                event.stopPropagation();
                onClick();
            }}
            sx={{ border: 0, cursor: 'pointer', borderRadius: '4px', px: 0.9, py: 0.3, fontSize: '0.78rem', fontWeight: 500, color: 'primary.main', bgcolor: 'primary.light', '&:hover': { filter: 'brightness(0.96)' } }}
        >
            {formatCount(value)} d
        </Box>
    ) : (
        <Typography component="span" sx={{ fontSize: '0.82rem', color: 'text.disabled' }}>—</Typography>
    );

const normalizeLabel = (value?: string | null) =>
    String(value || '').trim().toLowerCase();

const getLeaveUnitCount = (leave: any) => {
    const rawValue =
        leave.total_leave_days_raw ??
        leave.total_days_raw ??
        leave.total_day_raw ??
        leave.total_leave_days ??
        leave.total_days ??
        leave.total_day ??
        leave.days ??
        leave.day_count ??
        leave.count;

    const numericValue = Number(rawValue);
    if (!Number.isNaN(numericValue) && numericValue > 0) return numericValue;

    const start = parseLeaveDate(leave.start_date || leave.leave_date);
    const end = parseLeaveDate(leave.end_date || leave.start_date || leave.leave_date);
    if (start && end) {
        const diff = Math.floor((startOfDay(end).getTime() - startOfDay(start).getTime()) / 86400000) + 1;
        return diff > 0 ? diff : 1;
    }

    return 1;
};

// Height of one week row in the leave calendar: day number + 2 leaves + "+N more".
const CALENDAR_ROW_HEIGHT = 92;

const initialsOf = (name?: string | null) =>
    String(name || '')
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0])
        .join('')
        .toUpperCase() || '?';

const ACTION_COLOR: Record<string, string> = {
    approved: 'success.main',
    requested: 'primary.main',
    rejected: 'error.main',
    cancelled: 'error.main',
    deleted: 'error.main',
};

// Drawer header used by the leave drawers: title, optional subtitle and a small close button.
function LeaveDrawerHeader({ title, subtitle, onClose }: { title: string; subtitle?: string; onClose: () => void }) {
    return (
        <Stack
            direction="row"
            alignItems="center"
            justifyContent="space-between"
            sx={{ px: 2.5, py: 1.5, borderBottom: '1px solid', borderColor: 'divider', flexShrink: 0 }}
        >
            <Box sx={{ minWidth: 0 }}>
                <Typography fontSize="1rem" fontWeight={500} color="text.primary" noWrap>
                    {title}
                </Typography>
                {subtitle && (
                    <Typography fontSize="0.75rem" color="text.secondary" noWrap>
                        {subtitle}
                    </Typography>
                )}
            </Box>
            <IconButton size="small" onClick={onClose} aria-label="Close">
                <IconX size={18} />
            </IconButton>
        </Stack>
    );
}

// One line of secondary detail ("Request note: ...") with the label in medium weight.
function LeaveNote({ label, children }: { label: string; children: React.ReactNode }) {
    return (
        <Typography fontSize="0.75rem" color="text.secondary" sx={{ wordBreak: 'break-word' }}>
            <Box component="span" fontWeight={500} color="text.primary">
                {label}:
            </Box>{' '}
            {children}
        </Typography>
    );
}

function LeaveDrawerEmpty({ text }: { text: string }) {
    return (
        <Box sx={{ border: '1px dashed', borderColor: 'divider', borderRadius: '8px', p: 3, textAlign: 'center' }}>
            <Typography className="f-14" color="text.secondary">
                {text}
            </Typography>
        </Box>
    );
}

const leaveCardSx = {
    border: '1px solid',
    borderColor: 'divider',
    borderRadius: '8px',
    px: 1.5,
    py: 1.25,
    bgcolor: 'background.paper',
};

function LeaveActivityDrawer({
    open,
    onClose,
    startDate,
    endDate
}: {
    open: boolean;
    onClose: () => void;
    startDate: Date | null;
    endDate: Date | null;
}) {
    const [loading, setLoading] = useState(false);
    const [history, setHistory] = useState<any[]>([]);

    useEffect(() => {
        if (!open || !startDate || !endDate) return;

        const fetchActivity = async () => {
            setLoading(true);
            try {
                const res = await api.post('user-leaves/activity', {
                    start_date: toApiDate(startDate),
                    end_date: toApiDate(endDate),
                });

                setHistory(res.data?.data || []);
            } catch (err) {
                console.error('Failed to fetch leave activity', err);
                setHistory([]);
            } finally {
                setLoading(false);
            }
        };

        fetchActivity();
    }, [endDate, open, startDate]);

    const rangeText = startDate && endDate ? `${toApiDate(startDate)} – ${toApiDate(endDate)}` : '';
    const subtitle = loading
        ? rangeText
        : [rangeText, `${history.length} record${history.length === 1 ? '' : 's'}`].filter(Boolean).join(' · ');

    return (
        <Drawer
            anchor="right"
            open={open}
            onClose={onClose}
            PaperProps={{ sx: { width: { xs: '100%', sm: 440 }, display: 'flex', flexDirection: 'column' } }}
        >
            <LeaveDrawerHeader title="Leave activity" subtitle={subtitle} onClose={onClose} />

            <Box sx={{ flex: 1, minHeight: 0, overflowY: 'auto', p: 2 }}>
                {loading ? (
                    <Box display="flex" justifyContent="center" py={5}><CircularProgress size={24} /></Box>
                ) : history.length ? (
                    <Stack spacing={1}>
                        {history.map((item, index) => {
                            const name = item.requested_user_name || 'User';
                            const image = item.requested_user_thumb_image || item.requested_user_image;
                            const action = String(item.action || 'updated');
                            const message = String(item.message || 'Leave activity');
                            // Skip "Action by" when the message already names that person.
                            const showActionBy =
                                item.action_by && item.action_by !== name && !message.includes(item.action_by);
                            const actionNote =
                                item.action_note && item.action_note !== item.request_note ? item.action_note : null;
                            const actionNoteLabel =
                                action === 'approved' ? 'Approval note'
                                    : action === 'rejected' ? 'Rejection note'
                                        : action === 'cancelled' ? 'Cancellation note'
                                            : action === 'deleted' ? 'Deletion note'
                                                : 'Action note';

                            return (
                                <Box key={`${item.id || index}`} sx={leaveCardSx}>
                                    <Stack direction="row" alignItems="center" spacing={1.25}>
                                        <Avatar src={image || undefined} alt={name} sx={{ width: 32, height: 32, fontSize: '0.75rem' }}>
                                            {initialsOf(name)}
                                        </Avatar>
                                        <Box sx={{ minWidth: 0, flex: 1 }}>
                                            <Typography className="f-14" fontWeight={500} color="text.primary" noWrap>
                                                {name}
                                            </Typography>
                                            <Typography fontSize="0.75rem" color="text.secondary" noWrap>
                                                {[item.requested_user_trade_name, item.action_at].filter(Boolean).join(' · ')}
                                            </Typography>
                                        </Box>
                                        <ActivityTagBadge
                                            label={action}
                                            color={ACTION_COLOR[action] || 'grey.600'}
                                            outlined
                                        />
                                    </Stack>
                                    <Typography fontSize="0.8125rem" color="text.primary" mt={1} lineHeight={1.5}>
                                        {message}
                                    </Typography>
                                    {(showActionBy || item.request_note || actionNote) && (
                                        <Stack spacing={0.25} mt={0.75}>
                                            {showActionBy && <LeaveNote label="Action by">{item.action_by}</LeaveNote>}
                                            {item.request_note && <LeaveNote label="Request note">{item.request_note}</LeaveNote>}
                                            {actionNote && <LeaveNote label={actionNoteLabel}>{actionNote}</LeaveNote>}
                                        </Stack>
                                    )}
                                </Box>
                            );
                        })}
                    </Stack>
                ) : (
                    <LeaveDrawerEmpty text="No leave or holiday activity found." />
                )}
            </Box>
        </Drawer>
    );
}

function LeaveDetailsDrawer({
    open,
    onClose,
    title,
    leaves,
    loading = false,
    onOpenUser,
}: {
    open: boolean;
    onClose: () => void;
    title: string;
    leaves: any[];
    loading?: boolean;
    onOpenUser: (leave: any) => void;
}) {
    const sortedLeaves = [...leaves].sort((first, second) => {
        const firstDate = parseLeaveDate(first.start_date ?? first.date ?? first.date_formatted);
        const secondDate = parseLeaveDate(second.start_date ?? second.date ?? second.date_formatted);

        return (secondDate?.getTime() ?? 0) - (firstDate?.getTime() ?? 0);
    });

    return (
        <Drawer
            anchor="right"
            open={open}
            onClose={onClose}
            PaperProps={{ sx: { width: { xs: '100%', sm: 480 }, display: 'flex', flexDirection: 'column' } }}
        >
            <LeaveDrawerHeader
                title={title}
                subtitle={`${leaves.length} record${leaves.length === 1 ? '' : 's'}`}
                onClose={onClose}
            />

            <Box sx={{ flex: 1, minHeight: 0, overflowY: 'auto', p: 2 }}>
                {loading ? (
                    <Box display="flex" justifyContent="center" py={5}><CircularProgress size={24} /></Box>
                ) : sortedLeaves.length ? (
                    <Stack spacing={1}>
                        {sortedLeaves.map((leave, index) => {
                            const isClickable = !leave.is_holiday && !leave.is_absence;
                            const leaveDate = parseLeaveDate(leave.start_date ?? leave.date ?? leave.date_formatted);
                            const href = isClickable
                                ? getUserDetailsHref(leave.user_id, {
                                      tab: 'leave',
                                      leave_start: leaveDate ? format(startOfWeek(leaveDate), 'yyyy-MM-dd') : undefined,
                                      leave_end: leaveDate ? format(endOfWeek(leaveDate), 'yyyy-MM-dd') : undefined,
                                  })
                                : undefined;
                            const dateText = `${leave.start_date || leave.leave_date || '-'}${
                                !leave.is_holiday && leave.end_date && leave.end_date !== leave.start_date ? ` – ${leave.end_date}` : ''
                            }`;
                            const showTime =
                                (leave.is_absence || !isAllDayLeave(leave)) && (leave.start_time || leave.end_time);

                            const content = (
                                <Box
                                    sx={{
                                        ...leaveCardSx,
                                        cursor: isClickable ? 'pointer' : 'default',
                                        transition: 'border-color 0.15s',
                                        '&:hover': isClickable ? { borderColor: 'primary.main' } : {},
                                    }}
                                >
                                    <Stack direction="row" alignItems="center" spacing={1.25}>
                                        {leave.is_holiday ? (
                                            <Box sx={{ minWidth: 0, flex: 1 }}>
                                                <Typography className="f-14" fontWeight={500} color="text.primary" noWrap>
                                                    {leave.title || 'Holiday'}
                                                </Typography>
                                                <Typography fontSize="0.75rem" color="text.secondary" noWrap>
                                                    Added by {leave.added_by_name || '-'}
                                                </Typography>
                                            </Box>
                                        ) : (
                                            <>
                                                <Avatar
                                                    src={leave.user_thumb_image || leave.user_image || undefined}
                                                    alt={leave.user_name || 'User'}
                                                    sx={{ width: 32, height: 32, fontSize: '0.75rem' }}
                                                >
                                                    {initialsOf(leave.user_name)}
                                                </Avatar>
                                                <Box sx={{ minWidth: 0, flex: 1 }}>
                                                    <Typography className="f-14" fontWeight={500} color="text.primary" noWrap>
                                                        {leave.user_name || 'User'}
                                                    </Typography>
                                                    <Typography fontSize="0.75rem" color="text.secondary" noWrap>
                                                        {leave.is_absence ? leave.shift_name || 'Scheduled shift' : leave.leave_name || 'Leave'}
                                                    </Typography>
                                                </Box>
                                            </>
                                        )}
                                        {leave.is_holiday ? (
                                            <ActivityTagBadge label="Holiday" color="primary.main" outlined />
                                        ) : leave.is_absence ? (
                                            <ActivityTagBadge label="Absent" color="error.main" outlined />
                                        ) : leave.status_text ? (
                                            <ActivityTagBadge label={leave.status_text} color={getStatusColor(leave)} outlined />
                                        ) : null}
                                    </Stack>

                                    <Stack direction="row" spacing={2} flexWrap="wrap" useFlexGap mt={1}>
                                        <LeaveNote label={leave.is_holiday ? 'From' : 'Date'}>
                                            {leave.is_holiday ? leave.start_date || '-' : dateText}
                                        </LeaveNote>
                                        {leave.is_holiday && (
                                            <>
                                                <LeaveNote label="To">{leave.end_date || leave.start_date || '-'}</LeaveNote>
                                                <LeaveNote label="Days">{leave.total_day || 0}</LeaveNote>
                                            </>
                                        )}
                                        {showTime && (
                                            <LeaveNote label={leave.is_absence ? 'Shift' : 'Time'}>
                                                {leave.start_time || '-'} – {leave.end_time || '-'}
                                            </LeaveNote>
                                        )}
                                    </Stack>

                                    {!leave.is_absence && !leave.is_holiday && (
                                        <Stack spacing={0.25} sx={{ mt: 1, pt: 1, borderTop: '1px solid', borderColor: 'divider' }}>
                                            <LeaveNote label="Requested">
                                                {leave.requested_at || '-'}
                                                {leave.requested_by_name ? ` by ${leave.requested_by_name}` : ''}
                                            </LeaveNote>
                                            {leave.request_note && <LeaveNote label="Request note">{leave.request_note}</LeaveNote>}
                                            {leave.approved_at && (
                                                <LeaveNote label="Approved">
                                                    {leave.approved_at}
                                                    {leave.approved_by_name ? ` by ${leave.approved_by_name}` : ''}
                                                </LeaveNote>
                                            )}
                                            {leave.approval_note && <LeaveNote label="Approval note">{leave.approval_note}</LeaveNote>}
                                        </Stack>
                                    )}
                                </Box>
                            );

                            if (isClickable && href) {
                                return (
                                    <Link
                                        key={`${leave.id || leave.user_leave_id || index}`}
                                        href={href}
                                        style={{ textDecoration: 'none', color: 'inherit', display: 'block' }}
                                        onClick={(e) => {
                                            // Stay in HR: open the employee details drawer (Ctrl/Cmd-click still opens the profile).
                                            if (e.metaKey || e.ctrlKey) return;
                                            e.preventDefault();
                                            onClose();
                                            onOpenUser(leave);
                                        }}
                                    >
                                        {content}
                                    </Link>
                                );
                            }

                            return (
                                <Box key={`${leave.id || leave.user_leave_id || index}`}>
                                    {content}
                                </Box>
                            );
                        })}
                    </Stack>
                ) : (
                    <LeaveDrawerEmpty text="No leave records found." />
                )}
            </Box>
        </Drawer>
    );
}

const Leaves = () => {
    const router = useRouter();
    const session = useSession();
    const user = session.data?.user as User & { company_id?: number | null; id?: string | number | null } & { user_role_id: number; };
    const today = new Date();
    const storedRange = typeof window !== 'undefined' ? loadDateRangeFromStorage() : null;
    const defaultStart = startOfMonth(today);
    const defaultEnd = endOfMonth(today);

    const leaveListPreferencesCookieKey = useMemo(() => {
        if (!user?.company_id) return null;
        return `${LEAVE_LIST_PREFERENCES_COOKIE_PREFIX}_${user.id ?? 'user'}_${user.company_id}`;
    }, [user?.id, user?.company_id]);

    const [data, setData] = useState<any[]>([]);
    const [leaveTypes, setLeaveTypes] = useState<any[]>([]);
    const [summaryRows, setSummaryRows] = useState<any[]>([]);
    const [overviewLoading, setOverviewLoading] = useState(true);
    const [listLoading, setListLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 500 });
    const [totalRows, setTotalRows] = useState(0);
    const [pageCount, setPageCount] = useState(0);
    const [preferencesHydrated, setPreferencesHydrated] = useState(false);
    const [startDate, setStartDate] = useState<Date | null>(storedRange?.startDate || defaultStart);
    const [endDate, setEndDate] = useState<Date | null>(storedRange?.endDate || defaultEnd);
    const [calendarOpen, setCalendarOpen] = useState(false);
    const [calendarMonth, setCalendarMonth] = useState<Date>(startOfMonth(today));
    const [selectedCalendarDate, setSelectedCalendarDate] = useState<Date>(today);
    const [activityOpen, setActivityOpen] = useState(false);
    const [addLeaveOpen, setAddLeaveOpen] = useState(false);
    const [archivedLeaveOpen, setArchivedLeaveOpen] = useState(false);
    const [headerMenuAnchor, setHeaderMenuAnchor] = useState<null | HTMLElement>(null);
    const [columnPopover, setColumnPopover] = useState<HTMLElement | null>(null);
    const [columnVisibility, setColumnVisibility] = useState<VisibilityState>(
        storedRange?.columnVisibility || {},
    );
    const [selectedRowIds, setSelectedRowIds] = useState<Set<number>>(new Set());
    const [hoveredRow, setHoveredRow] = useState<number | null>(null);
    const [detailDrawer, setDetailDrawer] = useState<{ title: string; leaves: any[]; loading?: boolean } | null>(null);
    // HR > Leaves (new design): team filter, list/calendar view, summary strip and leave limits.
    const [teamId, setTeamId] = useState('');
    const [teams, setTeams] = useState<{ id: number; title: string }[]>([]);
    const [summary, setSummary] = useState<{ approved_leaves: number; pending_requests: number; on_leave_today: number; leave_limit_enabled: boolean; company_leave_limit: number | null } | null>(null);
    const [view, setView] = useState<'list' | 'calendar'>('list');
    const [limitDialog, setLimitDialog] = useState<{ userId: number | ''; useDefault: boolean; value: string } | null>(null);
    const [limitSaving, setLimitSaving] = useState(false);
    const [drawerUserId, setDrawerUserId] = useState<number | null>(null);
    const overviewAbortRef = useRef<AbortController | null>(null);
    const listAbortRef = useRef<AbortController | null>(null);
    const skipNextPageResetRef = useRef(false);

    useEffect(() => {
        if (!leaveListPreferencesCookieKey) {
            setPreferencesHydrated(false);
            return;
        }

        try {
            const stored = readListingTableState(leaveListPreferencesCookieKey);
            if (stored) {
                const parsed = JSON.parse(stored) as LeaveListStoredPreferences;
                const nextPagination = normalizeStoredLeavePagination(parsed.pagination);
                const nextSearch = typeof parsed.search === 'string' ? parsed.search : '';

                skipNextPageResetRef.current = true;
                setSearchTerm(nextSearch);
                setDebouncedSearch(nextSearch.trim());
                setPagination(nextPagination);
            }
        } catch (error) {
            console.error('Failed to load leave list preferences cookie:', error);
            removeListingTableState(leaveListPreferencesCookieKey);
        } finally {
            setPreferencesHydrated(true);
        }
    }, [leaveListPreferencesCookieKey]);

    useEffect(() => {
        if (!leaveListPreferencesCookieKey || !preferencesHydrated) return;

        writeListingTableState(
            leaveListPreferencesCookieKey,
            JSON.stringify({
                search: searchTerm,
                pagination: {
                    pageIndex: pagination.pageIndex,
                    pageSize: pagination.pageSize,
                },
            }),
        );
    }, [
        leaveListPreferencesCookieKey,
        preferencesHydrated,
        searchTerm,
        pagination.pageIndex,
        pagination.pageSize,
    ]);

    useEffect(() => {
        const timer = setTimeout(() => setDebouncedSearch(searchTerm.trim()), 300);
        return () => clearTimeout(timer);
    }, [searchTerm]);

    useEffect(() => {
        if (!preferencesHydrated) return;
        if (skipNextPageResetRef.current) {
            skipNextPageResetRef.current = false;
            return;
        }
        setPagination((prev) => (prev.pageIndex === 0 ? prev : { ...prev, pageIndex: 0 }));
    }, [debouncedSearch, startDate, endDate, teamId, preferencesHydrated]);

    const fetchOverview = useCallback(async (
        start: Date,
        end: Date,
        search: string,
        pageIndex: number,
        pageSize: number,
        team: string,
    ) => {
        overviewAbortRef.current?.abort();
        const overviewController = new AbortController();
        overviewAbortRef.current = overviewController;

        setOverviewLoading(true);

        try {
            const overviewResponse = await api.get('user-leaves/overview', {
                params: {
                    start_date: toApiDate(start),
                    end_date: toApiDate(end),
                    ...(search ? { search } : {}),
                    ...(team ? { team_id: team } : {}),
                    page: pageIndex + 1,
                    limit: pageSize,
                },
                signal: overviewController.signal,
            });

            if (overviewController.signal.aborted) return;

            const rows = overviewResponse.data?.data || [];
            const pag = overviewResponse.data?.pagination;
            setSummaryRows(rows);
            setSummary(overviewResponse.data?.summary ?? null);
            if (Array.isArray(overviewResponse.data?.teams)) setTeams(overviewResponse.data.teams);
            setTotalRows(Number(pag?.totalItems ?? rows.length) || 0);
            setPageCount(Number(pag?.totalPages ?? 1) || 1);
        } catch (err) {
            if (isRequestAbortError(err) || overviewController.signal.aborted) return;
            console.error('Failed to fetch leave overview', err);
            setSummaryRows([]);
            setTotalRows(0);
            setPageCount(0);
        } finally {
            if (!overviewController.signal.aborted) {
                setOverviewLoading(false);
            }
        }
    }, []);

    const fetchList = useCallback(async (start: Date, end: Date, options?: { force?: boolean }) => {
        const cacheKey = getLeavesRangeCacheKey(start, end);

        if (!options?.force) {
            const cached = leavesListCache.get(cacheKey);
            if (cached) {
                setData(cached.data);
                setLeaveTypes(cached.leaveTypes);
                setListLoading(false);
                return;
            }
        }

        listAbortRef.current?.abort();
        const listController = new AbortController();
        listAbortRef.current = listController;

        setListLoading(true);

        try {
            const leavesResponse = await api.get('user-leaves/get-list', {
                params: {
                    start_date: toApiDate(start),
                    end_date: toApiDate(end),
                },
                signal: listController.signal,
            });

            if (listController.signal.aborted) return;

            const listResult = leavesResponse.data?.data || [];
            const leaveTypesResult = leavesResponse.data?.leave_types || [];
            setData(listResult);
            setLeaveTypes(leaveTypesResult);
            leavesListCache.set(cacheKey, {
                data: listResult,
                leaveTypes: leaveTypesResult,
            });
        } catch (err) {
            if (isRequestAbortError(err) || listController.signal.aborted) return;
            console.error('Failed to fetch leave list', err);
            setData([]);
            setLeaveTypes([]);
        } finally {
            if (!listController.signal.aborted) {
                setListLoading(false);
            }
        }
    }, []);

    const refreshLeaves = useCallback(() => {
        if (!startDate || !endDate) return;
        leavesListCache.delete(getLeavesRangeCacheKey(startDate, endDate));
        fetchOverview(startDate, endDate, debouncedSearch, pagination.pageIndex, pagination.pageSize, teamId);
        fetchList(startDate, endDate, { force: true });
    }, [startDate, endDate, debouncedSearch, pagination.pageIndex, pagination.pageSize, teamId, fetchOverview, fetchList]);

    useEffect(() => {
        if (!preferencesHydrated || !startDate || !endDate) return;

        fetchOverview(startDate, endDate, debouncedSearch, pagination.pageIndex, pagination.pageSize, teamId);

        return () => {
            overviewAbortRef.current?.abort();
        };
    }, [
        preferencesHydrated,
        startDate,
        endDate,
        debouncedSearch,
        pagination.pageIndex,
        pagination.pageSize,
        teamId,
        fetchOverview,
    ]);

    useEffect(() => {
        if (!startDate || !endDate) return;

        fetchList(startDate, endDate);

        return () => {
            listAbortRef.current?.abort();
        };
    }, [startDate, endDate, fetchList]);

    useEffect(() => {
        saveDateRangeToStorage(startDate, endDate, columnVisibility);
    }, [startDate, endDate, columnVisibility]);

    useEffect(() => {
        setSelectedRowIds(new Set());
    }, [summaryRows, startDate, endDate, debouncedSearch, pagination.pageIndex]);

    const handleDateRangeChange = (range: { from: Date | null; to: Date | null }) => {
        if (!range.from || !range.to) return;

        setStartDate(range.from);
        setEndDate(range.to);
        saveDateRangeToStorage(range.from, range.to, columnVisibility);
    };

    const leavesForDate = (date: Date) =>
        data.filter((leave) => {
            if (!isCalendarLeave(leave)) return false;

            const normalizedDate = startOfDay(date);
            const leaveStart = parseLeaveDate(leave.start_date || leave.leave_date);
            const leaveEnd = parseLeaveDate(leave.end_date || leave.start_date || leave.leave_date);

            if (!leaveStart) return false;

            return normalizedDate >= startOfDay(leaveStart) && normalizedDate <= startOfDay(leaveEnd || leaveStart);
        });

    const matchesSummaryColumn = useCallback(
        (leave: any, column: (typeof SUMMARY_COLUMNS)[number]) => {
            const leaveName = normalizeLabel(leave.leave_name || leave.name);
            const isHoliday = ['holiday', 'public holiday'].includes(leaveName);

            if (column.key === 'holiday') return isHoliday;

            // Holidays have their own column, so keep these categories mutually exclusive.
            if (isHoliday) return false;

            if (getLeaveType(leave) === column.leaveType) return true;

            const leaveId = Number(leave.leave_id ?? leave.id);
            if (!leaveId) return false;

            return leaveTypes.some(
                (leaveType) =>
                    Number(leaveType.id) === leaveId &&
                    getLeaveType(leaveType) === column.leaveType,
            );
        },
        [leaveTypes],
    );

    const getLeaveColumnKey = useCallback((leave: any) => {
        return SUMMARY_COLUMNS.find((column) => matchesSummaryColumn(leave, column))?.key;
    }, [matchesSummaryColumn]);

    const fallbackSummaryRows = useMemo(() => {
        const rows = new Map<number, any>();

        data.forEach((leave) => {
            const userId = Number(leave.user_id);
            if (!userId) return;

            const existing = rows.get(userId) || {
                user_id: userId,
                user_name: leave.user_name || leave.name || 'User',
                role_name: leave.role_name || leave.user_role_name || leave.designation || '',
                user_image: leave.user_image,
                user_thumb_image: leave.user_thumb_image,
                leave_counts: {},
                total_absence_days: 0,
            };
            const count = getLeaveUnitCount(leave);
            const columnKey = getLeaveColumnKey(leave);

            if (columnKey) {
                existing[columnKey] = Number(existing[columnKey] || 0) + count;
            }

            if (leave.leave_id) {
                existing.leave_counts[String(leave.leave_id)] =
                    Number(existing.leave_counts[String(leave.leave_id)] || 0) + count;
            }

            existing.total_absence_days = Number(existing.total_absence_days || 0) + count;
            rows.set(userId, existing);
        });

        return Array.from(rows.values());
    }, [data, getLeaveColumnKey]);

    const tableRows = summaryRows.length ? summaryRows : fallbackSummaryRows;

    const openUserLeaveDetails = (userId: number, leave?: any) => {
        if (startDate && endDate) saveDateRangeToStorage(startDate, endDate, columnVisibility);

        const leaveDate = parseLeaveDate(leave?.start_date ?? leave?.date ?? leave?.date_formatted);
        router.push(getUserDetailsHref(userId, {
            tab: 'leave',
            leave_start: leaveDate ? format(startOfWeek(leaveDate), 'yyyy-MM-dd') : undefined,
            leave_end: leaveDate ? format(endOfWeek(leaveDate), 'yyyy-MM-dd') : undefined,
        }));
    };

    const getSummaryColumnCount = (row: any, column: (typeof SUMMARY_COLUMNS)[number]) => {
        const directValue = row[column.key];
        if (directValue !== undefined && directValue !== null) return Number(directValue);

        const matchingLeaveTypes = leaveTypes.filter((leaveType) =>
            matchesSummaryColumn(leaveType, column),
        );
        const matchingLeaveCount = matchingLeaveTypes.length
            ? matchingLeaveTypes.reduce(
                (total, leaveType) => total + Number(row.leave_counts?.[String(leaveType.id)] ?? 0),
                0,
            )
            : undefined;

        const fallbackValue =
            row[column.key] ??
            row[`${column.key}_days`] ??
            row[`${column.key}_count`] ??
            row[`total_${column.key}`] ??
            row[`total_${column.key}_days`];

        return Number(matchingLeaveCount ?? fallbackValue ?? 0);
    };

    const getRowLeaves = (userId: number, column?: (typeof SUMMARY_COLUMNS)[number]) =>
        data.filter((leave) => {
            const sameUser = Number(leave.user_id) === Number(userId);
            const sameLeave = !column || matchesSummaryColumn(leave, column);
            return sameUser && sameLeave;
        });

    const openLeaveDetails = async (row: any, column?: (typeof SUMMARY_COLUMNS)[number]) => {
        const buildAbsenceLeaves = () =>
            (row.absence_details || []).map((absence: any, index: number) => ({
                ...absence,
                id: `absence-${row.user_id}-${absence.date}-${absence.shift_id || index}`,
                is_absence: true,
                user_id: row.user_id,
                user_name: row.user_name,
                user_image: row.user_image,
                user_thumb_image: row.user_thumb_image,
                start_date: absence.date_formatted || absence.date,
                start_time: absence.shift_start_time,
                end_time: absence.shift_end_time,
            }));

        const rowLeaveDetails = column ? row[`${column.key}_details`] : null;

        let leaves = column?.key === 'holiday'
            ? (row.holiday_details || []).map((holiday: any) => ({
                ...holiday,
                is_holiday: true,
                user_id: row.user_id,
            }))
            : column
                ? Array.isArray(rowLeaveDetails) && rowLeaveDetails.length
                    ? rowLeaveDetails.map((leave: any) => ({
                        ...leave,
                        user_id: row.user_id,
                        user_name: leave.user_name || row.user_name,
                        user_image: leave.user_image || row.user_image,
                        user_thumb_image: leave.user_thumb_image || row.user_thumb_image,
                    }))
                    : getRowLeaves(row.user_id, column)
                : buildAbsenceLeaves();
        const title = column ? `${row.user_name || 'User'} - ${column.label}` : `${row.user_name || 'User'} - Absence`;

        const hasExpectedRecords = column && column.key !== 'holiday' && getSummaryColumnCount(row, column) > 0;
        if (hasExpectedRecords && leaves.length === 0) {
            const localLeaves = getRowLeaves(row.user_id, column);
            if (localLeaves.length > 0) {
                setDetailDrawer({ title, leaves: localLeaves });
                return;
            }

            if (!startDate || !endDate) {
                setDetailDrawer({ title, leaves: [] });
                return;
            }

            setDetailDrawer({ title, leaves: [], loading: true });

            try {
                const res = await api.get('user-leaves/get-list', {
                    params: {
                        start_date: toApiDate(startDate),
                        end_date: toApiDate(endDate),
                        user_id: row.user_id,
                    },
                });

                leaves = (res.data?.data || []).filter((leave: any) => matchesSummaryColumn(leave, column));
            } catch (err) {
                console.error('Failed to fetch user leave details', err);
            }
        }

        setDetailDrawer({ title, leaves });
    };

    const columns = [
        columnHelper.accessor('user_name', {
            id: 'user_name',
            header: 'Employee',
            meta: { label: 'Employee' },
            cell: (info: any) => {
                const row = info.row.original;
                return (
                    <Link
                        href={getUserDetailsHref(row?.user_id, { tab: 'leave' })}
                        style={{ textDecoration: 'none', color: 'inherit' }}
                        onClick={(e) => {
                            // Opens the HR employee details drawer; the link still works with Ctrl/Cmd-click.
                            e.stopPropagation();
                            if (e.metaKey || e.ctrlKey) return;
                            e.preventDefault();
                            setDrawerUserId(row?.user_id);
                        }}
                    >
                        <Stack direction="row" alignItems="center" spacing={1.25} sx={{ '&:hover .leave-name': { color: 'primary.main' } }}>
                            <Avatar src={row?.user_thumb_image || undefined} alt={row?.user_name} sx={{ width: 30, height: 30, fontSize: '0.85rem', bgcolor: '#777e89' }}>
                                {String(row?.user_name ?? '').charAt(0).toUpperCase()}
                            </Avatar>
                            <Box sx={{ minWidth: 0 }}>
                                <Typography className="leave-name" noWrap sx={{ fontSize: '0.86rem', fontWeight: 500, maxWidth: 220 }}>
                                    {row.user_name}
                                </Typography>
                                <Typography noWrap sx={{ fontSize: '0.75rem', color: 'text.secondary', maxWidth: 220 }}>
                                    {row.trade_name || '—'}
                                </Typography>
                            </Box>
                        </Stack>
                    </Link>
                );
            },
        }),
        columnHelper.accessor('team_name', {
            id: 'team_name',
            header: 'Team',
            meta: { label: 'Team' },
            cell: (info) => (
                <Typography className="f-14" noWrap sx={{ maxWidth: 160 }} title={info.getValue() ?? ''}>
                    {info.getValue() || '—'}
                </Typography>
            ),
        }),
        ...SUMMARY_COLUMNS.map((summaryColumn) =>
            columnHelper.accessor(
                (row) => getSummaryColumnCount(row, summaryColumn),
                {
                    id: summaryColumn.key,
                    size: 160,
                    header: summaryColumn.label,
                    meta: { label: summaryColumn.label },
                    cell: (info) => (
                        <DayCount
                            value={Number(info.getValue() ?? 0)}
                            onClick={() => openLeaveDetails(info.row.original, summaryColumn)}
                        />
                    ),
                },
            ),
        ),
        columnHelper.accessor('total_absence_days', {
            id: 'total_absence_days',
            size: 160,
            header: 'Absence',
            meta: { label: 'Absence' },
            cell: (info) => (
                <DayCount value={Number(info.getValue() ?? 0)} onClick={() => openLeaveDetails(info.row.original)} />
            ),
        }),
        columnHelper.accessor('leave_limit', {
            id: 'leave_limit',
            header: 'Leave limit',
            meta: { label: 'Leave limit' },
            cell: (info) => {
                const row = info.row.original;
                const limit = info.getValue();
                return (
                    <Button
                        size="small"
                        endIcon={<IconPencil size={14} />}
                        onClick={(event) => {
                            event.stopPropagation();
                            openLimitDialog(row);
                        }}
                        aria-label={`Edit leave limit for ${row.user_name}`}
                        sx={{ textTransform: 'none', minWidth: 0, px: 0.5, fontSize: '0.82rem', color: 'primary.main', fontWeight: row.leave_limit_is_custom ? 700 : 500, '& .MuiButton-endIcon': { color: 'text.secondary', ml: 0.5 } }}
                    >
                        {limit == null ? '—' : `${formatCount(Number(limit))} d`}
                    </Button>
                );
            },
        }),
        columnHelper.accessor('holiday_balance', {
            id: 'holiday_balance',
            header: 'Holiday balance',
            meta: { label: 'Holiday balance' },
            cell: (info) => {
                const value = info.getValue();
                return (
                    <Typography sx={{ fontSize: '0.82rem', color: value != null && Number(value) <= 0 ? 'error.main' : 'text.primary' }}>
                        {value == null ? '—' : `${formatCount(Number(value))} d`}
                    </Typography>
                );
            },
        }),
    ];

    const openLimitDialog = (row?: any) => {
        setLimitDialog({
            userId: row?.user_id ?? '',
            useDefault: !row?.leave_limit_is_custom,
            value: String(row?.leave_limit ?? summary?.company_leave_limit ?? ''),
        });
    };

    // Saves one employee's limit through the existing Leaves General settings endpoint (it takes the full list).
    const saveLeaveLimit = async () => {
        if (!limitDialog || !limitDialog.userId) return;
        setLimitSaving(true);
        try {
            const res = await api.get('setting/leaves-general-settings');
            const current = res.data?.data ?? {};
            const others = (current.user_limits ?? [])
                .filter((entry: any) => Number(entry.user_id) !== Number(limitDialog.userId))
                .map((entry: any) => ({ user_id: Number(entry.user_id), limit: Number(entry.limit) }));
            const userLimits = limitDialog.useDefault
                ? others
                : [...others, { user_id: Number(limitDialog.userId), limit: Number(limitDialog.value) }];
            const saved = await api.post('setting/leaves-general-settings', {
                is_leave_limit: Boolean(current.is_leave_limit),
                leave_limit: Number(current.leave_limit ?? 0),
                user_limits: userLimits,
                removed_user_ids: limitDialog.useDefault ? [Number(limitDialog.userId)] : [],
            });
            toast.success(saved.data?.message || 'Leave limit saved');
            setLimitDialog(null);
            refreshLeaves();
        } catch {
            // shown by the API interceptor
        } finally {
            setLimitSaving(false);
        }
    };

    const table = useReactTable({
        data: tableRows,
        columns,
        state: { columnVisibility, pagination },
        onColumnVisibilityChange: setColumnVisibility,
        onPaginationChange: setPagination,
        pageCount,
        rowCount: totalRows,
        manualPagination: true,
        enableSorting: false,
        autoResetPageIndex: false,
        getCoreRowModel: getCoreRowModel(),
        getRowId: (row) => String(row.user_id),
    });

    // Calendar view: one column per day of the selected range (capped at 62 days).
    const calendarDates = useMemo(() => {
        const dates: Date[] = [];
        if (!startDate || !endDate) return dates;
        for (let d = startOfDay(startDate); d <= endDate && dates.length < 62; d = addDays(d, 1)) dates.push(d);
        return dates;
    }, [startDate, endDate]);

    const leavesForUserOnDate = (userId: number, date: Date) =>
        data.find((leave) => {
            if (Number(leave.user_id) !== Number(userId) || !isCalendarLeave(leave)) return false;
            const from = parseLeaveDate(leave.start_date || leave.leave_date);
            const to = parseLeaveDate(leave.end_date || leave.start_date || leave.leave_date);
            return !!from && !!to && startOfDay(date) >= startOfDay(from) && startOfDay(date) <= startOfDay(to);
        });

    const calendarDays = getMonthDays(calendarMonth);
    const selectedDateLeaves = leavesForDate(selectedCalendarDate);
    const calendarWeekCount = Math.ceil(calendarDays.length / 7);

    const simpleColumns = columns.map((column) => ({
        name: column.id ?? 'Unnamed Column',
        width: 'auto',
    }));

    return (
       <PermissionGuard permission="Leaves">
         <Box sx={{
            // Keep scrolling inside the table, matching the Time Clock screen.
            // This lets MUI's sticky table header remain anchored while rows scroll.
            height: 'calc(100vh - var(--page-offset, 100px))',
            display: 'flex',
            flexDirection: 'column',
            bgcolor: '#fff',
            overflow: 'hidden',
        }}>
            <Box sx={{ px: 2, py: 1.5 }}>
                <Stack direction={{ xs: 'column', lg: 'row' }} spacing={1} alignItems={{ lg: 'center' }} sx={{ flexWrap: { lg: 'nowrap' } }}>
                    <Stack direction={{ xs: 'column', md: 'row' }} spacing={1} alignItems={{ md: 'center' }} sx={{ flexShrink: 0 }}>
                        <DateRangePickerBox from={startDate} to={endDate} onChange={handleDateRangeChange} />
                        <TextField
                            size="small"
                            placeholder="Search employees"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            sx={{ width: { xs: '100%', md: 260 } }}
                            InputProps={{
                                startAdornment: (
                                    <InputAdornment position="start">
                                        <IconSearch size={17} />
                                    </InputAdornment>
                                ),
                            }}
                        />
                        <TextField
                            select
                            size="small"
                            value={teamId}
                            onChange={(e) => setTeamId(e.target.value)}
                            sx={{ minWidth: 160 }}
                            SelectProps={{ displayEmpty: true }}
                            inputProps={{ 'aria-label': 'Team' }}
                        >
                            <MenuItem value="">All teams</MenuItem>
                            {teams.map((team) => (
                                <MenuItem key={team.id} value={String(team.id)}>
                                    {team.title}
                                </MenuItem>
                            ))}
                        </TextField>
                    </Stack>
                    <Box sx={{ flex: 1 }} />
                    <Stack direction="row" spacing={0.75} alignItems="center" sx={{ flexShrink: 0 }}>
                        <Stack direction="row" role="tablist" sx={{ p: '3px', gap: '2px', border: 1, borderColor: 'divider', borderRadius: '9px' }}>
                            {([
                                { value: 'list', label: 'List', icon: <IconList size={16} /> },
                                { value: 'calendar', label: 'Calendar', icon: <IconCalendar size={16} /> },
                            ] as const).map((item) => (
                                <Button
                                    key={item.value}
                                    role="tab"
                                    aria-selected={view === item.value}
                                    onClick={() => setView(item.value)}
                                    startIcon={item.icon}
                                    disableRipple
                                    sx={{
                                        textTransform: 'none',
                                        minWidth: 0,
                                        px: 1.25,
                                        py: 0.5,
                                        borderRadius: '7px',
                                        fontSize: '0.8rem',
                                        fontWeight: view === item.value ? 500 : 400,
                                        color: view === item.value ? 'primary.main' : 'text.secondary',
                                        bgcolor: view === item.value ? 'primary.light' : 'transparent',
                                        '& .MuiButton-startIcon': { mr: 0.5 },
                                    }}
                                >
                                    {item.label}
                                </Button>
                            ))}
                        </Stack>
                        <Button variant="outlined" onClick={() => openLimitDialog()} sx={{ textTransform: 'none', whiteSpace: 'nowrap' }}>
                            Leave limits
                        </Button>
                        <Button variant="outlined" onClick={() => setActivityOpen(true)} sx={{ textTransform: 'none', whiteSpace: 'nowrap' }}>
                            Activity
                        </Button>
                        {view === 'list' && (
                            <Button
                                variant="outlined"
                                startIcon={<IconLayoutGrid size={15} />}
                                endIcon={<IconChevronDown size={13} />}
                                onClick={(event) => setColumnPopover(event.currentTarget)}
                                aria-label="Column visibility"
                                sx={{ textTransform: 'none', fontWeight: 500, whiteSpace: 'nowrap' }}
                            >
                                Columns
                            </Button>
                        )}
                         <Button
                            variant="contained"
                            startIcon={<IconPlus size={16} />}
                            onClick={() => setAddLeaveOpen(true)}
                            sx={{ textTransform: 'none', fontWeight: 500, whiteSpace: 'nowrap' }}
                        >
                            Add leave
                        </Button>
                        <Tooltip title="More">
                            <IconButton color="primary" onClick={(event) => setHeaderMenuAnchor(event.currentTarget)}>
                                <IconDotsVertical size={20} />
                            </IconButton>
                        </Tooltip>
                        <Menu
                            anchorEl={headerMenuAnchor}
                            open={Boolean(headerMenuAnchor)}
                            onClose={() => setHeaderMenuAnchor(null)}
                            anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
                            transformOrigin={{ vertical: 'top', horizontal: 'right' }}
                        >
                            <MenuItem
                                onClick={() => {
                                    setHeaderMenuAnchor(null);
                                    setCalendarOpen(true);
                                }}
                            >
                                <ListItemIcon>
                                    <IconCalendar size={18} />
                                </ListItemIcon>
                                Month calendar
                            </MenuItem>
                            {user.user_role_id === 1 && (
                                <MenuItem
                                    onClick={() => {
                                        setHeaderMenuAnchor(null);
                                        setArchivedLeaveOpen(true);
                                    }}
                                >
                                    <ListItemIcon>
                                        <IconNotes size={18} />
                                    </ListItemIcon>
                                    Archived Leave
                                </MenuItem>
                            )}
                        </Menu>
                    </Stack>
                </Stack>
            </Box>

            <Stack
                direction="row"
                alignItems="center"
                spacing={2.5}
                flexWrap="wrap"
                useFlexGap
                sx={{ px: 2, py: 1, borderTop: 1, borderColor: 'divider', fontSize: '0.85rem', color: 'text.secondary' }}
            >
                <span><Box component="strong" sx={{ color: 'text.primary', fontWeight: 600 }}>{summary?.approved_leaves ?? 0}</Box> approved leaves</span>
                <span><Box component="strong" sx={{ color: 'text.primary', fontWeight: 600 }}>{summary?.pending_requests ?? 0}</Box> pending requests</span>
                <span><Box component="strong" sx={{ color: 'text.primary', fontWeight: 600 }}>{summary?.on_leave_today ?? 0}</Box> on leave today</span>
                {view === 'calendar' && (
                    <Stack direction="row" spacing={2} alignItems="center" sx={{ ml: 'auto' }}>
                        {[
                            { label: 'Paid', color: LEAVE_TYPE_COLOR.paid },
                            { label: 'Unpaid', color: LEAVE_TYPE_COLOR.unpaid },
                            { label: 'Pending', color: LEAVE_STATUS_COLOR.pending },
                        ].map((item) => (
                            <Stack key={item.label} direction="row" spacing={0.75} alignItems="center">
                                <Box sx={{ width: 10, height: 10, borderRadius: '3px', backgroundColor: item.color }} />
                                <Typography fontSize="0.75rem" color="text.secondary">{item.label}</Typography>
                            </Stack>
                        ))}
                    </Stack>
                )}
            </Stack>

            <Divider />

            <Popover
                open={Boolean(columnPopover)}
                anchorEl={columnPopover}
                onClose={() => setColumnPopover(null)}
                anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
                transformOrigin={{ vertical: 'top', horizontal: 'right' }}
                PaperProps={{ sx: { width: 240, p: 1.25, borderRadius: 2 } }}
            >
                <Typography fontWeight={500} fontSize="0.8125rem" mb={1}>Show columns</Typography>
                <FormGroup>
                    {table.getAllLeafColumns().filter((column) => column.getCanHide()).map((column) => (
                        <FormControlLabel
                            key={column.id}
                            control={
                                <CustomCheckbox
                                    size="small"
                                    checked={column.getIsVisible()}
                                    onChange={column.getToggleVisibilityHandler()}
                                />
                            }
                            label={(column.columnDef.meta as any)?.label || column.id}
                        />
                    ))}
                </FormGroup>
            </Popover>

            {view === 'calendar' ? (
                <Box sx={{ flex: 1, minHeight: 0, overflow: 'auto', borderTop: 1, borderColor: 'divider' }}>
                    <Box sx={{ display: 'grid', gridTemplateColumns: `210px repeat(${calendarDates.length}, minmax(32px, 1fr))`, minWidth: 210 + calendarDates.length * 32 }}>
                        <Box sx={{ position: 'sticky', left: 0, top: 0, zIndex: 3, bgcolor: 'background.paper', px: 1.5, py: 1, borderBottom: 1, borderRight: 1, borderColor: 'divider', fontSize: '0.8rem', fontWeight: 500 }}>
                            Employee
                        </Box>
                        {calendarDates.map((date) => {
                            const weekend = date.getDay() === 0 || date.getDay() === 6;
                            const isToday = isSameDay(date, today);
                            return (
                                <Box
                                    key={date.toISOString()}
                                    sx={{ position: 'sticky', top: 0, zIndex: 2, textAlign: 'center', py: 0.5, borderBottom: 1, borderColor: 'divider', bgcolor: isToday ? 'primary.light' : weekend ? '#f6f7f9' : 'background.paper' }}
                                >
                                    <Typography fontSize="0.65rem" color="text.secondary">{format(date, 'EEEEEE')}</Typography>
                                    <Typography fontSize="0.8rem" fontWeight={isToday ? 700 : 500}>{format(date, 'd')}</Typography>
                                </Box>
                            );
                        })}
                        {tableRows.map((row: any) => (
                            <React.Fragment key={row.user_id}>
                                <Box
                                    onClick={() => setDrawerUserId(row.user_id)}
                                    sx={{ position: 'sticky', left: 0, zIndex: 1, bgcolor: 'background.paper', px: 1.5, py: 0.75, borderBottom: 1, borderRight: 1, borderColor: 'divider', display: 'flex', alignItems: 'center', gap: 1, cursor: 'pointer', minWidth: 0 }}
                                >
                                    <Avatar src={row.user_thumb_image || undefined} sx={{ width: 26, height: 26, fontSize: '0.7rem' }}>
                                        {initialsOf(row.user_name)}
                                    </Avatar>
                                    <Box sx={{ minWidth: 0 }}>
                                        <Typography fontSize="0.8rem" fontWeight={500} noWrap>{row.user_name}</Typography>
                                        <Typography fontSize="0.7rem" color="text.secondary" noWrap>{row.trade_name || '—'}</Typography>
                                    </Box>
                                </Box>
                                {calendarDates.map((date) => {
                                    const weekend = date.getDay() === 0 || date.getDay() === 6;
                                    const leave = leavesForUserOnDate(row.user_id, date);
                                    return (
                                        <Box
                                            key={date.toISOString()}
                                            sx={{ borderBottom: 1, borderColor: 'divider', p: '3px', bgcolor: isSameDay(date, today) ? 'primary.light' : weekend ? '#f6f7f9' : 'transparent', minHeight: 44 }}
                                        >
                                            {leave && (
                                                <Tooltip title={`${getLeaveType(leave) || 'Leave'} · ${leave.status_text || ''} · ${leave.start_date} – ${leave.end_date}`}>
                                                    <Box
                                                        onClick={() => setDetailDrawer({ title: row.user_name, leaves: [leave] })}
                                                        sx={{ height: '100%', minHeight: 36, borderRadius: '5px', cursor: 'pointer', bgcolor: getLeaveColor(leave), opacity: isPendingLeave(leave) ? 0.6 : 1 }}
                                                    />
                                                </Tooltip>
                                            )}
                                        </Box>
                                    );
                                })}
                            </React.Fragment>
                        ))}
                    </Box>
                </Box>
            ) : (
            <>
            <TableContainer
                sx={{
                    flex: 1,
                    minHeight: 0,
                    overflowX: 'auto',
                    overflowY: 'auto',
                }}
            >
                <Table
                    stickyHeader
                    sx={{
                        tableLayout: 'auto',
                    }}
                >
                    <TableHead>
                        {table.getHeaderGroups().map((headerGroup) => (
                            <TableRow key={headerGroup.id}>
                                {headerGroup.headers.map((header, index) => {
                                    const isActive = header.column.getIsSorted();
                                    const isAsc = header.column.getIsSorted() === 'asc';
                                    // The last column takes the spare width, so the columns sit together with a little room:
                                    // Name 260px, the select box its own size, every other column 140px.
                                    const isLast = index === headerGroup.headers.length - 1;
                                    const minColumnWidth = header.column.id === 'select'
                                        ? header.getSize()
                                        : header.column.id === 'user_name' ? 300 : header.column.id === 'team_name' ? 170 : 150;
                                    const isSortable = header.column.getCanSort();
                                    return (
                                        <TableCell
                                            key={header.id}
                                            align="left"
                                            sx={{
                                                position: 'sticky',
                                                top: 0,
                                                zIndex: 11,
                                                p: 0,
                                                pl: 1,
                                                bgcolor: '#f3f5f6',
                                                borderRight: isLast ? 0 : '1px solid',
                                                borderRightColor: 'divider',
                                                width: isLast ? '100%' : minColumnWidth,
                                                minWidth: minColumnWidth,
                                                whiteSpace: 'nowrap',
                                            }}
                                        >
                                            <Box
                                                onClick={header.column.getToggleSortingHandler()}
                                                sx={{
                                                    cursor: isSortable ? 'pointer' : 'default',
                                                    border: '2px solid transparent',
                                                    borderRadius: '6px',
                                                    py: 1.5,
                                                    ml: 0.5,
                                                    fontWeight: isActive ? 600 : 500,
                                                    display: 'inline-flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    '&:hover': { color: '#888' },
                                                    '&:hover .hoverIcon': { opacity: 1 },
                                                }}
                                            >
                                                <Typography component="span" sx={{ fontSize: '0.8rem', fontWeight: 600, color: 'text.primary' }}>
                                                    {flexRender(header.column.columnDef.header, header.getContext())}
                                                </Typography>
                                                {isSortable && (
                                                    <Box
                                                        component="span"
                                                        className="hoverIcon"
                                                        ml={0.5}
                                                        sx={{
                                                            transition: 'opacity 0.2s',
                                                            opacity: isActive ? 1 : 0,
                                                            fontSize: '0.9rem',
                                                            color: isActive ? '#000' : '#888',
                                                        }}
                                                    >
                                                        {isActive ? (isAsc ? '↑' : '↓') : '↑'}
                                                    </Box>
                                                )}
                                            </Box>
                                        </TableCell>
                                    );
                                })}
                            </TableRow>
                        ))}
                    </TableHead>
                    <TableBody>
                        {overviewLoading ? (
                            <SkeletonLoader
                                columns={simpleColumns}
                                rowCount={simpleColumns.length}
                            />
                        ) : tableRows.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={columns.length}>
                                    <Box
                                        sx={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            height: 'calc(50vh - 100px)',
                                        }}
                                    >
                                        <Image
                                            src="/images/no-data.png"
                                            alt="No data"
                                            style={{
                                                maxWidth: '100%',
                                                maxHeight: '100%',
                                            }}
                                            width={200}
                                            height={200}
                                        />
                                    </Box>
                                </TableCell>
                            </TableRow>
                        ) : (
                            table.getRowModel().rows.map((row) => (
                                <TableRow
                                    hover
                                    key={row.id}
                                    onMouseEnter={() => setHoveredRow(row.original.user_id)}
                                    onMouseLeave={() => setHoveredRow(null)}
                                    sx={{ transition: 'background-color 0.2s ease' }}
                                >
                                    {row.getVisibleCells().map((cell) => (
                                        <TableCell
                                            key={cell.id}
                                            sx={{ py: 1.1, px: 1.5 }}
                                            align="left"
                                        >
                                            {flexRender(cell.column.columnDef.cell, cell.getContext())}
                                        </TableCell>
                                    ))}
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </TableContainer>
            {tableRows.length ? <Divider /> : <></>}
            </>
            )}

            <TablePaginationFooter
                table={table}
                totalRows={totalRows}
                sx={{ borderTop: 1, borderColor: 'divider', flexShrink: 0 }}
            />

            <Dialog
                open={calendarOpen}
                onClose={() => setCalendarOpen(false)}
                maxWidth="lg"
                fullWidth
                PaperProps={{
                    sx: {
                        borderRadius: '12px',
                        m: { xs: 1, sm: 3 },
                        width: { xs: 'calc(100% - 16px)', sm: 'calc(100% - 48px)' },
                        maxHeight: { xs: 'calc(100% - 16px)', sm: 'calc(100% - 48px)' },
                        display: 'flex',
                        flexDirection: 'column',
                    },
                }}
            >
                {/* Header: title + legend on the left, month navigation + close on the right */}
                <Stack
                    direction={{ xs: 'column', md: 'row' }}
                    alignItems={{ xs: 'flex-start', md: 'center' }}
                    justifyContent="space-between"
                    spacing={1}
                    sx={{ px: 2.5, py: 1.25, borderBottom: '1px solid', borderColor: 'divider', flexShrink: 0 }}
                >
                    <Stack direction="row" alignItems="center" spacing={2.5} flexWrap="wrap" useFlexGap>
                        <Typography fontSize="1rem" fontWeight={500} color="text.primary">
                            Leave calendar
                        </Typography>
                        <Stack direction="row" spacing={2} alignItems="center">
                            <Stack direction="row" spacing={0.75} alignItems="center">
                                <Box sx={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: LEAVE_TYPE_COLOR.paid }} />
                                <Typography fontSize="0.75rem" color="text.secondary">Paid</Typography>
                            </Stack>
                            <Stack direction="row" spacing={0.75} alignItems="center">
                                <Box sx={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: LEAVE_TYPE_COLOR.unpaid }} />
                                <Typography fontSize="0.75rem" color="text.secondary">Unpaid</Typography>
                            </Stack>
                            <Stack direction="row" spacing={0.75} alignItems="center">
                                <Box sx={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: LEAVE_STATUS_COLOR.pending }} />
                                <Typography fontSize="0.75rem" color="text.secondary">Pending</Typography>
                            </Stack>
                            {listLoading && <CircularProgress size={14} />}
                        </Stack>
                    </Stack>

                    <Stack direction="row" alignItems="center" spacing={0.5} sx={{ alignSelf: { xs: 'stretch', md: 'auto' } }}>
                        <Button
                            variant="outlined"
                            size="small"
                            onClick={() => {
                                const now = new Date();
                                setCalendarMonth(startOfMonth(now));
                                setSelectedCalendarDate(now);
                            }}
                            sx={{ mr: 1 }}
                        >
                            Today
                        </Button>
                        <Tooltip title="Previous month">
                            <IconButton
                                size="small"
                                onClick={() => setCalendarMonth(startOfMonth(subMonths(calendarMonth, 1)))}
                            >
                                <IconChevronLeft size={18} />
                            </IconButton>
                        </Tooltip>
                        <Typography className="f-14" fontWeight={500} color="text.primary" sx={{ minWidth: 120, textAlign: 'center' }}>
                            {format(calendarMonth, 'MMMM yyyy')}
                        </Typography>
                        <Tooltip title="Next month">
                            <IconButton
                                size="small"
                                onClick={() => setCalendarMonth(startOfMonth(addMonths(calendarMonth, 1)))}
                            >
                                <IconChevronRight size={18} />
                            </IconButton>
                        </Tooltip>
                        <Box sx={{ flex: { xs: 1, md: 'none' } }} />
                        <Divider orientation="vertical" flexItem sx={{ mx: 1 }} />
                        <IconButton size="small" onClick={() => setCalendarOpen(false)} aria-label="Close calendar">
                            <IconX size={18} />
                        </IconButton>
                    </Stack>
                </Stack>

                <Box
                    sx={{
                        p: 2,
                        overflow: 'auto',
                        display: 'grid',
                        gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 1fr) 300px' },
                        gridTemplateRows: { xs: 'auto 260px', md: 'auto' },
                        gap: 1.5,
                    }}
                >
                    <Box
                        sx={{
                            minWidth: 0,
                            minHeight: 0,
                            backgroundColor: '#fff',
                            border: '1px solid',
                            borderColor: 'divider',
                            borderRadius: '8px',
                            overflow: 'hidden',
                            display: 'grid',
                            gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
                            // Fixed, compact week rows (the calendar no longer stretches to fill the screen).
                            gridTemplateRows: `30px repeat(${calendarWeekCount}, ${CALENDAR_ROW_HEIGHT}px)`,
                        }}
                    >
                        {['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'].map((day) => (
                            <Box key={day} sx={{
                                display: 'flex',
                                alignItems: 'center',
                                px: 1,
                                borderBottom: '1px solid #e5e7eb',
                                backgroundColor: '#f8fafc'
                            }}>
                                <Typography sx={{
                                    fontSize: '0.6875rem',
                                    fontWeight: 500,
                                    letterSpacing: 0.4,
                                    color: day === 'SUN' || day === 'SAT' ? 'error.main' : 'text.secondary'
                                }}>
                                    {day}
                                </Typography>
                            </Box>
                        ))}

                        {calendarDays.map((day) => {
                            const dayLeaves = leavesForDate(day);
                            const selected = isSameDay(day, selectedCalendarDate);

                            return (
                                <Box
                                    key={day.toISOString()}
                                    onClick={() => setSelectedCalendarDate(day)}
                                    sx={{
                                        minWidth: 0,
                                        minHeight: 0,
                                        p: 0.75,
                                        borderRight: '1px solid #edf2f7',
                                        borderBottom: '1px solid #edf2f7',
                                        cursor: 'pointer',
                                        backgroundColor: selected ? '#eef4ff' : '#fff',
                                        opacity: isSameMonth(day, calendarMonth) ? 1 : 0.42,
                                        boxShadow: selected ? 'inset 0 0 0 1px #1e4db7' : 'none',
                                        overflow: 'hidden',
                                        '&:hover': { backgroundColor: selected ? '#e8f1ff' : '#f8fafc' },
                                    }}
                                >
                                    <Stack
                                        direction="row"
                                        alignItems="center"
                                        justifyContent="space-between"
                                        spacing={0.5} mb={0.25}
                                    >
                                        <Typography
                                            sx={{
                                                fontSize: '0.8125rem',
                                                fontWeight: selected ? 500 : 400,
                                                lineHeight: 1.5,
                                                color: day.getDay() === 0 || day.getDay() === 6 ? 'error.main' : 'text.primary'
                                            }}
                                        >
                                            {format(day, 'd')}
                                        </Typography>
                                        {dayLeaves.length > 0 && (
                                            <Typography sx={{
                                                color: 'text.secondary',
                                                fontSize: '0.6875rem',
                                                fontWeight: 500
                                            }}>{dayLeaves.length}</Typography>
                                        )}
                                    </Stack>

                                    <Stack spacing={0.375} sx={{ minWidth: 0 }}>
                                        {dayLeaves.slice(0, 2).map((leave) => (
                                            <Box
                                                key={`${leave.id}-${day.toISOString()}`}
                                                sx={{
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    minWidth: 0,
                                                    height: 18,
                                                    px: 0.75,
                                                    borderRadius: '4px',
                                                    backgroundColor: `${getLeaveColor(leave)}22`,
                                                    borderLeft: `3px solid ${getLeaveColor(leave)}`,
                                                }}
                                            >
                                                <Typography
                                                    variant="caption"
                                                    noWrap
                                                    sx={{ color: 'text.primary', fontSize: '0.6875rem', fontWeight: 500, lineHeight: 1 }}
                                                >
                                                    {getCalendarLeaveLabel(leave)}
                                                </Typography>
                                            </Box>
                                        ))}
                                        {dayLeaves.length > 2 && (
                                            <Typography
                                                variant="caption"
                                                noWrap
                                                sx={{ color: 'text.secondary', fontSize: '0.6875rem', fontWeight: 500, pl: 0.5 }}
                                            >
                                                +{dayLeaves.length - 2} more
                                            </Typography>
                                        )}
                                    </Stack>
                                </Box>
                            );
                        })}
                    </Box>

                    <Box sx={{
                        minWidth: 0,
                        minHeight: 0,
                        backgroundColor: '#fff',
                        border: '1px solid',
                        borderColor: 'divider',
                        borderRadius: '8px',
                        p: 1.5,
                        overflow: 'hidden',
                        display: 'flex',
                        flexDirection: 'column',
                        // Same height as the calendar; the list scrolls inside.
                        height: { md: 30 + calendarWeekCount * CALENDAR_ROW_HEIGHT + 2 },
                    }}>
                        <Typography
                            className="f-14"
                            fontWeight={500}
                            color="text.primary"
                            noWrap
                        >
                            {format(selectedCalendarDate, 'EEE, dd MMM yyyy')}
                        </Typography>
                        <Typography
                            fontSize="0.75rem"
                            color="text.secondary"
                            noWrap mb={1.25}
                        >
                            {listLoading
                                ? 'Loading leaves...'
                                : selectedDateLeaves.length
                                    ? `${selectedDateLeaves.length} leave${selectedDateLeaves.length > 1 ? 's' : ''}`
                                    : 'No leave on this date'}
                        </Typography>

                        {listLoading ? (
                            <Box sx={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                <CircularProgress size={22} />
                            </Box>
                        ) : selectedDateLeaves.length ? (
                            <Stack spacing={1} sx={{ flex: 1, minHeight: 0, overflowY: 'auto', pr: 0.5 }}>
                                {selectedDateLeaves.map((leave) => (
                                    <Link
                                        key={leave.id}
                                        href={getUserDetailsHref(leave.user_id, {
                                            tab: 'leave',
                                            leave_start: parseLeaveDate(leave.start_date ?? leave.leave_date) ? format(startOfWeek(parseLeaveDate(leave.start_date ?? leave.leave_date)!), 'yyyy-MM-dd') : undefined,
                                            leave_end: parseLeaveDate(leave.start_date ?? leave.leave_date) ? format(endOfWeek(parseLeaveDate(leave.start_date ?? leave.leave_date)!), 'yyyy-MM-dd') : undefined,
                                        })}
                                        style={{ textDecoration: 'none', color: 'inherit', display: 'block' }}
                                        onClick={(e) => {
                                            if (e.metaKey || e.ctrlKey) return;
                                            e.preventDefault();
                                            setCalendarOpen(false);
                                            setDrawerUserId(Number(leave.user_id));
                                        }}
                                    >
                                        <Box
                                            sx={{
                                                ...leaveCardSx,
                                                cursor: 'pointer',
                                                transition: 'border-color 0.15s',
                                                '&:hover': { borderColor: 'primary.main' },
                                            }}
                                        >

                                        <Stack direction="row" alignItems="center" spacing={1.25}>
                                            <Avatar
                                                src={leave.user_thumb_image || leave.user_image || undefined}
                                                alt={leave.user_name || 'User'} sx={{ width: 32, height: 32, fontSize: '0.75rem' }}>
                                                {initialsOf(leave.user_name)}
                                            </Avatar>
                                            <Box sx={{ minWidth: 0, flex: 1 }}>
                                                <Typography
                                                    className="f-14"
                                                    fontWeight={500}
                                                    noWrap
                                                >
                                                    {leave.user_name || 'User'}
                                                </Typography>
                                                <Typography fontSize="0.75rem" color="text.secondary" noWrap>
                                                    {leave.leave_name || 'Leave'}
                                                </Typography>
                                            </Box>
                                            <ActivityTagBadge label={getLeaveType(leave) || 'Leave'} color={getLeaveColor(leave)} />
                                        </Stack>

                                        <Stack direction="row" spacing={2} flexWrap="wrap" useFlexGap mt={1}>
                                            <LeaveNote label="Date">
                                                {leave.start_date || leave.leave_date}
                                                {leave.end_date && leave.end_date !== leave.start_date ? ` – ${leave.end_date}` : ''}
                                            </LeaveNote>
                                            {!isAllDayLeave(leave) && getLeaveDurationText(leave) && (
                                                <LeaveNote label="Time">{getLeaveDurationText(leave)}</LeaveNote>
                                            )}
                                        </Stack>
                                    </Box>
                                </Link>
                            ))}
                            </Stack>
                        ) : (
                            <LeaveDrawerEmpty text="No leave on this date." />
                        )}
                    </Box>
                </Box>
            </Dialog>

            <Drawer
                anchor="right"
                open={addLeaveOpen}
                onClose={() => setAddLeaveOpen(false)}
                PaperProps={{
                    sx: {
                        width: '504px',
                        borderTopLeftRadius: 18,
                        borderBottomLeftRadius: 18,
                        overflow: 'hidden'
                    }
                }}
            >
                <AddLeave
                    onClose={() => setAddLeaveOpen(false)}
                    userId={0}
                    companyId={Number(user?.company_id || 0)}
                    onDataRefresh={refreshLeaves}
                />
            </Drawer>

            <Dialog open={Boolean(limitDialog)} onClose={() => !limitSaving && setLimitDialog(null)} fullWidth maxWidth="xs">
                <DialogTitle>Leave limit</DialogTitle>
                {limitDialog && (() => {
                    const row = tableRows.find((r: any) => r.user_id === Number(limitDialog.userId));
                    const companyDefault = summary?.company_leave_limit ?? 0;
                    const amount = limitDialog.useDefault ? companyDefault : Number(limitDialog.value);
                    const valid = Boolean(limitDialog.userId) && (limitDialog.useDefault || (limitDialog.value.trim() !== '' && Number.isInteger(amount) && amount >= 0 && amount <= 365));
                    const used = Number(row?.paid_used_year ?? 0);
                    return (
                        <>
                            <DialogContent>
                                <Stack spacing={2} pt={1}>
                                    {!summary?.leave_limit_enabled && (
                                        <Typography fontSize="0.8rem" color="warning.main">
                                            Leave limits are off in Leaves General settings, so these limits are saved but not enforced.
                                        </Typography>
                                    )}
                                    <TextField
                                        select
                                        size="small"
                                        label="Employee"
                                        value={limitDialog.userId}
                                        onChange={(e) => {
                                            const next = tableRows.find((r: any) => r.user_id === Number(e.target.value));
                                            setLimitDialog({ userId: Number(e.target.value), useDefault: !next?.leave_limit_is_custom, value: String(next?.leave_limit ?? companyDefault) });
                                        }}
                                    >
                                        {tableRows.map((r: any) => (
                                            <MenuItem key={r.user_id} value={r.user_id}>{r.user_name}</MenuItem>
                                        ))}
                                    </TextField>
                                    <FormControlLabel
                                        control={<CustomCheckbox checked={limitDialog.useDefault} onChange={(e) => setLimitDialog({ ...limitDialog, useDefault: e.target.checked })} />}
                                        label={`Use company default (${companyDefault} days)`}
                                    />
                                    <TextField
                                        size="small"
                                        type="number"
                                        label="Annual paid leave limit (days)"
                                        disabled={limitDialog.useDefault}
                                        value={limitDialog.useDefault ? companyDefault : limitDialog.value}
                                        onChange={(e) => setLimitDialog({ ...limitDialog, value: e.target.value })}
                                        inputProps={{ min: 0, max: 365, step: 1 }}
                                    />
                                    {valid && row && (
                                        <Stack direction="row" spacing={1}>
                                            {[
                                                { label: `${format(startDate ?? today, 'yyyy')} approved`, value: used },
                                                { label: 'Annual limit', value: amount },
                                                { label: 'Remaining', value: Math.max(0, amount - used) },
                                            ].map((item) => (
                                                <Box key={item.label} sx={{ flex: 1, border: 1, borderColor: 'divider', borderRadius: 1.5, p: 1.25 }}>
                                                    <Typography fontSize="0.72rem" color="text.secondary">{item.label}</Typography>
                                                    <Typography fontWeight={600}>{formatCount(item.value)} d</Typography>
                                                </Box>
                                            ))}
                                        </Stack>
                                    )}
                                    <Typography fontSize="0.75rem" color="text.secondary">Only approved paid leave counts towards the balance.</Typography>
                                </Stack>
                            </DialogContent>
                            <DialogActions>
                                <Button onClick={() => setLimitDialog(null)} disabled={limitSaving}>Cancel</Button>
                                <Button variant="contained" onClick={saveLeaveLimit} disabled={!valid || limitSaving}>
                                    {limitSaving ? 'Saving…' : 'Save changes'}
                                </Button>
                            </DialogActions>
                        </>
                    );
                })()}
            </Dialog>

            <HrEmployeeDrawer userId={drawerUserId} onClose={() => setDrawerUserId(null)} onChanged={refreshLeaves} />

            <LeaveDetailsDrawer
                open={Boolean(detailDrawer)}
                onClose={() => setDetailDrawer(null)}
                title={detailDrawer?.title || 'Leave Details'}
                leaves={detailDrawer?.leaves || []}
                loading={detailDrawer?.loading}
                onOpenUser={(leave) => setDrawerUserId(Number(leave.user_id))}
            />

            <LeaveActivityDrawer
                open={activityOpen}
                onClose={() => setActivityOpen(false)}
                startDate={startDate} endDate={endDate}
            />

            <ArchivedUserLeavesDrawer
                open={archivedLeaveOpen}
                onClose={() => setArchivedLeaveOpen(false)}
                onWorkUpdated={refreshLeaves}
            />
        </Box>
       </PermissionGuard>
    );
};

export default Leaves;
