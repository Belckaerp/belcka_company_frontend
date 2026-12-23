'use client';

import React, {useEffect, useState} from 'react';
import {Box, Drawer, Typography} from '@mui/material';
import {IconArchive, IconSettings, IconUserCog, IconNetwork} from '@tabler/icons-react';
import {useSession} from 'next-auth/react';
import {User} from 'next-auth';
import toast from 'react-hot-toast';
import api from '@/utils/axios';
import {useTranslation} from 'react-i18next';
import IpSettings from './IpSettings';
import {PolicyToggleRow} from '@/app/components/common/PolicyCard';
import {AccessListCard, AddAccessModal, SettingsCard, settingsColumnSx} from '@/app/components/apps/permission-access/AccessListCard';
import ArchiveSettings from './ArchiveSettings';

interface UserSettingDrawerProps {
    open: boolean;
    onClose: () => void;
    /** Shown as a page (System Administration tab) instead of a bottom drawer. */
    embedded?: boolean;
    /** Show one part only, without the left menu (System Administration › General pages). */
    section?: 'permissions' | 'archive' | 'ip';
}

interface CompanyUser {
    id: number;
    name: string;
}

interface PermissionUser {
    id: number;
    user_id: number;
    name: string;
    user_image?: string | null;
    permission: 'view' | 'view_edit';
}

type UserPermission = 'view' | 'view_edit';

