'use client';
import React, {useState} from 'react';
import {Alert, Box, Button, Chip, IconButton, MenuItem, Stack, Tooltip, Typography} from '@mui/material';
import {IconEdit, IconFileText, IconPlus, IconTrash} from '@tabler/icons-react';
import toast from 'react-hot-toast';
import CustomTextField from '@/app/components/forms/theme-elements/CustomTextField';
import DateInput from '../shared/date-input';
import FormDrawer from '../../inventory-new/shared/FormDrawer';
import FormField from '../../inventory-new/shared/FormField';
import ConfirmDialog from '../../inventory-new/shared/ConfirmDialog';
import {DOCUMENT_TYPES, dueState, DUE_CHIP, formatDate, Vehicle, VehicleDocument} from '../lib/types';
import {NewDocument} from '../lib/requests';
import {RecordTable, Section} from '../shared/common';
import {FileLink, PersonInline, SELECT_MENU_PROPS} from '../shared';

const MAX_MB = 5;

interface DocumentsTabProps {
    vehicle: Vehicle;
    documents: VehicleDocument[];
    readOnly: boolean;
    onAdd: (doc: NewDocument, file: File) => Promise<void>;
    // file null = keep the current one
    onUpdate: (id: number, doc: NewDocument, file: File | null) => Promise<void>;
    onRemove: (id: number) => Promise<void>;
}

const empty = {type: DOCUMENT_TYPES[0] as string, number: '', date: '', expires_on: '', note: '', file_name: ''};

