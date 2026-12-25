'use client';
import React from 'react';
import {usePathname, useRouter} from 'next/navigation';
import {useCan} from './access';
import PillTabs from './pill-tabs';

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
        <PillTabs
            value={current}
            onChange={(href) => router.push(href)}
            items={items.map((item) => ({value: item.href, label: item.label}))}
            // Same pill tabs as the Payslips / Payments / Invoices tabs.
            sx={{
                px: 2,
                py: 1,
                borderBottom: 1,
                borderColor: 'divider',
                position: 'sticky',
                top: 0,
                zIndex: 10,
                backgroundColor: 'background.paper',
            }}
        />
    );
};

export default PaypilotNav;
