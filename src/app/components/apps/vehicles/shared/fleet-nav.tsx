'use client';
import React, {useEffect, useState} from 'react';
import {Box, Tab, Tabs} from '@mui/material';
import {usePathname, useRouter} from 'next/navigation';
import api from '@/utils/axios';
import {FleetSummary} from '../lib/types';
import {pageTabsSx} from '@/utils/theme/compactTokens';

const ITEMS = [
    {href: '/apps/vehicles/list', label: 'Vehicles', count: '' as const},
    {href: '/apps/vehicles/action-centre', label: 'Action Centre', count: 'actions' as const},
    {href: '/apps/vehicles/drivers', label: 'Drivers', count: '' as const},
    {href: '/apps/vehicles/expenses', label: 'Expenses', count: 'expenses' as const},
    {href: '/apps/vehicles/map', label: 'Map', count: '' as const},
    {href: '/apps/vehicles/fuel-cards', label: 'Fuel cards', count: '' as const},
    {href: '/apps/vehicles/road-costs', label: 'Road costs', count: 'conflicts' as const},
    {href: '/apps/vehicles/permits', label: 'Permits', count: 'permits' as const},
    {href: '/apps/vehicles/activity', label: 'Activity', count: '' as const},
    {href: '/apps/vehicles/settings', label: 'Settings', count: '' as const},
];

export const FLEET_PAGE_SX = {
    height: 'calc(100vh - var(--page-offset, 100px))',
    display: 'flex',
    flexDirection: 'column',
    overflowY: 'auto',
} as const;

interface FleetNavProps {
    // change it after a save on the page to read the counts again
    refresh?: number;
    // the Vehicles list shows the same summary in its tiles
    onSummary?: (summary: FleetSummary) => void;
}

const FleetNav: React.FC<FleetNavProps> = ({refresh = 0, onSummary}) => {
    const router = useRouter();
    const pathname = usePathname() ?? '';
    const current = ITEMS.find((i) => pathname.startsWith(i.href))?.href ?? ITEMS[0].href;
    const [summary, setSummary] = useState<FleetSummary | null>(null);

    useEffect(() => {
        let cancelled = false;
        api.get('vehicles/summary/get')
            .then((res) => {
                if (cancelled || !res.data?.info) return;
                setSummary(res.data.info);
                onSummary?.(res.data.info);
            })
            .catch(() => undefined); // the API's message is already shown
        return () => {
            cancelled = true;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [refresh]);

    // Count shown next to the tab label, like a notification badge.
    const badge = (key: (typeof ITEMS)[number]['count']): {count: number; color: 'error' | 'primary' | 'warning'} | null => {
        if (!summary) return null;
        if (key === 'actions' && summary.actions > 0)
            return {count: summary.actions, color: summary.urgent > 0 ? 'error' : 'primary'};
        if (key === 'conflicts' && summary.conflicts > 0) return {count: summary.conflicts, color: 'error'};
        if (key === 'permits' && summary.permits > 0) return {count: summary.permits, color: 'warning'};
        if (key === 'expenses' && summary.expenses > 0) return {count: summary.expenses, color: 'warning'};
        return null;
    };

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
                // above the table's sticky header and pinned Actions column
                zIndex: 10,
                flexShrink: 0,
                backgroundColor: 'background.paper',
            }}
        >
            {ITEMS.map((item) => {
                const b = badge(item.count);
                return (
                    <Tab
                        key={item.href}
                        value={item.href}
                        label={
                            <Box component="span" sx={{display: 'inline-flex', alignItems: 'center', gap: 0.75}}>
                                {item.label}
                                {b && (
                                    <Box
                                        component="span"
                                        sx={{
                                            minWidth: 18,
                                            height: 18,
                                            px: 0.5,
                                            borderRadius: 9,
                                            bgcolor: `${b.color}.main`,
                                            color: 'common.white',
                                            fontSize: 11,
                                            lineHeight: '18px',
                                            textAlign: 'center',
                                        }}
                                    >
                                        {b.count > 99 ? '99+' : b.count}
                                    </Box>
                                )}
                            </Box>
                        }
                        disableRipple
                    />
                );
            })}
        </Tabs>
    );
};

export default FleetNav;
