'use client';

import React from 'react';
import LookupList from '../LookupList';

interface Props {
    companyId: number;
}

const HazardList: React.FC<Props> = ({ companyId }) => (
    <LookupList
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
