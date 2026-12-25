'use client';

import React, { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import {
    Avatar,
    Box,
    IconButton,
    Stack,
    Typography,
    Button,
    Card,
    Alert,
    Snackbar,
    CircularProgress,
    Dialog,
    DialogContent,
    DialogActions,
    TextField,
} from '@mui/material';
import { ThemeProvider } from '@mui/material/styles';
import {
    IconX,
    IconClock,
    IconMapPin,
    IconPaperclip,
} from '@tabler/icons-react';
import { format } from 'date-fns';
import { AxiosResponse } from 'axios';
import { Index } from '../index';
import api from '@/utils/axios';
import { DateTime } from 'luxon';
import { useSession } from 'next-auth/react';
import { User } from 'next-auth';
import LocationMapDrawer, { LocationPoint } from '../components/LocationMapDrawer';
import EvidenceFilesDrawer, { EvidenceFile } from '@/app/components/common/EvidenceFilesDrawer';
import ReviewRequestModal, { ReviewButton, ReviewStatus, ReviewStatusPill } from '@/app/components/common/ReviewRequestModal';

interface WorkLocation {
    latitude: string | number | null;
    longitude: string | number | null;
    location?: string | null;
}

// Move interfaces to top for better organization
interface RequestItem {
    old_payable_hour: string | null;
    new_payable_hour: string | null;
    id: number;
    user_id: number;
    date: string;
    status: number;
    status_text: string;
    action_by: number | null;
    approved_at: string | null;
    rejected_at: string | null;
    reject_reason: string | null;
    message: string;
    user_name: string;
    user_image: string;
    user_thumb_image: string;
    week_start: string | null;
    week_end: string | null;
    start_time: string | null;
    end_time: string | null;
    note: string;
    request_type: number;
    type_name: string;
    table_name: string;
    trade_name?: string;
    shift_name?: string;
    old_data?: {
        start_time: string;
        end_time: string;
    };
    new_data?: {
        start_time: string;
        end_time: string;
    };
    is_edit_worklog_request?: boolean;
    old_work_locations?: {
        start?: WorkLocation | null;
        stop?: WorkLocation | null;
    } | null;
    requested_work_locations?: {
        start?: WorkLocation | null;
        stop?: WorkLocation | null;
    } | null;
    files?: EvidenceFile[];
}

interface RequestListResponse {
    IsSuccess: boolean;
    message: string;
    info: RequestItem[];
    users: [];
}

interface RequestDetailsProps {
    open: boolean;
    timeClock: Index | null;
    user_id: any;
    currency: string;
    allUsers: Index[];
    startDate?: Date | null;
    endDate?: Date | null;
    onClose: () => void;
    onMutated?: () => void | Promise<void>;
    onUserChange?: (user: Index) => void;
}

interface AlertState {
    open: boolean;
    message: string;
    severity: 'success' | 'error' | 'info' | 'warning';
}

// Only used by "Reject all"; single requests are rejected from the review modal.
interface RejectDialogState {
    open: boolean;
    comment: string;
    loading: boolean;
}

interface RequestTimeEdit {
    start_time: string;
    end_time: string;
}

// Constants moved outside component to prevent recreation
const STATUS_LABELS = {
    5: 'Approved',
    12: 'Rejected',
    3: 'Pending',
} as const;

const PENDING_STATUS = 3;
const APPROVED_STATUS = 5;
const REJECTED_STATUS = 12;

// Helper function to delay execution
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

const toTimeInputValue = (val: string | number | null | undefined): string => {
    if (val === null || val === undefined) return '';

    const str = val.toString().trim();

    if (str.includes(' ') && str.includes('/')) {
        const timePart = str.split(' ')[1];
        if (!timePart) return '';

        const [h, m] = timePart.split(':');
        return `${(parseInt(h) || 0).toString().padStart(2, '0')}:${(parseInt(m) || 0).toString().padStart(2, '0')}`;
    }

    if (/^\d{1,2}:\d{1,2}/.test(str)) {
        const [h, m] = str.split(':');
        return `${(parseInt(h) || 0).toString().padStart(2, '0')}:${(parseInt(m) || 0).toString().padStart(2, '0')}`;
    }

    return '';
};

const hasWorkLocation = (location?: WorkLocation | null) => {
    if (!location) return false;
    return location.latitude !== null && location.latitude !== undefined && location.longitude !== null && location.longitude !== undefined;
};

const buildLocationPoint = (
    location: WorkLocation | null | undefined,
    label: string,
    type: 'start' | 'end',
    color: string,
    time?: string | null,
): LocationPoint | null => {
    if (!hasWorkLocation(location)) return null;

    return {
        label,
        address: location?.location || 'Location unavailable',
        latitude: location!.latitude!,
        longitude: location!.longitude!,
        type,
        color,
        time: time || undefined,
    };
};

const formatPayableHour = (val: string | number | null | undefined, isPricework: boolean = false): string => {
    if (val === null || val === undefined) return isPricework ? '--' : '00:00';

    if (isPricework) return '--';

    const str = val.toString().trim();

    if (/^\d{1,2}:\d{1,2}(\.\d+)?$/.test(str)) {
        const [h, m] = str.split(':');
        const minutes = parseFloat(m) || 0;
        return `${h.padStart(2, '0')}:${Math.floor(minutes)
            .toString()
            .padStart(2, '0')}`;
    }

    const num = parseFloat(str);
    if (!isNaN(num)) {
        const h = Math.floor(num);
        const m = Math.round((num - h) * 60);
        return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
    }
    return isPricework ? '--' : '00:00';
};

const getReviewStatus = (status: number): ReviewStatus => {
    if (status === PENDING_STATUS) return 'pending';
    if (status === APPROVED_STATUS) return 'approved';
    if (status === REJECTED_STATUS) return 'rejected';
    return 'other';
};

const getStatusLabel = (request: RequestItem) =>
    STATUS_LABELS[request.status as keyof typeof STATUS_LABELS] || request.status_text || 'Unknown';

const canShowRequestMap = (request: RequestItem) =>
    Boolean(request.is_edit_worklog_request) &&
    (
        hasWorkLocation(request.old_work_locations?.start) ||
        hasWorkLocation(request.old_work_locations?.stop) ||
        hasWorkLocation(request.requested_work_locations?.start) ||
        hasWorkLocation(request.requested_work_locations?.stop)
    );

// The map and evidence drawers open over the review modal, so they sit above the modal's layer.
const drawerOverModal = (outer: any) => ({
    ...outer,
    zIndex: { ...outer.zIndex, drawer: outer.zIndex.modal + 1, modal: outer.zIndex.modal + 2 },
});

// Compact request row in the drawer (as in the Requests inbox); opens the review modal.
// This API sends no type / message for worklog edits: name them as the Requests list does.
const requestTypeName = (request: { type_name?: string; is_edit_worklog_request?: boolean }) =>
    request.type_name || (request.is_edit_worklog_request ? 'Worklog' : 'Timesheet');
const requestMessage = (request: { message?: string; is_edit_worklog_request?: boolean }) =>
    request.message || (request.is_edit_worklog_request ? 'Requested to change timesheet' : '');

const RequestRow = React.memo<{
    request: RequestItem;
    isProcessing: boolean;
    onOpen: (request: RequestItem) => void;
    formatDate: (val: string | number | null | undefined) => string;
}>(({ request, isProcessing, onOpen, formatDate }) => {
    const isPending = request.status === PENDING_STATUS;

    return (
        <Card
            variant="outlined"
            onClick={() => onOpen(request)}
            sx={{
                borderRadius: 1,
                border: '1px solid #e0e0e0',
                cursor: 'pointer',
                opacity: isProcessing ? 0.7 : 1,
                transition: 'all 0.2s ease-in-out',
                '&:hover': { borderColor: 'primary.light', bgcolor: '#fcfdfe' },
            }}
        >
            <Box sx={{ px: 2, py: 1.25, display: 'flex', alignItems: 'center', gap: 2, flexWrap: { xs: 'wrap', md: 'nowrap' } }}>
                <Stack direction="row" alignItems="center" gap={1.25} sx={{ minWidth: 0, width: { xs: '100%', md: 220 }, flexShrink: 0 }}>
                    <Avatar
                        src={request.user_thumb_image || request.user_image || undefined}
                        alt={request.user_name}
                        sx={{ width: 30, height: 30, fontSize: '0.85rem', bgcolor: '#777e89' }}
                    >
                        {String(request.user_name || '?').charAt(0).toUpperCase()}
                    </Avatar>
                    <Box sx={{ minWidth: 0 }}>
                        <Typography noWrap sx={{ fontSize: '0.86rem', fontWeight: 500 }}>
                            {request.user_name || '—'}
                        </Typography>
                        <Typography noWrap sx={{ fontSize: '0.75rem', color: 'text.secondary' }}>
                            {request.trade_name || `#REQ-${request.id}`}
                        </Typography>
                    </Box>
                </Stack>

                <Typography noWrap sx={{ fontSize: '0.85rem', width: 150, flexShrink: 0 }}>
                    {requestTypeName(request)}
                </Typography>

                <Typography noWrap sx={{ fontSize: '0.85rem', width: 90, flexShrink: 0 }}>
                    {formatDate(request.date) || '—'}
                </Typography>

                <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography noWrap sx={{ fontSize: '0.85rem' }}>
                        {formatPayableHour(request.old_payable_hour)} → {formatPayableHour(request.new_payable_hour)}
                    </Typography>
                    {request.message && (
                        <Typography noWrap sx={{ fontSize: '0.75rem', color: 'text.secondary' }}>
                            {request.message}
                        </Typography>
                    )}
                </Box>

                <Box sx={{ flexShrink: 0 }}>
                    <ReviewStatusPill status={getReviewStatus(request.status)} label={getStatusLabel(request)} />
                </Box>

                <Box sx={{ flexShrink: 0 }}>
                    {isProcessing ? (
                        <CircularProgress size={16} sx={{ mx: 2 }} />
                    ) : (
                        <ReviewButton pending={isPending} onClick={() => onOpen(request)} />
                    )}
                </Box>
            </Box>
        </Card>
    );
});

RequestRow.displayName = 'RequestRow';

// The request's own content in the review modal: the time change (editable while it can be decided),
// and the map / evidence buttons.
const RequestReviewContent: React.FC<{
    request: RequestItem;
    edit: RequestTimeEdit;
    canEdit: boolean;
    isProcessing: boolean;
    onAutoUpdate: (id: number, edit: RequestTimeEdit) => Promise<boolean>;
    onTimeEditChange: (id: number, edit: RequestTimeEdit) => void;
    onOpenMap: (request: RequestItem) => void;
    onOpenFiles: (request: RequestItem) => void;
    formatHour: (val: string | number | null | undefined, isPricework?: boolean) => string;
    formatDate: (val: string | number | null | undefined) => string;
}> = ({ request, edit, canEdit, isProcessing, onAutoUpdate, onTimeEditChange, onOpenMap, onOpenFiles, formatHour, formatDate }) => {
    const initialStartTime = useMemo(() => toTimeInputValue(request.new_data?.start_time), [request.new_data?.start_time]);
    const initialEndTime = useMemo(() => toTimeInputValue(request.new_data?.end_time), [request.new_data?.end_time]);
    const savedTimeKeyRef = useRef(`${initialStartTime}-${initialEndTime}`);
    const timeInputsRef = useRef<HTMLDivElement | null>(null);
    const blurCommitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        savedTimeKeyRef.current = `${initialStartTime}-${initialEndTime}`;
    }, [initialStartTime, initialEndTime]);

    useEffect(() => {
        return () => {
            if (blurCommitTimerRef.current) {
                clearTimeout(blurCommitTimerRef.current);
            }
        };
    }, []);

    const commitTimeUpdate = useCallback(async (startTime: string, endTime: string) => {
        if (!startTime || !endTime || !canEdit) return;

        const timeKey = `${startTime}-${endTime}`;
        if (timeKey === savedTimeKeyRef.current) return;

        const IsSuccess = await onAutoUpdate(request.id, {
            start_time: startTime,
            end_time: endTime,
        });

        if (IsSuccess) {
            savedTimeKeyRef.current = timeKey;
        }
    }, [canEdit, onAutoUpdate, request.id]);

    const handleTimeBlur = useCallback(() => {
        if (blurCommitTimerRef.current) {
            clearTimeout(blurCommitTimerRef.current);
        }

        blurCommitTimerRef.current = setTimeout(() => {
            const activeElement = document.activeElement;
            if (activeElement && timeInputsRef.current?.contains(activeElement)) {
                return;
            }

            void commitTimeUpdate(edit.start_time, edit.end_time);
        }, 0);
    }, [commitTimeUpdate, edit.end_time, edit.start_time]);

    const fileCount = request.files?.length ?? 0;
    const canShowMap = canShowRequestMap(request);

    const timeInputSx = {
        width: 140,
        flexShrink: 0,
        '& .MuiInputBase-input': {
            minWidth: 88,
        },
    };

    return (
        <Box>
            <Box sx={{ display: 'flex', gap: 3, flexWrap: 'wrap', p: 2, borderRadius: 1, border: '1px solid #e0e0e0', bgcolor: '#fafbfc' }}>
                <Box sx={{ flex: 1, minWidth: 180 }}>
                    <Typography variant="body2" fontWeight={600} sx={{ mb: 1 }}>
                        Original Work Time:
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>
                        {formatDate(request.date)}
                    </Typography>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                        <Typography variant="h6" fontWeight={600} color="error.main">
                            {formatHour(request.old_data?.start_time)}
                        </Typography>
                        <Typography variant="body2">→</Typography>
                        <Typography variant="h6" fontWeight={600} color="error.main">
                            {formatHour(request.old_data?.end_time)}
                        </Typography>
                    </Box>
                    <Typography variant="caption" color="error.main" sx={{ display: 'block', mt: 0.5 }}>
                        {formatPayableHour(request.old_payable_hour)}
                    </Typography>
                </Box>

                <Box sx={{ flex: 1, minWidth: 180 }}>
                    <Typography variant="body2" fontWeight={600} sx={{ mb: 1 }}>
                        Requested Work Time:
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>
                        {formatDate(request.date)}
                    </Typography>
                    {canEdit ? (
                        <Box
                            ref={timeInputsRef}
                            onBlur={handleTimeBlur}
                            sx={{ display: 'flex', alignItems: 'center', gap: 1.25, mb: 0.5, flexWrap: 'wrap' }}
                        >
                            <TextField
                                type="time"
                                size="small"
                                value={edit.start_time}
                                onChange={(event) => onTimeEditChange(request.id, { start_time: event.target.value, end_time: edit.end_time })}
                                disabled={isProcessing}
                                inputProps={{ step: 60 }}
                                sx={timeInputSx}
                            />
                            <Typography variant="body2">→</Typography>
                            <TextField
                                type="time"
                                size="small"
                                value={edit.end_time}
                                onChange={(event) => onTimeEditChange(request.id, { start_time: edit.start_time, end_time: event.target.value })}
                                disabled={isProcessing}
                                inputProps={{ step: 60 }}
                                sx={timeInputSx}
                            />
                        </Box>
                    ) : (
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                            <Typography variant="h6" fontWeight={600} color="success.main">
                                {formatHour(request.new_data?.start_time)}
                            </Typography>
                            <Typography variant="body2">→</Typography>
                            <Typography variant="h6" fontWeight={600} color="success.main">
                                {formatHour(request.new_data?.end_time)}
                            </Typography>
                        </Box>
                    )}
                    <Typography variant="caption" color="success.main" sx={{ display: 'block' }}>
                        {formatPayableHour(request.new_payable_hour)}
                    </Typography>
                </Box>
            </Box>

            {(canShowMap || fileCount > 0) && (
                <Stack direction="row" gap={1} sx={{ mt: 2, flexWrap: 'wrap' }}>
                    {canShowMap && (
                        <Button
                            size="small"
                            variant="outlined"
                            onClick={() => onOpenMap(request)}
                            startIcon={<IconMapPin size={16} />}
                            sx={{ textTransform: 'none', fontWeight: 500, borderRadius: 2 }}
                        >
                            View worklog locations
                        </Button>
                    )}
                    {fileCount > 0 && (
                        <Button
                            size="small"
                            variant="outlined"
                            onClick={() => onOpenFiles(request)}
                            startIcon={<IconPaperclip size={16} />}
                            sx={{ textTransform: 'none', fontWeight: 500, borderRadius: 2 }}
                        >
                            Evidence ({fileCount})
                        </Button>
                    )}
                </Stack>
            )}
        </Box>
    );
};

