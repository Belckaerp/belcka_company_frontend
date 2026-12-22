'use client';

import React, {useEffect, useState} from 'react';
import {Alert, Box, Button, ButtonBase, CircularProgress, IconButton, MenuItem, Stack, TextField, Tooltip, Typography} from '@mui/material';
import {IconClock, IconPlus, IconTrash} from '@tabler/icons-react';
import toast from 'react-hot-toast';
import api from '@/utils/axios';
import IOSSwitch from '@/app/components/common/IOSSwitch';
import {ModalField, ModalShell, modalPrimaryBtnSx, modalTextBtnSx} from '@/app/components/apps/surveys/shared/FormModal';
import {dangerActionSx} from '@/app/components/apps/surveys/shared/listStyle';
import {normalizeStartWorkAllowedFrom} from '@/app/components/apps/time-tracking/startWorkWindow';

// Add / edit a shift in the client's centred modal: name, start / end time, status, work days, price work, earliest
// start and breaks, with the scheduled working time shown. Same APIs as the old drawer: setting/get-shift-details to
// load, setting/save-shift-setting to save.

interface ShiftBreak {
    id?: number;
    start: string;
    end: string;
    is_paid: boolean;
}

type Props = {
    open: boolean;
    /** null: add a new shift */
    shiftId: number | null;
    onClose: () => void;
    onSaved: () => void;
};

const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const;
const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

const toMinutes = (v?: string | null) => {
    const [h, m] = String(v ?? '').split(':').map(Number);
    return Number.isFinite(h) && Number.isFinite(m) ? h * 60 + m : NaN;
};
const span = (from?: string | null, to?: string | null) => (toMinutes(to) - toMinutes(from) + 1440) % 1440;
const hhmm = (v?: string | null) => String(v ?? '').slice(0, 5);

const EMPTY = {
    name: '',
    start: '08:00',
    end: '17:00',
    status: true,
    isPricework: false,
    workDays: [true, true, true, true, true, false, false],
    dayLength: Array(7).fill(8) as number[],
    earliestOn: false,
    earliest: '',
    breaks: [] as ShiftBreak[],
    // kept as loaded, sent back unchanged
    companyId: 0 as number | string,
    isArchive: false,
    defaultStart: '08:00',
    defaultEnd: '17:00',
};

