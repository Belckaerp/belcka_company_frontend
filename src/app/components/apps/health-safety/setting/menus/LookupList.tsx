'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
    Box,
    Button,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    Divider,
    Drawer,
    IconButton,
    InputAdornment,
    ListItemIcon,
    Menu,
    MenuItem,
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
import {
    IconArrowLeft,
    IconDotsVertical,
    IconEdit,
    IconPlus,
    IconSearch,
    IconTrash,
} from '@tabler/icons-react';
import {
    createColumnHelper,
    getCoreRowModel,
    getPaginationRowModel,
    getSortedRowModel,
    SortingState,
    useReactTable,
} from '@tanstack/react-table';
import Image from 'next/image';
import toast from 'react-hot-toast';
import api from '@/utils/axios';
import { flexRender } from '@/utils/flexRender';
import CustomCheckbox from '@/app/components/forms/theme-elements/CustomCheckbox';
import CustomTextField from '@/app/components/forms/theme-elements/CustomTextField';
import SkeletonLoader from '@/app/components/SkeletonLoader';
import TablePaginationFooter from '@/app/components/common/TablePaginationFooter';

/**
 * Health & Safety option lists (hazards, incident types, threat levels), laid out like the other list
 * pages (e.g. Trade Categories): search, a menu with Add, a table with Name and Actions, and the paging
 * footer. Add and edit open a drawer; delete asks first. Each list only differs by its names and APIs.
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

const columnHelper = createColumnHelper<Item>();

export default function LookupList({ companyId, config }: { companyId: number; config: LookupListConfig }) {
    const { singular, plural, listUrl, storeUrl, idKey, deleteUrl } = config;
    const lower = singular.toLowerCase();

    const [items, setItems] = useState<Item[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [sorting, setSorting] = useState<SortingState>([]);
    const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
    const [hoveredRow, setHoveredRow] = useState<number | null>(null);
    const [menuAnchor, setMenuAnchor] = useState<null | HTMLElement>(null);

    // Add / edit drawer
    const [drawerOpen, setDrawerOpen] = useState(false);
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
        setDrawerOpen(true);
    };

    const openEdit = (item: Item) => {
        setEditId(item.id);
        setTitleInput(item.title);
        setTitleError('');
        setDrawerOpen(true);
    };

    const closeDrawer = () => {
        if (saving) return;
        setDrawerOpen(false);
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
                setDrawerOpen(false);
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
                <CustomCheckbox
                    className="header-checkbox"
                    checked={filtered.length > 0 && filtered.every((i) => selectedIds.has(i.id))}
                    indeterminate={selectedIds.size > 0 && !filtered.every((i) => selectedIds.has(i.id))}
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
                    <Stack direction="row" alignItems="center" sx={{ pl: 1 }}>
                        <CustomCheckbox
                            checked={checked}
                            onChange={() => {
                                const next = new Set(selectedIds);
                                if (checked) next.delete(item.id);
                                else next.add(item.id);
                                setSelectedIds(next);
                            }}
                            sx={{
                                opacity: visible ? 1 : 0,
                                pointerEvents: visible ? 'auto' : 'none',
                                transition: 'opacity 0.2s ease',
                            }}
                        />
                    </Stack>
                );
            },
        }),
        columnHelper.accessor('title', {
            id: 'name',
            header: () => (
                <Typography variant="subtitle2" fontWeight="inherit">
                    Name
                </Typography>
            ),
            enableSorting: true,
            cell: ({ row }) => <Typography className="f-14">{row.original.title || '-'}</Typography>,
        }),
        columnHelper.display({
            id: 'actions',
            header: 'Actions',
            cell: ({ row }) => (
                <Stack direction="row" spacing={0.5}>
                    <Tooltip title="Edit">
                        <IconButton color="primary" onClick={() => openEdit(row.original)}>
                            <IconEdit size={18} />
                        </IconButton>
                    </Tooltip>
                    <Tooltip title="Delete">
                        <IconButton color="error" onClick={() => setDeleteIds([row.original.id])}>
                            <IconTrash size={18} />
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
        initialState: { pagination: { pageIndex: 0, pageSize: 50 } },
        autoResetPageIndex: true,
    });

    const simpleColumns = columns.map((c) => ({ name: c.id ?? '', width: 'auto' }));

    return (
        <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0, flex: 1 }}>
            {/* Toolbar */}
            <Stack
                mt={2}
                mx={2}
                mb={2}
                direction={{ xs: 'column', sm: 'row' }}
                justifyContent="space-between"
                alignItems={{ xs: 'stretch', sm: 'center' }}
                spacing={1}
            >
                <TextField
                    size="small"
                    placeholder="Search..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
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
                <Stack direction="row" alignItems="center" justifyContent="flex-end" spacing={1}>
                    {selectedIds.size > 0 && (
                        <Button
                            variant="outlined"
                            color="error"
                            startIcon={<IconTrash width={18} />}
                            onClick={() => setDeleteIds(Array.from(selectedIds))}
                        >
                            Remove
                        </Button>
                    )}
                    <IconButton onClick={(e) => setMenuAnchor(e.currentTarget)}>
                        <IconDotsVertical width={18} />
                    </IconButton>
                    <Menu anchorEl={menuAnchor} open={Boolean(menuAnchor)} onClose={() => setMenuAnchor(null)}>
                        <MenuItem
                            onClick={() => {
                                setMenuAnchor(null);
                                openAdd();
                            }}
                        >
                            <ListItemIcon>
                                <IconPlus width={18} />
                            </ListItemIcon>
                            Add {singular}
                        </MenuItem>
                    </Menu>
                </Stack>
            </Stack>
            <Divider />

            {/* Table */}
            <Box sx={{ flex: 1, minHeight: 0, overflow: 'auto' }}>
                <TableContainer>
                    <Table stickyHeader aria-label={`${plural} table`}>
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
                                                    py: 1,
                                                    width:
                                                        header.column.id === 'actions'
                                                            ? 120
                                                            : header.column.id === 'select'
                                                              ? 30
                                                              : 'auto',
                                                }}
                                            >
                                                <Box
                                                    onClick={header.column.getToggleSortingHandler()}
                                                    sx={{
                                                        display: 'flex',
                                                        cursor: sortable ? 'pointer' : 'default',
                                                        '&:hover': sortable ? { color: '#888' } : undefined,
                                                        '&:hover .hoverIcon': { opacity: 1 },
                                                    }}
                                                >
                                                    <Typography variant="subtitle2" component="div">
                                                        {flexRender(header.column.columnDef.header, header.getContext())}
                                                    </Typography>
                                                    {sortable && (
                                                        <Box
                                                            component="span"
                                                            className="hoverIcon"
                                                            ml={0.5}
                                                            sx={{
                                                                opacity: sorted ? 1 : 0,
                                                                transition: 'opacity 0.2s',
                                                                fontSize: '0.9rem',
                                                                color: sorted ? '#000' : '#888',
                                                            }}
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
                                    <TableCell colSpan={columns.length}>
                                        <Box
                                            sx={{
                                                display: 'flex',
                                                flexDirection: 'column',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                gap: 1,
                                                height: 'calc(50vh - 100px)',
                                            }}
                                        >
                                            <Image src="/images/no-data.png" alt="No data" width={200} height={200} />
                                            {search && (
                                                <Typography variant="body2" color="text.secondary">
                                                    No {plural.toLowerCase()} match &quot;{search}&quot;
                                                </Typography>
                                            )}
                                        </Box>
                                    </TableCell>
                                </TableRow>
                            ) : (
                                table.getRowModel().rows.map((row) => (
                                    <TableRow
                                        key={row.id}
                                        hover
                                        onMouseEnter={() => setHoveredRow(row.original.id)}
                                        onMouseLeave={() => setHoveredRow(null)}
                                    >
                                        {row.getVisibleCells().map((cell) => (
                                            <TableCell key={cell.id} sx={{ padding: '8px 10px' }}>
                                                {flexRender(cell.column.columnDef.cell, cell.getContext())}
                                            </TableCell>
                                        ))}
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </TableContainer>
                {filtered.length > 0 && <Divider />}
            </Box>
            <Divider />
            <TablePaginationFooter table={table} totalRows={filtered.length} selectedCount={selectedIds.size} />

            {/* Add / edit drawer */}
            <Drawer
                anchor="right"
                open={drawerOpen}
                onClose={closeDrawer}
                sx={{ '& .MuiDrawer-paper': { width: { xs: '100%', sm: 350 }, p: 2 } }}
            >
                <Box component="form" onSubmit={handleSave} sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
                    <Box display="flex" alignItems="center" gap={0.5}>
                        <IconButton size="small" onClick={closeDrawer}>
                            <IconArrowLeft size={18} />
                        </IconButton>
                        <Typography variant="h6">{editId ? `Edit ${lower}` : `Add ${lower}`}</Typography>
                    </Box>

                    <Typography variant="body2" mt={2} mb={0.5}>
                        Name
                    </Typography>
                    <CustomTextField
                        autoFocus
                        fullWidth
                        placeholder={`Enter ${lower} name...`}
                        value={titleInput}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                            setTitleInput(e.target.value);
                            setTitleError('');
                        }}
                        error={!!titleError}
                        helperText={titleError}
                    />

                    <Box sx={{ display: 'flex', gap: 1.5, mt: 3 }}>
                        <Button type="submit" variant="contained" disabled={saving || !titleInput.trim()}>
                            {saving ? 'Saving...' : 'Save'}
                        </Button>
                        <Button color="inherit" variant="outlined" onClick={closeDrawer} disabled={saving}>
                            Close
                        </Button>
                    </Box>
                </Box>
            </Drawer>

            {/* Delete confirmation */}
            <Dialog open={deleteIds.length > 0} onClose={() => !deleting && setDeleteIds([])} maxWidth="xs" fullWidth>
                <DialogTitle>Delete {deleteIds.length > 1 ? plural.toLowerCase() : lower}</DialogTitle>
                <DialogContent>
                    <Typography color="textSecondary">
                        {deleteIds.length > 1
                            ? `Are you sure you want to delete ${deleteIds.length} ${plural.toLowerCase()}?`
                            : `Are you sure you want to delete "${items.find((i) => i.id === deleteIds[0])?.title ?? ''}"?`}
                    </Typography>
                </DialogContent>
                <DialogActions>
                    <Button color="inherit" variant="outlined" onClick={() => setDeleteIds([])} disabled={deleting}>
                        Cancel
                    </Button>
                    <Button color="error" variant="contained" onClick={handleDelete} disabled={deleting}>
                        {deleting ? 'Deleting...' : 'Delete'}
                    </Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
}
