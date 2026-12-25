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

const IncidentTypeList: React.FC<Props> = ({ companyId, ...heading }) => (
    <LookupList
        {...heading}
        companyId={companyId}
        config={{
            singular: 'Incident type',
            plural: 'Incident types',
            listUrl: '/incident-types/get',
            storeUrl: '/store-incident-types',
            idKey: 'incident_type_id',
            deleteUrl: (id) => `/delete-incident-type/${id}`,
        }}
    />
);

export default IncidentTypeList;
