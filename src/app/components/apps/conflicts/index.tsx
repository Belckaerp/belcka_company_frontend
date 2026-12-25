'use client';

import {
    Box,
    Divider,
    IconButton,
    Stack,
    Tab,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Tabs,
    Tooltip,
    Typography,
} from '@mui/material';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { IconShieldExclamation, IconX } from '@tabler/icons-react';
import { format } from 'date-fns';
import { useSession } from 'next-auth/react';
import { User } from 'next-auth';

import api from '@/utils/axios';
import { pillTabsSx } from '@/utils/theme/compactTokens';
import DateRangePickerBox from '@/app/components/common/DateRangePickerBox';
import SearchField from '@/app/components/apps/surveys/shared/SearchField';
import SkeletonLoader from '@/app/components/SkeletonLoader';
import { DEFAULT_PAGE_SIZE, PaginationFooter } from '@/app/components/common/TablePaginationFooter';
import PermissionGuard from '@/app/auth/PermissionGuard';
import { CONFLICT_COLUMNS } from './conflict-row';

import TimesheetConflicts from './sections/timesheet-conflicts';
import TeamConflicts from './sections/team-conflicts';
import StoreConflicts from './sections/store-conflicts';
import HealthSafetyConflicts from './sections/health-safety-conflicts';
import UserConflicts from './sections/user-conflicts';
import AccountIdConflicts from './sections/account-id-conflicts';
import CollectConflicts, { CollectConflict } from './sections/collect-conflicts';
import CheckinConflicts, {
    Chip as CheckinChip,
    PERIODS as CHECKIN_PERIODS,
    useCheckinConflicts,
} from './sections/checkin-conflicts';

import type { CheckinConflictCard, Period, StatusFilter } from './sections/checkin-conflicts';
import type { TimesheetConflict } from './sections/timesheet-conflicts';
import type { BillingConflict } from './sections/billing-conflicts';
import type { TeamConflict } from './sections/team-conflicts';
import type { StoreConflict } from './sections/store-conflicts';
import type { HealthSafetyConflict } from './sections/health-safety-conflicts';
import type { UserConflict } from './sections/user-conflicts';
import type { AccountIdConflict } from './sections/account-id-conflicts';

export interface ConflictsApiResponse {
    total_conflicts: number;
    user_conflicts: { count: number; data: UserConflict[] };
    account_id_conflicts?: { count: number; data: AccountIdConflict[] };
    collect_conflicts?: { count: number; data: CollectConflict[] };
    // Count only (employees with an open conflict today); the section loads its list itself.
    checkin_conflicts?: { count: number };
    timesheet_conflicts: { count: number; data: TimesheetConflict[] };
    billing_conflicts?: { count: number; data: BillingConflict[] };
    team_conflicts: { count: number; data: TeamConflict[] };
    health_safety_conflicts: { count: number; data: HealthSafetyConflict[] };
    store_conflicts: {
        qty_conflicts: { count: number; data: StoreConflict[] };
        amount_conflicts: { count: number; data: StoreConflict[] };
    };
}

const SECTION_ORDER = ['user', 'account', 'timesheet', 'team', 'health', 'store', 'collect', 'checkin'] as const;
type SectionKey = (typeof SECTION_ORDER)[number];

const skeletonColumns = CONFLICT_COLUMNS.map((c) => ({ name: c.label }));

const matches = (words: string[], texts: (string | null | undefined)[]) => {
    const text = texts.filter(Boolean).join(' ').toLowerCase();
    return words.every((w) => text.includes(w));
};

export interface ConflictsProps {
    onClose?: () => void;
}

