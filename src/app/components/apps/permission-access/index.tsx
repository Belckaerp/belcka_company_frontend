'use client';
import React, {useCallback, useEffect, useState} from 'react';
import dynamic from 'next/dynamic';
import {Box, Button, Tab, Tabs, Typography} from '@mui/material';
import {useRouter, useSearchParams} from 'next/navigation';
import {IconAdjustments, IconArrowLeft, IconPlus} from '@tabler/icons-react';
import {pageTabsSx} from '@/utils/theme/compactTokens';
import toast from 'react-hot-toast';
import api from '@/utils/axios';
import {notifyUserPermissionsChanged} from '@/lib/permissions';
import {modalOutlinedBtnSx, modalPrimaryBtnSx} from '@/app/components/apps/surveys/shared/FormModal';
import SetsList, {CopySetDialog} from './sets-list';
import SetEditor from './set-editor';
import UsersTab from './users-tab';
import {apiMessage, SetSummary} from './lib';

// Other Permissions: the older Users Permissions and User Settings screens (were System Administration tabs).
const UsersPermissions = dynamic(() => import('@/app/components/apps/settings/user-settings'), {ssr: false});
const UserSettingDrawer = dynamic(() => import('@/app/components/apps/users/list/user-setting-drawer'), {ssr: false});
const noop = () => {};

// Permission Access, split like the client's design (System Administration › Admin General):
// view "sets" = the Permission Sets tab (list and editor with Web / App tabs, plus Other Permissions);
// view "users" = which set each user has (the Users tab). Opening a set from Users goes to Permission Sets (?set=).
const PermissionAccess = ({view = 'sets'}: {view?: 'sets' | 'users'}) => {
    const router = useRouter();
    const params = useSearchParams();
    const [tab, setTab] = useState<'sets' | 'users' | 'other'>(view);
    const [otherTab, setOtherTab] = useState<'users-permissions' | 'user-settings'>('users-permissions');
    const [editId, setEditId] = useState<number | null>(() => Number(params?.get('set')) || null);
    const [sets, setSets] = useState<SetSummary[]>([]);
    const [loading, setLoading] = useState(true);
    const [newOpen, setNewOpen] = useState(false);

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
        if (view === 'users') {
            router.push(`/apps/permission-access?set=${id}`);
            return;
        }
        setTab('sets');
        setEditId(id);
    };

    if (view === 'users') {
        return (
            <Box sx={{height: 'calc(100vh - var(--page-offset, 100px))', display: 'flex', flexDirection: 'column', p: {xs: 2, md: 3}, overflow: 'hidden'}}>
                <UsersTab sets={sets} onChanged={changed} onEditSet={openSet} />
            </Box>
        );
    }

    return (
        // Fixed to the screen like the Users list: the heading stays, the content scrolls inside.
        <Box sx={{height: 'calc(100vh - var(--page-offset, 100px))', display: 'flex', flexDirection: 'column'}}>
            {/* Heading row (client's design): title on the left, the page's buttons on the right. */}
            <Box
                sx={{
                    p: '17px 19px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '12px',
                    flexWrap: 'wrap',
                    borderBottom: '1px solid #e0e3e6',
                    flexShrink: 0,
                }}
            >
                <Typography component="h2" sx={{m: 0, fontSize: '1.25rem', lineHeight: 1.5, fontWeight: 600, letterSpacing: '-0.25px', color: '#11142d'}}>
                    {tab === 'other' ? 'Other Permissions' : 'Permission Sets'}
                </Typography>
                <Box sx={{display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap'}}>
                    {tab === 'other' ? (
                        <Button variant="outlined" startIcon={<IconArrowLeft size={18} />} onClick={() => setTab('sets')} sx={modalOutlinedBtnSx}>
                            Permission Sets
                        </Button>
                    ) : (
                        <>
                            <Button
                                variant="outlined"
                                startIcon={<IconAdjustments size={18} />}
                                onClick={() => {
                                    setTab('other');
                                    setEditId(null);
                                }}
                                sx={modalOutlinedBtnSx}
                            >
                                Other Permissions
                            </Button>
                            <Button variant="contained" startIcon={<IconPlus size={18} />} onClick={() => setNewOpen(true)} sx={modalPrimaryBtnSx}>
                                New set
                            </Button>
                        </>
                    )}
                </Box>
            </Box>
            {/* The card grid sets its own (client's) padding; the editor and Other Permissions keep theirs. */}
            <Box sx={{p: tab === 'sets' && !editId ? 0 : {xs: 2, md: 3}, flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', overflowY: tab === 'users' || editId ? 'hidden' : 'auto'}}>
                {tab === 'other' ? (
                    <>
                        <Tabs
                            value={otherTab}
                            onChange={(_, v) => setOtherTab(v)}
                            sx={{flexShrink: 0, mb: 2, ...pageTabsSx, px: 0, borderBottom: 1, borderColor: 'divider'}}
                        >
                            <Tab value="users-permissions" label="Users Permissions" disableRipple />
                            <Tab value="user-settings" label="User Settings" disableRipple />
                        </Tabs>
                        <Box sx={{flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column'}}>
                            {/* IP and Archive settings are pages of System Administration › General now. */}
                            {otherTab === 'users-permissions' ? <UsersPermissions /> : <UserSettingDrawer open onClose={noop} embedded section="permissions" />}
                        </Box>
                    </>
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
            <CopySetDialog
                open={newOpen}
                source={null}
                onClose={() => setNewOpen(false)}
                onCreated={(id) => {
                    setNewOpen(false);
                    changed();
                    openSet(id);
                }}
            />
        </Box>
    );
};

export default PermissionAccess;
