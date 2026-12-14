'use client';

import React, { useState } from 'react';
import { Box, Tab, Tabs } from '@mui/material';
import { IconTool, IconAlertTriangle, IconBook } from '@tabler/icons-react';
import { useSession } from 'next-auth/react';
import { User } from 'next-auth';
import { useTranslation } from 'react-i18next';

import NearMissReporting from '../near-miss-reporting';
import ReportIncident from '../report-incident';
import InductionTraining from '../induction-training';
import BlankCard from '@/app/components/shared/BlankCard';

const menuItems = [
    { key: 'near-miss',           label: 'Near Miss Reporting', icon: IconTool },
    { key: 'report-incident',     label: 'Report Incident',     icon: IconAlertTriangle },
    { key: 'induction-training',  label: 'Induction & Training',icon: IconBook },
];

const HealthSafety = () => {
    const { t } = useTranslation();
    const [activeKey, setActiveKey] = useState('near-miss');

    const session = useSession();
    const user = session.data?.user as User & { company_id: number };
    const companyId: number = user?.company_id;

    return (
        <BlankCard sx={{ height: 'calc(100vh - 100px)', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            {/* Same tab bar as the department pages (Products, Suppliers...): icon on top, label below. */}
            <Tabs
                value={activeKey}
                onChange={(_, value: string) => setActiveKey(value)}
                variant="scrollable"
                scrollButtons="auto"
                allowScrollButtonsMobile
                aria-label={t('Health & Safety pages')}
                sx={{
                    px: 2,
                    minHeight: 56,
                    flexShrink: 0,
                    borderBottom: 1,
                    borderColor: 'divider',
                    '& .MuiTab-root': { textTransform: 'none', fontWeight: 500, minHeight: 56 },
                    '& .Mui-selected': { fontWeight: 700 },
                }}
            >
                {menuItems.map((item) => {
                    const Icon = item.icon;
                    return (
                        <Tab
                            key={item.key}
                            value={item.key}
                            icon={<Icon size={18} />}
                            iconPosition="top"
                            label={t(item.label)}
                            disableRipple
                        />
                    );
                })}
            </Tabs>

            <Box sx={{ flex: 1, minWidth: 0, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
                {activeKey === 'near-miss' && <NearMissReporting companyId={companyId} />}
                {activeKey === 'report-incident' && <ReportIncident companyId={companyId} />}
                {activeKey === 'induction-training' && <InductionTraining companyId={companyId} />}
            </Box>
        </BlankCard>
    );
};

export default HealthSafety;
