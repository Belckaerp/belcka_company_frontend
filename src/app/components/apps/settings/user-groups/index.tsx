import React, {useEffect, useMemo, useState} from 'react';
import {
    Avatar,
    AvatarGroup,
    Box,
    Button,
    Divider,
    IconButton,
    ListItemIcon,
    Menu,
    MenuItem,
    Stack,
    Tooltip,
} from '@mui/material';
import {createColumnHelper, getCoreRowModel, getPaginationRowModel, useReactTable} from '@tanstack/react-table';
import {IconDotsVertical, IconEye, IconPencil, IconPlus, IconTrash} from '@tabler/icons-react';
import api from '@/utils/axios';
import {useSession} from 'next-auth/react';
import {User} from 'next-auth';
import toast from 'react-hot-toast';
import InventoryTable from '@/app/components/apps/inventory-new/shared/InventoryTable';
import TablePaginationFooter from '@/app/components/common/TablePaginationFooter';
import SearchField from '@/app/components/apps/surveys/shared/SearchField';
import {ConfirmModal} from '@/app/components/apps/surveys/shared/FormModal';
import {
    actionSx,
    tableHeadSx,
    toolbarButtonSx,
    toolbarRowSx,
    toolbarSearchSx,
} from '@/app/components/apps/surveys/shared/listStyle';
import GroupDrawer, {GroupFormData, UserGroup} from './group-drawer';

// System Administration › Admin › Groups, in the client's list look: search and Add Group in the toolbar, then the
// table (Name | Description | Users | Actions) and the paging footer. View / edit open the group drawer, Delete sits
// in the row's ⋮ menu. Same APIs as before (user-groups/list, create, update, delete).

const columnHelper = createColumnHelper<UserGroup>();
const cellSx = {fontSize: '.875rem', color: '#11142d'};
const letterAvatarSx = {
    width: 28,
    height: 28,
    fontSize: '15px',
    bgcolor: '#777e89',
    color: '#fff',
};

