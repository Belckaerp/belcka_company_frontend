'use client';
import React, {useCallback, useEffect, useState} from 'react';
import dynamic from 'next/dynamic';
import {Box, Button, Tab, Tabs} from '@mui/material';
import {IconAdjustments, IconShieldLock, IconUserCog, IconUsers} from '@tabler/icons-react';
import toast from 'react-hot-toast';
import api from '@/utils/axios';
import {notifyUserPermissionsChanged} from '@/lib/permissions';
import SetsList from './sets-list';
import SetEditor from './set-editor';
import UsersTab from './users-tab';
import {apiMessage, SetSummary} from './lib';

// Other Permissions: the older Users Permissions and User Settings screens (were System Administration tabs).
const UsersPermissions = dynamic(() => import('@/app/components/apps/settings/user-settings'), {ssr: false});
const UserSettingDrawer = dynamic(() => import('@/app/components/apps/users/list/user-setting-drawer'), {ssr: false});
const noop = () => {};

// Permission Access: the company's permission sets (list and editor with Web / App tabs) and which set each user has.
const PermissionAccess = () => {
    const [tab, setTab] = useState<'sets' | 'users' | 'other'>('sets');
    const [otherTab, setOtherTab] = useState<'users-permissions' | 'user-settings'>('users-permissions');
    const [editId, setEditId] = useState<number | null>(null);
    const [sets, setSets] = useState<SetSummary[]>([]);
    const [loading, setLoading] = useState(true);

    const loadSets = useCallback(() => {
        setLoading(true);
        api.get('permission-sets/get')
            .then((res) => setSets(res.data.info || []))
            .catch((error) => toast.error(apiMessage(error, 'Could not load permission sets')))
            .finally(() => setLoading(false));
    }, []);

    useEffect(loadSets, [loadSets]);

    // A set or an assignment changed: cached menu permissions may be stale.
    const changed = () => {
        notifyUserPermissionsChanged();
        loadSets();
    };

    const openSet = (id: number) => {
        setTab('sets');
        setEditId(id);
    };

    return (
        // Fixed to the screen like the Users list: tabs stay, the content scrolls inside.
        <Box sx={{height: 'calc(100vh - var(--page-offset, 100px))', display: 'flex', flexDirection: 'column'}}>
            <Box sx={{flexShrink: 0, display: 'flex', alignItems: 'center', px: 2, borderBottom: 1, borderColor: 'divider'}}>
                <Tabs
                    value={tab === 'other' ? false : tab}
                    onChange={(_, v) => {
                        setTab(v);
                        setEditId(null);
                    }}
                    sx={{
                        flex: 1,
                        '& .MuiTab-root': {textTransform: 'none', fontWeight: 500, minHeight: 64},
                        '& .Mui-selected': {fontWeight: 700},
                    }}
                >
                    <Tab value="sets" icon={<IconShieldLock size={20} />} iconPosition="top" label="Permission Sets" disableRipple />
                    <Tab value="users" icon={<IconUsers size={20} />} iconPosition="top" label="Users" disableRipple />
                </Tabs>
                <Button
                    variant={tab === 'other' ? 'contained' : 'outlined'}
                    startIcon={<IconAdjustments size={18} />}
                    onClick={() => {
                        setTab('other');
                        setEditId(null);
                    }}
                    sx={{textTransform: 'none', flexShrink: 0}}
                >
                    Other Permissions
                </Button>
            </Box>
            <Box sx={{p: {xs: 2, md: 3}, flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', overflowY: tab === 'users' || editId ? 'hidden' : 'auto'}}>
                {tab === 'other' ? (
                    <>
                        <Tabs
                            value={otherTab}
                            onChange={(_, v) => setOtherTab(v)}
                            sx={{flexShrink: 0, mb: 2, '& .MuiTab-root': {textTransform: 'none', fontWeight: 500}, '& .Mui-selected': {fontWeight: 700}}}
                        >
                            <Tab value="users-permissions" icon={<IconUserCog size={18} />} iconPosition="start" label="Users Permissions" disableRipple />
                            <Tab value="user-settings" icon={<IconAdjustments size={18} />} iconPosition="start" label="User Settings" disableRipple />
                        </Tabs>
                        <Box sx={{flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column'}}>
                            {otherTab === 'users-permissions' ? <UsersPermissions /> : <UserSettingDrawer open onClose={noop} embedded />}
                        </Box>
                    </>
                ) : tab === 'users' ? (
                    <UsersTab sets={sets} onChanged={changed} onEditSet={openSet} />
                ) : editId ? (
                    <SetEditor
                        key={editId}
                        setId={editId}
                        sets={sets}
                        onBack={() => setEditId(null)}
                        onSaved={() => {
                            setEditId(null);
                            changed();
                        }}
                        onOpen={openSet}
                    />
                ) : (
                    <SetsList sets={sets} loading={loading} onOpen={openSet} onChanged={changed} />
                )}
            </Box>
        </Box>
    );
};

export default PermissionAccess;
