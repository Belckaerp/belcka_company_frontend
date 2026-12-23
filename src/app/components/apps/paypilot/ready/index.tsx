'use client';
import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {
    Alert,
    Button,
    Checkbox,
    Chip,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    MenuItem,
    Stack,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    TextField,
    Typography,
} from '@mui/material';
import {IconFilePlus} from '@tabler/icons-react';
import toast from 'react-hot-toast';
import api from '@/utils/axios';
import PageShell from '../shared/page-shell';
import {Customer, ReadyRow, money, ukDate} from '../shared/lib';
import InvoiceDrawer from '../invoices/invoice-drawer';
import {FilterDialog, ListToolbar, listCardSx} from '../shared/list-kit';
import {uniqueOptionsFromRows, useVisibleFilterOptions} from '@/utils/uniqueFilterOptions';

// Flats whose survey QS pricing is completed, and approved variations, on projects linked to a customer.
const ReadyToInvoice = () => {
    const [rows, setRows] = useState<ReadyRow[]>([]);
    const [loading, setLoading] = useState(true);
    const [customers, setCustomers] = useState<Customer[]>([]);
    const [customerId, setCustomerId] = useState('');
    const [projectId, setProjectId] = useState('');
    const [search, setSearch] = useState('');
    const [selected, setSelected] = useState<string[]>([]);
    const [dialog, setDialog] = useState<{po_number: string; notes: string} | null>(null);
    const [busy, setBusy] = useState(false);
    const [openId, setOpenId] = useState<number | null>(null);
    const [filterOpen, setFilterOpen] = useState(false);

    const load = useCallback(() => {
        setLoading(true);
        api.get('paypilot/ready/get', {params: {customer_id: customerId || undefined, project_id: projectId || undefined, search: search || undefined}})
            .then((res) => {
                const list: ReadyRow[] = res.data.info ?? [];
                setRows(list);
                setSelected((s) => s.filter((k) => list.some((r) => r.key === k)));
            })
            .catch(() => undefined)
            .finally(() => setLoading(false));
    }, [customerId, projectId, search]);

    useEffect(() => {
        const t = setTimeout(load, 250);
        return () => clearTimeout(t);
    }, [load]);

    useEffect(() => {
        api.get('paypilot/customers/get', {params: {status: 'active', limit: 200}})
            .then((res) => setCustomers(res.data.info ?? []))
            .catch(() => undefined);
    }, []);

    // Filters only offer the customers and projects of the loaded rows (a chosen customer narrows
    // the rows, so its projects); while a filter is applied the options seen before stay.
    const customerOptions = useVisibleFilterOptions(
        useMemo(() => uniqueOptionsFromRows(rows.flatMap((r) => r.customers ?? []), 'id', 'name'), [rows]),
        !!customerId || !!projectId,
    );
    const projects = useVisibleFilterOptions(
        useMemo(() => uniqueOptionsFromRows(rows, 'project_id', 'project_name'), [rows]),
        !!projectId,
    );

    const chosen = rows.filter((r) => selected.includes(r.key));
    // The invoice's customer: the filter, or the one customer every chosen flat shares.
    const invoiceCustomer = useMemo(() => {
        if (customerId) return customers.find((c) => String(c.id) === customerId) ?? null;
        if (!chosen.length) return null;
        const shared = chosen[0].customers.filter((c) => chosen.every((r) => r.customers.some((x) => x.id === c.id)));
        return shared.length === 1 ? customers.find((c) => c.id === shared[0].id) ?? null : null;
    }, [customerId, customers, chosen]);
    const totalNet = chosen.reduce((a, r) => a + r.net_pence, 0);

    const toggle = (key: string) => setSelected((s) => (s.includes(key) ? s.filter((k) => k !== key) : [...s, key]));
    const allChecked = rows.length > 0 && rows.every((r) => selected.includes(r.key));

    const create = async () => {
        if (!invoiceCustomer || !dialog) return;
        setBusy(true);
        try {
            const res = await api.post('paypilot/invoices/create', {
                customer_id: invoiceCustomer.id,
                source_keys: selected,
                po_number: dialog.po_number || undefined,
                notes: dialog.notes || undefined,
            });
            toast.success(res.data.message);
            setDialog(null);
            setSelected([]);
            load();
            setOpenId(res.data.info.id);
        } catch {
            load();
        } finally {
            setBusy(false);
        }
    };

    return (
        <PageShell>
            <ListToolbar
                search={search}
                onSearch={setSearch}
                placeholder="Search flat, survey or project"
                onFilter={() => setFilterOpen(true)}
                filterActive={!!customerId || !!projectId}
                actions={
                    <Button
                        variant="contained"
                        startIcon={<IconFilePlus size={18} />}
                        disabled={!chosen.length || !invoiceCustomer}
                        onClick={() => setDialog({po_number: '', notes: ''})}
                    >
                        Create invoice{chosen.length ? ` (${chosen.length})` : ''}
                    </Button>
                }
            />

            {customers.length === 0 && !loading && (
                <Alert severity="info" sx={{mb: 2}}>
                    Add a customer and link it to its projects first. Only flats on a customer&apos;s projects show here.
                </Alert>
            )}
            {chosen.length > 0 && !invoiceCustomer && (
                <Alert severity="warning" sx={{mb: 2}}>
                    The chosen flats are on projects billed to more than one customer. Choose the customer in Filter.
                </Alert>
            )}
            {chosen.length > 0 && invoiceCustomer && (
                <Alert severity="success" sx={{mb: 2}}>
                    {chosen.length} selected for {invoiceCustomer.name} · {money(totalNet)} net
                </Alert>
            )}

            <TableContainer sx={listCardSx}>
                <Table size="small">
                    <TableHead>
                        <TableRow>
                            <TableCell padding="checkbox">
                                <Checkbox
                                    checked={allChecked}
                                    indeterminate={selected.length > 0 && !allChecked}
                                    onChange={() => setSelected(allChecked ? [] : rows.map((r) => r.key))}
                                    inputProps={{'aria-label': 'Select all'}}
                                />
                            </TableCell>
                            <TableCell>Case</TableCell>
                            <TableCell>Project</TableCell>
                            <TableCell>Customer</TableCell>
                            <TableCell>Type</TableCell>
                            <TableCell>Ready since</TableCell>
                            <TableCell align="right">Amount</TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {!loading && rows.length === 0 && (
                            <TableRow>
                                <TableCell colSpan={7} align="center" sx={{py: 6, color: 'text.secondary'}}>
                                    Nothing ready to invoice.
                                </TableCell>
                            </TableRow>
                        )}
                        {rows.map((r) => (
                            <TableRow key={r.key} hover selected={selected.includes(r.key)} onClick={() => toggle(r.key)} sx={{cursor: 'pointer'}}>
                                <TableCell padding="checkbox">
                                    <Checkbox checked={selected.includes(r.key)} />
                                </TableCell>
                                <TableCell>
                                    <Typography fontWeight={600}>{r.address_name}</Typography>
                                    <Typography variant="caption" color="text.secondary">
                                        {r.description}
                                    </Typography>
                                </TableCell>
                                <TableCell>{r.project_name}</TableCell>
                                <TableCell>{r.customers.map((c) => c.name).join(', ')}</TableCell>
                                <TableCell>
                                    <Chip size="small" variant="outlined" label={r.source_type === 'survey' ? 'Initial scope' : 'Variation'} color={r.source_type === 'survey' ? 'primary' : 'secondary'} />
                                </TableCell>
                                <TableCell>{ukDate(r.ready_at)}</TableCell>
                                <TableCell align="right">{money(r.net_pence)}</TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </TableContainer>

            <FilterDialog open={filterOpen} onClose={() => setFilterOpen(false)} onClear={() => (setCustomerId(''), setProjectId(''), setSelected([]))}>
                <TextField select size="small" label="Customer" value={customerId} onChange={(e) => (setCustomerId(e.target.value), setProjectId(''), setSelected([]))}>
                    <MenuItem value="">All customers</MenuItem>
                    {customerOptions.map((c) => (
                        <MenuItem key={c.id} value={String(c.id)}>
                            {c.name}
                        </MenuItem>
                    ))}
                </TextField>
                <TextField select size="small" label="Project" value={projectId} onChange={(e) => setProjectId(e.target.value)}>
                    <MenuItem value="">All projects</MenuItem>
                    {projects.map((p) => (
                        <MenuItem key={p.id} value={String(p.id)}>
                            {p.name}
                        </MenuItem>
                    ))}
                </TextField>
            </FilterDialog>

            <Dialog open={!!dialog} onClose={() => !busy && setDialog(null)} fullWidth maxWidth="sm">
                <DialogTitle>Create a draft invoice</DialogTitle>
                <DialogContent>
                    <Typography mb={2}>
                        {chosen.length} line{chosen.length === 1 ? '' : 's'} for <b>{invoiceCustomer?.name}</b> · {money(totalNet)} net (VAT added from settings)
                    </Typography>
                    <Stack gap={2}>
                        <TextField
                            label={invoiceCustomer?.requires_po ? 'PO number (required to send)' : 'PO number'}
                            value={dialog?.po_number ?? ''}
                            onChange={(e) => dialog && setDialog({...dialog, po_number: e.target.value})}
                        />
                        <TextField label="Notes on the invoice" multiline minRows={2} value={dialog?.notes ?? ''} onChange={(e) => dialog && setDialog({...dialog, notes: e.target.value})} />
                    </Stack>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setDialog(null)} disabled={busy}>
                        Cancel
                    </Button>
                    <Button variant="contained" onClick={create} disabled={busy}>
                        {busy ? 'Creating…' : 'Create draft'}
                    </Button>
                </DialogActions>
            </Dialog>

            <InvoiceDrawer id={openId} onClose={() => setOpenId(null)} onChanged={load} />
        </PageShell>
    );
};

export default ReadyToInvoice;