const RequestDetails: React.FC<RequestDetailsProps> = ({ open, timeClock, user_id, startDate, endDate, onClose, onMutated }) => {
    const { data: session } = useSession();
    const user = session?.user as User & { id: number; role_id: number };
    const [actionUsers, setActionUsers] = useState<number[]>([]);

    // State management
    const [requestList, setRequestList] = useState<RequestItem[]>([]);
    const [requestTimeEdits, setRequestTimeEdits] = useState<Record<number, RequestTimeEdit>>({});
    const [mapRequest, setMapRequest] = useState<RequestItem | null>(null);
    const [filesRequest, setFilesRequest] = useState<RequestItem | null>(null);
    const [loading, setLoading] = useState(false);
    const [processingIds, setProcessingIds] = useState<Set<number>>(new Set());
    const [alert, setAlert] = useState<AlertState>({
        open: false,
        message: '',
        severity: 'success'
    });
    const [rejectDialog, setRejectDialog] = useState<RejectDialogState>({
        open: false,
        comment: '',
        loading: false
    });
    const [reviewRequestId, setReviewRequestId] = useState<number | null>(null);
    const [reviewBusy, setReviewBusy] = useState<'approve' | 'reject' | null>(null);

    // Memoized values
    const today = useMemo(() => new Date(), []);

    const defaultDateRange = useMemo(() => {
        const defaultStart = new Date(today);
        defaultStart.setDate(today.getDate() - today.getDay() + 1);
        const defaultEnd = new Date(today);
        defaultEnd.setDate(today.getDate() - today.getDay() + 7);
        return { defaultStart, defaultEnd };
    }, [today]);

    const pendingRequestsCount = useMemo(() =>
        requestList.filter(req => req.status === PENDING_STATUS).length, [requestList]
    );

    const pendingRequests = useMemo(() =>
        requestList.filter(req => req.status === PENDING_STATUS), [requestList]
    );

    const selectedDateRange = useMemo(() => {
        if (startDate && endDate && !isNaN(startDate.getTime()) && !isNaN(endDate.getTime())) {
            return { start: startDate, end: endDate };
        }

        if (timeClock?.start_date && timeClock?.end_date) {
            const start = new Date(timeClock.start_date);
            const end = new Date(timeClock.end_date);

            if (!isNaN(start.getTime()) && !isNaN(end.getTime())) {
                return { start, end };
            }
        }

        return {
            start: defaultDateRange.defaultStart,
            end: defaultDateRange.defaultEnd,
        };
    }, [defaultDateRange.defaultEnd, defaultDateRange.defaultStart, endDate, startDate, timeClock?.end_date, timeClock?.start_date]);

    // Memoized callbacks
    const showAlert = useCallback((message: string, severity: AlertState['severity'] = 'success') => {
        setAlert({ open: true, message, severity });
    }, []);

    const hideAlert = useCallback(() => {
        setAlert(prev => ({ ...prev, open: false }));
    }, []);

    const getApiErrorMessage = useCallback((error: any, fallback: string) => {
        return error?.response?.data?.message || error?.message || fallback;
    }, []);

    const openRejectDialog = useCallback(() => {
        setRejectDialog({
            open: true,
            comment: '',
            loading: false
        });
    }, []);

    const closeRejectDialog = useCallback(() => {
        setRejectDialog({
            open: false,
            comment: '',
            loading: false
        });
    }, []);

    const handleRejectCommentChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
        setRejectDialog(prev => ({
            ...prev,
            comment: event.target.value
        }));
    }, []);

    const fetchRequests = useCallback(async (start?: Date, end?: Date) => {
        try {
            setLoading(true);

            const startDateToUse = start || selectedDateRange.start;
            const endDateToUse = end || selectedDateRange.end;

            const params: Record<string, string> = {
                user_id: user_id?.toString() || '',
                start_date: format(startDateToUse, 'dd/MM/yyyy'),
                end_date: format(endDateToUse, 'dd/MM/yyyy'),
            };

            const response: AxiosResponse<RequestListResponse> = await api.get(
                '/time-clock/request-details',
                {
                    params,
                    // Prevent axios from caching
                    headers: {
                        'Cache-Control': 'no-cache',
                        'Pragma': 'no-cache'
                    }
                }
            );

            if (response.data.IsSuccess) {
                const requests = response.data.info || [];
                setRequestList(requests);
                setRequestTimeEdits(
                    requests.reduce<Record<number, RequestTimeEdit>>((acc, request) => {
                        acc[request.id] = {
                            start_time: toTimeInputValue(request.new_data?.start_time),
                            end_time: toTimeInputValue(request.new_data?.end_time),
                        };
                        return acc;
                    }, {})
                );
                setActionUsers(response.data.users || []);
            } else {
                showAlert(response.data.message || 'Failed to fetch requests', 'error');
                setRequestList([]);
                setRequestTimeEdits({});
            }
        } catch (error) {
            console.error('Error fetching requests data:', error);
            showAlert(getApiErrorMessage(error, 'Error fetching requests data'), 'error');
            setRequestList([]);
            setRequestTimeEdits({});
        } finally {
            setLoading(false);
        }
    }, [selectedDateRange, user_id, showAlert, getApiErrorMessage]);

    const handleSingleRequest = useCallback(
        async (requestId: number, action: 'approve' | 'reject', comment?: string, edit?: RequestTimeEdit): Promise<boolean> => {
            try {
                setProcessingIds(prev => new Set([...prev, requestId]));

                const endpoint = action === 'approve'
                    ? '/timesheet/web-request-approve'
                    : '/timesheet/web-request-reject';

                const payload: any = {
                    ids: requestId.toString(),
                    userId: user_id
                };

                if (action === 'reject') {
                    payload.reason = comment || '';
                }

                if (action === 'approve' && edit) {
                    payload.requestEdits = {
                        [requestId]: edit,
                    };
                }

                const response: AxiosResponse<{ IsSuccess: boolean; message?: string }> = await api.post(endpoint, payload);

                if (response.data.IsSuccess) {
                    showAlert(`Request ${action == 'approve' ? `approved` : action == 'reject' ? 'rejected' : ""} successfully`, 'success');

                    await delay(1500);

                    await fetchRequests(selectedDateRange.start, selectedDateRange.end);
                    await onMutated?.();
                    return true;
                } else {
                    showAlert(response.data.message || `Error ${action}ing request`, 'error');
                    return false;
                }
            } catch (error) {
                showAlert(getApiErrorMessage(error, `Error ${action}ing request`), 'error');
                return false;
            } finally {
                setProcessingIds(prev => {
                    const newSet = new Set(prev);
                    newSet.delete(requestId);
                    return newSet;
                });
            }
        },
        [fetchRequests, selectedDateRange.end, selectedDateRange.start, showAlert, getApiErrorMessage, user_id, onMutated]
    );

    const handleBulkAction = useCallback(async (action: 'approve' | 'reject', reason?: string) => {
        try {
            setLoading(true);

            if (pendingRequests.length === 0) {
                showAlert('No pending requests to process', 'info');
                return;
            }

            const requestIds = pendingRequests.map(request => request.id.toString()).join(',');
            const endpoint = action === 'approve'
                ? '/timesheet/web-request-approve'
                : '/timesheet/web-request-reject';

            const payload: any = {
                ids: requestIds,
                userId: user_id
            };

            if (action === 'reject') {
                payload.reason = reason || '';
            }

            if (action === 'approve') {
                payload.requestEdits = pendingRequests.reduce<Record<number, RequestTimeEdit>>((acc, request) => {
                    const edit = requestTimeEdits[request.id];
                    if (edit?.start_time && edit?.end_time) {
                        acc[request.id] = edit;
                    }
                    return acc;
                }, {});
            }

            const response: AxiosResponse<{ IsSuccess: boolean; message?: string }> = await api.post(endpoint, payload);

            if (response.data.IsSuccess) {
                showAlert(`All requests ${action == 'approve' ? `approved` : action == 'reject' ? 'rejected' : ""} successfully`, 'success');

                await delay(2000);

                await fetchRequests(selectedDateRange.start, selectedDateRange.end);
                await onMutated?.();
            } else {
                showAlert(response.data.message || `Error ${action}ing all requests`, 'error');
            }
        } catch (error) {
            showAlert(getApiErrorMessage(error, `Error ${action}ing all requests`), 'error');
        } finally {
            setLoading(false);
        }
    }, [pendingRequests, requestTimeEdits, fetchRequests, selectedDateRange.end, selectedDateRange.start, showAlert, getApiErrorMessage, user_id, onMutated]);

    const handleApproveRequest = useCallback((requestId: number, edit?: RequestTimeEdit) => {
        return handleSingleRequest(requestId, 'approve', undefined, edit);
    }, [handleSingleRequest]);

    const handleRejectRequest = useCallback((requestId: number, reason: string) => {
        return handleSingleRequest(requestId, 'reject', reason);
    }, [handleSingleRequest]);

    const handleUpdateRequestTime = useCallback(async (requestId: number, edit: RequestTimeEdit): Promise<boolean> => {
        try {
            setProcessingIds(prev => new Set([...prev, requestId]));

            const response: AxiosResponse<{ IsSuccess: boolean; message?: string }> = await api.post(
                '/time-clock/request-time-update',
                {
                    request_log_id: requestId,
                    userId: user_id,
                    start_time: edit.start_time,
                    end_time: edit.end_time,
                }
            );

            if (response.data.IsSuccess) {
                showAlert(response.data.message || 'Requested work time updated successfully', 'success');
                await fetchRequests(selectedDateRange.start, selectedDateRange.end);
                await onMutated?.();
                return true;
            } else {
                showAlert(response.data.message || 'Failed to update requested work time', 'error');
                return false;
            }
        } catch (error) {
            showAlert(getApiErrorMessage(error, 'Failed to update requested work time'), 'error');
            return false;
        } finally {
            setProcessingIds(prev => {
                const newSet = new Set(prev);
                newSet.delete(requestId);
                return newSet;
            });
        }
    }, [fetchRequests, getApiErrorMessage, selectedDateRange.end, selectedDateRange.start, showAlert, user_id, onMutated]);

    const handleRequestTimeEditChange = useCallback((requestId: number, edit: RequestTimeEdit) => {
        setRequestTimeEdits(prev => ({
            ...prev,
            [requestId]: edit,
        }));
    }, []);

    const handleOpenMap = useCallback((request: RequestItem) => {
        setMapRequest(request);
    }, []);

    const handleCloseMap = useCallback(() => {
        setMapRequest(null);
    }, []);

    const handleOpenFiles = useCallback((request: RequestItem) => {
        setFilesRequest(request);
    }, []);

    const handleCloseFiles = useCallback(() => {
        setFilesRequest(null);
    }, []);

    const handleApproveAll = useCallback(() => handleBulkAction('approve'), [handleBulkAction]);

    const handleRejectAll = useCallback(() => {
        openRejectDialog();
    }, [openRejectDialog]);

    const confirmRejectAll = useCallback(() => {
        handleBulkAction('reject', rejectDialog.comment);
        closeRejectDialog();
    }, [handleBulkAction, rejectDialog.comment, closeRejectDialog]);

    const canAction = actionUsers.includes(user?.id);

    // Review modal: looked up by id so it follows the list after a refresh (e.g. the time auto-update).
    const reviewRequest = useMemo(
        () => (reviewRequestId === null ? null : requestList.find(request => request.id === reviewRequestId) ?? null),
        [requestList, reviewRequestId]
    );

    const handleOpenReview = useCallback((request: RequestItem) => {
        setReviewRequestId(request.id);
    }, []);

    const handleCloseReview = useCallback(() => {
        setReviewRequestId(null);
    }, []);

    const reviewEdit = useMemo<RequestTimeEdit>(() => {
        if (!reviewRequest) return { start_time: '', end_time: '' };
        return requestTimeEdits[reviewRequest.id] ?? {
            start_time: toTimeInputValue(reviewRequest.new_data?.start_time),
            end_time: toTimeInputValue(reviewRequest.new_data?.end_time),
        };
    }, [requestTimeEdits, reviewRequest]);

    const handleReviewApprove = useCallback(async () => {
        if (!reviewRequest || processingIds.has(reviewRequest.id)) return;
        if (!reviewEdit.start_time || !reviewEdit.end_time) {
            showAlert('Please enter the requested start and end time', 'error');
            return;
        }

        setReviewBusy('approve');
        const IsSuccess = await handleApproveRequest(reviewRequest.id, reviewEdit);
        setReviewBusy(null);
        if (IsSuccess) handleCloseReview();
    }, [handleApproveRequest, handleCloseReview, processingIds, reviewEdit, reviewRequest, showAlert]);

    const handleReviewReject = useCallback(async (reason: string) => {
        if (!reviewRequest || processingIds.has(reviewRequest.id)) return;

        setReviewBusy('reject');
        const IsSuccess = await handleRejectRequest(reviewRequest.id, reason);
        setReviewBusy(null);
        if (IsSuccess) handleCloseReview();
    }, [handleCloseReview, handleRejectRequest, processingIds, reviewRequest]);

    // Utility functions - memoized to prevent recreation
    const formatHour = useCallback((val: string | number | null | undefined, isPricework: boolean = false): string => {
        if (val === null || val === undefined) return isPricework ? '--' : '00:00';
        if (isPricework) return '--';

        const str = val.toString().trim();

        // Handle full datetime format (e.g., "02/09/2025 16:00:00")
        if (str.includes(' ') && str.includes('/')) {
            const timePart = str.split(' ')[1];
            if (timePart) {
                const [h, m] = timePart.split(':');
                const hour = parseInt(h) || 0;
                const minute = parseInt(m) || 0;
                return `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
            }
        }

        // Handle time-only format (e.g., "16:30" or "16:30.5")
        if (/^\d{1,2}:\d{1,2}(\.\d+)?$/.test(str)) {
            const [h, m] = str.split(':');
            const minutes = parseFloat(m) || 0;
            return `${h.padStart(2, '0')}:${Math.floor(minutes).toString().padStart(2, '0')}`;
        }

        // Handle numeric format (e.g., 16.5 for 16:30)
        const num = parseFloat(str);
        if (!isNaN(num)) {
            const h = Math.floor(num);
            const m = Math.round((num - h) * 60);
            return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
        }

        return isPricework ? '--' : '00:00';
    }, []);

    const formatDate = useCallback((val: string | number | null | undefined): string => {
        if (!val) return '';
        try {
            const date = DateTime.fromFormat(val.toString(), 'dd MMMM yyyy HH:mm');
            return date.isValid ? date.toFormat('dd/MM/yyyy') : val.toString();
        } catch {
            return val.toString();
        }
    }, []);

    const mapLocations = useMemo(() => {
        if (!mapRequest) return [];

        return [
            buildLocationPoint(mapRequest.old_work_locations?.start, 'ORIGINAL START', 'start', '#00a76f', formatHour(mapRequest.old_data?.start_time)),
            buildLocationPoint(mapRequest.old_work_locations?.stop, 'ORIGINAL STOP', 'end', '#f44336', formatHour(mapRequest.old_data?.end_time)),
        ].filter((location): location is LocationPoint => location !== null);
    }, [formatHour, mapRequest]);

    const reviewRows = useMemo<[string, React.ReactNode][]>(() => {
        if (!reviewRequest) return [];

        const rows: [string, React.ReactNode][] = [
            ['Employee', (
                <Stack key="employee" direction="row" alignItems="center" gap={1}>
                    <Avatar
                        src={reviewRequest.user_thumb_image || reviewRequest.user_image || undefined}
                        sx={{ width: 24, height: 24, fontSize: '0.75rem', bgcolor: '#777e89' }}
                    >
                        {String(reviewRequest.user_name || '?').charAt(0).toUpperCase()}
                    </Avatar>
                    <span>
                        {reviewRequest.user_name || '—'}
                        {reviewRequest.trade_name ? ` · ${reviewRequest.trade_name}` : ''}
                    </span>
                </Stack>
            )],
            ['Module', 'Time Tracking'],
            ['Type', requestTypeName(reviewRequest)],
            ['Date', formatDate(reviewRequest.date) || '—'],
        ];

        if (reviewRequest.shift_name) rows.push(['Shift', reviewRequest.shift_name]);
        rows.push(['Request', requestMessage(reviewRequest) || '—']);
        rows.push(['Hours', `${formatPayableHour(reviewRequest.old_payable_hour)} → ${formatPayableHour(reviewRequest.new_payable_hour)}`]);
        rows.push(['Status', <ReviewStatusPill key="status" status={getReviewStatus(reviewRequest.status)} label={getStatusLabel(reviewRequest)} />]);
        if (reviewRequest.note) rows.push(['Note', reviewRequest.note]);
        if (reviewRequest.status === APPROVED_STATUS && reviewRequest.approved_at) rows.push(['Approved', reviewRequest.approved_at]);
        if (reviewRequest.status === REJECTED_STATUS && reviewRequest.rejected_at) rows.push(['Rejected', reviewRequest.rejected_at]);
        if (reviewRequest.reject_reason) rows.push(['Reject reason', reviewRequest.reject_reason]);

        return rows;
    }, [formatDate, reviewRequest]);

    // Effects
    useEffect(() => {
        if (open) {
            fetchRequests(selectedDateRange.start, selectedDateRange.end);
        }
    }, [open, selectedDateRange.end, selectedDateRange.start, user_id, fetchRequests]);

    // Early return if not open
    if (!open) return null;

    return (
        <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column', bgcolor: '#f8f9fa' }}>
            {/* Header */}
            <Box sx={{
                p: 2,
                borderBottom: 1,
                borderColor: 'divider',
                display: 'flex',
                textAlign: 'center',
                justifyContent: 'space-between',
                alignItems: 'center',
                bgcolor: 'white'
            }}>
                <Typography variant="h6" fontWeight={600} color="text.primary">
                    Requests
                </Typography>
                <IconButton onClick={onClose} size="small">
                    <IconX size={20} />
                </IconButton>
            </Box>

            {/* Content */}
            <Box sx={{ flex: 1, overflow: 'auto', p: 2 }}>
                {loading ? (
                    <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 200 }}>
                        <CircularProgress size={40} />
                        <Typography color="text.secondary" sx={{ ml: 2 }}>
                            Loading requests...
                        </Typography>
                    </Box>
                ) : requestList.length === 0 ? (
                    <Box sx={{
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'center',
                        alignItems: 'center',
                        height: 200,
                        textAlign: 'center'
                    }}>
                        <IconClock size={48} color="#9e9e9e" style={{ marginBottom: 16 }} />
                        <Typography color="text.secondary" variant="h6">
                            No requests found
                        </Typography>
                        <Typography color="text.secondary" variant="body2">
                            There are no timesheet requests for the selected criteria
                        </Typography>
                    </Box>
                ) : (
                    <Stack spacing={1}>
                        {requestList.map((request) => (
                            <RequestRow
                                key={request.id}
                                request={request}
                                isProcessing={processingIds.has(request.id)}
                                onOpen={handleOpenReview}
                                formatDate={formatDate}
                            />
                        ))}
                    </Stack>
                )}
            </Box>

            {/* Footer Actions */}
            {pendingRequestsCount > 0 && canAction && (
                <Box sx={{
                    p: 2,
                    borderTop: 1,
                    borderColor: 'divider',
                    bgcolor: 'white',
                    display: 'flex',
                    gap: 2,
                    justifyContent: 'flex-end'
                }}>
                    <Button
                        variant="outlined"
                        color="error"
                        onClick={handleRejectAll}
                        disabled={loading}
                        sx={{
                            textTransform: 'none',
                            fontWeight: 500,
                            fontSize: '0.875rem'
                        }}
                    >
                        Reject all
                    </Button>
                    <Button
                        variant="contained"
                        color="primary"
                        startIcon={loading ? <CircularProgress size={16} color="inherit" /> : null}
                        onClick={handleApproveAll}
                        disabled={loading}
                        sx={{
                            textTransform: 'none',
                            fontWeight: 500,
                            fontSize: '0.875rem'
                        }}
                    >
                        Approve all
                    </Button>
                </Box>
            )}

            {/* Alert Snackbar */}
            <Snackbar
                open={alert.open}
                autoHideDuration={6000}
                onClose={hideAlert}
                anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
            >
                <Alert
                    onClose={hideAlert}
                    severity={alert.severity}
                    variant="filled"
                    sx={{ width: '100%' }}
                >
                    {alert.message}
                </Alert>
            </Snackbar>

            {/* Reject Confirmation Dialog */}
            <Dialog
                open={rejectDialog.open}
                onClose={closeRejectDialog}
                maxWidth="sm"
                fullWidth
                PaperProps={{
                    sx: {
                        borderRadius: 3,
                        p: 1
                    }
                }}
            >
                <DialogContent sx={{ p: 3, pb: 2 }}>
                    <Typography variant="h6" sx={{ mb: 2 }}>
                        Reject All Requests
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                        Add a reason for rejecting all pending requests (optional):
                    </Typography>
                    <TextField
                        fullWidth
                        multiline
                        rows={4}
                        placeholder="Reject reason"
                        value={rejectDialog.comment}
                        onChange={handleRejectCommentChange}
                        disabled={rejectDialog.loading}
                        sx={{
                            '& .MuiOutlinedInput-root': {
                                borderRadius: 2,
                                backgroundColor: '#fafafa',
                                '& fieldset': {
                                    borderColor: '#e0e0e0',
                                },
                                '&:hover fieldset': {
                                    borderColor: '#bdbdbd',
                                },
                                '&.Mui-focused fieldset': {
                                    borderColor: '#1976d2',
                                },
                            },
                            '& .MuiInputBase-input::placeholder': {
                                color: '#9e9e9e',
                                opacity: 1,
                            }
                        }}
                    />
                </DialogContent>

                <DialogActions sx={{ p: 3, pt: 1, justifyContent: 'flex-end' }}>
                    <Button
                        onClick={closeRejectDialog}
                        disabled={rejectDialog.loading}
                        sx={{
                            textTransform: 'none',
                            color: '#666',
                            fontWeight: 500,
                            '&:hover': {
                                backgroundColor: 'rgba(0,0,0,0.04)'
                            }
                        }}
                    >
                        Cancel
                    </Button>
                    <Button
                        onClick={confirmRejectAll}
                        variant="contained"
                        disabled={rejectDialog.loading}
                        startIcon={rejectDialog.loading ? <CircularProgress size={16} color="inherit" /> : null}
                        sx={{
                            textTransform: 'none',
                            borderRadius: 25,
                            px: 4,
                            py: 1,
                            fontWeight: 600,
                            backgroundColor: '#ff4757',
                            boxShadow: 'none',
                            '&:hover': {
                                backgroundColor: '#ff3742',
                                boxShadow: '0 2px 8px rgba(255, 71, 87, 0.3)'
                            },
                            '&:disabled': {
                                backgroundColor: '#ffcdd2',
                                color: '#fff'
                            }
                        }}
                    >
                        Confirm
                    </Button>
                </DialogActions>
            </Dialog>

            <ReviewRequestModal
                open={Boolean(reviewRequest)}
                onClose={handleCloseReview}
                rows={reviewRows}
                canDecide={Boolean(reviewRequest && reviewRequest.status === PENDING_STATUS && canAction)}
                rejectNote="optional"
                onApprove={handleReviewApprove}
                onReject={handleReviewReject}
                busy={reviewBusy}
                width={680}
            >
                {reviewRequest && (
                    <RequestReviewContent
                        request={reviewRequest}
                        edit={reviewEdit}
                        canEdit={reviewRequest.status === PENDING_STATUS && canAction}
                        isProcessing={processingIds.has(reviewRequest.id)}
                        onAutoUpdate={handleUpdateRequestTime}
                        onTimeEditChange={handleRequestTimeEditChange}
                        onOpenMap={handleOpenMap}
                        onOpenFiles={handleOpenFiles}
                        formatHour={formatHour}
                        formatDate={formatDate}
                    />
                )}
            </ReviewRequestModal>

            <ThemeProvider theme={drawerOverModal}>
                <LocationMapDrawer
                    open={Boolean(mapRequest)}
                    onClose={handleCloseMap}
                    userName={mapRequest?.user_name}
                    userImage={mapRequest?.user_thumb_image || mapRequest?.user_image}
                    initials={mapRequest?.user_name?.charAt(0).toUpperCase() || 'U'}
                    date={mapRequest ? formatDate(mapRequest.date) : undefined}
                    shiftName={mapRequest?.shift_name}
                    locations={mapLocations}
                    isWorking={false}
                />
                <EvidenceFilesDrawer
                    open={Boolean(filesRequest)}
                    onClose={handleCloseFiles}
                    files={filesRequest?.files ?? []}
                    userName={filesRequest?.user_name}
                    userImage={filesRequest?.user_thumb_image || filesRequest?.user_image}
                    date={filesRequest ? formatDate(filesRequest.date) : undefined}
                />
            </ThemeProvider>
        </Box>
    );
};

export default RequestDetails;
