'use client';
import React, {useState} from 'react';
import {Box, Button, Stack} from '@mui/material';
import {useSession} from 'next-auth/react';
import {User} from 'next-auth';
import {usePermissions} from '@/hooks/usePermissions';
import {hasPermission} from '@/lib/permissions';
import Certificates from '@/app/components/apps/certificates';
import ContractsPanel from './contracts-panel';

// HR > Documents & Contracts: one page with Documents and Contracts sub-tabs (new design).
const HrDocumentsContracts = () => {
    const session = useSession();
    const user = session.data?.user as User & {user_role_id?: number};
    const {permissions} = usePermissions();
    const isAdmin = user?.user_role_id === 1;
    const tabs = [
        {value: 'documents' as const, label: 'Documents', show: isAdmin || hasPermission(permissions, 'documents')},
        {value: 'contracts' as const, label: 'Contracts', show: isAdmin || hasPermission(permissions, 'contracts')},
    ].filter((t) => t.show);
    const [tab, setTab] = useState<'documents' | 'contracts' | null>(null);
    const active = tab ?? tabs[0]?.value ?? 'documents';

    return (
        <Box sx={{height: 'calc(100vh - var(--page-offset, 100px))', display: 'flex', flexDirection: 'column', overflow: 'hidden'}}>
            <Stack direction="row" gap={0.9} sx={{px: 2, py: 1.1, borderBottom: 1, borderColor: 'divider', flexShrink: 0}}>
                {tabs.map((t) => (
                    <Button
                        key={t.value}
                        role="tab"
                        aria-selected={active === t.value}
                        onClick={() => setTab(t.value)}
                        disableRipple
                        sx={{textTransform: 'none', px: 1.75, py: 1, borderRadius: '7px', fontSize: '0.9rem', fontWeight: active === t.value ? 500 : 400, color: active === t.value ? 'primary.main' : 'text.secondary', bgcolor: active === t.value ? 'primary.light' : 'transparent'}}
                    >
                        {t.label}
                    </Button>
                ))}
            </Stack>
            <Box sx={{flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', '& > div': {flex: 1, minHeight: 0}}}>
                {active === 'documents' ? <Certificates hrMode /> : <ContractsPanel />}
            </Box>
        </Box>
    );
};

export default HrDocumentsContracts;
