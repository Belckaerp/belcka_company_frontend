'use client';
import React, {useEffect, useState} from 'react';
import {Autocomplete, Box, Button, Checkbox, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, IconButton, MenuItem, Stack, TextField, Typography} from '@mui/material';
import {IconUpload, IconX} from '@tabler/icons-react';
import {DateTime} from 'luxon';
import toast from 'react-hot-toast';
import api from '@/utils/axios';

type Base = {open: boolean; onClose: () => void; onSaved: () => void; userId: number; userName: string; companyId: number};

const Title = ({title, onClose}: {title: string; onClose: () => void}) => (
    <DialogTitle sx={{display: 'flex', alignItems: 'center', justifyContent: 'space-between'}}>
        {title}
        <IconButton size="small" onClick={onClose} aria-label="Close">
            <IconX size={18} />
        </IconButton>
    </DialogTitle>
);

const apiDate = (iso: string) => DateTime.fromISO(iso).toFormat('dd/MM/yyyy');

/** Add an all-day leave for the employee (same endpoint as Bookkeeper > Add leave). */
export const AddLeaveDialog = ({open, onClose, onSaved, userId, userName, companyId}: Base) => {
    const today = DateTime.now().toISODate()!;
    const [types, setTypes] = useState<{id: number; name: string}[]>([]);
    const [leaveId, setLeaveId] = useState('');
    const [start, setStart] = useState(today);
    const [end, setEnd] = useState(today);
    const [note, setNote] = useState('');
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        if (!open) return;
        setStart(today);
        setEnd(today);
        setNote('');
        api.get('company-leaves/get', {params: {company_id: companyId}})
            .then((res) => {
                const list = res.data?.info ?? [];
                setTypes(list);
                setLeaveId((prev) => prev || String(list[0]?.id ?? ''));
            })
            .catch(() => undefined);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, companyId]);

    const days = Math.max(0, Math.round(DateTime.fromISO(end).diff(DateTime.fromISO(start), 'days').days) + 1);
    const valid = Boolean(leaveId) && end >= start;

    const save = async () => {
        setBusy(true);
        try {
            const res = await api.post('user-leaves/add-leave', {
                user_id: userId,
                leave_id: Number(leaveId),
                is_allday_leave: true,
                start_date: apiDate(start),
                end_date: apiDate(end),
                start_time: null,
                end_time: null,
                total_time_of_days: days.toFixed(2),
                manager_note: note.trim() || undefined,
            });
            toast.success(res.data?.message || 'Leave added');
            onSaved();
            onClose();
        } catch {
            // shown by the API interceptor
        } finally {
            setBusy(false);
        }
    };

    return (
        <Dialog open={open} onClose={() => !busy && onClose()} fullWidth maxWidth="sm">
            <Title title="Add leave" onClose={onClose} />
            <DialogContent>
                <Stack gap={2} pt={1}>
                    <TextField size="small" label="Employee" value={userName} disabled />
                    <TextField select size="small" label="Leave type" value={leaveId} onChange={(e) => setLeaveId(e.target.value)}>
                        {types.map((t) => (
                            <MenuItem key={t.id} value={String(t.id)}>
                                {t.name}
                            </MenuItem>
                        ))}
                    </TextField>
                    <Stack direction="row" gap={2}>
                        <TextField fullWidth size="small" type="date" label="Start date" value={start} onChange={(e) => setStart(e.target.value)} InputLabelProps={{shrink: true}} />
                        <TextField fullWidth size="small" type="date" label="End date" value={end} onChange={(e) => setEnd(e.target.value)} inputProps={{min: start}} InputLabelProps={{shrink: true}} />
                    </Stack>
                    <TextField size="small" label="Note" placeholder="Optional note" value={note} onChange={(e) => setNote(e.target.value)} />
                    <Typography sx={{fontSize: '0.82rem', color: 'text.secondary'}}>{days} calendar day{days === 1 ? '' : 's'}</Typography>
                </Stack>
            </DialogContent>
            <DialogActions>
                <Button variant="outlined" onClick={onClose} disabled={busy}>
                    Cancel
                </Button>
                <Button variant="contained" onClick={save} disabled={!valid || busy}>
                    {busy ? 'Adding…' : 'Add leave'}
                </Button>
            </DialogActions>
        </Dialog>
    );
};

