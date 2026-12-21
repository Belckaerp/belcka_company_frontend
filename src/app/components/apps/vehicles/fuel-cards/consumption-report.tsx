'use client';
import React, {useEffect, useMemo, useState} from 'react';
import {
    Alert,
    Box,
    Button,
    Chip,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    Grid,
    InputAdornment,
    Paper,
    Stack,
    TextField,
    Tooltip,
    Typography,
} from '@mui/material';
import {IconFileText, IconFileUpload, IconSearch} from '@tabler/icons-react';
import dayjs from 'dayjs';
import toast from 'react-hot-toast';
import FormField from '../../inventory-new/shared/FormField';
import DateInput from '../shared/date-input';
import {RecordTable, StatTile} from '../shared/common';
import {DriverName, RegPlate} from '../shared';
import api from '@/utils/axios';
import {formatDate, money} from '../lib/types';

// Fuel Consumption Report: per-card totals for the period chosen on upload (no fills are created).
export interface ConsumptionReport {
    id: number;
    file_name: string;
    source: string;
    period_from: string | null;
    period_to: string | null;
    rows: number;
    litres: number;
    total: number;
    imported_by: string;
    imported_by_image: string | null;
    imported_at: string;
}

interface ConsumptionRow {
    id: number;
    card: string;
    card_known: boolean;
    card_group: string | null;
    driver_name: string | null;
    person_name: string | null;
    person_image: string | null;
    registration: string | null;
    vehicle_id: number | null;
    vehicle_registration: string | null;
    odometer_start: number | null;
    odometer_end: number | null;
    distance_km: number;
    consumption: number;
    net_amount: number;
    discount: number;
    fuel_tax: number;
    litres: number;
    non_fuel_amount: number;
    co2_kg: number;
    transaction_count: number;
}

const num = (value: number | null, digits = 0) =>
    value === null
        ? '-'
        : value.toLocaleString('en-GB', {
              minimumFractionDigits: digits,
              maximumFractionDigits: digits,
          });

export const consumptionPeriod = (r: Pick<ConsumptionReport, 'period_from' | 'period_to'>) =>
    `${formatDate(r.period_from)} – ${formatDate(r.period_to)}`;