export default function UserGroupSettings() {
    const [groups, setGroups] = useState<UserGroup[]>([]);
    const [loading, setLoading] = useState<boolean>(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [drawerOpen, setDrawerOpen] = useState(false);
    const [editingGroup, setEditingGroup] = useState<UserGroup | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    const [groupToDelete, setGroupToDelete] = useState<UserGroup | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);
    // Row ⋮ menu
    const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);
    const [menuGroup, setMenuGroup] = useState<UserGroup | null>(null);

    const session = useSession();
    const user = session.data?.user as User & { company_id?: number | null };

    const fetchGroups = async () => {
        setLoading(true);
        try {
            const res = await api.get(
                `user-groups/list?company_id=${user.company_id}`,
            );
            if (res.data?.info) setGroups(res.data.info);
        } catch (err) {
            console.error('Failed to fetch groups', err);
        }
        setLoading(false);
    };

    useEffect(() => {
        if (user?.company_id) fetchGroups();
    }, [user?.company_id]);

    const filteredGroups = useMemo(() => {
        const term = searchTerm.trim().toLowerCase();
        if (!term) return groups;
        return groups.filter((g) => g.name.toLowerCase().includes(term));
    }, [groups, searchTerm]);

    const openDrawer = (group: UserGroup | null) => {
        setEditingGroup(group);
        setDrawerOpen(true);
    };

    const closeDrawer = () => {
        setDrawerOpen(false);
        setEditingGroup(null);
    };

    const closeMenu = () => {
        setMenuAnchor(null);
        setMenuGroup(null);
    };

    const saveGroup = async (data: GroupFormData) => {
        setIsSaving(true);
        try {
            const payload = {
                company_id: user.company_id,
                name: data.name.trim(),
                description: data.description.trim(),
                user_ids: data.members.map((m) => m.id),
            };
            const response = editingGroup
                ? await api.put(`user-groups/update`, {
                    ...payload,
                    id: editingGroup.id,
                })
                : await api.post(`user-groups/create`, payload);

            if (response.data.IsSuccess) {
                toast.success(response.data.message);
                closeDrawer();
                fetchGroups();
            }
        } catch (err) {
            console.error('Failed to save group', err);
        }
        setIsSaving(false);
    };

    const deleteGroup = async () => {
        if (!groupToDelete) return;
        setIsDeleting(true);
        try {
            const response = await api.delete(
                `user-groups/delete/${groupToDelete.id}?company_id=${user.company_id}`,
            );
            if (response.data.IsSuccess) {
                toast.success(response.data.message);
                fetchGroups();
            }
        } catch (err) {
            console.error('Failed to delete group', err);
        }
        setIsDeleting(false);
        setGroupToDelete(null);
    };

    const columns = [
        columnHelper.accessor('name', {
            id: 'name',
            header: () => 'Name',
            cell: ({row}) => (
                <Stack direction="row" alignItems="center" gap="10px" sx={{minWidth: 0}}>
                    <Avatar sx={letterAvatarSx}>{(row.original.name || '?').charAt(0).toUpperCase()}</Avatar>
                    <Box
                        component="span"
                        sx={{...cellSx, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap'}}
                    >
                        {row.original.name || '-'}
                    </Box>
                </Stack>
            ),
        }),
        columnHelper.accessor('description', {
            id: 'description',
            header: () => 'Description',
            cell: ({row}) => (
                <Box
                    component="span"
                    sx={{
                        ...cellSx,
                        display: 'block',
                        maxWidth: 320,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                    }}
                >
                    {row.original.description || '-'}
                </Box>
            ),
        }),
        columnHelper.display({
            id: 'users',
            header: () => 'Users',
            meta: {width: 220},
            cell: ({row}) => {
                const group = row.original;
                if (group.members_count === 0) {
                    return <Box component="span" sx={{...cellSx, color: '#777e89'}}>No users</Box>;
                }
                return (
                    <Tooltip title={group.members.map((m) => m.name).join(', ')}>
                        <Stack direction="row" alignItems="center" spacing={1}>
                            <AvatarGroup
                                max={5}
                                sx={{
                                    '& .MuiAvatar-root': {
                                        width: 28,
                                        height: 28,
                                        fontSize: 12,
                                    },
                                }}
                            >
                                {group.members.map((m) => (
                                    <Avatar key={m.id} src={m.image ?? ''} alt={m.name}/>
                                ))}
                            </AvatarGroup>
                            <Box component="span" sx={cellSx}>{group.members_count}</Box>
                        </Stack>
                    </Tooltip>
                );
            },
        }),
        columnHelper.display({
            id: 'actions',
            header: () => 'Actions',
            meta: {width: 120},
            cell: ({row}) => (
                <Stack direction="row" gap="1px">
                    <Tooltip title="View">
                        <IconButton
                            aria-label={`View ${row.original.name}`}
                            onClick={() => openDrawer(row.original)}
                            sx={actionSx}
                        >
                            <IconEye size={17}/>
                        </IconButton>
                    </Tooltip>
                    <Tooltip title="Edit">
                        <IconButton
                            aria-label={`Edit ${row.original.name}`}
                            onClick={() => openDrawer(row.original)}
                            sx={actionSx}
                        >
                            <IconPencil size={15}/>
                        </IconButton>
                    </Tooltip>
                    <Tooltip title="More actions">
                        <IconButton
                            aria-label={`More actions for ${row.original.name}`}
                            onClick={(e) => {
                                setMenuAnchor(e.currentTarget);
                                setMenuGroup(row.original);
                            }}
                            sx={actionSx}
                        >
                            <IconDotsVertical size={17}/>
                        </IconButton>
                    </Tooltip>
                </Stack>
            ),
        }),
    ];

    const table = useReactTable({
        data: filteredGroups,
        columns,
        getCoreRowModel: getCoreRowModel(),
        getPaginationRowModel: getPaginationRowModel(),
        initialState: {pagination: {pageSize: 50}},
        autoResetPageIndex: true,
        getRowId: (r) => String(r.id),
    });

    return (
        <Box sx={{height: '100%', minHeight: 0, display: 'flex', flexDirection: 'column'}}>
            {/* Toolbar: search on the left, Add Group on the right */}
            <Stack
                direction={{xs: 'column', sm: 'row'}}
                alignItems={{xs: 'stretch', sm: 'center'}}
                justifyContent="space-between"
                gap={1}
                sx={toolbarRowSx}
            >
                <SearchField
                    iconStart
                    placeholder="Search..."
                    value={searchTerm}
                    onChange={setSearchTerm}
                    sx={toolbarSearchSx}
                />
                <Stack direction="row" alignItems="center" justifyContent="end" gap="7px">
                    <Button
                        variant="contained"
                        startIcon={<IconPlus size={16}/>}
                        onClick={() => openDrawer(null)}
                        sx={toolbarButtonSx}
                    >
                        Add Group
                    </Button>
                </Stack>
            </Stack>
            <Divider/>

            <Box
                sx={{
                    display: 'flex',
                    flexDirection: 'column',
                    flex: 1,
                    minHeight: 130,
                    '& .MuiTableCell-root': {px: '12px'},
                    '& table': {minWidth: 720},
                    ...tableHeadSx,
                }}
            >
                <InventoryTable
                    table={table}
                    loading={loading}
                    rowCount={filteredGroups.length}
                    onRowClick={(row: UserGroup) => openDrawer(row)}
                />
            </Box>
            <Divider/>
            <TablePaginationFooter table={table} totalRows={filteredGroups.length}/>

            {/* Row ⋮ menu */}
            <Menu
                anchorEl={menuAnchor}
                open={Boolean(menuAnchor)}
                onClose={closeMenu}
                anchorOrigin={{vertical: 'bottom', horizontal: 'right'}}
                transformOrigin={{vertical: 'top', horizontal: 'right'}}
            >
                <MenuItem
                    onClick={() => {
                        setGroupToDelete(menuGroup);
                        closeMenu();
                    }}
                    sx={{color: '#b74653', fontSize: '.875rem'}}
                >
                    <ListItemIcon sx={{color: '#b74653'}}>
                        <IconTrash size={17}/>
                    </ListItemIcon>
                    Delete
                </MenuItem>
            </Menu>

            <GroupDrawer
                open={drawerOpen}
                group={editingGroup}
                onClose={closeDrawer}
                onSubmit={saveGroup}
                isSaving={isSaving}
            />

            <ConfirmModal
                open={!!groupToDelete}
                title="Delete group?"
                message={`Are you sure you want to delete the group "${groupToDelete?.name ?? ''}"?`}
                confirmLabel="Delete"
                busy={isDeleting}
                onClose={() => setGroupToDelete(null)}
                onConfirm={deleteGroup}
            />
        </Box>
    );
}
