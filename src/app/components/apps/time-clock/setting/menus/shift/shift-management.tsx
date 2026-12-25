import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {
    Avatar,
    Box,
    Button,
    CircularProgress,
    Divider,
    IconButton,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Tooltip,
    Typography,
} from '@mui/material';
import {IconCheck, IconChevronDown, IconChevronRight, IconStar, IconStarFilled} from '@tabler/icons-react';
import {getCoreRowModel, getPaginationRowModel, useReactTable} from '@tanstack/react-table';
import api from '@/utils/axios';
import toast from 'react-hot-toast';
import {useTranslation} from 'react-i18next';
import CustomCheckbox from '@/app/components/forms/theme-elements/CustomCheckbox';
import TablePaginationFooter from '@/app/components/common/TablePaginationFooter';
import SearchField from '@/app/components/apps/surveys/shared/SearchField';
import {modalOutlinedBtnSx, modalPrimaryBtnSx} from '@/app/components/apps/surveys/shared/FormModal';
import {subLineSx, tableHeadSx, toolbarRowSx, toolbarSearchSx} from '@/app/components/apps/surveys/shared/listStyle';
import ShiftHeading from './heading';

// System Administration › General › Shift management, in the client's design: one row per project (name, code · section),
// a column per active shift and Select all, with search and the paging footer. A project's tick gives the shift to
// every user of its teams (a dash: only some have it). Clicking a project opens its teams and users, to tick them one
// by one. The star sets the company's primary shift. Data: setting/shift-management-overview; save:
// setting/save-shift-management for each changed project.

interface Shift {
    id: number;
    name: string;
    time: string;
}

interface ProjectUser {
    id: number;
    name: string;
    user_thumb_image?: string | null;
}

interface ProjectTeam {
    team_id: number;
    name: string;
    users: ProjectUser[];
}

interface Project {
    id: number;
    name: string;
    code?: string | null;
    section?: string | null;
    teams: ProjectTeam[];
}

// Ticks per project: "userId:shiftId"
type Assignments = Record<number, Set<string>>;

interface ShiftManagementProps {
    initialProjectId?: number | null;
}

const LINE = '#e0e3e6';
const key = (userId: number, shiftId: number) => `${userId}:${shiftId}`;
const sameSet = (a?: Set<string>, b?: Set<string>) =>
    (a?.size ?? 0) === (b?.size ?? 0) && Array.from(a ?? []).every((k) => b?.has(k));
const initials = (name: string) =>
    name.split(' ').filter(Boolean).map((p) => p[0]).join('').toUpperCase().slice(0, 2) || 'U';