// Every card of one consumption report, with the report's totals.
export const ConsumptionDetailsDialog: React.FC<{
    report: ConsumptionReport | null;
    onClose: () => void;
}> = ({report, onClose}) => {
    const [rows, setRows] = useState<ConsumptionRow[]>([]);
    const [loading, setLoading] = useState(false);
    const [search, setSearch] = useState('');

    useEffect(() => {
        if (!report) return;
        setRows([]);
        setSearch('');
        setLoading(true);
        api.get('vehicles/fuel-consumption/get', {
            params: {import_id: report.id},
        })
            .then((res) => setRows(res.data?.info?.rows ?? []))
            .catch(() => undefined)
            .finally(() => setLoading(false));
    }, [report]);

    const filtered = useMemo(() => {
        const term = search.trim().toLowerCase();
        if (!term) return rows;
        return rows.filter((r) =>
            [r.card, r.driver_name, r.person_name, r.card_group, r.registration, r.vehicle_registration]
                .filter(Boolean)
                .join(' ')
                .toLowerCase()
                .includes(term),
        );
    }, [rows, search]);

    if (!report) return null;
    const total = (field: keyof ConsumptionRow) => rows.reduce((s, r) => s + (Number(r[field]) || 0), 0);
    const notInList = rows.filter((r) => !r.card_known).length;

    return (
        <Dialog open onClose={onClose} fullWidth maxWidth="xl">
            <DialogTitle>
                Fuel consumption · {consumptionPeriod(report)}
                <Typography variant="body2" color="textSecondary">
                    {report.file_name}
                </Typography>
            </DialogTitle>
            <DialogContent>
                <Grid container spacing={2} mb={2} mt={0.5}>
                    <Grid size={{xs: 6, md: 3}}>
                        <StatTile
                            label="Fuel net amount"
                            value={money(total('net_amount'))}
                            sub={`Fuel tax ${money(total('fuel_tax'))} · discount ${money(total('discount'))}`}
                        />
                    </Grid>
                    <Grid size={{xs: 6, md: 3}}>
                        <StatTile
                            label="Fuel volume"
                            value={`${num(total('litres'), 2)} L`}
                            sub={`${total('transaction_count')} transactions`}
                        />
                    </Grid>
                    <Grid size={{xs: 6, md: 3}}>
                        <StatTile
                            label="Cards"
                            value={rows.length}
                            sub={notInList ? `${notInList} not in your card list` : 'All in your card list'}
                        />
                    </Grid>
                    <Grid size={{xs: 6, md: 3}}>
                        <StatTile
                            label="CO2 produced"
                            value={`${num(total('co2_kg'), 2)} kg`}
                            sub={`Non-fuel expenses ${money(total('non_fuel_amount'))}`}
                        />
                    </Grid>
                </Grid>
                <TextField
                    size="small"
                    placeholder="Search card, driver or vehicle..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    sx={{minWidth: {sm: 300}, mb: 1.5}}
                    slotProps={{
                        input: {
                            endAdornment: (
                                <InputAdornment position="end">
                                    <IconSearch size={16} />
                                </InputAdornment>
                            ),
                        },
                    }}
                />
                {loading ? (
                    <Typography color="textSecondary">Loading...</Typography>
                ) : (
                    <RecordTable<ConsumptionRow>
                        rows={filtered}
                        empty="No cards match your search."
                        columns={[
                            {
                                header: 'Card',
                                render: (r) => (
                                    <Box>
                                        <Typography variant="body2" fontWeight={600} noWrap>
                                            •••• {r.card}
                                        </Typography>
                                        <Typography variant="caption" color="textSecondary">
                                            {r.card_group ?? '-'}
                                        </Typography>
                                    </Box>
                                ),
                            },
                            {
                                header: 'Driver',
                                render: (r) => (
                                    <Box sx={{minWidth: 160}}>
                                        {r.person_name ? (
                                            <DriverName name={r.person_name} image={r.person_image} />
                                        ) : (
                                            <Typography variant="body2">{r.driver_name ?? '-'}</Typography>
                                        )}
                                        {!r.card_known && (
                                            <Chip
                                                size="small"
                                                color="warning"
                                                variant="outlined"
                                                label="Card not in your list"
                                                sx={{mt: 0.5}}
                                            />
                                        )}
                                    </Box>
                                ),
                            },
                            {
                                header: 'Vehicle',
                                render: (r) =>
                                    r.vehicle_registration ? (
                                        <RegPlate registration={r.vehicle_registration} />
                                    ) : r.registration ? (
                                        <Tooltip title="Not one of your vehicles">
                                            <Typography variant="body2">{r.registration}</Typography>
                                        </Tooltip>
                                    ) : (
                                        '-'
                                    ),
                            },
                            {
                                header: 'Odometer (km)',
                                render: (r) => (
                                    <Typography variant="body2" noWrap>
                                        {num(r.odometer_start)} → {num(r.odometer_end)}
                                    </Typography>
                                ),
                            },
                            {
                                header: 'Distance (km)',
                                align: 'right',
                                render: (r) => num(r.distance_km),
                            },
                            {
                                header: 'L/100km',
                                align: 'right',
                                render: (r) => num(r.consumption, 2),
                            },
                            {
                                header: 'Litres',
                                align: 'right',
                                render: (r) => num(r.litres, 2),
                            },
                            {
                                header: 'Net amount',
                                align: 'right',
                                render: (r) => <b>{money(r.net_amount)}</b>,
                            },
                            {
                                header: 'Discount',
                                align: 'right',
                                render: (r) => money(r.discount),
                            },
                            {
                                header: 'Fuel tax',
                                align: 'right',
                                render: (r) => money(r.fuel_tax),
                            },
                            {
                                header: 'Non-fuel',
                                align: 'right',
                                render: (r) => money(r.non_fuel_amount),
                            },
                            {
                                header: 'CO2 (kg)',
                                align: 'right',
                                render: (r) => num(r.co2_kg, 2),
                            },
                            {
                                header: 'Transactions',
                                align: 'right',
                                render: (r) => r.transaction_count,
                            },
                        ]}
                    />
                )}
            </DialogContent>
            <DialogActions sx={{px: 3, pb: 2}}>
                <Button onClick={onClose}>Close</Button>
            </DialogActions>
        </Dialog>
    );
};

