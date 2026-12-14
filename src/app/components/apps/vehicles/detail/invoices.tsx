'use client';
import React, {useState} from 'react';
import {Box, Button, Chip, Grid, IconButton, Link, MenuItem, Stack, Tooltip, Typography} from '@mui/material';
import {IconEdit, IconFileText, IconPaperclip, IconPlus, IconTrash} from '@tabler/icons-react';
import dayjs from 'dayjs';
import toast from 'react-hot-toast';
import CustomTextField from '@/app/components/forms/theme-elements/CustomTextField';
import DateInput from '../shared/date-input';
import FormDrawer from '../../inventory-new/shared/FormDrawer';
import FormField from '../../inventory-new/shared/FormField';
import ConfirmDialog from '../../inventory-new/shared/ConfirmDialog';
import {
    countsAsCost,
    EVENT_TYPES,
    EventType,
    formatDate,
    INVOICE_TYPES,
    money,
    Vehicle,
    VehicleEvent,
} from '../lib/types';
import {EventPatch, NewEvent} from '../lib/requests';
import {Column, RecordTable, Section, StatTile} from '../shared/common';
import {FileLink, SELECT_MENU_PROPS} from '../shared';

const MAX_MB = 5;

// Costs that can change to another cost type; fuel, MOT, service, tyres and claims keep their type.
const COST_TYPES: EventType[] = [...INVOICE_TYPES, 'cleaning', 'vehicle_supplies'];

interface InvoicesTabProps {
    vehicle: Vehicle;
    events: VehicleEvent[];
    readOnly: boolean;
    onAdd: (event: NewEvent) => Promise<void>;
    onAttach: (eventId: number, file: File) => Promise<void>;
    // only the fields in the patch are saved; a file replaces the current one
    onUpdate: (eventId: number, patch: EventPatch, file: File | null) => Promise<void>;
    onDelete: (eventId: number) => Promise<void>;
    onOpenTab: (tab: string) => void;
    // fuel, MOT, service, tyres and repairs open the record form on the vehicle page
}

const blank = () => ({
    type: 'repair' as EventType,
    date: dayjs().format('YYYY-MM-DD'),
    supplier: '',
    invoice_no: '',
    cost: '',
    note: '',
    file_name: '',
    file: null as File | null,
});

const fromEvent = (e: VehicleEvent) => ({
    type: e.type,
    date: e.date,
    supplier: e.supplier ?? '',
    invoice_no: e.invoice_no ?? '',
    cost: e.cost !== null && e.cost !== undefined ? String(e.cost) : '',
    note: e.note ?? '',
    file_name: e.file_name ?? '',
    file: null as File | null,
});

// Photo or PDF, uploaded with the cost (or straight away for "Attach").
const FilePicker: React.FC<{label: string; onPick: (file: File) => void; onError: (msg: string) => void}> = ({
    label,
    onPick,
    onError,
}) => (
    <Button variant="outlined" component="label" size="small" startIcon={<IconPaperclip size={16} />}>
        {label}
        <input
            hidden
            type="file"
            accept="image/*,application/pdf"
            onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (!file) return;
                if (file.size > MAX_MB * 1024 * 1024) return onError(`The file is larger than ${MAX_MB} MB.`);
                onPick(file);
            }}
        />
    </Button>
);

