'use client';

import React from 'react';
import LookupList from '../LookupList';

interface Props {
    companyId: number;
}

const IncidentTypeList: React.FC<Props> = ({ companyId }) => (
    <LookupList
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
