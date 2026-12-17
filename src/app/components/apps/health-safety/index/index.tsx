'use client';

import React from 'react';
import { Box } from '@mui/material';
import { useSession } from 'next-auth/react';
import { User } from 'next-auth';

import NearMissReporting from '../near-miss-reporting';
import ReportIncident from '../report-incident';
import InductionTraining from '../induction-training';
import BlankCard from '@/app/components/shared/BlankCard';

export type HealthSafetySection = 'near-miss' | 'report-incident' | 'induction-training';

// One Health & Safety screen. The three screens are tabs in the section tab bar
// (Near Miss Reporting, Report Incident, Induction & Training), each on its own route.
const HealthSafety = ({ section = 'near-miss' }: { section?: HealthSafetySection }) => {
    const session = useSession();
    const user = session.data?.user as User & { company_id: number };
    const companyId: number = user?.company_id;

    return (
        <Box sx={{ height: 'calc(100vh - var(--page-offset, 100px))', display: 'flex', overflow: 'hidden' }}>
            <BlankCard>
                {section === 'near-miss' && <NearMissReporting companyId={companyId} />}
                {section === 'report-incident' && <ReportIncident companyId={companyId} />}
                {section === 'induction-training' && <InductionTraining companyId={companyId} />}
            </BlankCard>
        </Box>
    );
};

export default HealthSafety;
