'use client';

import React, { useState, useEffect } from 'react';
import {
    Box,
    Button,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    Divider,
    IconButton,
    InputAdornment,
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
    IconEdit,
    IconFirstAidKit,
    IconPlus,
    IconSearch,
    IconTrash,
    IconX,
} from '@tabler/icons-react';
import toast from 'react-hot-toast';
import api from '@/utils/axios';
import CustomTextField from '@/app/components/forms/theme-elements/CustomTextField';

interface IncidentType {
    id: number;
    title: string;
    enabled: boolean;
}

interface Props {
    companyId: number;
}

const IncidentTypeList: React.FC<Props> = ({ companyId }) => {
    const [items, setItems] = useState<IncidentType[]>([]);
    const [searchQuery, setSearchQuery] = useState('');

    // Add/Edit dialog
    const [dialogOpen, setDialogOpen] = useState(false);
    const [selectedId, setSelectedId] = useState<number | undefined>(undefined);
    const [titleInput, setTitleInput] = useState('');
    const [titleError, setTitleError] = useState('');
    const [saving, setSaving] = useState(false);

    // Delete dialog
    const [deleteTargetId, setDeleteTargetId] = useState<number | undefined>(undefined);
    const [openDeleteModal, setOpenDeleteModal] = useState(false);
    const [deleting, setDeleting] = useState(false);

    // Fetch
    const fetchData = async () => {
        try {
            const response = await api.get('/incident-types/get', {
                params: { company_id: companyId }
            });
            if (response.data?.IsSuccess) {
                const transformed: IncidentType[] = response.data.info.map((item: any) => ({
                    id: item.id,
                    title: item.title || item.name || '',
                    enabled: Boolean(item.status),
                }));
                setItems(transformed);
            }
        } catch (error) {
            console.error('Error fetching incident types:', error);
        }
    };

    useEffect(() => {
        if (companyId) {
            fetchData();
        }
    }, [companyId]);

    // Dialog controls
    const openAddDialog = () => {
        setSelectedId(undefined);
        setTitleInput('');
        setTitleError('');
        setDialogOpen(true);
    };

    const openEditDialog = (item: IncidentType) => {
        setSelectedId(item.id);
        setTitleInput(item.title);
        setTitleError('');
        setDialogOpen(true);
    };

    const closeDialog = () => {
        setDialogOpen(false);
        setTitleInput('');
        setTitleError('');
        setSelectedId(undefined);
    };

    // Save (Add + Edit)
    const handleSave = async () => {
        if (!titleInput.trim()) {
            setTitleError('Incident type title is required');
            return;
        }

        setSaving(true);

        try {
            const payload: any = {
                title: titleInput.trim(),
                company_id: companyId
            };

            // Edit case
            if (selectedId) {
                payload.incident_type_id = selectedId;
            }

            const response = await api.post('/store-incident-types', payload);

            if (response.data?.IsSuccess) {
                toast.success(response.data.message);
                closeDialog();
                fetchData();
            } else {
                toast.error(response.data?.message || 'Failed to save');
            }
        } catch {
        } finally {
            setSaving(false);
        }
    };

    // Delete
    const confirmDelete = (e: React.MouseEvent, id: number) => {
        e.stopPropagation();
        setDeleteTargetId(id);
        setOpenDeleteModal(true);
    };

    const handleDelete = async () => {
        if (!deleteTargetId) return;

        setDeleting(true);

        try {
            const response = await api.delete(`/delete-incident-type/${deleteTargetId}`);

            if (response.data?.IsSuccess) {
                toast.success(response.data.message);
                setOpenDeleteModal(false);
                setDeleteTargetId(undefined);
                fetchData();
            } else {
                toast.error(response.data?.message || 'Delete failed');
            }
        } catch {
            toast.error('Error deleting incident type');
        } finally {
            setDeleting(false);
        }
    };

    const filteredItems = items.filter((h) =>
        h.title.toLowerCase().includes(searchQuery.toLowerCase())
    );

    return (
        <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>

            {/* Toolbar: search left, add right (same as the other settings tabs) */}
            <Stack direction="row" alignItems="center" justifyContent="space-between" gap={1} sx={{ mx: 2, mb: 2 }}>
                <TextField
                    placeholder="Search..."
                    size="small"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    sx={{ flex: { xs: 1, sm: '0 0 auto' } }}
                    InputProps={{
                        endAdornment: (
                            <InputAdornment position="end">
                                <IconSearch size={16} />
                            </InputAdornment>
                        ),
                    }}
                />
                <Button
                    variant="contained"
                    onClick={openAddDialog}
                    startIcon={<IconPlus size={16} />}
                    sx={{ flexShrink: 0 }}
                >
                    Add Type
                </Button>
            </Stack>
            <Divider />

            {/* List */}
            <TableContainer sx={{ flex: 1, minHeight: 0 }}>
                <Table stickyHeader>
                    <TableHead>
                        <TableRow>
                            <TableCell sx={{ py: '10.5px', pl: 2 }}>
                                <Typography variant="subtitle2">Name</Typography>
                            </TableCell>
                            <TableCell sx={{ py: '10.5px', width: 120 }}>
                                <Typography variant="subtitle2">Actions</Typography>
                            </TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {filteredItems.map((item) => (
                            <TableRow key={item.id} hover>
                                <TableCell sx={{ padding: '6px 10px', pl: 2 }}>
                                    <Stack direction="row" alignItems="center" gap={1}>
                                        <IconFirstAidKit size={16} color="#1976d2" />
                                        <Typography className="f-14">{item.title}</Typography>
                                    </Stack>
                                </TableCell>
                                <TableCell sx={{ padding: '6px 10px' }}>
                                    <Stack direction="row" alignItems="center" gap={0.5}>
                                        <Tooltip title="Edit">
                                            <IconButton color="primary" onClick={() => openEditDialog(item)}>
                                                <IconEdit size={18} />
                                            </IconButton>
                                        </Tooltip>
                                        <Tooltip title="Delete">
                                            <IconButton
                                                onClick={(e) => confirmDelete(e, item.id)}
                                                sx={{ color: 'text.secondary', '&:hover': { color: 'error.main' } }}
                                            >
                                                <IconTrash size={18} />
                                            </IconButton>
                                        </Tooltip>
                                    </Stack>
                                </TableCell>
                            </TableRow>
                        ))}

                        {filteredItems.length === 0 && (
                            <TableRow>
                                <TableCell colSpan={2} align="center">
                                    <Typography variant="body2" color="text.secondary" py={4}>
                                        {searchQuery ? `No results for "${searchQuery}"` : 'No incident types found'}
                                    </Typography>
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </TableContainer>
            <Divider />
            <Box sx={{ px: 3, py: 1.25 }}>
                <Typography color="textSecondary" fontSize="0.75rem">
                    {filteredItems.length} Rows
                </Typography>
            </Box>

            {/* Add/Edit Dialog */}
            <Dialog open={dialogOpen} onClose={closeDialog} maxWidth="xs" fullWidth>
                <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between' }}>
                    {selectedId ? 'Edit Incident Type' : 'Add Incident Type'}
                    <IconButton onClick={closeDialog}>
                        <IconX size={18} />
                    </IconButton>
                </DialogTitle>

                <DialogContent>
                    <Typography variant="subtitle2" mb={0.75} fontWeight={600}>Incident Type Title</Typography>
                    <CustomTextField
                        placeholder="Enter title..."
                        value={titleInput}
                        onChange={(e: any) => {
                            setTitleInput(e.target.value);
                            setTitleError('');
                        }}
                        onKeyDown={(e: any) => e.key === 'Enter' && handleSave()}
                        fullWidth
                        size="small"
                        error={!!titleError}
                        helperText={titleError}
                        inputProps={{
                            style: { textAlign: 'left' }
                        }}
                    />
                </DialogContent>

                <DialogActions>
                    <Button variant="outlined" onClick={closeDialog}>Cancel</Button>
                    <Button
                        variant="contained"
                        onClick={handleSave}
                        disabled={saving || !titleInput.trim()}
                    >
                        {saving ? 'Saving...' : 'Save'}
                    </Button>
                </DialogActions>
            </Dialog>

            {/* Delete Dialog */}
            <Dialog open={openDeleteModal} onClose={() => setOpenDeleteModal(false)}>
                <DialogTitle>Delete Incident Type</DialogTitle>

                <DialogContent>
                    <Typography>
                        Are you sure you want to delete this?
                    </Typography>
                </DialogContent>

                <DialogActions>
                    <Button variant="outlined" onClick={() => setOpenDeleteModal(false)}>Cancel</Button>
                    <Button variant="contained" color="error" onClick={handleDelete} disabled={deleting}>
                        {deleting ? 'Deleting...' : 'Delete'}
                    </Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
};

export default IncidentTypeList;
