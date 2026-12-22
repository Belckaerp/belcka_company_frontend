'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
    Box,
    Button,
    IconButton,
    Stack,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    TextField,
    Tooltip,
    Typography,
} from '@mui/material';
import { IconPencil, IconPlus, IconTrash } from '@tabler/icons-react';
import {
    createColumnHelper,
    getCoreRowModel,
    getPaginationRowModel,
    getSortedRowModel,
    SortingState,
    useReactTable,
} from '@tanstack/react-table';
import toast from 'react-hot-toast';
import api from '@/utils/axios';
import { flexRender } from '@/utils/flexRender';
import CustomCheckbox from '@/app/components/forms/theme-elements/CustomCheckbox';
import SkeletonLoader from '@/app/components/SkeletonLoader';
import TablePaginationFooter from '@/app/components/common/TablePaginationFooter';
import SearchField from '@/app/components/apps/surveys/shared/SearchField';
import {
    ConfirmModal,
    ModalShell,
    modalDangerBtnSx,
    modalOutlinedBtnSx,
    modalPrimaryBtnSx,
} from '@/app/components/apps/surveys/shared/FormModal';

/**
 * Health & Safety option lists (hazards, incident types, threat levels) in the client's design
 * (Health and Safety › Settings): a heading with the Add button, the list tabs, a search toolbar, a table with
 * Name and Actions, and the paging footer. Add and edit open a centred modal; delete (the row's bin, or Remove for the
 * selected rows) asks first. Each list only differs by its names and APIs.
 */

export type LookupListConfig = {
    /** "Hazard" */
    singular: string;
    /** "Hazards" */
    plural: string;
    listUrl: string;
    storeUrl: string;
    /** Body key that tells the store endpoint which item to update, e.g. "hazard_id". */
    idKey: string;
    deleteUrl: (id: number) => string;
};

type Item = { id: number; title: string };

const LINE = '#e0e3e6';
const MUTED = '#777e89';
const TEXT = '#11142d';

// Heading of the settings card (client's .hs-register-header): 17px 19px, title 1.25rem 600, grey line under it.
const headerSx = {
    p: '17px 19px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '12px',
    flexWrap: 'wrap',
    borderBottom: `1px solid ${LINE}`,
    flexShrink: 0,
};
// Search toolbar (client's .hr-toolbar): 57px, 10px 15px; search box 260px wide, 36px high, 9px corners.
const toolbarSx = {
    display: 'flex',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '8px',
    minHeight: 57,
    p: '10px 15px',
    borderBottom: `1px solid ${LINE}`,
    flexShrink: 0,
};
const searchSx = {
    width: { xs: '100%', sm: 260 },
    '& .MuiInputBase-root': { height: 36, pl: '10px', borderRadius: '9px' },
    '&& .MuiOutlinedInput-notchedOutline': { borderColor: LINE },
    '&& .MuiInputBase-input': { fontSize: '14px', lineHeight: 1.5, letterSpacing: 'normal', py: '6px', px: '2px' },
    '&& .MuiInputBase-input::placeholder': { color: '#a2a5aa', opacity: 1 },
};
// Table (client's HrTable): grey 47px heading row, 55px rows, .85rem text, names bold.
const tableSx = {
    // global.css makes body rows 61px unless the table says otherwise
    '--table-row-height': '55px',
    '&& .MuiCheckbox-root': { p: '0 !important' },
    '& th': {
        bgcolor: '#f3f5f6',
        height: 47,
        p: '8px 17px 8px 12px',
        fontSize: '0.83rem',
        fontWeight: 600,
        letterSpacing: 'normal',
        color: TEXT,
        borderBottom: `1px solid ${LINE}`,
        whiteSpace: 'nowrap',
    },
    '& td': {
        height: 55,
        p: '7px 12px',
        fontSize: '0.85rem',
        color: TEXT,
        borderBottom: `1px solid ${LINE}`,
    },
};
// Row action (client's .icon-button): 40px round, dark 16px icon.
const iconBtnSx = { width: 40, height: 40, p: 0, color: TEXT, '&:hover': { bgcolor: 'primary.light', color: 'primary.main' } };
// Delete next to it: same size, red icon, light red on hover (client's danger colours).
const deleteBtnSx = { ...iconBtnSx, color: '#b74653', '&:hover': { bgcolor: '#fbeff1', color: '#b74653' } };
// Modal field (client's .hr-form label + input): label .85rem 500, input 40px with 7px corners.
const fieldLabelSx = { fontSize: '0.85rem !important', fontWeight: '500 !important', color: TEXT, lineHeight: 1.5, mb: '0 !important' };
const fieldSx = {
    '&& .MuiOutlinedInput-root': { height: 40, borderRadius: '7px', bgcolor: 'transparent' },
    '&& .MuiOutlinedInput-notchedOutline': { borderColor: '#dce0e4' },
    '&& .MuiOutlinedInput-root.Mui-focused .MuiOutlinedInput-notchedOutline': { borderWidth: '1px', borderColor: 'primary.main' },
    '&& .MuiInputBase-input': { fontSize: '0.85rem', letterSpacing: 'normal', p: '7px 10px' },
};

