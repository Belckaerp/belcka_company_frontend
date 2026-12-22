'use client';

import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {Avatar, Box, Button, Divider, IconButton, Stack, Tooltip} from '@mui/material';
import {
    createColumnHelper,
    getCoreRowModel,
    getFilteredRowModel,
    getPaginationRowModel,
    getSortedRowModel,
    ColumnFiltersState,
    SortingState,
    useReactTable} from '@tanstack/react-table';
import {IconArchive, IconPlus, IconTrash} from '@tabler/icons-react';
import dayjs from 'dayjs';
import toast from 'react-hot-toast';
import {useRouter} from 'next/navigation';
import api from '@/utils/axios';
import PermissionGuard from '@/app/auth/PermissionGuard';
import InventoryTable from '@/app/components/apps/inventory-new/shared/InventoryTable';
import {selectColumn} from '@/app/components/apps/inventory-new/shared/selectColumn';
import SearchField from '@/app/components/apps/surveys/shared/SearchField';
import {ConfirmModal, modalDangerBtnSx, modalOutlinedBtnSx} from '@/app/components/apps/surveys/shared/FormModal';
import {
    actionSx,
    pillSx,
    subLineSx,
    tableHeadSx,
    toolbarButtonSx,
    toolbarRowSx,
    toolbarSearchSx,
} from '@/app/components/apps/surveys/shared/listStyle';
import AddFormDialogComponent from './list/AddFormDialog';
import TemplateLibraryDialogComponent from './list/TemplateLibraryDialog';
import FormBuilderComponent from './list/FormBuilder';
import ArchiveFormsDrawer from './ArchiveFormsDrawer';
import {FormRecord, FormStatus, FormTemplate} from './types';
import {getFormUserImage, getFormUserName, getFormUserTradeName} from './common/FormUserIdentity';
import {normalizeFormRecord} from './common/formStatusUtils';

// System Administration › General › Forms (also /apps/forms), in the client's list look (as Clients): a toolbar
// with search (Archive / Delete while rows are selected) and Archived forms and Add new on the right, then
// the table. Same columns, APIs and behaviour as before; only the look changed.

const VISIBLE_FORM_STATUSES = new Set<FormStatus>(['PUBLISHED', 'DRAFT']);
const formColumnHelper = createColumnHelper<FormRecord>();

const statusPill = (status: FormStatus) => {
    if (status === 'PUBLISHED') return <Box component="span" sx={pillSx('green')}>Published</Box>;
    if (status === 'SCHEDULED') return <Box component="span" sx={pillSx('amber')}>Scheduled</Box>;
    if (status === 'ARCHIVED') return <Box component="span" sx={pillSx('grey')}>Archived</Box>;
    return <Box component="span" sx={pillSx('grey')}>Draft</Box>;
};

const getName = (form: FormRecord) => getFormUserName(form.created_by);

const getAssignedToLabel = (form: FormRecord) => {
    const assignedTo = form.assigned_to ?? form.assignedTo;
    if (!assignedTo) {
        return form.status === 'DRAFT' ? '--' : 'Everyone';
    }

    const zeroAssignmentPattern = /^\s*0\s+teams?,\s*0\s+users?\s*\(\s*0\s+current\s+assignees?\s*\)\s*$/i;
    if (zeroAssignmentPattern.test(assignedTo)) {
        return '--';
    }

    return assignedTo.replace(/\bgroups\b/gi, (match) => match.charAt(0) === 'G' ? 'Teams' : 'teams');
};

const getApiErrorMessage = (err: unknown, fallback: string) => {
    if (err && typeof err === 'object' && 'response' in err) {
        const response = (err as any).response;
        return response?.data?.message || fallback;
    }

    return fallback;
};