const sectionSx = {border: '1px solid #e0e3e6', borderRadius: '8px', p: '12px 14px', bgcolor: '#fff'};
const switchRowSx = {display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px'};
const labelSx = {fontSize: '.875rem', color: '#11142d', lineHeight: 1.5};
const hintSx = {fontSize: '.76rem', color: '#777e89', lineHeight: 1.5};

const ShiftForm: React.FC<Props> = ({open, shiftId, onClose, onSaved}) => {
    const isEdit = !!shiftId;
    const [form, setForm] = useState(EMPTY);
    const [deletedBreakIds, setDeletedBreakIds] = useState<number[]>([]);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [triedSave, setTriedSave] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const update = (changes: Partial<typeof EMPTY>) => setForm((prev) => ({...prev, ...changes}));

    useEffect(() => {
        if (!open) return;
        setForm(EMPTY);
        setDeletedBreakIds([]);
        setTriedSave(false);
        setError(null);
        if (!shiftId) return;
        let cancelled = false;
        setLoading(true);
        api.get('/setting/get-shift-details', {params: {shift_id: shiftId}})
            .then((res) => {
                if (cancelled) return;
                if (!res.data?.IsSuccess) {
                    setError('Failed to load shift settings');
                    return;
                }
                const data = res.data.info;
                const workDays = Array(7).fill(false);
                const dayLength = Array(7).fill(8);
                (data.days ?? []).forEach((d: any) => {
                    const idx = DAY_NAMES.findIndex((n) => n.toLowerCase() === String(d.name).toLowerCase());
                    if (idx >= 0) {
                        workDays[idx] = Boolean(d.status);
                        if (Number(d.day_length) > 0) dayLength[idx] = Number(d.day_length);
                    }
                });
                const earliest = normalizeStartWorkAllowedFrom(data.start_work_allowed_from);
                setForm({
                    name: data.name || '',
                    start: hhmm(data.start_time) || '08:00',
                    end: hhmm(data.end_time) || '17:00',
                    status: data.status ?? true,
                    isPricework: Boolean(data.is_pricework),
                    workDays,
                    dayLength,
                    earliestOn: earliest != null,
                    earliest: earliest ?? '',
                    breaks: (data.shift_breaks ?? []).map((b: any) => ({
                        id: b.id,
                        start: hhmm(b.break_start_time),
                        end: hhmm(b.break_end_time),
                        is_paid: Boolean(b.is_paid),
                    })),
                    companyId: data.company_id,
                    isArchive: Boolean(data.is_archive),
                    defaultStart: data.default_start_time || '08:00',
                    defaultEnd: data.default_end_time || '17:00',
                });
            })
            .catch(() => !cancelled && setError('Failed to load shift settings'))
            .finally(() => !cancelled && setLoading(false));
        return () => {
            cancelled = true;
        };
    }, [open, shiftId]);

    // Inline errors (after the first Save) and the reasons Save is refused.
    const breakError = (() => {
        for (let i = 0; i < form.breaks.length; i++) {
            const a = form.breaks[i];
            if (!a.start || !a.end) return 'Enter the start and end of every break';
            if (a.start === a.end) return 'Break start time and end time cannot be the same';
            for (let j = i + 1; j < form.breaks.length; j++) {
                const b = form.breaks[j];
                if (a.start === b.start) return 'Breaks cannot have the same start time';
                if (a.end === b.end) return 'Breaks cannot have the same end time';
                const [s1, e1, s2, e2] = [a.start, a.end, b.start, b.end].map(toMinutes);
                if (s1 < e2 && s2 < e1) return `Break times cannot overlap (${a.start}-${a.end} and ${b.start}-${b.end})`;
            }
        }
        return null;
    })();
    const earliestError = (() => {
        if (!form.earliestOn) return null;
        const earliest = normalizeStartWorkAllowedFrom(form.earliest);
        if (earliest == null) return 'Enter a time';
        const start = normalizeStartWorkAllowedFrom(form.start);
        const end = normalizeStartWorkAllowedFrom(form.end);
        // Same-day shift: the allowed time must leave room to start before the shift ends.
        if (start && end && end > start && earliest >= end) return 'Must be before the shift end time';
        return null;
    })();
    const errors = {
        name: triedSave && !form.name.trim() ? 'Enter a shift name' : undefined,
        start: triedSave && !form.start ? 'Select a start time' : undefined,
        end: triedSave && !form.end ? 'Select an end time' : form.start && form.end && form.start === form.end ? 'End time must differ from start time' : undefined,
    };

    const hours = form.start && form.end ? span(form.start, form.end) : 0;
    const breakMinutes = form.breaks.reduce((n, b) => n + (b.start && b.end ? span(b.start, b.end) : 0), 0);
    const working = Math.max(0, hours - breakMinutes);

    const toggleDay = (i: number) => {
        if (form.workDays[i] && form.workDays.filter(Boolean).length === 1) return;
        update({workDays: form.workDays.map((d, idx) => (idx === i ? !d : d))});
    };

    const setBreak = (i: number, changes: Partial<ShiftBreak>) =>
        update({breaks: form.breaks.map((b, idx) => (idx === i ? {...b, ...changes} : b))});

    const addBreak = () => {
        let h = 13;
        while (h < 23 && form.breaks.some((b) => b.start === `${String(h).padStart(2, '0')}:00`)) h++;
        update({breaks: [...form.breaks, {start: `${String(h).padStart(2, '0')}:00`, end: `${String(h + 1).padStart(2, '0')}:00`, is_paid: false}]});
    };

    const removeBreak = (i: number) => {
        const id = form.breaks[i].id;
        if (id) setDeletedBreakIds((prev) => [...prev, id]);
        update({breaks: form.breaks.filter((_, idx) => idx !== i)});
    };

    const save = async () => {
        setTriedSave(true);
        setError(null);
        if (!form.name.trim() || !form.start || !form.end || form.start === form.end || breakError || earliestError) return;
        setSaving(true);
        try {
            const res = await api.post('/setting/save-shift-setting', {
                shift_id: isEdit ? shiftId : null,
                shift_name: form.name.trim(),
                is_pricework: form.isPricework,
                days: DAY_NAMES.map((name, i) => ({name: name.toLowerCase(), status: form.workDays[i], day_length: form.dayLength[i]})),
                start_time: form.start,
                end_time: form.end,
                start_work_allowed_from: form.earliestOn ? normalizeStartWorkAllowedFrom(form.earliest) : null,
                shift_breaks: form.breaks.map((b) => ({id: b.id || null, break_start_time: b.start, break_end_time: b.end, is_paid: b.is_paid})),
                is_archive: form.isArchive,
                status: form.status,
                company_id: form.companyId,
                default_start_time: form.defaultStart,
                default_end_time: form.defaultEnd,
                deleted_break_ids: deletedBreakIds,
            });
            if (res.data?.IsSuccess) {
                toast.success(res.data.message);
                onSaved();
                onClose();
            } else {
                setError(res.data?.message || 'Failed to save shift settings');
            }
        } catch (err: any) {
            setError(err?.response?.data?.message || 'Error saving shift settings. Please try again.');
        } finally {
            setSaving(false);
        }
    };

    return (
        <ModalShell
            open={open}
            title={isEdit ? 'Edit shift' : 'Add shift'}
            subtitle="The schedule employees work on this shift."
            onClose={onClose}
            busy={saving}
            width={560}
            onSubmit={(e) => {
                e.preventDefault();
                save();
            }}
            footer={
                <>
                    <Button onClick={onClose} disabled={saving} sx={modalTextBtnSx}>
                        Cancel
                    </Button>
                    <Button type="submit" variant="contained" disabled={saving || loading} sx={modalPrimaryBtnSx}>
                        {saving ? 'Saving...' : 'Save changes'}
                    </Button>
                </>
            }
        >
            {loading ? (
                <Box sx={{display: 'flex', justifyContent: 'center', py: 4}}>
                    <CircularProgress size={24}/>
                </Box>
            ) : (
                <>
                    {error && (
                        <Alert severity="error" onClose={() => setError(null)} sx={{borderRadius: '8px'}}>
                            {error}
                        </Alert>
                    )}

                    <ModalField label="Shift name">
                        <TextField
                            fullWidth
                            autoFocus
                            placeholder="e.g. Early shift"
                            value={form.name}
                            onChange={(e) => update({name: e.target.value})}
                            error={!!errors.name}
                            helperText={errors.name}
                            slotProps={{htmlInput: {maxLength: 50}}}
                        />
                    </ModalField>

                    <Stack direction={{xs: 'column', sm: 'row'}} gap="16px">
                        <Box sx={{flex: 1}}>
                            <ModalField label="Start time">
                                <TextField
                                    type="time"
                                    fullWidth
                                    value={form.start}
                                    onChange={(e) => update({start: e.target.value})}
                                    error={!!errors.start}
                                    helperText={errors.start}
                                    slotProps={{htmlInput: {'aria-label': 'Start time'}}}
                                />
                            </ModalField>
                        </Box>
                        <Box sx={{flex: 1}}>
                            <ModalField label="End time">
                                <TextField
                                    type="time"
                                    fullWidth
                                    value={form.end}
                                    onChange={(e) => update({end: e.target.value})}
                                    error={!!errors.end}
                                    helperText={errors.end}
                                    slotProps={{htmlInput: {'aria-label': 'End time'}}}
                                />
                            </ModalField>
                        </Box>
                    </Stack>

                    <Stack direction={{xs: 'column', sm: 'row'}} gap="16px">
                        <Box sx={{flex: 1}}>
                            <ModalField label="Status">
                                <TextField select fullWidth value={form.status ? 'active' : 'inactive'} onChange={(e) => update({status: e.target.value === 'active'})}>
                                    <MenuItem value="active">Active</MenuItem>
                                    <MenuItem value="inactive">Inactive</MenuItem>
                                </TextField>
                            </ModalField>
                        </Box>
                        <Box sx={{flex: 1}}>
                            <ModalField label="Price work">
                                <Box sx={{...switchRowSx, height: 42, border: '1px solid #e0e3e6', borderRadius: '8px', px: '12px', bgcolor: '#fff'}}>
                                    <Typography sx={labelSx}>{form.isPricework ? 'Price work shift' : 'Day work shift'}</Typography>
                                    <IOSSwitch
                                        checked={form.isPricework}
                                        onChange={(e) => update({isPricework: e.target.checked})}
                                        inputProps={{'aria-label': 'Price work shift'}}
                                    />
                                </Box>
                            </ModalField>
                        </Box>
                    </Stack>

                    <ModalField label="Work days">
                        <Stack direction="row" gap="6px" flexWrap="wrap">
                            {DAY_LABELS.map((day, i) => {
                                const on = form.workDays[i];
                                return (
                                    <ButtonBase
                                        key={day}
                                        aria-pressed={on}
                                        title={DAY_NAMES[i]}
                                        onClick={() => toggleDay(i)}
                                        sx={{
                                            minWidth: 50,
                                            height: 34,
                                            px: '10px',
                                            borderRadius: '8px',
                                            fontSize: '.84rem',
                                            fontWeight: 500,
                                            border: '1px solid',
                                            borderColor: on ? 'primary.main' : '#e0e3e6',
                                            bgcolor: on ? 'primary.light' : '#fff',
                                            color: on ? 'primary.main' : '#777e89',
                                            '&:hover': {borderColor: 'primary.main'},
                                        }}
                                    >
                                        {day}
                                    </ButtonBase>
                                );
                            })}
                        </Stack>
                    </ModalField>

                    <Box sx={sectionSx}>
                        <Box sx={switchRowSx}>
                            <Box>
                                <Typography sx={labelSx}>Start work allowed from</Typography>
                                <Typography sx={hintSx}>Earliest time employees can start work on this shift.</Typography>
                            </Box>
                            <IOSSwitch
                                checked={form.earliestOn}
                                onChange={(e) =>
                                    update({
                                        earliestOn: e.target.checked,
                                        earliest: e.target.checked ? form.earliest || normalizeStartWorkAllowedFrom(form.start) || '07:00' : '',
                                    })
                                }
                                inputProps={{'aria-label': 'Start work allowed from'}}
                            />
                        </Box>
                        {form.earliestOn && (
                            <TextField
                                type="time"
                                value={form.earliest}
                                onChange={(e) => update({earliest: e.target.value})}
                                error={!!earliestError && triedSave}
                                helperText={triedSave ? earliestError : undefined}
                                slotProps={{htmlInput: {'aria-label': 'Start work allowed from time'}}}
                                sx={{mt: '10px', width: {xs: '100%', sm: 'calc(50% - 8px)'}}}
                            />
                        )}
                    </Box>

                    <Box sx={sectionSx}>
                        <Box sx={switchRowSx}>
                            <Box>
                                <Typography sx={labelSx}>Breaks</Typography>
                                <Typography sx={hintSx}>{form.breaks.length ? `${breakMinutes} min in total` : 'No break on this shift.'}</Typography>
                            </Box>
                            <IOSSwitch
                                checked={form.breaks.length > 0}
                                onChange={(e) => {
                                    if (e.target.checked) update({breaks: [{start: '13:00', end: '14:00', is_paid: false}]});
                                    else {
                                        setDeletedBreakIds((prev) => [...prev, ...form.breaks.flatMap((b) => (b.id ? [b.id] : []))]);
                                        update({breaks: []});
                                    }
                                }}
                                inputProps={{'aria-label': 'Breaks'}}
                            />
                        </Box>
                        {form.breaks.length > 0 && (
                            <Box sx={{mt: '10px', display: 'flex', flexDirection: 'column', gap: '8px'}}>
                                {form.breaks.map((b, i) => (
                                    <Stack key={b.id ?? `new-${i}`} direction="row" alignItems="center" gap="8px">
                                        <TextField
                                            type="time"
                                            value={b.start}
                                            onChange={(e) => setBreak(i, {start: e.target.value})}
                                            slotProps={{htmlInput: {'aria-label': `Break ${i + 1} start`}}}
                                            sx={{flex: 1, minWidth: 0}}
                                        />
                                        <Typography sx={hintSx}>to</Typography>
                                        <TextField
                                            type="time"
                                            value={b.end}
                                            onChange={(e) => setBreak(i, {end: e.target.value})}
                                            slotProps={{htmlInput: {'aria-label': `Break ${i + 1} end`}}}
                                            sx={{flex: 1, minWidth: 0}}
                                        />
                                        <Stack direction="row" alignItems="center" gap="6px" sx={{flexShrink: 0}}>
                                            <IOSSwitch
                                                checked={b.is_paid}
                                                onChange={(e) => setBreak(i, {is_paid: e.target.checked})}
                                                inputProps={{'aria-label': `Break ${i + 1} paid`}}
                                            />
                                            <Typography sx={{...labelSx, fontSize: '.8rem'}}>Paid</Typography>
                                        </Stack>
                                        <Tooltip title="Remove break">
                                            <IconButton aria-label={`Remove break ${i + 1}`} onClick={() => removeBreak(i)} sx={dangerActionSx}>
                                                <IconTrash size={16}/>
                                            </IconButton>
                                        </Tooltip>
                                    </Stack>
                                ))}
                                {breakError && triedSave && <Typography sx={{...hintSx, color: 'error.main'}}>{breakError}</Typography>}
                                <Button
                                    variant="text"
                                    startIcon={<IconPlus size={15}/>}
                                    onClick={addBreak}
                                    sx={{alignSelf: 'flex-start', fontWeight: 600, px: '6px', '&:hover': {bgcolor: 'primary.light'}}}
                                >
                                    Add another break
                                </Button>
                            </Box>
                        )}
                    </Box>

                    {form.start && form.end && hours > 0 && (
                        <Box
                            sx={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '7px',
                                p: '12px',
                                borderRadius: '8px',
                                bgcolor: 'primary.light',
                                color: 'primary.main',
                                fontSize: '.84rem',
                            }}
                        >
                            <IconClock size={17}/> Scheduled working time:
                            <Box component="strong" sx={{fontWeight: 600}}>
                                {Math.floor(working / 60)}h {working % 60}m
                            </Box>
                        </Box>
                    )}
                </>
            )}
        </ModalShell>
    );
};

export default ShiftForm;