// Disabled blue button (client's .button.primary:disabled): the same blue, faded, white text.
const disabledPrimarySx = { '&.Mui-disabled': { bgcolor: 'primary.main', color: '#fff', opacity: 0.4 } };

const columnHelper = createColumnHelper<Item>();

type Props = {
    companyId: number;
    config: LookupListConfig;
    /** The settings heading and the list tabs, drawn above the search (Health and Safety › Settings). */
    title?: string;
    subtitle?: string;
    tabs?: React.ReactNode;
};

export default function LookupList({ companyId, config, title, subtitle, tabs }: Props) {
    const { singular, plural, listUrl, storeUrl, idKey, deleteUrl } = config;
    const lower = singular.toLowerCase();

    const [items, setItems] = useState<Item[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [sorting, setSorting] = useState<SortingState>([]);
    const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
    const [hoveredRow, setHoveredRow] = useState<number | null>(null);

    // Add / edit modal
    const [editorOpen, setEditorOpen] = useState(false);
    const [editId, setEditId] = useState<number | undefined>(undefined);
    const [titleInput, setTitleInput] = useState('');
    const [titleError, setTitleError] = useState('');
    const [saving, setSaving] = useState(false);

    // Delete confirmation (one row or the selected rows)
    const [deleteIds, setDeleteIds] = useState<number[]>([]);
    const [deleting, setDeleting] = useState(false);

    const fetchItems = async () => {
        try {
            const response = await api.get(listUrl, { params: { company_id: companyId } });
            if (response.data?.IsSuccess) {
                setItems(
                    (response.data.info || []).map((item: any) => ({
                        id: item.id,
                        title: item.title || item.name || '',
                    })),
                );
            }
        } catch (error) {
            console.error(`Error fetching ${plural.toLowerCase()}:`, error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (companyId) fetchItems();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [companyId]);

    const filtered = useMemo(
        () => items.filter((i) => i.title.toLowerCase().includes(search.trim().toLowerCase())),
        [items, search],
    );

    const openAdd = () => {
        setEditId(undefined);
        setTitleInput('');
        setTitleError('');
        setEditorOpen(true);
    };

    const openEdit = (item: Item) => {
        setEditId(item.id);
        setTitleInput(item.title);
        setTitleError('');
        setEditorOpen(true);
    };

    const closeEditor = () => {
        if (saving) return;
        setEditorOpen(false);
    };

    const handleSave = async (e?: React.FormEvent) => {
        e?.preventDefault();
        const title = titleInput.trim();
        if (!title) {
            setTitleError(`${singular} name is required`);
            return;
        }
        if (items.some((i) => i.id !== editId && i.title.trim().toLowerCase() === title.toLowerCase())) {
            setTitleError(`"${title}" already exists`);
            return;
        }
        setSaving(true);
        try {
            const payload: Record<string, unknown> = { title, company_id: companyId };
            if (editId) payload[idKey] = editId;
            const response = await api.post(storeUrl, payload);
            if (response.data?.IsSuccess) {
                toast.success(response.data.message);
                setEditorOpen(false);
                fetchItems();
            } else {
                toast.error(response.data?.message || 'Failed to save');
            }
        } catch {
            // the API interceptor shows the error
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async () => {
        if (deleteIds.length === 0) return;
        setDeleting(true);
        try {
            const results = await Promise.all(deleteIds.map((id) => api.delete(deleteUrl(id)).catch(() => null)));
            const failed = results.filter((r) => !r?.data?.IsSuccess).length;
            if (failed === 0) {
                toast.success(
                    deleteIds.length === 1
                        ? results[0]?.data?.message || `${singular} deleted`
                        : `${deleteIds.length} ${plural.toLowerCase()} deleted`,
                );
            } else {
                toast.error(`${failed} of ${deleteIds.length} could not be deleted`);
            }
            setSelectedIds(new Set());
            setDeleteIds([]);
            fetchItems();
        } finally {
            setDeleting(false);
        }
    };

    const columns = [
        columnHelper.display({
            id: 'select',
            header: () => (
                // no .header-checkbox: its 34px height would make the heading row taller than the client's 47px
                <CustomCheckbox
                    checked={filtered.length > 0 && filtered.every((i) => selectedIds.has(i.id))}
                    indeterminate={selectedIds.size > 0 && !filtered.every((i) => selectedIds.has(i.id))}
                    sx={{ p: 0 }}
                    onChange={(e) =>
                        setSelectedIds(e.target.checked ? new Set(filtered.map((i) => i.id)) : new Set())
                    }
                />
            ),
            cell: ({ row }) => {
                const item = row.original;
                const checked = selectedIds.has(item.id);
                const visible = checked || hoveredRow === item.id;
                return (
                    <CustomCheckbox
                        checked={checked}
                        onClick={(e: React.MouseEvent) => e.stopPropagation()}
                        onChange={() => {
                            const next = new Set(selectedIds);
                            if (checked) next.delete(item.id);
                            else next.add(item.id);
                            setSelectedIds(next);
                        }}
                        sx={{
                            p: 0,
                            opacity: visible ? 1 : 0,
                            pointerEvents: visible ? 'auto' : 'none',
                            transition: 'opacity 0.2s ease',
                        }}
                    />
                );
            },
        }),
        columnHelper.accessor('title', {
            id: 'name',
            header: 'Name',
            enableSorting: true,
            cell: ({ row }) => (
                <Box component="strong" sx={{ fontWeight: '700 !important' }}>
                    {row.original.title || '-'}
                </Box>
            ),
        }),
        columnHelper.display({
            id: 'actions',
            header: 'Actions',
            cell: ({ row }) => (
                // a click here never opens the row
                <Stack direction="row" alignItems="center" onClick={(e) => e.stopPropagation()}>
                    <Tooltip title="Edit">
                        <IconButton aria-label={`Edit ${row.original.title}`} onClick={() => openEdit(row.original)} sx={iconBtnSx}>
                            <IconPencil size={16} />
                        </IconButton>
                    </Tooltip>
                    {/* Delete straight from the row (one click less than a ⋮ menu); it still asks first */}
                    <Tooltip title="Delete">
                        <IconButton aria-label={`Delete ${row.original.title}`} onClick={() => setDeleteIds([row.original.id])} sx={deleteBtnSx}>
                            <IconTrash size={16} />
                        </IconButton>
                    </Tooltip>
                </Stack>
            ),
        }),
    ];

    const table = useReactTable({
        data: filtered,
        columns,
        state: { sorting },
        onSortingChange: setSorting,
        getCoreRowModel: getCoreRowModel(),
        getSortedRowModel: getSortedRowModel(),
        getPaginationRowModel: getPaginationRowModel(),
        initialState: { pagination: { pageIndex: 0, pageSize: 500 } },
        autoResetPageIndex: true,
    });

    const simpleColumns = columns.map((c) => ({ name: c.id ?? '', width: 'auto' }));

    return (
        <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0, flex: 1 }}>
            {/* Heading with the Add button */}
            <Box sx={headerSx}>
                <Box>
                    <Typography
                        component="h2"
                        sx={{ m: '0 0 7px', fontSize: '1.25rem', lineHeight: 1.5, fontWeight: 600, letterSpacing: '-0.25px', color: TEXT }}
                    >
                        {title ?? plural}
                    </Typography>
                    {subtitle && <Typography sx={{ m: 0, fontSize: '0.8rem', lineHeight: 1.5, color: MUTED }}>{subtitle}</Typography>}
                </Box>
                <Button variant="contained" startIcon={<IconPlus size={17} />} onClick={openAdd} sx={modalPrimaryBtnSx}>
                    Add {lower}
                </Button>
            </Box>

            {tabs}

            {/* Search, and Remove while rows are selected */}
            <Box sx={toolbarSx}>
                <SearchField iconStart placeholder={`Search ${plural.toLowerCase()}`} value={search} onChange={setSearch} sx={searchSx} />
                {selectedIds.size > 0 && (
                    <Button
                        variant="outlined"
                        startIcon={<IconTrash size={16} />}
                        onClick={() => setDeleteIds(Array.from(selectedIds))}
                        // red outlined (client's .hr-danger-button), as tall as the search box
                        sx={[modalDangerBtnSx, { '&&&': { height: 36, minHeight: 36, py: 0 } }]}
                    >
                        Remove {selectedIds.size}
                    </Button>
                )}
            </Box>

            {/* Table */}
            <TableContainer sx={{ flex: 1, minHeight: 0, overflow: 'auto' }}>
                <Table stickyHeader aria-label={`${plural} table`} sx={tableSx}>
                    <TableHead>
                        {table.getHeaderGroups().map((headerGroup) => (
                            <TableRow key={headerGroup.id}>
                                {headerGroup.headers.map((header) => {
                                    const sorted = header.column.getIsSorted();
                                    const sortable = header.column.getCanSort();
                                    return (
                                        <TableCell
                                            key={header.id}
                                            sx={{
                                                width: header.column.id === 'actions' ? 120 : header.column.id === 'select' ? 44 : 'auto',
                                                ...(header.column.id === 'select' && { '&&': { pr: 0 } }),
                                            }}
                                        >
                                            <Box
                                                onClick={header.column.getToggleSortingHandler()}
                                                sx={{
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    cursor: sortable ? 'pointer' : 'default',
                                                    '&:hover .hoverIcon': { opacity: 1 },
                                                }}
                                            >
                                                {flexRender(header.column.columnDef.header, header.getContext())}
                                                {sortable && (
                                                    <Box
                                                        component="span"
                                                        className="hoverIcon"
                                                        ml={0.5}
                                                        sx={{ opacity: sorted ? 1 : 0, transition: 'opacity 0.2s', color: sorted ? TEXT : MUTED }}
                                                    >
                                                        {sorted === 'desc' ? '↓' : '↑'}
                                                    </Box>
                                                )}
                                            </Box>
                                        </TableCell>
                                    );
                                })}
                            </TableRow>
                        ))}
                    </TableHead>
                    <TableBody>
                        {loading ? (
                            <SkeletonLoader columns={simpleColumns} rowCount={3} />
                        ) : filtered.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={columns.length} sx={{ '&&': { height: 120, textAlign: 'center', color: MUTED } }}>
                                    {search ? `No ${plural.toLowerCase()} match “${search.trim()}”.` : `No ${plural.toLowerCase()} yet.`}
                                </TableCell>
                            </TableRow>
                        ) : (
                            table.getRowModel().rows.map((row) => (
                                <TableRow
                                    key={row.id}
                                    hover
                                    // the client's rows open the editor
                                    onClick={() => openEdit(row.original)}
                                    onMouseEnter={() => setHoveredRow(row.original.id)}
                                    onMouseLeave={() => setHoveredRow(null)}
                                    sx={{ cursor: 'pointer' }}
                                >
                                    {row.getVisibleCells().map((cell) => (
                                        <TableCell key={cell.id} sx={cell.column.id === 'select' ? { '&&': { pr: 0 } } : undefined}>
                                            {flexRender(cell.column.columnDef.cell, cell.getContext())}
                                        </TableCell>
                                    ))}
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </TableContainer>
            <Box sx={{ borderTop: `1px solid ${LINE}`, flexShrink: 0 }}>
                <TablePaginationFooter table={table} totalRows={filtered.length} selectedCount={selectedIds.size} />
            </Box>

            {/* Add / edit modal (client's .hr-modal) */}
            <ModalShell
                open={editorOpen}
                title={editId ? `Edit ${lower}` : `Add ${lower}`}
                onClose={closeEditor}
                onSubmit={handleSave}
                busy={saving}
                footer={
                    <>
                        <Button variant="outlined" onClick={closeEditor} disabled={saving} sx={[modalOutlinedBtnSx, { '&&&': { py: '8px' } }]}>
                            Cancel
                        </Button>
                        <Button type="submit" variant="contained" disabled={saving || !titleInput.trim()} sx={[modalPrimaryBtnSx, disabledPrimarySx]}>
                            {saving ? 'Saving...' : 'Save changes'}
                        </Button>
                    </>
                }
            >
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <Typography component="label" htmlFor="lookup-name" sx={fieldLabelSx}>
                        Name
                    </Typography>
                    <TextField
                        id="lookup-name"
                        autoFocus
                        fullWidth
                        value={titleInput}
                        onChange={(e) => {
                            setTitleInput(e.target.value);
                            setTitleError('');
                        }}
                        error={!!titleError}
                        helperText={titleError || undefined}
                        sx={fieldSx}
                    />
                </Box>
            </ModalShell>

            {/* Delete confirmation */}
            <ConfirmModal
                open={deleteIds.length > 0}
                title={`Delete ${deleteIds.length > 1 ? plural.toLowerCase() : lower}`}
                confirmLabel="Delete"
                busy={deleting}
                onClose={() => setDeleteIds([])}
                onConfirm={handleDelete}
                message={
                    deleteIds.length > 1
                        ? `Are you sure you want to delete ${deleteIds.length} ${plural.toLowerCase()}?`
                        : `Are you sure you want to delete "${items.find((i) => i.id === deleteIds[0])?.title ?? ''}"?`
                }
            />
        </Box>
    );
}
