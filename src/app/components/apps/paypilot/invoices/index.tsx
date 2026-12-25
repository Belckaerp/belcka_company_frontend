'use client';
import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {
    Box,
    Button,
    IconButton,
    MenuItem,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    TextField,
    Typography,
} from '@mui/material';
import {IconEye, IconUpload} from '@tabler/icons-react';
import {useSearchParams} from 'next/navigation';
import api from '@/utils/axios';
import PageShell from '../shared/page-shell';
import {useCan} from '../shared/access';
import {InvoiceStatusChip, SendStatusChip} from '../shared/status-chip';
import {InvoiceRow, invoiceLabel, money, ukDate} from '../shared/lib';
import InvoiceDrawer from './invoice-drawer';
import ImportDialog from './import-dialog';
import PillTabs from '../shared/pill-tabs';
import {FilterDialog, ListFooter, ListToolbar, listCardSx} from '../shared/list-kit';
import {DEFAULT_PAGE_SIZE} from '@/app/components/common/TablePaginationFooter';
import {uniqueOptionsFromRows, useVisibleFilterOptions} from '@/utils/uniqueFilterOptions';

const FILTERS = [
    {value: '', label: 'All'},
    {value: 'draft', label: 'Drafts'},
    {value: 'awaiting_approval', label: 'Awaiting approval'},
    {value: 'outstanding', label: 'Outstanding'},
    {value: 'overdue', label: 'Overdue'},
    {value: 'paid', label: 'Paid'},
    {value: 'cancelled', label: 'Cancelled'},
];

const InvoiceList = () => {
    const can = useCan();
    const params = useSearchParams();
    const [status, setStatus] = useState(params?.get('status') ?? '');
    const [search, setSearch] = useState('');
    const [customerId, setCustomerId] = useState('');
    const [customers, setCustomers] = useState<{id: number; name: string}[]>([]);
    const [rows, setRows] = useState<InvoiceRow[]>([]);
    const [total, setTotal] = useState(0);
    const [page, setPage] = useState(0);
    const [limit, setLimit] = useState(DEFAULT_PAGE_SIZE);
    const [loading, setLoading] = useState(true);
    const [openId, setOpenId] = useState<number | null>(params?.get('id') ? Number(params.get('id')) : null);
    const [importOpen, setImportOpen] = useState(false);
    const [filterOpen, setFilterOpen] = useState(false);

    const load = useCallback(() => {
        setLoading(true);
        api.get('paypilot/invoices/get', {params: {status: status || undefined, search: search || undefined, customer_id: customerId || undefined, page: page + 1, limit}})
            .then((res) => {
                setRows(res.data.info ?? []);
                setTotal(res.data.pagination?.total ?? 0);
            })
            .catch(() => undefined)
            .finally(() => setLoading(false));
    }, [status, search, customerId, page, limit]);

    useEffect(() => {
        const t = setTimeout(load, 250);
        return () => clearTimeout(t);
    }, [load]);

    // The Customer filter only offers the customers of the loaded invoices (the full list is for the import).
    const customerOptions = useVisibleFilterOptions(
        useMemo(() => uniqueOptionsFromRows(rows.map((r) => ({id: r.customer?.id, name: r.customer?.name})), 'id', 'name'), [rows]),
        !!customerId,
    );

    useEffect(() => {
        api.get('paypilot/customers/get', {params: {status: 'all', limit: 200}})
            .then((res) => setCustomers(res.data.info ?? []))
            .catch(() => undefined);
    }, []);

    return (
        <PageShell>
            <PillTabs value={status} onChange={(v) => (setStatus(v), setPage(0))} items={FILTERS} sx={{mb: 2, pb: 1, borderBottom: 1, borderColor: 'divider'}} />
            <ListToolbar
                search={search}
                onSearch={(v) => (setSearch(v), setPage(0))}
                placeholder="Search invoice no., PO or customer"
                onFilter={() => setFilterOpen(true)}
                filterActive={!!customerId}
                actions={
                    can.settings && (
                        <Button variant="contained" startIcon={<IconUpload size={18} />} onClick={() => setImportOpen(true)}>
                            Import previous invoices
                        </Button>
                    )
                }
            />

            <Box sx={listCardSx}>
                <TableContainer>
                    <Table size="small">
                        <TableHead>
                            <TableRow>
                                <TableCell>Invoice</TableCell>
                                <TableCell>Customer</TableCell>
                                <TableCell>Issued</TableCell>
                                <TableCell>Due date</TableCell>
                                <TableCell align="right">Total</TableCell>
                                <TableCell align="right">Balance</TableCell>
                                <TableCell>Status</TableCell>
                                <TableCell>Last send</TableCell>
                                <TableCell align="right">Actions</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {!loading && rows.length === 0 && (
                                <TableRow>
                                    <TableCell colSpan={9} align="center" sx={{py: 6, color: 'text.secondary'}}>
                                        No invoices here.
                                    </TableCell>
                                </TableRow>
                            )}
                            {rows.map((r) => (
                                <TableRow key={r.id} hover sx={{cursor: 'pointer'}} onClick={() => setOpenId(r.id)}>
                                    <TableCell>
                                        <Typography fontWeight={600}>{invoiceLabel(r)}</Typography>
                                        {r.po_number && (
                                            <Typography variant="caption" color="text.secondary">
                                                PO {r.po_number}
                                            </Typography>
                                        )}
                                    </TableCell>
                                    <TableCell>{r.customer.name}</TableCell>
                                    <TableCell>{ukDate(r.issue_date)}</TableCell>
                                    <TableCell sx={{color: r.overdue ? 'error.main' : undefined}}>{ukDate(r.due_date)}</TableCell>
                                    <TableCell align="right">{money(r.gross_pence)}</TableCell>
                                    <TableCell align="right" sx={{fontWeight: 600}}>
                                        {money(r.balance_pence)}
                                    </TableCell>
                                    <TableCell>
                                        <InvoiceStatusChip status={r.status} overdue={r.overdue} />
                                    </TableCell>
                                    <TableCell>{r.last_send ? <SendStatusChip status={r.last_send.status} /> : <Box component="span" color="text.secondary">—</Box>}</TableCell>
                                    <TableCell align="right">
                                        <IconButton size="small" color="primary" aria-label="View invoice" onClick={(e) => (e.stopPropagation(), setOpenId(r.id))}>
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

            <FilterDialog open={filterOpen} onClose={() => setFilterOpen(false)} onClear={() => (setCustomerId(''), setPage(0))}>
                <TextField select size="small" label="Customer" value={customerId} onChange={(e) => (setCustomerId(e.target.value), setPage(0))}>
                    <MenuItem value="">All customers</MenuItem>
                    {customerOptions.map((c) => (
                        <MenuItem key={c.id} value={String(c.id)}>
                            {c.name}
                        </MenuItem>
                    ))}
                </TextField>
            </FilterDialog>

            <InvoiceDrawer id={openId} onClose={() => setOpenId(null)} onChanged={load} />
            <ImportDialog open={importOpen} onClose={() => setImportOpen(false)} onDone={() => (setImportOpen(false), load())} customers={customers} />
        </PageShell>
    );
};

export default InvoiceList;
