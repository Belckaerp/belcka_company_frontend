'use client';
import React, {useCallback, useEffect, useState} from 'react';
import {Box, Button, Chip, IconButton, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography} from '@mui/material';
import {IconEye, IconPlus} from '@tabler/icons-react';
import {useSearchParams} from 'next/navigation';
import api from '@/utils/axios';
import PageShell from '../shared/page-shell';
import {useCan} from '../shared/access';
import {PaymentStatusChip} from '../shared/status-chip';
import {PaymentRow, methodLabel, money, ukDate} from '../shared/lib';
import PaymentDialog from './payment-dialog';
import PaymentDrawer from './payment-drawer';
import PillTabs from '../shared/pill-tabs';
import {ListFooter, ListToolbar, listCardSx} from '../shared/list-kit';
import {DEFAULT_PAGE_SIZE} from '@/app/components/common/TablePaginationFooter';

const FILTERS = [
    {value: 'all', label: 'All'},
    {value: 'open', label: 'Not fully allocated'},
    {value: 'allocated', label: 'Allocated'},
];

const PaymentList = () => {
    const can = useCan();
    const params = useSearchParams();
    const [status, setStatus] = useState(params?.get('status') ?? 'all');
    const [search, setSearch] = useState('');
    const [rows, setRows] = useState<PaymentRow[]>([]);
    const [total, setTotal] = useState(0);
    const [page, setPage] = useState(0);
    const [limit, setLimit] = useState(DEFAULT_PAGE_SIZE);
    const [loading, setLoading] = useState(true);
    const [recordOpen, setRecordOpen] = useState(false);
    const [openId, setOpenId] = useState<number | null>(null);

    const load = useCallback(() => {
        setLoading(true);
        api.get('paypilot/payments/get', {params: {allocation_status: status, search: search || undefined, page: page + 1, limit}})
            .then((res) => {
                setRows(res.data.info ?? []);
                setTotal(res.data.pagination?.total ?? 0);
            })
            .catch(() => undefined)
            .finally(() => setLoading(false));
    }, [status, search, page, limit]);

    useEffect(() => {
        const t = setTimeout(load, 250);
        return () => clearTimeout(t);
    }, [load]);

    return (
        <PageShell>
            <PillTabs value={status} onChange={(v) => (setStatus(v), setPage(0))} items={FILTERS} sx={{mb: 2, pb: 1, borderBottom: 1, borderColor: 'divider'}} />
            <ListToolbar
                search={search}
                onSearch={(v) => (setSearch(v), setPage(0))}
                placeholder="Search reference, QuickBooks ID or customer"
                actions={
                    can.recordPayment && (
                        <Button variant="contained" startIcon={<IconPlus size={18} />} onClick={() => setRecordOpen(true)}>
                            Record payment
                        </Button>
                    )
                }
            />
            <Box sx={listCardSx}>
                <TableContainer>
                    <Table size="small">
                        <TableHead>
                            <TableRow>
                                <TableCell>Payment</TableCell>
                                <TableCell>Customer</TableCell>
                                <TableCell>Date</TableCell>
                                <TableCell align="right">Amount</TableCell>
                                <TableCell align="right">Unallocated</TableCell>
                                <TableCell>Status</TableCell>
                                <TableCell>Recorded by</TableCell>
                                <TableCell align="right">Actions</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {!loading && rows.length === 0 && (
                                <TableRow>
                                    <TableCell colSpan={8} align="center" sx={{py: 6, color: 'text.secondary'}}>
                                        No payments here.
                                    </TableCell>
                                </TableRow>
                            )}
                            {rows.map((p) => (
                                <TableRow key={p.id} hover sx={{cursor: 'pointer'}} onClick={() => setOpenId(p.id)}>
                                    <TableCell>
                                        {p.bank_reference ?? '—'}
                                        <Typography variant="caption" color="text.secondary" display="block">
                                            {methodLabel(p.method)}
                                            {p.quickbooks_id && ` · QB ${p.quickbooks_id}`}
                                        </Typography>
                                    </TableCell>
                                    <TableCell>{p.customer.name}</TableCell>
                                    <TableCell>{ukDate(p.received_on)}</TableCell>
                                    <TableCell align="right">{money(p.amount_pence)}</TableCell>
                                    <TableCell align="right" sx={{fontWeight: p.unallocated_pence ? 600 : undefined, color: p.unallocated_pence ? 'warning.main' : undefined}}>
                                        {money(p.unallocated_pence)}
                                    </TableCell>
                                    <TableCell>
                                        <Stack direction="row" gap={0.5} flexWrap="wrap">
                                            <PaymentStatusChip status={p.allocation_status} />
                                            {!!p.open_queries && <Chip size="small" color="warning" label="Query open" />}
                                            {!!p.answered_queries && <Chip size="small" color="success" label="QS answered" />}
                                        </Stack>
                                    </TableCell>
                                    <TableCell>{p.recorded_by_name}</TableCell>
                                    <TableCell align="right">
                                        <IconButton size="small" color="primary" aria-label="View payment" onClick={(e) => (e.stopPropagation(), setOpenId(p.id))}>
                                            <IconEye size={18} />
                                        </IconButton>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </TableContainer>
                <ListFooter total={total} page={page} limit={limit} onPage={setPage} onLimit={(n) => (setLimit(n), setPage(0))} />
            </Box>

            <PaymentDialog open={recordOpen} onClose={() => setRecordOpen(false)} onSaved={(id) => (setRecordOpen(false), load(), setOpenId(id))} />
            <PaymentDrawer id={openId} onClose={() => setOpenId(null)} onChanged={load} />
        </PageShell>
    );
};

export default PaymentList;
