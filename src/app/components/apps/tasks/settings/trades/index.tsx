'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Box, Divider, Stack } from '@mui/material';
import { IconInfoCircle } from '@tabler/icons-react';
import { createColumnHelper, getCoreRowModel, getPaginationRowModel, useReactTable } from '@tanstack/react-table';
import { useSession } from 'next-auth/react';
import { User } from 'next-auth';
import toast from 'react-hot-toast';
import IOSSwitch from '@/app/components/common/IOSSwitch';
import api from '@/utils/axios';
import InventoryTable from '@/app/components/apps/inventory-new/shared/InventoryTable';
import TablePaginationFooter from '@/app/components/common/TablePaginationFooter';
import SearchField from '@/app/components/apps/surveys/shared/SearchField';
import { tableHeadSx, toolbarRowSx, toolbarSearchSx } from '@/app/components/apps/surveys/shared/listStyle';

// System Administration › General › KB trades, as the other new-UI lists (Pay rates): search, a note, the table
// (Trade | Show in Check-in) and the paging footer. Each switch saves at once, as before
// (trade/checkin-trades to load, trade/change-checkin-trade-status to change).

type CheckinTrade = {
    id: number;
    name: string;
    is_checkin_enabled: boolean;
};

const columnHelper = createColumnHelper<CheckinTrade>();

const TaskTradeCheckinSettings: React.FC = () => {
    const session = useSession();
    const user = session.data?.user as User & { company_id?: number | null };
    const [loading, setLoading] = useState(true);
    const [savingTradeId, setSavingTradeId] = useState<number | null>(null);
    const [trades, setTrades] = useState<CheckinTrade[]>([]);
    const [searchTerm, setSearchTerm] = useState('');

    const fetchTrades = useCallback(async () => {
        if (!user?.company_id) return;

        setLoading(true);
        try {
            const res = await api.get(`trade/checkin-trades?company_id=${user.company_id}`);
            setTrades(Array.isArray(res.data?.info) ? res.data.info : []);
        } catch (error) {
            console.error('Failed to load check-in trades:', error);
            toast.error('Failed to load trades');
        } finally {
            setLoading(false);
        }
    }, [user?.company_id]);

    useEffect(() => {
        fetchTrades();
    }, [fetchTrades]);

    const filteredTrades = useMemo(() => {
        const searchWords = searchTerm.trim().toLowerCase().split(/\s+/).filter(Boolean);
        if (!searchWords.length) return trades;

        return trades.filter((trade) => {
            const searchText = [trade.name].filter(Boolean).join(' ').toLowerCase();
            return searchWords.every((word) => searchText.includes(word));
        });
    }, [searchTerm, trades]);

    const handleToggleTrade = async (trade: CheckinTrade, checked: boolean) => {
        if (!user?.company_id || savingTradeId) return;

        const previousTrades = trades;
        setSavingTradeId(trade.id);
        setTrades((prev) => prev.map((item) => (item.id === trade.id ? { ...item, is_checkin_enabled: checked } : item)));

        try {
            const res = await api.put('trade/change-checkin-trade-status', {
                company_id: user.company_id,
                trade_id: trade.id,
                is_checkin_enabled: checked,
            });

            if (!res.data?.IsSuccess) {
                setTrades(previousTrades);
                toast.error(res.data?.message || 'Failed to update trade');
                return;
            }

            toast.success(res.data?.message || 'Trade updated');
        } catch (error: any) {
            setTrades(previousTrades);
            toast.error(error?.response?.data?.message || 'Failed to update trade');
        } finally {
            setSavingTradeId(null);
        }
    };

    const columns = [
        columnHelper.accessor('name', {
            id: 'name',
            header: () => 'Trade',
            cell: ({ row }) => (
                <Box component="span" sx={{ fontSize: '.875rem', fontWeight: 500, color: '#11142d' }}>
                    {row.original.name || '-'}
                </Box>
            ),
        }),
        columnHelper.accessor('is_checkin_enabled', {
            id: 'is_checkin_enabled',
            header: () => 'Show in Check-in',
            meta: { width: 180 },
            cell: ({ row }) => (
                <IOSSwitch
                    checked={Boolean(row.original.is_checkin_enabled)}
                    disabled={savingTradeId === row.original.id}
                    onChange={(event) => handleToggleTrade(row.original, event.target.checked)}
                    inputProps={{ 'aria-label': `Show ${row.original.name} in Check-in` }}
                />
            ),
        }),
    ];

    const table = useReactTable({
        data: filteredTrades,
        columns,
        getCoreRowModel: getCoreRowModel(),
        getPaginationRowModel: getPaginationRowModel(),
        initialState: { pagination: { pageSize: 500 } },
        getRowId: (r) => String(r.id),
    });

    return (
        <Box sx={{ height: 'calc(100vh - var(--page-offset, 100px))', display: 'flex', flexDirection: 'column' }}>
            {/* Toolbar: search */}
            <Stack direction={{ xs: 'column', sm: 'row' }} alignItems={{ xs: 'stretch', sm: 'center' }} justifyContent="space-between" gap={1} sx={toolbarRowSx}>
                <SearchField iconStart placeholder="Search trade" value={searchTerm} onChange={setSearchTerm} sx={toolbarSearchSx} />
            </Stack>
            <Divider />
            <Stack direction="row" alignItems="center" gap="8px" sx={{ px: '17px', py: '9px', bgcolor: '#f8f8f8', color: '#777e89', fontSize: '.8rem', lineHeight: 1.5 }}>
                <IconInfoCircle size={16} style={{ flexShrink: 0 }} />
                <span>Choose which trades are shown in Check-in. Each change is saved straight away.</span>
            </Stack>
            <Divider />
            <Box
                sx={{
                    display: 'flex',
                    flexDirection: 'column',
                    flex: 1,
                    minHeight: 130,
                    '& .MuiTableCell-root': { px: '12px' },
                    '& table': { minWidth: 420 },
                    ...tableHeadSx,
                }}
            >
                <InventoryTable table={table} loading={loading} rowCount={filteredTrades.length} />
            </Box>
            <Divider />
            <TablePaginationFooter table={table} totalRows={filteredTrades.length} />
        </Box>
    );
};

export default TaskTradeCheckinSettings;