/** This employee's paid leave limit, saved through Leaves General settings (which takes the full list). */
export const LeaveLimitDialog = ({open, onClose, onSaved, userId, userName}: Base) => {
    const [settings, setSettings] = useState<any>(null);
    const [useDefault, setUseDefault] = useState(true);
    const [value, setValue] = useState('');
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        if (!open) return;
        api.get('setting/leaves-general-settings')
            .then((res) => {
                const data = res.data?.data ?? {};
                setSettings(data);
                const own = (data.user_limits ?? []).find((u: any) => Number(u.user_id) === userId);
                setUseDefault(!own);
                setValue(String(own?.limit ?? data.leave_limit ?? ''));
            })
            .catch(() => undefined);
    }, [open, userId]);

    const amount = Number(value);
    const valid = useDefault || (value.trim() !== '' && Number.isInteger(amount) && amount >= 0 && amount <= 365);

    const save = async () => {
        if (!settings) return;
        setBusy(true);
        try {
            const others = (settings.user_limits ?? [])
                .filter((u: any) => Number(u.user_id) !== userId)
                .map((u: any) => ({user_id: Number(u.user_id), limit: Number(u.limit)}));
            const res = await api.post('setting/leaves-general-settings', {
                is_leave_limit: Boolean(settings.is_leave_limit),
                leave_limit: Number(settings.leave_limit ?? 0),
                user_limits: useDefault ? others : [...others, {user_id: userId, limit: amount}],
                removed_user_ids: useDefault ? [userId] : [],
            });
            toast.success(res.data?.message || 'Leave limit saved');
            onSaved();
            onClose();
        } catch {
            // shown by the API interceptor
        } finally {
            setBusy(false);
        }
    };

    return (
        <Dialog open={open} onClose={() => !busy && onClose()} fullWidth maxWidth="xs">
            <Title title="Leave limit" onClose={onClose} />
            <DialogContent>
                <Stack gap={2} pt={1}>
                    {settings && !settings.is_leave_limit && (
                        <Typography sx={{fontSize: '0.8rem', color: 'warning.main'}}>Leave limits are off in Leaves General settings, so this limit is saved but not enforced.</Typography>
                    )}
                    <TextField size="small" label="Employee" value={userName} disabled />
                    <FormControlLabel control={<Checkbox checked={useDefault} onChange={(e) => setUseDefault(e.target.checked)} />} label={`Use company default (${settings?.leave_limit ?? 0} days)`} />
                    <TextField
                        size="small"
                        type="number"
                        label="Annual paid leave limit (days)"
                        disabled={useDefault}
                        value={useDefault ? settings?.leave_limit ?? '' : value}
                        onChange={(e) => setValue(e.target.value)}
                        inputProps={{min: 0, max: 365, step: 1}}
                    />
                </Stack>
            </DialogContent>
            <DialogActions>
                <Button variant="outlined" onClick={onClose} disabled={busy}>
                    Cancel
                </Button>
                <Button variant="contained" onClick={save} disabled={!valid || busy || !settings}>
                    {busy ? 'Saving…' : 'Save changes'}
                </Button>
            </DialogActions>
        </Dialog>
    );
};

const DOC_TYPES = [
    {id: 1, name: 'Certificates'},
    {id: 2, name: 'Driving license'},
    {id: 3, name: 'Insurance'},
];

