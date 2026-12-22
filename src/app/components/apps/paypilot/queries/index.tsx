'use client';
import React, {useCallback, useEffect, useState} from 'react';
import {Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography} from '@mui/material';
import toast from 'react-hot-toast';
import api from '@/utils/axios';
import IOSSwitch from '@/app/components/common/IOSSwitch';
import PageShell from '../shared/page-shell';
import {useCan} from '../shared/access';
import {money, ukDate} from '../shared/lib';
import PaymentDrawer from '../payments/payment-drawer';
import PillTabs from '../shared/pill-tabs';
import {FilterDialog, ListToolbar, listCardSx} from '../shared/list-kit';

// Finance asks QS what a payment covers; QS answers here; Finance then allocates.
const QueryList = () => {
    const can = useCan();
    const [status, setStatus] = useState('open');
    const [mine, setMine] = useState(false);
    const [rows, setRows] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [filterOpen, setFilterOpen] = useState(false);
    const [answering, setAnswering] = useState<{id: number; text: string} | null>(null);
    const [busy, setBusy] = useState(false);
    const [paymentId, setPaymentId] = useState<number | null>(null);

    const load = useCallback(() => {
        setLoading(true);
        api.get('paypilot/queries/get', {params: {status, mine: mine ? 'true' : undefined}})
            .then((res) => setRows(res.data.info ?? []))
            .catch(() => undefined)
            .finally(() => setLoading(false));
    }, [status, mine]);

    useEffect(load, [load]);

    const post = async (url: string, body: any) => {
        setBusy(true);
        try {
            const res = await api.post(url, body);
            toast.success(res.data.message);
            setAnswering(null);
            load();
        } catch {
            // shown by the interceptor
        } finally {
            setBusy(false);
        }
    };

    const term = search.trim().toLowerCase();
    const shown = term
        ? rows.filter((q) => [q.question, q.answer, q.payment.customer.name, q.payment.bank_reference, q.asked_by_name].some((t) => t && String(t).toLowerCase().includes(term)))
        : rows;

    return (
        <PageShell>
            <PillTabs
                value={status}
                onChange={setStatus}
                items={[
                    {value: 'open', label: 'Open'},
                    {value: 'answered', label: 'Answered'},
                    {value: 'closed', label: 'Closed'},
                    {value: 'all', label: 'All'},
                ]}
                sx={{mb: 2, pb: 1, borderBottom: 1, borderColor: 'divider'}}
            />
            <ListToolbar search={search} onSearch={setSearch} placeholder="Search question, customer or reference" onFilter={() => setFilterOpen(true)} filterActive={mine} />
            <Box sx={listCardSx}>
                <TableContainer>
                    <Table size="small">
                        <TableHead>
                            <TableRow>
                                <TableCell>Payment</TableCell>
                                <TableCell>Customer</TableCell>
                                <TableCell>Question</TableCell>
                                <TableCell>Answer</TableCell>
                                <TableCell>Date</TableCell>
                                <TableCell>Status</TableCell>
                                <TableCell align="right">Actions</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {!loading && shown.length === 0 && (
                                <TableRow>
                                    <TableCell colSpan={7} align="center" sx={{py: 6, color: 'text.secondary'}}>
                                        No queries here.
                                    </TableCell>
                                </TableRow>
                            )}
                            {shown.map((q) => (
                                <TableRow key={q.id} hover>
                                    <TableCell>
                                        <Button sx={{p: 0, minWidth: 0, fontWeight: 600}} onClick={() => setPaymentId(q.payment.id)}>
                                            {money(q.payment.amount_pence)}
                                        </Button>
                                        <Typography variant="caption" color="text.secondary" display="block">
                                            {q.payment.bank_reference ? `${q.payment.bank_reference} · ` : ''}
                                            {money(q.payment.unallocated_pence)} unallocated
                                        </Typography>
                                    </TableCell>
                                    <TableCell>{q.payment.customer.name}</TableCell>
                                    <TableCell sx={{maxWidth: 320, whiteSpace: 'normal'}}>
                                        <b>{q.asked_by_name}</b>
                                        {q.assigned_to_name && ` → ${q.assigned_to_name}`}: {q.question}
                                    </TableCell>
                                    <TableCell sx={{maxWidth: 280, whiteSpace: 'normal'}}>
                                        {q.answer ? (
                                            <Typography variant="body2" color="success.main">
                                                <b>{q.answered_by_name}:</b> {q.answer}
                                            </Typography>
                                        ) : (
                                            <Box component="span" color="text.secondary">
                                                —
                                            </Box>
                                        )}
                                    </TableCell>
                                    <TableCell>
                                        {ukDate(q.payment.received_on)}
                                        {q.created_at && (
                                            <Typography variant="caption" color="text.secondary" display="block">
                                                Asked {ukDate(String(q.created_at).slice(0, 10))}
                                            </Typography>
                                        )}
                                    </TableCell>
                                    <TableCell>
                                        <Chip size="small" label={q.status} color={q.status === 'open' ? 'warning' : q.status === 'answered' ? 'success' : 'default'} />
                                    </TableCell>
                                    <TableCell align="right">
                                        {q.status !== 'closed' && (
                                            <Stack direction="row" gap={1} justifyContent="flex-end">
                                                {can.answerQueries && (
                                                    <Button size="small" variant="outlined" onClick={() => setAnswering({id: q.id, text: ''})}>
                                                        Answer
                                                    </Button>
                                                )}
                                                {can.recordPayment && (
                                                    <>
                                                        <Button size="small" variant="contained" onClick={() => setPaymentId(q.payment.id)}>
                                                            Allocate
                                                        </Button>
                                                        <Button size="small" disabled={busy} onClick={() => post('paypilot/queries/close', {id: q.id})}>
                                                            Close
                                                        </Button>
                                                    </>
                                                )}
                                            </Stack>
                                        )}
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </TableContainer>
            </Box>

            <FilterDialog open={filterOpen} onClose={() => setFilterOpen(false)} onClear={() => setMine(false)}>
                <FormControlLabel sx={{ml: 0, gap: 1.5}} control={<IOSSwitch checked={mine} onChange={(e) => setMine(e.target.checked)} />} label="Asked to me" />
            </FilterDialog>

            <Dialog open={!!answering} onClose={() => !busy && setAnswering(null)} fullWidth maxWidth="sm">
                <DialogTitle>Answer query</DialogTitle>
                <DialogContent>
                    <TextField
                        autoFocus
                        fullWidth
                        multiline
                        minRows={2}
                        sx={{mt: 1}}
                        placeholder="Which invoices does it cover?"
                        value={answering?.text ?? ''}
                        onChange={(e) => answering && setAnswering({...answering, text: e.target.value})}
                    />
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setAnswering(null)} disabled={busy}>
                        Cancel
                    </Button>
                    <Button
                        variant="contained"
                        disabled={busy || !(answering?.text ?? '').trim()}
                        onClick={() => answering && post('paypilot/queries/answer', {id: answering.id, answer: answering.text.trim()})}
                    >
                        Answer
                    </Button>
                </DialogActions>
            </Dialog>

            <PaymentDrawer id={paymentId} onClose={() => setPaymentId(null)} onChanged={load} />
        </PageShell>
    );
};

export default QueryList;