const InvoicesTab: React.FC<InvoicesTabProps> = ({
    vehicle,
    events,
    readOnly,
    onAdd,
    onAttach,
    onUpdate,
    onDelete,
    onOpenTab,
}) => {
    const [open, setOpen] = useState(false);
    // the record being changed; null while adding
    const [editing, setEditing] = useState<VehicleEvent | null>(null);
    const [form, setForm] = useState(blank);
    const [showErrors, setShowErrors] = useState(false);
    const [saving, setSaving] = useState(false);
    const [toDelete, setToDelete] = useState<VehicleEvent | null>(null);
    const [deleting, setDeleting] = useState(false);

    const costs = events.filter(countsAsCost).sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
    const yearStart = dayjs().startOf('year').format('YYYY-MM-DD');
    const total = costs.reduce((s, e) => s + (e.cost ?? 0), 0);
    const thisYear = costs.filter((e) => e.date >= yearStart).reduce((s, e) => s + (e.cost ?? 0), 0);
    const withFile = costs.filter((e) => e.file_name).length;

    // a claim's amount is its business miles × pence per mile
    const isClaim = editing?.type === 'mileage_claim';
    const keepsType = !!editing && !COST_TYPES.includes(editing.type);
    const typeOptions = keepsType
        ? [editing!.type]
        : editing && !INVOICE_TYPES.includes(editing.type)
          ? [...INVOICE_TYPES, editing.type]
          : INVOICE_TYPES;
    // an older record may hold a longer text than the add form allows
    const noteMax = Math.max(300, editing?.note?.length ?? 0);
    const invoiceMax = Math.max(40, editing?.invoice_no?.length ?? 0);

    const errors = {
        cost: showErrors && !isClaim && !(Number(form.cost) > 0) ? 'Enter the amount.' : '',
        date: form.date > dayjs().format('YYYY-MM-DD') ? "The date can't be in the future." : '',
    };

    const openAdd = () => {
        setEditing(null);
        setForm(blank());
        setShowErrors(false);
        setOpen(true);
    };

    const openEdit = (e: VehicleEvent) => {
        setEditing(e);
        setForm(fromEvent(e));
        setShowErrors(false);
        setOpen(true);
    };

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        setShowErrors(true);
        if ((!isClaim && !(Number(form.cost) > 0)) || !form.date || errors.date) {
            toast.error('Please check the highlighted fields.');
            return;
        }
        const fields = {
            date: form.date,
            supplier: form.supplier.trim(),
            invoice_no: form.invoice_no.trim(),
            note: form.note.trim(),
        };
        const label = EVENT_TYPES[form.type].label;
        setSaving(true);
        try {
            if (editing) {
                await onUpdate(
                    editing.id,
                    {
                        ...fields,
                        ...(form.type !== editing.type && {type: form.type}),
                        ...(!isClaim && {cost: Number(form.cost)}),
                    },
                    form.file,
                );
            } else {
                await onAdd({
                    ...fields,
                    type: form.type,
                    cost: Number(form.cost),
                    vehicle_id: vehicle.id,
                    mileage: null,
                    file: form.file,
                });
            }
        } catch {
            return;
        } finally {
            setSaving(false);
        }
        toast.success(editing ? `${label} updated.` : `${label} invoice added.`);
        setOpen(false);
    };

    const columns: Column<VehicleEvent>[] = [
        {header: 'Date', render: (e) => formatDate(e.date)},
        {
            header: 'Type',
            render: (e) => (
                <Chip
                    size="small"
                    variant="outlined"
                    color={EVENT_TYPES[e.type].color}
                    label={EVENT_TYPES[e.type].label}
                />
            ),
        },
        {header: 'Supplier', render: (e) => e.supplier || '-'},
        {header: 'Invoice', render: (e) => e.invoice_no || '-'},
        {
            header: 'Note',
            render: (e) => (
                <Typography variant="body2" sx={{maxWidth: 240}}>
                    {e.note || '-'}
                </Typography>
            ),
        },
        {
            header: 'File',
            render: (e) =>
                e.file_name ? (
                    <Stack direction="row" spacing={0.5} alignItems="center">
                        <IconFileText size={16} />
                        <Typography variant="body2" noWrap sx={{maxWidth: 160}}>
                            {e.file_url ? <FileLink url={e.file_url} name={e.file_name} /> : e.file_name}
                        </Typography>
                    </Stack>
                ) : readOnly ? (
                    '-'
                ) : (
                    <FilePicker
                        label="Attach"
                        onError={(msg) => toast.error(msg)}
                        onPick={async (file) => {
                            try {
                                await onAttach(e.id, file);
                            } catch {
                                return;
                            }
                            toast.success('File attached.');
                        }}
                    />
                ),
        },
        {header: 'Amount', align: 'right', render: (e) => <b>{money(e.cost)}</b>},
    ];

    if (!readOnly) {
        columns.push({
            header: 'Actions',
            align: 'right',
            render: (e) => (
                <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                    <Tooltip title="Edit">
                        <IconButton color="primary" size="small" onClick={() => openEdit(e)}>
                            <IconEdit size={16} />
                        </IconButton>
                    </Tooltip>
                    <Tooltip title="Delete">
                        <IconButton color="error" size="small" onClick={() => setToDelete(e)}>
                            <IconTrash size={16} />
                        </IconButton>
                    </Tooltip>
                </Stack>
            ),
        });
    }

    return (
        <Box display="flex" flexDirection="column" flex={1} minHeight={0} gap={3}>
            <Grid container spacing={2}>
                <Grid size={{xs: 12, sm: 4}}>
                    <StatTile tone="blue" label="All costs" value={money(total)} sub={`${costs.length} records`} />
                </Grid>
                <Grid size={{xs: 6, sm: 4}}>
                    <StatTile tone="purple" label="This year" value={money(thisYear)} />
                </Grid>
                <Grid size={{xs: 6, sm: 4}}>
                    <StatTile
                        tone="green"
                        label="With an invoice file"
                        value={`${withFile} / ${costs.length}`}
                        sub={costs.length > withFile ? 'Attach the missing files below' : 'All costs have a file'}
                    />
                </Grid>
            </Grid>

            <Section
                fill
                title="Invoices and costs"
                subtitle="Every cost of this vehicle in one place, including fuel, MOT, service and tyres."
                actions={
                    !readOnly && (
                        <Button variant="contained" startIcon={<IconPlus size={16} />} onClick={openAdd}>
                            Upload invoice
                        </Button>
                    )
                }
            >
                <RecordTable rows={costs} empty="No costs recorded yet." columns={columns} />
            </Section>

            <FormDrawer
                open={open}
                title={`${editing ? 'Edit invoice' : 'Upload invoice'} · ${vehicle.registration}`}
                onClose={() => setOpen(false)}
                onSubmit={submit}
                isSaving={saving}
                submitLabel={editing ? 'Save changes' : 'Save invoice'}
            >
                {!editing ? (
                    <Typography variant="body2" color="textSecondary">
                        For fuel, MOT, service and tyres use their own tabs, because they also update the mileage and
                        due dates.{' '}
                        <Link
                            component="button"
                            type="button"
                            variant="body2"
                            onClick={() => {
                                setOpen(false);
                                onOpenTab('maintenance');
                            }}
                        >
                            Go to MOT &amp; Service
                        </Link>
                    </Typography>
                ) : (
                    keepsType && (
                        <Typography variant="body2" color="textSecondary">
                            {isClaim
                                ? 'The amount of a mileage claim is worked out from its business miles, so it stays as it is.'
                                : `This record stays a ${EVENT_TYPES[editing.type].label.toLowerCase()} record. Its other details, such as litres and the odometer reading, stay as they are.`}
                        </Typography>
                    )
                )}
                <Stack direction="row" spacing={2}>
                    <Box flex={1}>
                        <FormField label="Type">
                            <CustomTextField
                                select
                                slotProps={{select: {MenuProps: SELECT_MENU_PROPS}}}
                                size="small"
                                fullWidth
                                disabled={keepsType}
                                value={form.type}
                                onChange={(e: any) => setForm((f) => ({...f, type: e.target.value}))}
                            >
                                {typeOptions.map((k) => (
                                    <MenuItem key={k} value={k}>
                                        {EVENT_TYPES[k].label}
                                    </MenuItem>
                                ))}
                            </CustomTextField>
                        </FormField>
                    </Box>
                    <Box flex={1}>
                        <FormField label="Date *">
                            <DateInput
                                fullWidth
                                value={form.date}
                                onChange={(v) => setForm((f) => ({...f, date: v}))}
                                error={!!errors.date}
                                helperText={errors.date}
                            />
                        </FormField>
                    </Box>
                </Stack>
                <Stack direction="row" spacing={2}>
                    <Box flex={1}>
                        <FormField label="Supplier">
                            <CustomTextField
                                fullWidth
                                value={form.supplier}
                                onChange={(e: any) => setForm((f) => ({...f, supplier: e.target.value.slice(0, 80)}))}
                            />
                        </FormField>
                    </Box>
                    <Box flex={1}>
                        <FormField label="Invoice number">
                            <CustomTextField
                                fullWidth
                                value={form.invoice_no}
                                onChange={(e: any) =>
                                    setForm((f) => ({...f, invoice_no: e.target.value.slice(0, invoiceMax)}))
                                }
                            />
                        </FormField>
                    </Box>
                </Stack>
                <FormField label={isClaim ? 'Amount (£)' : 'Amount incl. VAT (£) *'}>
                    <CustomTextField
                        fullWidth
                        disabled={isClaim}
                        value={form.cost}
                        onChange={(e: any) =>
                            /^\d{0,7}(\.\d{0,2})?$/.test(e.target.value) &&
                            setForm((f) => ({
                                ...f,
                                cost: e.target.value,
                            }))
                        }
                        error={!!errors.cost}
                        helperText={errors.cost}
                        slotProps={{htmlInput: {inputMode: 'decimal'}}}
                    />
                </FormField>
                <FormField label="Note">
                    <CustomTextField
                        fullWidth
                        multiline
                        minRows={2}
                        value={form.note}
                        onChange={(e: any) => setForm((f) => ({...f, note: e.target.value.slice(0, noteMax)}))}
                    />
                </FormField>
                <FormField
                    label="Invoice file"
                    hint={
                        editing?.file_name
                            ? `Keep the current file, or choose a new one to replace it. Photo or PDF, up to ${MAX_MB} MB`
                            : `Photo or PDF, up to ${MAX_MB} MB`
                    }
                >
                    <Stack direction="row" spacing={1} alignItems="center">
                        <FilePicker
                            label={form.file_name ? 'Change file' : 'Choose file'}
                            onError={(msg) => toast.error(msg)}
                            onPick={(file) => setForm((f) => ({...f, file_name: file.name, file}))}
                        />
                        {form.file_name && (
                            <Typography variant="body2" noWrap>
                                {form.file_name}
                            </Typography>
                        )}
                    </Stack>
                </FormField>
            </FormDrawer>

            <ConfirmDialog
                open={!!toDelete}
                title="Delete cost"
                confirmLabel="Delete"
                busy={deleting}
                message={
                    toDelete
                        ? `Delete the ${EVENT_TYPES[toDelete.type].label.toLowerCase()} cost of ${money(toDelete.cost)} from ${formatDate(toDelete.date)}? It is removed from this vehicle's costs and history.`
                        : ''
                }
                onClose={() => setToDelete(null)}
                onConfirm={async () => {
                    if (!toDelete) return;
                    setDeleting(true);
                    try {
                        await onDelete(toDelete.id);
                    } catch {
                        return;
                    } finally {
                        setDeleting(false);
                    }
                    toast.success(`${EVENT_TYPES[toDelete.type].label} deleted.`);
                    setToDelete(null);
                }}
            />
        </Box>
    );
};

export default InvoicesTab;