const ellipsisSx = {overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap'} as const;

const ShiftManagement: React.FC<ShiftManagementProps> = ({initialProjectId = null}) => {
    const {t} = useTranslation();

    const [shifts, setShifts] = useState<Shift[]>([]);
    const [projects, setProjects] = useState<Project[]>([]);
    const [assignments, setAssignments] = useState<Assignments>({});
    const [primaryShiftId, setPrimaryShiftId] = useState<number | null>(null);
    // As last loaded / saved, for Discard changes and the Save button.
    const [saved, setSaved] = useState<{ assignments: Assignments; primary: number | null }>({assignments: {}, primary: null});
    const [justSaved, setJustSaved] = useState(false);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [search, setSearch] = useState('');
    const [open, setOpen] = useState<Record<number, boolean>>({});

    const load = useCallback(async () => {
        try {
            const [shiftRes, overviewRes] = await Promise.all([
                api.get('/setting/get-shift-settings'),
                api.get('/setting/shift-management-overview'),
            ]);
            const activeShifts: Shift[] = shiftRes.data?.IsSuccess
                ? shiftRes.data.info
                    .filter((shift: any) => Boolean(shift.status))
                    .map((shift: any) => ({id: shift.id, name: shift.name, time: `${shift.start_time} - ${shift.end_time}`}))
                : [];
            const info = overviewRes.data?.info ?? {};
            const list: (Project & { assignments: { user_id: number; shift_id: number }[] })[] = info.projects ?? [];
            const loaded: Assignments = Object.fromEntries(
                list.map((p) => [p.id, new Set(p.assignments.map((a) => key(Number(a.user_id), Number(a.shift_id))))]),
            );
            const primary = activeShifts.some((s) => s.id === Number(info.primary_shift_id)) ? Number(info.primary_shift_id) : null;

            setShifts(activeShifts);
            setProjects(list.map(({assignments: _a, ...p}) => p));
            setAssignments(loaded);
            setPrimaryShiftId(primary);
            setSaved({assignments: loaded, primary});
        } catch (error) {
            console.error('Error fetching shift management:', error);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        load();
    }, [load]);

    useEffect(() => {
        if (initialProjectId) setOpen((prev) => ({...prev, [Number(initialProjectId)]: true}));
    }, [initialProjectId]);

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        return q
            ? projects.filter((p) => `${p.name} ${p.code ?? ''} ${p.section ?? ''}`.toLowerCase().includes(q))
            : projects;
    }, [projects, search]);

    const table = useReactTable({
        data: filtered,
        columns: [{id: 'name', accessorKey: 'name'}],
        getCoreRowModel: getCoreRowModel(),
        getPaginationRowModel: getPaginationRowModel(),
        initialState: {pagination: {pageSize: 50}},
        getRowId: (p) => String(p.id),
    });

    const changedProjects = projects.filter((p) => !sameSet(assignments[p.id], saved.assignments[p.id]));
    const changed = changedProjects.length > 0 || primaryShiftId !== saved.primary;

    const projectUserIds = (p: Project) => Array.from(new Set(p.teams.flatMap((team) => team.users.map((u) => u.id))));

    // How many of the users have the shifts: all / some / none.
    const state = (projectId: number, userIds: number[], shiftIds: number[]) => {
        const set = assignments[projectId];
        const total = userIds.length * shiftIds.length;
        const has = userIds.reduce((n, u) => n + shiftIds.filter((s) => set?.has(key(u, s))).length, 0);
        return {checked: total > 0 && has === total, indeterminate: has > 0 && has < total, disabled: total === 0};
    };

    const toggle = (projectId: number, userIds: number[], shiftIds: number[]) => {
        if (!userIds.length || !shiftIds.length) return;
        const remove = state(projectId, userIds, shiftIds).checked;
        setJustSaved(false);
        setAssignments((prev) => {
            const set = new Set(prev[projectId] ?? []);
            userIds.forEach((u) => shiftIds.forEach((s) => (remove ? set.delete(key(u, s)) : set.add(key(u, s)))));
            return {...prev, [projectId]: set};
        });
    };

    const discard = () => {
        setAssignments(Object.fromEntries(Object.entries(saved.assignments).map(([id, set]) => [id, new Set(set)])));
        setPrimaryShiftId(saved.primary);
        setJustSaved(false);
    };

    const save = async () => {
        if (saving) return;
        // A primary shift change alone is saved with the first project (the API keeps it on the company).
        const toSave = changedProjects.length ? changedProjects : projects.slice(0, 1);
        setSaving(true);
        try {
            for (const p of toSave) {
                const set = assignments[p.id] ?? new Set<string>();
                await api.post('/setting/save-shift-management', {
                    project_id: p.id,
                    primary_shift_id: primaryShiftId,
                    assignments: p.teams.flatMap((team) =>
                        team.users.flatMap((u) =>
                            shifts.map((s) => ({team_id: team.team_id, user_id: u.id, shift_id: s.id, status: set.has(key(u.id, s.id))})),
                        ),
                    ),
                });
            }
            await load();
            setJustSaved(true);
            toast.success('Shift assignments updated successfully');
        } catch (error) {
            toast.error('Failed to update shift assignments');
        } finally {
            setSaving(false);
        }
    };

    const shiftIds = shifts.map((s) => s.id);

    const box = (projectId: number, userIds: number[], ids: number[], label: string) => {
        const s = state(projectId, userIds, ids);
        return (
            <CustomCheckbox
                size="small"
                checked={s.checked}
                indeterminate={s.indeterminate}
                disabled={s.disabled}
                onChange={() => toggle(projectId, userIds, ids)}
                inputProps={{'aria-label': label}}
                sx={{p: 0, m: 0}}
            />
        );
    };

    const cellSx = {py: '10px', px: '8px', textAlign: 'center'} as const;
    const firstColWidth = 240;
    const selectAllWidth = 95;
    const colSpan = shifts.length + 2;

    const rowCells = (projectId: number, userIds: number[], name: string) => (
        <>
            {shifts.map((s) => (
                <TableCell key={s.id} sx={cellSx} title={s.time}>
                    {box(projectId, userIds, [s.id], `${name} - ${s.name}`)}
                </TableCell>
            ))}
            <TableCell sx={cellSx}>{box(projectId, userIds, shiftIds, `${t('Select all')} - ${name}`)}</TableCell>
        </>
    );

    const emptyRow = (content: React.ReactNode) => (
        <TableRow>
            <TableCell colSpan={colSpan} align="center" sx={{py: 6, borderBottom: 0}}>
                {content}
            </TableCell>
        </TableRow>
    );

    return (
        <Box sx={{height: 'calc(100vh - var(--page-offset, 100px))', display: 'flex', flexDirection: 'column', bgcolor: '#fff'}}>
            <ShiftHeading title={t('Shift management')} text={t('Select the shifts employees can use on each project.')}>
                {changed && (
                    <Button variant="outlined" disabled={saving} onClick={discard} sx={[modalOutlinedBtnSx, {'&&&': {py: '8px'}}]}>
                        {t('Discard changes')}
                    </Button>
                )}
                <Button
                    variant="contained"
                    onClick={save}
                    disabled={!changed || saving || loading}
                    startIcon={saving ? <CircularProgress size={14} color="inherit"/> : justSaved && !changed ? <IconCheck size={16}/> : undefined}
                    sx={[modalPrimaryBtnSx, {'&.Mui-disabled': {bgcolor: 'primary.main', color: '#fff', opacity: 0.4}}]}
                >
                    {saving ? t('Saving...') : justSaved && !changed ? t('Saved') : t('Save changes')}
                </Button>
            </ShiftHeading>

            {/* Toolbar: search projects */}
            <Box sx={{...toolbarRowSx, display: 'flex', alignItems: 'center'}}>
                <SearchField iconStart placeholder={t('Search projects...')} value={search} onChange={setSearch} sx={toolbarSearchSx}/>
            </Box>
            <Divider/>

            <TableContainer sx={{flex: 1, minHeight: 0, overflow: 'auto', ...tableHeadSx}}>
                <Table
                    stickyHeader
                    className="keep-column-widths"
                    sx={{tableLayout: 'fixed', width: '100%', minWidth: firstColWidth + shifts.length * 95 + selectAllWidth}}
                >
                    <colgroup>
                        <col style={{width: firstColWidth}}/>
                        {shifts.map((s) => (
                            <col key={s.id}/>
                        ))}
                        <col style={{width: selectAllWidth}}/>
                    </colgroup>
                    <TableHead>
                        <TableRow>
                            <TableCell sx={{px: '12px', borderRight: `1px solid ${LINE}`}}>{t('Project')}</TableCell>
                            {shifts.map((s) => (
                                <TableCell key={s.id} sx={{px: '8px', borderRight: `1px solid ${LINE}`}}>
                                    <Box sx={{display: 'flex', alignItems: 'center', gap: '4px', minWidth: 0}}>
                                        <Box component="span" title={s.time} sx={{...ellipsisSx, textTransform: 'capitalize'}}>
                                            {s.name}
                                        </Box>
                                        <IconButton
                                            size="small"
                                            disableRipple
                                            title={primaryShiftId === s.id ? t('Primary shift') : t('Set as primary shift')}
                                            aria-label={primaryShiftId === s.id ? t('shift.isPrimary', {name: s.name}) : t('shift.setAsPrimary', {name: s.name})}
                                            onClick={() => {
                                                setJustSaved(false);
                                                setPrimaryShiftId(s.id);
                                            }}
                                            sx={{
                                                p: 0,
                                                width: 18,
                                                height: 18,
                                                minWidth: 18,
                                                flexShrink: 0,
                                                color: primaryShiftId === s.id ? '#F5A623' : '#c9ced3',
                                                '&:hover': {bgcolor: 'transparent', color: '#F5A623'},
                                            }}
                                        >
                                            {primaryShiftId === s.id ? <IconStarFilled size={14}/> : <IconStar size={14}/>}
                                        </IconButton>
                                    </Box>
                                </TableCell>
                            ))}
                            <TableCell sx={{px: '12px'}}>{t('Select all')}</TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {loading
                            ? emptyRow(<CircularProgress size={24}/>)
                            : filtered.length === 0
                                ? emptyRow(
                                    <Typography sx={{fontSize: '.875rem', color: '#777e89'}}>
                                        {search ? t('No projects match your search.') : t('No projects found.')}
                                    </Typography>,
                                )
                                : table.getRowModel().rows.map(({original: p}) => {
                                    const users = projectUserIds(p);
                                    const isOpen = !!open[p.id];
                                    return (
                                        <React.Fragment key={p.id}>
                                            <TableRow
                                                hover
                                                onClick={(e) => {
                                                    if ((e.target as HTMLElement).closest('input, button, label')) return;
                                                    setOpen((prev) => ({...prev, [p.id]: !prev[p.id]}));
                                                }}
                                                sx={{cursor: 'pointer'}}
                                            >
                                                <TableCell sx={{px: '12px', py: '10px'}}>
                                                    <Box sx={{display: 'flex', alignItems: 'center', gap: '6px', minWidth: 0}}>
                                                        <Box sx={{display: 'flex', flexDirection: 'column', gap: '4px', minWidth: 0, flex: 1}}>
                                                            <Box component="strong" title={p.name} sx={{fontSize: '.875rem', fontWeight: 600, color: '#11142d', ...ellipsisSx}}>
                                                                {p.name}
                                                            </Box>
                                                            <Box component="small" sx={{...subLineSx, fontSize: '.72rem', ...ellipsisSx}}>
                                                                {[p.code, p.section].filter(Boolean).join(' · ') ||
                                                                    `${users.length} ${users.length === 1 ? 'user' : 'users'}`}
                                                            </Box>
                                                        </Box>
                                                        <Box component={isOpen ? IconChevronDown : IconChevronRight} size={15} sx={{color: '#a2a5aa', flexShrink: 0}}/>
                                                    </Box>
                                                </TableCell>
                                                {rowCells(p.id, users, p.name)}
                                            </TableRow>

                                            {isOpen && p.teams.length === 0 && (
                                                <TableRow>
                                                    <TableCell colSpan={colSpan} sx={{pl: '28px', py: '10px', ...subLineSx, bgcolor: '#fafbfb'}}>
                                                        {t('No teams assigned to this project.')}
                                                    </TableCell>
                                                </TableRow>
                                            )}
                                            {isOpen &&
                                                p.teams.map((team) => (
                                                    <React.Fragment key={team.team_id}>
                                                        <TableRow sx={{bgcolor: '#fafbfb'}}>
                                                            <TableCell sx={{pl: '28px', pr: '12px', py: '8px'}}>
                                                                <Box sx={{display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0}}>
                                                                    <Box component="span" sx={{fontSize: '.84rem', fontWeight: 600, color: '#11142d', ...ellipsisSx}}>
                                                                        {team.name}
                                                                    </Box>
                                                                    <Box component="small" sx={{...subLineSx, fontSize: '.72rem'}}>
                                                                        {team.users.length} {team.users.length === 1 ? 'user' : 'users'}
                                                                    </Box>
                                                                </Box>
                                                            </TableCell>
                                                            {rowCells(p.id, team.users.map((u) => u.id), team.name)}
                                                        </TableRow>
                                                        {team.users.map((u) => (
                                                            <TableRow key={`${team.team_id}-${u.id}`} sx={{bgcolor: '#fafbfb'}}>
                                                                <TableCell sx={{pl: '44px', pr: '12px', py: '6px'}}>
                                                                    <Box sx={{display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0}}>
                                                                        <Avatar
                                                                            src={u.user_thumb_image || ''}
                                                                            sx={{width: 24, height: 24, fontSize: '.62rem', fontWeight: 600, bgcolor: 'primary.light', color: 'primary.main'}}
                                                                        >
                                                                            {initials(u.name)}
                                                                        </Avatar>
                                                                        <Box component="span" title={u.name} sx={{fontSize: '.84rem', color: '#11142d', ...ellipsisSx}}>
                                                                            {u.name}
                                                                        </Box>
                                                                    </Box>
                                                                </TableCell>
                                                                {rowCells(p.id, [u.id], u.name)}
                                                            </TableRow>
                                                        ))}
                                                    </React.Fragment>
                                                ))}
                                        </React.Fragment>
                                    );
                                })}
                    </TableBody>
                </Table>
            </TableContainer>
            <Divider/>
            <TablePaginationFooter table={table} totalRows={filtered.length}/>
        </Box>
    );
};

export default ShiftManagement;