const DocumentsTab: React.FC<DocumentsTabProps> = ({vehicle, documents, readOnly, onAdd, onUpdate, onRemove}) => {
    const [open, setOpen] = useState(false);
    // the document being changed; null while uploading a new one
    const [editing, setEditing] = useState<VehicleDocument | null>(null);
    const [form, setForm] = useState(empty);
    const [fileError, setFileError] = useState('');
    const [file, setFile] = useState<File | null>(null);
    const [saving, setSaving] = useState(false);
    const [toRemove, setToRemove] = useState<VehicleDocument | null>(null);

    const has = (type: string) => documents.some((d) => d.type === type);
    const missing = ['V5C registration certificate (logbook)', 'Insurance certificate'].filter((k) => !has(k));
    const rows = [...documents].sort((a, b) => b.uploaded_at.localeCompare(a.uploaded_at));

    const openAdd = (type?: string) => {
        setEditing(null);
        setForm({...empty, type: type ?? empty.type});
        setFile(null);
        setFileError('');
        setOpen(true);
    };

    const openEdit = (d: VehicleDocument) => {
        setEditing(d);
        setForm({
            type: d.type,
            number: d.number ?? '',
            date: d.date ?? '',
            expires_on: d.expires_on ?? '',
            note: d.note ?? '',
            file_name: d.file_name ?? '',
        });
        setFile(null);
        setFileError('');
        setOpen(true);
    };

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!file && !editing) {
            setFileError('Choose a photo or PDF.');
            return;
        }
        const doc = {...form, vehicle_id: vehicle.id, number: form.number.trim(), note: form.note.trim()};
        setSaving(true);
        try {
            if (editing) await onUpdate(editing.id, doc, file);
            else await onAdd(doc, file!);
        } catch {
            return;
        } finally {
            setSaving(false);
        }
        toast.success(editing ? `${form.type} updated.` : `${form.type} added.`);
        setOpen(false);
    };

    return (
        <Box display="flex" flexDirection="column" flex={1} minHeight={0} gap={2}>
            {missing.length > 0 && !readOnly && (
                <Alert
                    severity="warning"
                    action={
                        <Button color="inherit" size="small" onClick={() => openAdd(missing[0])}>
                            Upload
                        </Button>
                    }
                >
                    Missing: {missing.join(' and ')}. Upload them first.
                </Alert>
            )}
            <Section
                fill
                title="Documents"
                subtitle="Logbook, insurance, MOT certificates and lease papers for this vehicle."
                actions={
                    !readOnly && (
                        <Button variant="contained" startIcon={<IconPlus size={16} />} onClick={() => openAdd()}>
                            Upload document
                        </Button>
                    )
                }
            >
                <RecordTable
                    rows={rows}
                    empty="No documents yet."
                    columns={[
                        {
                            header: 'Document',
                            render: (d) => (
                                <Stack direction="row" spacing={1} alignItems="center">
                                    <IconFileText size={18} />
                                    <Box>
                                        <Typography variant="body2" fontWeight={600}>
                                            {d.type}
                                        </Typography>
                                        <Typography variant="caption" color="textSecondary">
                                            {d.file_url ? (
                                                <FileLink url={d.file_url} name={d.file_name} />
                                            ) : (
                                                d.file_name
                                            )}
                                        </Typography>
                                    </Box>
                                </Stack>
                            ),
                        },
                        {header: 'Number', render: (d) => d.number || '-'},
                        {header: 'Dated', render: (d) => formatDate(d.date)},
                        {
                            header: 'Expires',
                            render: (d) => {
                                if (!d.expires_on) return '-';
                                const chip = DUE_CHIP[dueState(d.expires_on)];
                                return (
                                    <Stack direction="row" spacing={1} alignItems="center">
                                        <span>{formatDate(d.expires_on)}</span>
                                        {chip.color !== 'success' && (
                                            <Chip size="small" color={chip.color} label={chip.label} />
                                        )}
                                    </Stack>
                                );
                            },
                        },
                        {
                            header: 'Uploaded',
                            render: (d) => (
                                <Typography variant="body2" color="textSecondary">
                                    {formatDate(d.uploaded_at)} ·{' '}
                                    <PersonInline name={d.uploaded_by} image={d.uploaded_by_image} />
                                </Typography>
                            ),
                        },
                        {
                            header: '',
                            align: 'right',
                            render: (d) =>
                                readOnly ? null : (
                                    <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                                        <Tooltip title="Edit">
                                            <IconButton color="primary" size="small" onClick={() => openEdit(d)}>
                                                <IconEdit size={16} />
                                            </IconButton>
                                        </Tooltip>
                                        <Tooltip title="Remove">
                                            <IconButton color="error" size="small" onClick={() => setToRemove(d)}>
                                                <IconTrash size={16} />
                                            </IconButton>
                                        </Tooltip>
                                    </Stack>
                                ),
                        },
                    ]}
                />
            </Section>

            <FormDrawer
                open={open}
                title={`${editing ? 'Edit document' : 'Upload document'} · ${vehicle.registration}`}
                onClose={() => setOpen(false)}
                onSubmit={submit}
                isSaving={saving}
                submitLabel={editing ? 'Save changes' : 'Upload'}
            >
                <FormField label="Document">
                    <CustomTextField
                        select
                        slotProps={{select: {MenuProps: SELECT_MENU_PROPS}}}
                        value={form.type}
                        onChange={(e: any) => setForm((f) => ({...f, type: e.target.value}))}
                        fullWidth
                        size="small"
                    >
                        {DOCUMENT_TYPES.map((k) => (
                            <MenuItem key={k} value={k}>
                                {k}
                            </MenuItem>
                        ))}
                    </CustomTextField>
                </FormField>
                <FormField
                    label={editing ? 'File' : 'File *'}
                    hint={
                        editing
                            ? `Keep the current file, or choose a new one to replace it. Photo or PDF, up to ${MAX_MB} MB`
                            : `Photo or PDF, up to ${MAX_MB} MB`
                    }
                >
                    <Button variant="outlined" component="label" fullWidth sx={{justifyContent: 'flex-start'}}>
                        {form.file_name || 'Choose file...'}
                        <input
                            hidden
                            type="file"
                            accept="image/*,application/pdf"
                            onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (!file) return;
                                if (file.size > MAX_MB * 1024 * 1024) {
                                    setFileError(`The file is larger than ${MAX_MB} MB.`);
                                    return;
                                }
                                setFileError('');
                                setFile(file);
                                setForm((f) => ({...f, file_name: file.name}));
                            }}
                        />
                    </Button>
                    {fileError && (
                        <Typography variant="caption" color="error">
                            {fileError}
                        </Typography>
                    )}
                </FormField>
                <FormField label="Document number" hint="Optional, e.g. policy number">
                    <CustomTextField
                        value={form.number}
                        onChange={(e: any) => setForm((f) => ({...f, number: e.target.value.slice(0, 40)}))}
                        fullWidth
                    />
                </FormField>
                <Stack direction="row" spacing={2}>
                    <Box flex={1}>
                        <FormField label="Date on the document">
                            <DateInput
                                value={form.date}
                                onChange={(v) => setForm((f) => ({...f, date: v}))}
                                fullWidth
                            />
                        </FormField>
                    </Box>
                    <Box flex={1}>
                        <FormField label="Expires on" hint="Optional">
                            <DateInput
                                value={form.expires_on}
                                onChange={(v) => setForm((f) => ({...f, expires_on: v}))}
                                fullWidth
                            />
                        </FormField>
                    </Box>
                </Stack>
                <FormField label="Note" hint="Optional">
                    <CustomTextField
                        value={form.note}
                        onChange={(e: any) => setForm((f) => ({...f, note: e.target.value.slice(0, 200)}))}
                        fullWidth
                    />
                </FormField>
            </FormDrawer>

            <ConfirmDialog
                open={!!toRemove}
                title="Remove document"
                message={toRemove ? `Remove ${toRemove.type} (${toRemove.file_name})?` : ''}
                onClose={() => setToRemove(null)}
                onConfirm={async () => {
                    if (!toRemove) return;
                    try {
                        await onRemove(toRemove.id);
                    } catch {
                        return;
                    }
                    toast.success('Document removed.');
                    setToRemove(null);
                }}
            />
        </Box>
    );
};

export default DocumentsTab;
