'use client';
import React, {useCallback, useEffect, useState} from 'react';
import {Box, Button, Typography} from '@mui/material';
import {useRouter, useSearchParams} from 'next/navigation';
import {IconPlus} from '@tabler/icons-react';
import toast from 'react-hot-toast';
import api from '@/utils/axios';
import {notifyUserPermissionsChanged} from '@/lib/permissions';
import {modalPrimaryBtnSx} from '@/app/components/apps/surveys/shared/FormModal';
import SetsList, {CopySetDialog} from './sets-list';
import SetEditor from './set-editor';
import UsersTab from './users-tab';
import {apiMessage, SetSummary} from './lib';

// Permission Access, split like the client's design (System Administration › Admin General):
// view "sets" = the Permission Sets tab (list and editor with Web / App tabs);
// view "users" = which set each user has (the Users tab). Opening a set from Users goes to Permission Sets (?set=).
const PermissionAccess = ({view = 'sets'}: {view?: 'sets' | 'users'}) => {
    const router = useRouter();
    const params = useSearchParams();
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
                    Permission Sets
                </Typography>
                <Box sx={{display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap'}}>
                    <Button variant="contained" startIcon={<IconPlus size={18} />} onClick={() => setNewOpen(true)} sx={modalPrimaryBtnSx}>
                        New set
                    </Button>
                </Box>
            </Box>
            {/* The card grid sets its own (client's) padding; the editor keeps its own. */}
            <Box sx={{p: editId ? {xs: 2, md: 3} : 0, flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', overflowY: editId ? 'hidden' : 'auto'}}>
                {editId ? (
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
