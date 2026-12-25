'use client';
import React, {useEffect, useState} from 'react';
import {Box, Button, MenuItem, Stack, TextField, Typography} from '@mui/material';
import toast from 'react-hot-toast';
import api from '@/utils/axios';

export const RELATIONSHIPS = ['Partner', 'Parent', 'Sibling', 'Child', 'Relative', 'Friend', 'Other'];

export const Footer = ({onCancel, onSave, busy, disabled}: {onCancel: () => void; onSave: () => void; busy: boolean; disabled?: boolean}) => (
    <Stack direction="row" justifyContent="flex-end" gap={1} sx={{mt: 1}}>
        <Button variant="outlined" onClick={onCancel} disabled={busy}>
            Cancel
        </Button>
        <Button variant="contained" onClick={onSave} disabled={busy || disabled}>
            {busy ? 'Saving…' : 'Save changes'}
        </Button>
    </Stack>
);

type Option = {id: number; name: string};

export type PersonalValues = {
    user_id: number;
    first_name: string;
    last_name: string;
    email: string | null;
    phone: string | null;
    trade_id: number | null;
    team_id: number | null;
    group_id: number | null;
    supervisor: string | null;
};

/**
 * Edit personal details in place. Each change goes through the endpoint the app already uses:
 * profile (name/email/phone), user-billing/change-trade, user-groups/set-user-group, team move/add.
 */
export const PersonalForm = ({values, companyId, onCancel, onSaved}: {values: PersonalValues; companyId: number; onCancel: () => void; onSaved: () => void}) => {
    const [form, setForm] = useState({
        first_name: values.first_name,
        last_name: values.last_name,
        email: values.email ?? '',
        phone: values.phone ?? '',
        trade_id: values.trade_id ? String(values.trade_id) : '',
        team_id: values.team_id ? String(values.team_id) : '',
        group_id: values.group_id ? String(values.group_id) : '',
    });
    const [trades, setTrades] = useState<Option[]>([]);
    const [teams, setTeams] = useState<Option[]>([]);
    const [groups, setGroups] = useState<Option[]>([]);
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        api.get('get-company-resources', {params: {flag: 'tradeList', company_id: companyId}})
            .then((res) => setTrades((res.data?.info ?? []).map((t: any) => ({id: Number(t.id), name: t.name}))))
            .catch(() => undefined);
        api.get('team/get-team-member-list', {params: {company_id: companyId}})
            .then((res) => {
                const list = res.data?.info?.data || res.data?.info || [];
                setTeams(list.map((t: any) => ({id: Number(t.team_id || t.id), name: t.team_name || t.name || t.title || `Team ${t.team_id || t.id}`})));
            })
            .catch(() => undefined);
        api.get('user-groups/list', {params: {company_id: companyId}})
            .then((res) => setGroups((res.data?.info ?? []).map((g: any) => ({id: Number(g.id), name: g.name}))))
            .catch(() => undefined);
    }, [companyId]);

    const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({...f, [key]: e.target.value}));

    const save = async () => {
        setBusy(true);
        const userId = values.user_id;
        try {
            if (form.first_name !== values.first_name || form.last_name !== values.last_name || form.email !== (values.email ?? '') || form.phone !== (values.phone ?? '')) {
                await api.post('user/update-profile', {
                    user_id: userId,
                    company_id: companyId,
                    first_name: form.first_name.trim(),
                    last_name: form.last_name.trim(),
                    email: form.email.trim(),
                    phone: form.phone.trim(),
                });
            }
            if (form.trade_id && Number(form.trade_id) !== values.trade_id) {
                await api.post('/user-billing/change-trade', {company_id: companyId, user_id: userId, trade_id: Number(form.trade_id)});
            }
            if ((form.group_id ? Number(form.group_id) : null) !== values.group_id) {
                await api.put('user-groups/set-user-group', {company_id: companyId, user_id: userId, group_id: form.group_id ? Number(form.group_id) : null});
            }
            if (form.team_id && Number(form.team_id) !== values.team_id) {
                if (values.team_id) {
                    await api.post('team/move-users-to-team', {current_team_id: values.team_id, team_id: Number(form.team_id), user_ids: String(userId)});
                } else {
                    await api.post('team/add-user-to-team', {team_id: Number(form.team_id), user_id: userId});
                }
            }
            toast.success('Employee details saved');
            onSaved();
        } catch {
            // shown by the API interceptor; anything saved before the failing step stays saved
            onSaved();
        } finally {
            setBusy(false);
        }
    };

    return (
        <Stack gap={1.75} sx={{px: 2, py: 1.75}}>
            <Stack direction="row" gap={1.5}>
                <TextField fullWidth size="small" label="First name" value={form.first_name} onChange={set('first_name')} />
                <TextField fullWidth size="small" label="Last name" value={form.last_name} onChange={set('last_name')} />
            </Stack>
            <TextField size="small" label="Email address" value={form.email} onChange={set('email')} />
            <TextField size="small" label="Phone" value={form.phone} onChange={set('phone')} />
            <TextField select size="small" label="Company / group" value={form.group_id} onChange={set('group_id')}>
                <MenuItem value="">No group</MenuItem>
                {groups.map((g) => (
                    <MenuItem key={g.id} value={String(g.id)}>
                        {g.name}
                    </MenuItem>
                ))}
            </TextField>
            <Stack direction="row" gap={1.5}>
                <TextField select fullWidth size="small" label="Trade" value={form.trade_id} onChange={set('trade_id')}>
                    {trades.map((t) => (
                        <MenuItem key={t.id} value={String(t.id)}>
                            {t.name}
                        </MenuItem>
                    ))}
                </TextField>
                <TextField select fullWidth size="small" label="Team" value={form.team_id} onChange={set('team_id')}>
                    {teams.map((t) => (
                        <MenuItem key={t.id} value={String(t.id)}>
                            {t.name}
                        </MenuItem>
                    ))}
                </TextField>
            </Stack>
            <Box>
                <Typography sx={{fontSize: '0.75rem', color: 'text.secondary'}}>Supervisor</Typography>
                <Typography sx={{fontSize: '0.86rem'}}>{values.supervisor || '—'} (follows the team)</Typography>
            </Box>
            <Footer onCancel={onCancel} onSave={save} busy={busy} disabled={!form.first_name.trim()} />
        </Stack>
    );
};

