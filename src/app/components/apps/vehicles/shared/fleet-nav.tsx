'use client';
import React, {useEffect} from 'react';
import api from '@/utils/axios';
import {FleetSummary} from '../lib/types';

export const FLEET_PAGE_SX = {
    height: 'calc(100vh - var(--page-offset, 100px))',
    display: 'flex',
    flexDirection: 'column',
    overflowY: 'auto',
    // keep the heading, tabs and tables at their own height when the page is long (the page scrolls);
    // only a block marked FLEET_FILL stretches into / shrinks to the space left
    '& > :not(.fleet-fill)': {flexShrink: 0},
} as const;

// className for the one block of a fleet page that fills the height left (and scrolls inside)
export const FLEET_FILL = 'fleet-fill';

interface FleetNavProps {
    // change it after a save on the page to read the counts again
    refresh?: number;
    // the Vehicles list shows the same summary in its tiles
    onSummary?: (summary: FleetSummary) => void;
}

// The Vehicles tabs are shown in the header's tab row (SectionItems); this only reads the fleet summary.
const FleetNav: React.FC<FleetNavProps> = ({refresh = 0, onSummary}) => {
    useEffect(() => {
        if (!onSummary) return;
        let cancelled = false;
        api.get('vehicles/summary/get')
            .then((res) => {
                if (cancelled || !res.data?.info) return;
                onSummary(res.data.info);
            })
            .catch(() => undefined); // the API's message is already shown
        return () => {
            cancelled = true;
        };
    }, [refresh]);

    return null;
};

export default FleetNav;