// Opened by the fuel report import when the chosen file is a Fuel Consumption Report: it has no dates, so the period is asked.
export const ConsumptionUploadDialog: React.FC<{
    file: File | null;
    onClose: () => void;
    onDone: (importId: number) => void;
}> = ({file: initialFile, onClose, onDone}) => {
    const today = dayjs().format('YYYY-MM-DD');
    const [file, setFile] = useState<File | null>(null);
    const [from, setFrom] = useState('');
    const [to, setTo] = useState('');
    const [busy, setBusy] = useState(false);
    const [showErrors, setShowErrors] = useState(false);

    useEffect(() => {
        if (!initialFile) return;
        // the report is usually last month
        const lastMonth = dayjs().subtract(1, 'month');
        setFile(initialFile);
        setFrom(lastMonth.startOf('month').format('YYYY-MM-DD'));
        setTo(lastMonth.endOf('month').format('YYYY-MM-DD'));
        setShowErrors(false);
    }, [initialFile]);

    if (!initialFile) return null;

    const errors = {
        from: showErrors && !from ? 'Choose the start date.' : '',
        to: !to ? (showErrors ? 'Choose the end date.' : '') : from && to < from ? 'Must be after the start date.' : '',
    };

    const submit = async () => {
        setShowErrors(true);
        if (!file || !from || !to || to < from) return;
        setBusy(true);
        try {
            const form = new FormData();
            form.append('file', file);
            form.append('period_from', from);
            form.append('period_to', to);
            const res = await api.post('vehicles/fuel-consumption/create', form);
            toast.success(res.data?.message ?? 'Report imported.');
            onDone(res.data?.info?.import_id);
        } catch {
            // the API's message is already shown
        } finally {
            setBusy(false);
        }
    };

    return (
        <Dialog open onClose={busy ? undefined : onClose} fullWidth maxWidth="sm">
            <DialogTitle>Import fuel consumption report</DialogTitle>
            <DialogContent>
                <Stack spacing={2} mt={1}>
                    <Alert severity="info">
                        This is a Fuel Consumption Report: one row per card with its totals. It has no dates, so choose
                        the period it covers. It is saved as a report; no fills are added to vehicles. Only the last 6
                        digits of each card are kept.
                    </Alert>
                    <Paper variant="outlined" sx={{p: 2, borderRadius: 2, borderStyle: 'dashed'}}>
                        <Stack direction="row" spacing={1.5} alignItems="center">
                            <IconFileUpload size={28} />
                            <Typography flex={1} noWrap>
                                {file?.name}
                            </Typography>
                            <Button variant="outlined" component="label" startIcon={<IconFileText size={16} />}>
                                Change
                                <input
                                    hidden
                                    type="file"
                                    accept=".xlsx,.csv"
                                    onChange={(e) => {
                                        const f = e.target.files?.[0];
                                        e.target.value = '';
                                        if (!f) return;
                                        if (f.size > 10 * 1024 * 1024) {
                                            toast.error('The file is larger than 10 MB.');
                                            return;
                                        }
                                        setFile(f);
                                    }}
                                />
                            </Button>
                        </Stack>
                    </Paper>
                    <Stack direction={{xs: 'column', sm: 'row'}} spacing={2}>
                        <Box flex={1}>
                            <FormField label="Period from *">
                                <DateInput
                                    fullWidth
                                    value={from}
                                    onChange={setFrom}
                                    max={today}
                                    error={!!errors.from}
                                    helperText={errors.from}
                                />
                            </FormField>
                        </Box>
                        <Box flex={1}>
                            <FormField label="Period to *">
                                <DateInput
                                    fullWidth
                                    value={to}
                                    onChange={setTo}
                                    min={from || undefined}
                                    max={today}
                                    error={!!errors.to}
                                    helperText={errors.to}
                                />
                            </FormField>
                        </Box>
                    </Stack>
                </Stack>
            </DialogContent>
            <DialogActions sx={{px: 3, pb: 2}}>
                <Button onClick={onClose} disabled={busy}>
                    Cancel
                </Button>
                <Button variant="contained" onClick={submit} disabled={busy}>
                    {busy ? 'Importing...' : 'Import report'}
                </Button>
            </DialogActions>
        </Dialog>
    );
};