export type EmergencyValues = {first_name: string; last_name: string; phone: string | null; relationship: string | null} | null;

/** Add or edit the emergency contact (hr-employee/emergency-contact keeps the relationship too). */
export const EmergencyForm = ({userId, values, onCancel, onSaved}: {userId: number; values: EmergencyValues; onCancel: () => void; onSaved: () => void}) => {
    const [name, setName] = useState(values ? `${values.first_name} ${values.last_name}`.trim() : '');
    const [relationship, setRelationship] = useState(values?.relationship ?? '');
    const [phone, setPhone] = useState(values?.phone ?? '');
    const [busy, setBusy] = useState(false);

    const save = async () => {
        const [first, ...rest] = name.trim().split(/\s+/);
        setBusy(true);
        try {
            const res = await api.post('hr-employee/emergency-contact', {user_id: userId, first_name: first, last_name: rest.join(' '), phone: phone.trim(), relationship: relationship || null});
            toast.success(res.data?.message || 'Emergency contact saved');
            onSaved();
        } catch {
            // shown by the API interceptor
        } finally {
            setBusy(false);
        }
    };

    return (
        <Stack gap={1.75}>
            <TextField size="small" label="Contact name" value={name} onChange={(e) => setName(e.target.value)} />
            <TextField select size="small" label="Relationship" value={relationship} onChange={(e) => setRelationship(e.target.value)}>
                <MenuItem value="">—</MenuItem>
                {RELATIONSHIPS.map((r) => (
                    <MenuItem key={r} value={r}>
                        {r}
                    </MenuItem>
                ))}
            </TextField>
            <TextField size="small" label="Phone number" value={phone} onChange={(e) => setPhone(e.target.value)} />
            <Footer onCancel={onCancel} onSave={save} busy={busy} disabled={!name.trim()} />
        </Stack>
    );
};
