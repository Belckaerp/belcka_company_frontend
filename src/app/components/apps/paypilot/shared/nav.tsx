'use client';
import React from 'react';
import {Tab, Tabs} from '@mui/material';
import {usePathname, useRouter} from 'next/navigation';
import {useCan} from './access';
import {pageTabsSx} from '@/utils/theme/compactTokens';

export const PAYPILOT_PAGE_SX = {minHeight: 'calc(100vh - var(--page-offset, 100px))', display: 'flex', flexDirection: 'column'} as const;

const PaypilotNav = () => {
    const router = useRouter();
    const pathname = usePathname() ?? '';
    const can = useCan();
    const items = [
        {href: '/apps/paypilot/overview', label: 'Overview', show: can.view},
        {href: '/apps/paypilot/ready', label: 'Ready to invoice', show: can.create},
        {href: '/apps/paypilot/invoices', label: 'Invoices', show: can.view || can.create || can.send || can.recordPayment},
        {href: '/apps/paypilot/payments', label: 'Payments', show: can.view || can.recordPayment || can.answerQueries},
        {href: '/apps/paypilot/queries', label: 'Queries', show: can.view || can.recordPayment || can.answerQueries},
        {href: '/apps/paypilot/customers', label: 'Customers', show: true},
        {href: '/apps/paypilot/settings', label: 'Settings', show: can.settings},
    ].filter((i) => i.show);
    const current = items.find((i) => pathname.startsWith(i.href))?.href ?? false;

    return (
        <Tabs
            value={current}
            onChange={(_, href: string) => router.push(href)}
            variant="scrollable"
            scrollButtons="auto"
            allowScrollButtonsMobile
            // Text-only tabs, same look as the Payslips / Payments / Invoices tabs.
            sx={{
                ...pageTabsSx,
                borderBottom: 1,
                borderColor: 'divider',
                position: 'sticky',
                top: 0,
                zIndex: 10,
                backgroundColor: 'background.paper',
            }}
        >
            {items.map((item) => (
                <Tab key={item.href} value={item.href} label={item.label} disableRipple />
            ))}
        </Tabs>
    );
};

export default PaypilotNav;