// Delete in a row: the 30px action button in the client's danger red.
const dangerActionSx = {...actionSx, color: '#b74653', '&:hover': {bgcolor: '#fbeff1', color: '#b74653'}};
// Toolbar buttons that show while rows are selected: 35px, as the toolbar.
const toolbarHeight = {'&&&': {height: 35, minHeight: 35, py: 0}};
const ellipsisSx = {display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap'} as const;

const Index = () => {
    const router = useRouter();

    const [forms, setForms] = useState<FormRecord[]>([]);
    const [search, setSearch] = useState('');
    const [selectedRowIds, setSelectedRowIds] = useState<Set<number>>(new Set());
    const [confirmAction, setConfirmAction] = useState<'archive' | 'delete' | null>(null);
    const [bulkActionLoading, setBulkActionLoading] = useState(false);
    const [fetchForm, setFetchForm] = useState(false);
    const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
    const [sorting, setSorting] = useState<SortingState>([]);

    const [addOpen, setAddOpen] = useState(false);
    const [templateOpen, setTemplateOpen] = useState(false);
    const [editorOpen, setEditorOpen] = useState(false);
    const [archiveOpen, setArchiveOpen] = useState(false);
    const [editingFormId, setEditingFormId] = useState<string | undefined>(undefined);
    const [selectedTemplate, setSelectedTemplate] = useState<FormTemplate | null>(null);

    const fetchForms = useCallback(async () => {
        setFetchForm(true);
        try {
            const res = await api.get('forms/list');
            const formList = Array.isArray(res.data.info) ? res.data.info : [];
            setForms(formList.map(normalizeFormRecord));
        } catch (err) {
            console.error('Failed to fetch forms', err);
        } finally {
            setFetchForm(false);
        }
    }, []);

    useEffect(() => {
        const t = setTimeout(fetchForms, 350);
        return () => clearTimeout(t);
    }, [fetchForms]);

    const visibleForms = useMemo(() => {
        const q = search.trim().toLowerCase();

        return forms.filter((form) => {
            if (!VISIBLE_FORM_STATUSES.has(form.status)) return false;
            if (!q) return true;

            return [
                form.name,
                form.status,
                getAssignedToLabel(form),
                getName(form),
                dayjs((form as any).createdAt ?? (form as any).created_at).format('DD/MM/YYYY'),
            ].some((value) => String(value || '').toLowerCase().includes(q));
        });

    }, [forms, search]);
    const selectedFormIds = useMemo(() => Array.from(selectedRowIds), [selectedRowIds]);

    useEffect(() => {
        setSelectedRowIds((current) => {
            const visibleIds = new Set(visibleForms.map((form) => form.id));
            const next = new Set(Array.from(current).filter((id) => visibleIds.has(id)));

            return next.size === current.size ? current : next;
        });
    }, [visibleForms]);

    const openNewFormEditor = () => {
        setAddOpen(false);
        setTemplateOpen(false);
        setEditingFormId(undefined);
        setSelectedTemplate(null);
        setEditorOpen(true);
    };

    const openTemplateFormEditor = (template: FormTemplate) => {
        setTemplateOpen(false);
        setEditingFormId(undefined);
        setSelectedTemplate(template);
        setEditorOpen(true);
    };

    const handleSaved = () => {
        fetchForms();
    };

    const handleArchiveForms = async () => {
        if (!selectedFormIds.length) return;

        setBulkActionLoading(true);
        try {
            const response = await api.post('forms/archive', {
                form_ids: selectedFormIds.join(','),
            }, {
                skipToast: true,
            } as any);
            toast.success(response.data?.message || `Form${selectedFormIds.length > 1 ? 's' : ''} archived successfully`);
            setSelectedRowIds(new Set());
            await fetchForms();
        } catch (err) {
            console.error('Failed to archive forms', err);
            toast.error(getApiErrorMessage(err, 'Failed to archive forms'));
        } finally {
            setBulkActionLoading(false);
            setConfirmAction(null);
        }
    };

    const handleDeleteForms = async () => {
        if (!selectedFormIds.length) return;

        setBulkActionLoading(true);
        try {
            const response = await api.delete('forms/delete', {
                data: {
                    form_ids: selectedFormIds.join(','),
                },
                skipToast: true,
            } as any);
            toast.success(response.data?.message || `Form${selectedFormIds.length > 1 ? 's' : ''} deleted successfully`);
            setSelectedRowIds(new Set());
            await fetchForms();
        } catch (err) {
            toast.error(getApiErrorMessage(err, 'Failed to delete forms'));
        } finally {
            setBulkActionLoading(false);
            setConfirmAction(null);
        }
    };

    const handleConfirmBulkAction = () => {
        if (confirmAction === 'archive') {
            handleArchiveForms();
            return;
        }

        if (confirmAction === 'delete') {
            handleDeleteForms();
        }
    };

    const openSingleActionConfirm = (action: 'archive' | 'delete', formId: number) => {
        setSelectedRowIds(new Set([formId]));
        setConfirmAction(action);
    };

    const columns = [
        selectColumn(visibleForms, selectedRowIds, setSelectedRowIds),

        formColumnHelper.accessor((row) => (row as any).createdAt ?? (row as any).created_at, {
            id: 'createdAt', meta: {width: 120},
            header: () => 'Date Created',
            enableSorting: true,
            cell: (info) => (info.getValue() ? dayjs(info.getValue()).format('DD/MM/YYYY') : '-'),
        }),

        formColumnHelper.accessor('name', {
            id: 'name',
            header: () => 'Name',
            enableSorting: true,
            cell: ({row}) => (
                <Box component="span" title={row.original.name || ''} sx={{...ellipsisSx, fontWeight: 500, maxWidth: {xs: 140, sm: 240, md: 280}}}>
                    {row.original.name || '-'}
                </Box>
            ),
        }),

        formColumnHelper.accessor('status', {
            id: 'status', meta: {width: 120},
            header: () => 'Status',
            enableSorting: true,
            cell: (info) => statusPill(info.getValue()),
        }),

        formColumnHelper.accessor('entries', {
            id: 'entries', meta: {width: 90},
            header: () => 'Entries',
            enableSorting: true,
            cell: (info) => info.getValue() ?? 0,
        }),

        formColumnHelper.accessor('views', {
            id: 'views', meta: {width: 90},
            header: () => 'Views',
            enableSorting: true,
            cell: (info) => info.getValue() ?? 0,
        }),

        formColumnHelper.accessor((row) => getAssignedToLabel(row), {
            id: 'assignedTo', meta: {width: 170},
            header: () => 'Assigned to',
            enableSorting: true,
            cell: (info) => info.getValue(),
        }),

        formColumnHelper.accessor((row) => getName(row), {
            id: 'created_by',
            header: () => 'Created by',
            enableSorting: true,
            cell: ({row}) => {
                const user = row.original.created_by;
                const name = getFormUserName(user);
                const trade = getFormUserTradeName(user);
                return (
                    // client's .demo-person: 30px avatar, name with a grey second line
                    <Stack direction="row" alignItems="center" gap="12px" sx={{minWidth: 0}}>
                        <Avatar src={getFormUserImage(user)} alt={name} sx={{width: 30, height: 30, m: '0 !important'}}/>
                        <Box sx={{minWidth: 0, ml: '0 !important'}}>
                            <Box component="span" sx={{...ellipsisSx, maxWidth: 190}}>{name}</Box>
                            <Box component="span" sx={{...ellipsisSx, ...subLineSx, maxWidth: 190}}>{trade}</Box>
                        </Box>
                    </Stack>
                );
            },
        }),

        formColumnHelper.display({
            id: 'actions',
            header: 'Actions',
            meta: {width: 100},
            cell: ({row}) => {
                const item = row.original;

                return (
                    <Stack direction="row" alignItems="center" gap="6px">
                        <Tooltip title="Archive">
                            <IconButton aria-label={`Archive ${item.name || 'form'}`} onClick={() => openSingleActionConfirm('archive', item.id)} sx={actionSx}>
                                <IconArchive size={16}/>
                            </IconButton>
                        </Tooltip>
                        <Tooltip title="Delete">
                            <IconButton aria-label={`Delete ${item.name || 'form'}`} onClick={() => openSingleActionConfirm('delete', item.id)} sx={dangerActionSx}>
                                <IconTrash size={16}/>
                            </IconButton>
                        </Tooltip>
                    </Stack>
                );
            },
        }),
    ];

    const table = useReactTable({
        data: visibleForms,
        columns,
        state: {columnFilters, sorting},
        onSortingChange: setSorting,
        onColumnFiltersChange: setColumnFilters,
        getCoreRowModel: getCoreRowModel(),
        getFilteredRowModel: getFilteredRowModel(),
        getSortedRowModel: getSortedRowModel(),
        getPaginationRowModel: getPaginationRowModel(),
        initialState: {
            pagination: {
                pageSize: 500,
            },
        },
    });

    useEffect(() => {
        table.setPageIndex(0);
    }, [search, table]);

    const count = selectedRowIds.size;

    return (
        <PermissionGuard permission="Forms">
            <Box sx={{height: 'calc(100vh - var(--page-offset, 100px))', display: 'flex', flexDirection: 'column'}}>
                {/* Toolbar: search (Archive and Delete while rows are selected); Archived forms and Add new on the right */}
                <Stack direction={{xs: 'column', sm: 'row'}} alignItems={{xs: 'stretch', sm: 'center'}} justifyContent="space-between" gap={1} sx={toolbarRowSx}>
                    <Stack direction="row" alignItems="center" gap="7px" flexWrap="wrap">
                        <SearchField iconStart placeholder="Search..." value={search} onChange={setSearch} sx={toolbarSearchSx}/>
                        {count > 0 && (
                            <>
                                <Button variant="outlined" startIcon={<IconArchive size={16}/>} onClick={() => setConfirmAction('archive')} sx={[modalOutlinedBtnSx, toolbarHeight]}>
                                    Archive {count}
                                </Button>
                                <Button variant="outlined" startIcon={<IconTrash size={16}/>} onClick={() => setConfirmAction('delete')} sx={[modalDangerBtnSx, toolbarHeight]}>
                                    Delete {count}
                                </Button>
                            </>
                        )}
                    </Stack>
                    {count === 0 && (
                        <Stack direction="row" alignItems="center" justifyContent="end" gap="7px">
                            {/* Archived forms opens straight from the toolbar (one click, no ⋮ menu) */}
                            <Button variant="outlined" startIcon={<IconArchive size={16}/>} onClick={() => setArchiveOpen(true)} sx={toolbarButtonSx}>
                                Archived
                            </Button>
                            <Button variant="contained" startIcon={<IconPlus size={16}/>} onClick={() => setAddOpen(true)} sx={toolbarButtonSx}>
                                Add new
                            </Button>
                        </Stack>
                    )}
                </Stack>

                <Divider/>

                <Box
                    sx={{
                        display: 'flex',
                        flexDirection: 'column',
                        flex: 1,
                        minHeight: 130,
                        '& .MuiTableCell-root': {px: '12px'},
                        // the heading row stays 47px (the client's): the header checkbox is not the global 34px one
                        '&& thead .header-checkbox': {height: 'auto !important', width: 'auto !important', p: '0 !important'},
                        // all columns keep their room; on a narrow screen the table scrolls sideways (Actions stays pinned)
                        '& table': {minWidth: 1050},
                        ...tableHeadSx,
                    }}
                >
                    <InventoryTable
                        table={table}
                        loading={fetchForm}
                        rowCount={visibleForms.length}
                        onRowClick={(form: FormRecord) => router.push(`/apps/forms/${form.id}`)}
                    />
                </Box>
            </Box>

            <AddFormDialogComponent
                open={addOpen}
                onClose={() => setAddOpen(false)}
                onScratch={openNewFormEditor}
                onTemplate={() => {
                    setAddOpen(false);
                    setTemplateOpen(true);
                }}
            />

            <TemplateLibraryDialogComponent
                open={templateOpen}
                onClose={() => setTemplateOpen(false)}
                onScratch={openNewFormEditor}
                onSelected={openTemplateFormEditor}
            />

            <FormBuilderComponent
                open={editorOpen}
                onClose={() => setEditorOpen(false)}
                formId={editingFormId}
                initialTemplate={selectedTemplate}
                onSaved={handleSaved}
            />

            <ArchiveFormsDrawer
                open={archiveOpen}
                onClose={() => setArchiveOpen(false)}
                onUpdated={fetchForms}
            />

            <ConfirmModal
                open={Boolean(confirmAction)}
                title={confirmAction === 'delete' ? (count > 1 ? 'Delete forms' : 'Delete form') : (count > 1 ? 'Archive forms' : 'Archive form')}
                confirmLabel={confirmAction === 'delete' ? 'Delete' : 'Archive'}
                confirmColor={confirmAction === 'delete' ? 'error' : 'primary'}
                busy={bulkActionLoading}
                onClose={() => setConfirmAction(null)}
                onConfirm={handleConfirmBulkAction}
                message={confirmAction === 'delete'
                    ? `Are you sure you want to permanently delete ${count} form${count > 1 ? 's' : ''}? This action cannot be undone.`
                    : `Are you sure you want to archive ${count} form${count > 1 ? 's' : ''}?`}
            />
        </PermissionGuard>
    );
};

export default Index;
