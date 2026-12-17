'use client';

import React from 'react';
import LookupList from '../LookupList';

interface Props {
    companyId: number;
}

const ThreatLevelList: React.FC<Props> = ({ companyId }) => (
    <LookupList
        companyId={companyId}
        config={{
            singular: 'Threat level',
            plural: 'Threat levels',
            listUrl: '/threat-levels/get',
            storeUrl: '/store-threat-levels',
            idKey: 'threat_level_id',
            deleteUrl: (id) => `/delete-threat-level/${id}`,
        }}
    />
);

export default ThreatLevelList;
