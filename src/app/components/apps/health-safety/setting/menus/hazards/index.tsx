'use client';

import React from 'react';
import LookupList from '../LookupList';

interface Props {
    companyId: number;
    /** heading and list tabs of Health and Safety › Settings */
    title?: string;
    subtitle?: string;
    tabs?: React.ReactNode;
}

const HazardList: React.FC<Props> = ({ companyId, ...heading }) => (
    <LookupList
        {...heading}
        companyId={companyId}
        config={{
            singular: 'Hazard',
            plural: 'Hazards',
            listUrl: '/hazards/get',
            storeUrl: '/store-hazard',
            idKey: 'hazard_id',
            deleteUrl: (id) => `/delete-hazard/${id}`,
        }}
    />
);

export default HazardList;