/** Upload a document (certificate) for this employee (same endpoint as Documents > Upload document). */
export const UploadDocumentDialog = ({open, onClose, onSaved, userId, userName, companyId}: Base) => {
    const [type, setType] = useState('1');
    const [courses, setCourses] = useState<{id: number; name: string}[]>([]);
    const [courseId, setCourseId] = useState('');
    const [file, setFile] = useState<File | null>(null);
    const [number, setNumber] = useState('');
    const [expiry, setExpiry] = useState('');
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        if (!open) return;
        setFile(null);
        setNumber('');
        setExpiry('');
    }, [open]);

    useEffect(() => {
        if (!open) return;
        setCourseId('');
        api.get('get-courses', {params: {type}})
            .then((res) => setCourses(res.data?.info ?? []))
            .catch(() => setCourses([]));
    }, [open, type]);

    const save = async () => {
        if (!file || !courseId) return;
        if (file.size > 10 * 1024 * 1024) {
            toast.error('The file must be 10MB or smaller.');
            return;
        }
        setBusy(true);
        try {
            const form = new FormData();
            form.append('company_id', String(companyId));
            form.append('user_id', String(userId));
            form.append('course_id', courseId);
            form.append('type', type);
            if (number.trim()) form.append('document_number', number.trim());
            if (expiry) form.append('expiry_date', apiDate(expiry));
            form.append('file', file);
            const res = await api.post('certificates/create', form, {headers: {'Content-Type': 'multipart/form-data'}});
            toast.success(res.data?.message || 'Document uploaded');
            onSaved();
            onClose();
        } catch {
            // shown by the API interceptor
        } finally {
            setBusy(false);
        }
    };

    return (
        <Dialog open={open} onClose={() => !busy && onClose()} fullWidth maxWidth="sm">
            <Title title="Upload document" onClose={onClose} />
            <DialogContent>
                <Stack gap={2} pt={1}>
                    <TextField size="small" label="Employee" value={userName} disabled />
                    <Stack direction="row" gap={2}>
                        <TextField select fullWidth size="small" label="Category" value={type} onChange={(e) => setType(e.target.value)}>
                            {DOC_TYPES.map((t) => (
                                <MenuItem key={t.id} value={String(t.id)}>
                                    {t.name}
                                </MenuItem>
                            ))}
                        </TextField>
                        {/* Long list (40+ types): searchable, opens below the field with a scrolling list. */}
                        <Autocomplete
                            fullWidth
                            size="small"
                            options={courses}
                            getOptionLabel={(c) => c.name}
                            value={courses.find((c) => String(c.id) === courseId) ?? null}
                            onChange={(_, c) => setCourseId(c ? String(c.id) : '')}
                            isOptionEqualToValue={(a, b) => a.id === b.id}
                            ListboxProps={{style: {maxHeight: 300}}}
                            renderInput={(params) => <TextField {...params} label="Document type" placeholder="Search…" />}
                        />
                    </Stack>
                    <Box
                        component="label"
                        sx={{border: '1px dashed', borderColor: 'primary.main', bgcolor: '#f3f6fd', borderRadius: '8px', py: 3, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0.5, cursor: 'pointer', color: 'primary.main'}}
                    >
                        <IconUpload size={22} />
                        <Typography sx={{fontSize: '0.88rem', fontWeight: 500}}>{file ? file.name : 'Choose document'}</Typography>
                        <Typography sx={{fontSize: '0.75rem', color: 'text.secondary'}}>{file ? `${Math.max(1, Math.round(file.size / 1024))} KB` : 'PDF, JPG or PNG, up to 10MB'}</Typography>
                        <input hidden type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
                    </Box>
                    <TextField size="small" label="Reference number (optional)" value={number} onChange={(e) => setNumber(e.target.value)} />
                    <TextField size="small" type="date" label="Valid until (optional)" value={expiry} onChange={(e) => setExpiry(e.target.value)} InputLabelProps={{shrink: true}} />
                </Stack>
            </DialogContent>
            <DialogActions>
                <Button variant="outlined" onClick={onClose} disabled={busy}>
                    Cancel
                </Button>
                <Button variant="contained" onClick={save} disabled={!file || !courseId || busy}>
                    {busy ? 'Uploading…' : 'Attach document'}
                </Button>
            </DialogActions>
        </Dialog>
    );
};

/** Ask the employee to sign a contract template (same endpoint as the profile's Contracts tab). */
export const AssignContractDialog = ({open, onClose, onSaved, userId, userName, companyId}: Base) => {
    const [templates, setTemplates] = useState<{id: number; title: string; status: string}[]>([]);
    const [templateId, setTemplateId] = useState('');
    const [note, setNote] = useState('');
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        if (!open) return;
        setNote('');
        api.get('contracts/templates', {params: {company_id: companyId}})
            .then((res) => {
                const list = (res.data?.info ?? []).filter((t: any) => t.status === 'PUBLISHED');
                setTemplates(list);
                setTemplateId(String(list[0]?.id ?? ''));
            })
            .catch(() => undefined);
    }, [open, companyId]);

    const save = async () => {
        setBusy(true);
        try {
            const res = await api.post('contracts/request-signature', {company_id: companyId, user_id: userId, template_id: Number(templateId), note: note.trim() || undefined});
            toast.success(res.data?.message || 'Contract sent for signature');
            onSaved();
            onClose();
        } catch {
            // shown by the API interceptor
        } finally {
            setBusy(false);
        }
    };

    return (
        <Dialog open={open} onClose={() => !busy && onClose()} fullWidth maxWidth="sm">
            <Title title="Assign contract" onClose={onClose} />
            <DialogContent>
                <Stack gap={2} pt={1}>
                    <TextField size="small" label="Employee" value={userName} disabled />
                    <TextField select size="small" label="Contract template" value={templateId} onChange={(e) => setTemplateId(e.target.value)}>
                        {templates.map((t) => (
                            <MenuItem key={t.id} value={String(t.id)}>
                                {t.title}
                            </MenuItem>
                        ))}
                    </TextField>
                    {!templates.length && <Typography sx={{fontSize: '0.82rem', color: 'text.secondary'}}>No published contract templates.</Typography>}
                    <TextField size="small" label="Note (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
                    <Typography sx={{fontSize: '0.8rem', color: 'text.secondary'}}>The employee is asked to sign this contract in the app.</Typography>
                </Stack>
            </DialogContent>
            <DialogActions>
                <Button variant="outlined" onClick={onClose} disabled={busy}>
                    Cancel
                </Button>
                <Button variant="contained" onClick={save} disabled={!templateId || busy}>
                    {busy ? 'Sending…' : 'Send for signature'}
                </Button>
            </DialogActions>
        </Dialog>
    );
};