const UserSettingDrawer: React.FC<UserSettingDrawerProps> = ({
                                                                 open,
                                                                 onClose,
                                                                 embedded = false,
                                                                 section,
}) => {
    const {t} = useTranslation();
    const {data: session} = useSession();
    const authUser = session?.user as User & { company_id?: string | null };
    const companyId = authUser?.company_id;

    const [companyUsers, setCompanyUsers] = useState<CompanyUser[]>([]);
    const [permissionUsers, setPermissionUsers] = useState<PermissionUser[]>([]);
    const [dialogOpen, setDialogOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const [enabled, setEnabled] = useState(false);
    const [activeTab, setActiveTab] = useState<'permissions' | 'archive' | 'ip'>(section ?? 'permissions');
    const fetchCompanyUsers = async () => {
        if (!companyId) return;

        try {
            const response = await api.get(
                `get-company-resources?company_id=${companyId}&flag=usersList`,
            );
            setCompanyUsers(response.data?.info || []);
        } catch (error) {
            console.error('Failed to fetch company users', error);
            toast.error(t('Failed to load company users'));
        }
    };

    const fetchPermissionUsers = async () => {
        if (!companyId) return;

        setLoading(true);
        try {
            const response = await api.get(
                `setting/permission-setting-users?company_id=${companyId}&permission_for=users`,
            );
            if (response.data?.IsSuccess) {
                setPermissionUsers(response.data.info || []);
                setEnabled(!!response.data.enabled);
            } else {
                toast.error(response.data?.message || t('Failed to load permissions'));
            }
        } catch (error) {
            console.error('Failed to fetch permission users', error);
            toast.error(t('Failed to load permissions'));
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (open && companyId) {
            fetchCompanyUsers();
            fetchPermissionUsers();
        }
    }, [open, companyId]);

    const openAddDialog = () => setDialogOpen(true);

    const togglePermissions = async () => {
        const nextEnabled = !enabled;
        setLoading(true);
        try {
            const response = await api.post('setting/toggle-user-permissions', {
                enabled: nextEnabled,
            });
            if (response.data?.IsSuccess) {
                setEnabled(!!response.data.enabled);
                toast.success(response.data.message);
            } else {
                toast.error(response.data?.message || t('Failed to update setting'));
            }
        } catch (error) {
            console.error('Failed to toggle user permissions', error);
            toast.error(t('Failed to update user permission setting'));
        } finally {
            setLoading(false);
        }
    };

    const savePermission = async (selectedUserId: string, permission: UserPermission) => {
        if (!selectedUserId || !companyId) return;

        setLoading(true);
        try {
            const response = await api.post('setting/user-permission-setting', {
                user_id: Number(selectedUserId),
                company_id: Number(companyId),
                user_permission: permission,
                permission_for: 'users',
            });

            if (response.data?.IsSuccess) {
                toast.success(response.data.message);
                setDialogOpen(false);
                await fetchPermissionUsers();
            } else {
                toast.error(response.data?.message || t('Failed to save permission'));
            }
        } catch (error) {
            console.error('Failed to save user permission', error);
            toast.error(t('Failed to save permission'));
        } finally {
            setLoading(false);
        }
    };

    const updatePermission = async (
        userId: number,
        newPermission: UserPermission,
    ) => {
        if (!companyId) return;

        const previousUsers = permissionUsers;
        setPermissionUsers((users) =>
            users.map((item) =>
                item.user_id === userId
                    ? {...item, permission: newPermission}
                    : item,
            ),
        );

        try {
            const response = await api.post('setting/user-permission-setting', {
                user_id: userId,
                company_id: Number(companyId),
                user_permission: newPermission,
                permission_for: 'users',
            });

            if (response.data?.IsSuccess) {
                toast.success(response.data.message);
            } else {
                setPermissionUsers(previousUsers);
                toast.error(response.data?.message || t('Failed to update permission'));
            }
        } catch (error) {
            setPermissionUsers(previousUsers);
            console.error('Failed to update user permission', error);
            toast.error(t('Failed to update permission'));
        }
    };

    const deletePermission = async (permissionId: number) => {
        setLoading(true);
        try {
            const response = await api.post('setting/delete-permission-user', {
                id: permissionId,
                permission_for: 'users',
            });

            if (response.data?.IsSuccess) {
                toast.success(response.data.message);
                await fetchPermissionUsers();
            } else {
                toast.error(response.data?.message || t('Failed to remove permission'));
            }
        } catch (error) {
            console.error('Failed to delete user permission', error);
            toast.error(t('Failed to remove permission'));
        } finally {
            setLoading(false);
        }
    };

    const assignedUserIds = new Set(
        permissionUsers.map((item) => Number(item.user_id)),
    );
    const availableUsers = companyUsers.filter(
        (item) => !assignedUserIds.has(Number(item.id)),
    );

    return (
        <>
            <Drawer
                anchor="bottom"
                open={open}
                onClose={onClose}
                variant={embedded ? 'permanent' : 'temporary'}
                sx={embedded ? {height: '100%'} : undefined}
                PaperProps={{
                    sx: embedded ? {
                        position: 'static',
                        height: '100%',
                        border: 0,
                        display: 'flex',
                        flexDirection: 'column',
                    } : {
                        borderTopLeftRadius: 12,
                        borderTopRightRadius: 12,
                        height: '90vh',
                        display: 'flex',
                        flexDirection: 'column',
                    },
                }}
            >
                {!embedded && (
                <Box
                    display="flex"
                    justifyContent="center"
                    alignItems="center"
                    sx={{
                        borderBottom: '1px solid #e0e0e0',
                        p: 2,
                        gap: 1,
                        color: '#7D92A9',
                        bgcolor: '#fff',
                    }}
                >
                    <IconSettings size={24}/>
                    <Typography>{t('Settings')}</Typography>
                </Box>
                )}

                <Box display="flex" flex="1" sx={{overflow: 'hidden'}}>
                    {!section && (
                    <Box
                        sx={{
                            width: 240,
                            borderRight: '1px solid #e0e0e0',
                            p: 1,
                            bgcolor: '#fff',
                        }}
                    >
                        <Box
                            sx={{
                                p: 1,
                                borderRadius: 1,
                                bgcolor: activeTab === 'permissions' ? '#eaf5ff' : 'transparent',
                                display: 'flex',
                                alignItems: 'center',
                                gap: 1,
                                fontSize: "0.875rem",
                                color: activeTab === 'permissions' ? '#203040' : '#7D92A9',
                                cursor: 'pointer',
                                '&:hover': {bgcolor: '#f6f7f7'},
                            }}
                            onClick={() => setActiveTab('permissions')}
                        >
                            <IconUserCog size={18}/>
                            {t('User Permissions')}
                        </Box>
                        <Box
                            sx={{
                                p: 1,
                                borderRadius: 1,
                                bgcolor: activeTab === 'archive' ? '#eaf5ff' : 'transparent',
                                display: 'flex',
                                alignItems: 'center',
                                gap: 1,
                                fontSize: "0.875rem",
                                color: activeTab === 'archive' ? '#203040' : '#7D92A9',
                                cursor: 'pointer',
                                '&:hover': {bgcolor: '#f6f7f7'},
                            }}
                            onClick={() => setActiveTab('archive')}
                        >
                            <IconArchive size={18}/>
                            {t('Archive Settings')}
                        </Box>
                        <Box
                            sx={{
                                p: 1,
                                borderRadius: 1,
                                bgcolor: activeTab === 'ip' ? '#eaf5ff' : 'transparent',
                                display: 'flex',
                                alignItems: 'center',
                                gap: 1,
                                fontSize: "0.875rem",
                                color: activeTab === 'ip' ? '#203040' : '#7D92A9',
                                cursor: 'pointer',
                                '&:hover': {bgcolor: '#f6f7f7'},
                            }}
                            onClick={() => setActiveTab('ip')}
                        >
                            <IconNetwork size={18}/>
                            {t('IP Address')}
                        </Box>
                    </Box>
                    )}

                    <Box sx={{flex: 1, overflow: 'auto'}}>
                        {/* IP settings and Archive settings: their own pages (IpSettings.tsx, ArchiveSettings.tsx) */}
                        {activeTab === 'ip' ? <IpSettings/> : activeTab === 'archive' ? <ArchiveSettings/> : (
                        // Users › User Settings, in the look of System Administration › General: an on/off card, then the access list.
                        <Box sx={{...settingsColumnSx, p: embedded ? 0 : 3}}>
                            <SettingsCard title={t('User management')}>
                                <PolicyToggleRow
                                    label={t('Enable user management')}
                                    description={t('Assigned users can access user details only while this is enabled.')}
                                    checked={enabled}
                                    disabled={loading}
                                    onChange={togglePermissions}
                                />
                            </SettingsCard>

                            <AccessListCard
                                description={t('Choose who can access user details and whether they have view-only or view and edit access.')}
                                users={permissionUsers}
                                disabled={!enabled}
                                disabledNote={t('Turn on user management to change this list.')}
                                addDisabled={loading || availableUsers.length === 0}
                                onAdd={openAddDialog}
                                onChange={(item, next) => updatePermission(item.user_id, next)}
                                onRemove={(item) => deletePermission(item.id)}
                            />
                        </Box>
                        )}
                    </Box>
                </Box>
            </Drawer>

            <AddAccessModal
                open={dialogOpen}
                users={availableUsers}
                busy={loading}
                onClose={() => setDialogOpen(false)}
                onSave={(userId, perm) => savePermission(userId, perm)}
            />
        </>
    );
};

export default UserSettingDrawer;