export default function Conflicts({ onClose }: ConflictsProps) {
    const [isFetching, setIsFetching] = useState(true);
    const [data, setData] = useState<ConflictsApiResponse | null>(null);
    const [startDate, setStartDate] = useState<Date | null>(null);
    const [endDate, setEndDate] = useState<Date | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [activeTab, setActiveTab] = useState(0);
    const [checkinPeriod, setCheckinPeriod] = useState<Period>('today');
    const [checkinStatus, setCheckinStatus] = useState<StatusFilter>('open');
    const [page, setPage] = useState(0);
    const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);

    const startStr = startDate ? format(startDate, 'yyyy-MM-dd') : '';
    const endStr = endDate ? format(endDate, 'yyyy-MM-dd') : '';

    const session = useSession();

    const user = session.data?.user as User & {
        company_id: number;
    };

    // quiet: refresh the counts without the loading state (keeps open drawers mounted).
    const fetchConflicts = useCallback(async (from?: Date | null, to?: Date | null, quiet = false) => {
        if (!quiet) setIsFetching(true);
        try {
            const s = from === undefined ? startDate : from;
            const e = to === undefined ? endDate : to;
            const params: Record<string, string> = {};
            params.company_id = String(user.company_id);
            if (s && e) {
                params.start_date = format(s, 'dd/MM/yyyy');
                params.end_date = format(e, 'dd/MM/yyyy');
            }
            const res = await api.get('/company/conflicts', { params });
            if (res.data.IsSuccess) setData(res.data.info);
        } catch (err) {
            console.error('Failed to fetch conflicts', err);
        } finally {
            if (!quiet) setIsFetching(false);
        }
    }, [startDate, endDate]);

    useEffect(() => { fetchConflicts(); }, []);

    const handleDateRangeChange = useCallback((range: { from: Date | null; to: Date | null }) => {
        if (range.from && range.to) {
            setStartDate(range.from);
            setEndDate(range.to);
            fetchConflicts(range.from, range.to);
        }
    }, [fetchConflicts]);

    const handleResolved = useCallback(async () => {
        await fetchConflicts();
    }, [fetchConflicts]);

    const refreshCounts = useCallback(() => {
        fetchConflicts(undefined, undefined, true);
    }, [fetchConflicts]);

    const checkinTab = activeTab === 9;
    const checkin = useCheckinConflicts(
        user?.company_id,
        checkinTab ? checkinPeriod : 'today',
        checkinTab ? checkinStatus : 'open',
        activeTab === 0 || checkinTab,
    );
    const { reload: reloadCheckins } = checkin;
    const reloadCheckinsQuietly = useCallback(() => { reloadCheckins(true); }, [reloadCheckins]);
    const periodText = CHECKIN_PERIODS.find((p) => p.value === (checkinTab ? checkinPeriod : 'today'))!.text;

    const counts = useMemo(() => ({
        user: data?.user_conflicts?.count ?? 0,
        account: data?.account_id_conflicts?.count ?? 0,
        timesheet: data?.timesheet_conflicts.count ?? 0,
        team: data?.team_conflicts.count ?? 0,
        health: data?.health_safety_conflicts.count ?? 0,
        store: (data?.store_conflicts.qty_conflicts.count ?? 0) + (data?.store_conflicts.amount_conflicts.count ?? 0),
        collect: data?.collect_conflicts?.count ?? 0,
        checkin: data?.checkin_conflicts?.count ?? 0,
        total: data?.total_conflicts ?? 0,
    }), [data]);

    // 4 (Billing) was removed.
    const tabs = useMemo(() => [
        { value: 0, label: 'All', count: counts.total },
        { value: 1, label: 'User', count: counts.user },
        { value: 2, label: 'Account ID', count: counts.account },
        { value: 3, label: 'Timesheet', count: counts.timesheet },
        { value: 5, label: 'Team', count: counts.team },
        { value: 6, label: 'H&S', count: counts.health },
        { value: 7, label: 'Store', count: counts.store },
        { value: 8, label: 'Collect', count: counts.collect },
        { value: 9, label: 'Check-in', count: counts.checkin },
    ], [counts]);

    const lists = useMemo(() => {
        const words = searchTerm.trim().toLowerCase().split(/\s+/).filter(Boolean);
        const show = (idx: number) => activeTab === 0 || activeTab === idx;
        const keep = <T,>(idx: number, items: T[] | undefined, texts: (item: T) => (string | null | undefined)[]) =>
            show(idx) ? (items ?? []).filter((item) => matches(words, texts(item))) : [];
        const names = (users: { first_name: string; last_name: string }[]) =>
            users.map((u) => `${u.first_name} ${u.last_name}`);

        return {
            user: keep(1, data?.user_conflicts?.data, (c) => names(c.users)),
            account: keep(2, data?.account_id_conflicts?.data, (c) => [c.account_id, ...names(c.users)]),
            timesheet: keep(3, data?.timesheet_conflicts.data, (c) => [c.user_name, c.formatted_date, c.date]),
            team: keep(5, data?.team_conflicts.data, (c) => [c.team_name, c.supervisor_name]),
            health: keep(6, data?.health_safety_conflicts.data, (c) => [c.reported_by_name, c.hazard_name, c.message]),
            store: keep(7, [
                ...(data?.store_conflicts.qty_conflicts.data ?? []),
                ...(data?.store_conflicts.amount_conflicts.data ?? []),
            ], (c) => [c.product_short_name, c.store_name, c.message]),
            collect: keep(8, data?.collect_conflicts?.data, (c) => [c.invoice_number, c.project_name, c.created_by_name]),
            checkin: keep(9, checkin.cards, (c) => [c.user.name, c.foreman?.name]),
        };
    }, [data, checkin.cards, searchTerm, activeTab]);

    useEffect(() => { setPage(0); }, [activeTab, searchTerm, startDate, endDate, checkinPeriod, checkinStatus, pageSize]);

    const loading = isFetching || ((activeTab === 0 || checkinTab) && checkin.loading);
    const totalRows = SECTION_ORDER.reduce((n, key) => n + lists[key].length, 0);
    const pageCount = Math.max(1, Math.ceil(totalRows / pageSize));
    const currentPage = Math.min(page, pageCount - 1);

    const pageLists = useMemo(() => {
        const flat = SECTION_ORDER.flatMap((key) => (lists[key] as unknown[]).map((item) => ({ key, item })));
        const rows = loading ? [] : flat.slice(currentPage * pageSize, (currentPage + 1) * pageSize);
        const of = <T,>(key: SectionKey) => rows.filter((r) => r.key === key).map((r) => r.item as T);
        return {
            user: of<UserConflict>('user'),
            account: of<AccountIdConflict>('account'),
            timesheet: of<TimesheetConflict>('timesheet'),
            team: of<TeamConflict>('team'),
            health: of<HealthSafetyConflict>('health'),
            store: of<StoreConflict>('store'),
            collect: of<CollectConflict>('collect'),
            checkin: of<CheckinConflictCard>('checkin'),
            shown: rows.length,
        };
    }, [lists, loading, currentPage, pageSize]);

    const emptyText = checkinTab
        ? `No ${checkinStatus} check-in conflicts ${periodText}`
        : searchTerm.trim()
            ? 'No conflicts match your search.'
            : activeTab === 0
                ? 'Everything looks clean across all categories.'
                : 'No conflicts in this category';

    return (
        <PermissionGuard permission="Conflicts">
        <Box sx={{ height: 'calc(100vh - var(--page-offset, 100px))', display: 'flex', flexDirection: 'column' }}>
            <Tabs
                value={activeTab}
                onChange={(_, v) => setActiveTab(v)}
                variant="scrollable"
                scrollButtons="auto"
                sx={[pillTabsSx, { px: '16px', py: '9px', borderBottom: 1, borderColor: 'divider', flexShrink: 0 }]}
            >
                {tabs.map((t) => (
                    <Tab key={t.value} value={t.value} disableRipple label={`${t.label}${t.count > 0 ? ` ${t.count}` : ''}`} />
                ))}
            </Tabs>

            <Stack
                className="list-toolbar"
                direction="row"
                alignItems="center"
                spacing={1}
                flexWrap="wrap"
                useFlexGap
                sx={{ borderBottom: 1, borderColor: 'divider', flexShrink: 0 }}
            >
                <DateRangePickerBox from={startDate} to={endDate} onChange={handleDateRangeChange} buttonLabelAlign="left" buttonMinWidth={0} />
                <SearchField iconStart value={searchTerm} onChange={setSearchTerm} placeholder="Search…" />
                {checkinTab && (
                    <>
                        {CHECKIN_PERIODS.map((p) => (
                            <CheckinChip key={p.value} label={p.label} active={checkinPeriod === p.value} onClick={() => setCheckinPeriod(p.value)} />
                        ))}
                        <CheckinChip label="Open" active={checkinStatus === 'open'} onClick={() => setCheckinStatus('open')} />
                        <CheckinChip label="Resolved" active={checkinStatus === 'resolved'} onClick={() => setCheckinStatus('resolved')} />
                        <Typography sx={{ fontSize: '0.72rem', color: '#6B7280' }}>
                            Completed workdays (Stop Work recorded) with 0 apartment check-ins
                        </Typography>
                    </>
                )}
                <Box sx={{ flex: 1 }} />
                {onClose && (
                    <Tooltip title="Close">
                        <IconButton size="small" onClick={onClose}
                                    sx={{ bgcolor: '#F3F4F6', borderRadius: '8px', '&:hover': { bgcolor: '#E5E7EB' } }}>
                            <IconX size={16} />
                        </IconButton>
                    </Tooltip>
                )}
            </Stack>

            <Box sx={{ flex: 1, minHeight: 0, overflow: 'auto' }}>
                <TableContainer sx={{ overflow: 'visible' }}>
                    <Table stickyHeader aria-label="Conflicts">
                        <TableHead>
                            <TableRow>
                                {CONFLICT_COLUMNS.map((c) => (
                                    <TableCell key={c.label} sx={{ paddingTop: '8px', paddingBottom: '8px', width: c.width }}>
                                        <Typography variant="subtitle2" component="div">{c.label}</Typography>
                                    </TableCell>
                                ))}
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {loading && <SkeletonLoader columns={skeletonColumns} rowCount={6} />}
                            {!loading && totalRows === 0 && (
                                <TableRow>
                                    <TableCell colSpan={CONFLICT_COLUMNS.length}>
                                        <Box sx={{
                                            display: 'flex', flexDirection: 'column', alignItems: 'center',
                                            justifyContent: 'center', py: 10, gap: 1.5,
                                        }}>
                                            <Box sx={{
                                                width: 52, height: 52, borderRadius: '14px', bgcolor: '#F0FDF4',
                                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                            }}>
                                                <IconShieldExclamation size={24} color="#10B981" />
                                            </Box>
                                            <Typography sx={{ fontSize: '0.9rem', fontWeight: 500, color: '#374151' }}>
                                                No conflicts found
                                            </Typography>
                                            <Typography sx={{ fontSize: '0.8rem', color: '#9CA3AF' }}>
                                                {emptyText}
                                            </Typography>
                                        </Box>
                                    </TableCell>
                                </TableRow>
                            )}
                            <UserConflicts data={pageLists.user} onResolved={handleResolved} />
                            <AccountIdConflicts data={pageLists.account} onResolved={handleResolved} />
                            <TimesheetConflicts
                                data={pageLists.timesheet}
                                startDate={startStr}
                                endDate={endStr}
                                onResolved={handleResolved}
                            />
                            <TeamConflicts data={pageLists.team} onResolved={handleResolved} />
                            <HealthSafetyConflicts data={pageLists.health} onResolved={handleResolved} />
                            <StoreConflicts data={pageLists.store} onResolved={handleResolved} />
                            <CollectConflicts data={pageLists.collect} onResolved={handleResolved} />
                            <CheckinConflicts
                                data={pageLists.checkin}
                                companyId={user?.company_id}
                                periodText={periodText}
                                onReload={reloadCheckinsQuietly}
                                onChanged={refreshCounts}
                            />
                        </TableBody>
                    </Table>
                </TableContainer>
            </Box>
            <Divider />
            <PaginationFooter
                page={currentPage}
                pageSize={pageSize}
                totalRows={totalRows}
                visibleRows={pageLists.shown}
                pageCount={pageCount}
                onPageChange={setPage}
                onPageSizeChange={setPageSize}
            />
        </Box>
        </PermissionGuard>
    );
}
