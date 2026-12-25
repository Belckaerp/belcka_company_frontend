import React from 'react';
import PageContainer from '@/app/components/container/PageContainer';
import UserList from '@/app/components/apps/users/list';
import BlankCard from '@/app/components/shared/BlankCard';
import PermissionGuard from '@/app/auth/PermissionGuard';

// HR > Employees: the users list in HR mode (quick filters, Right to Work, documents, contacts).
const HrEmployeesPage = () => (
    <PageContainer title="Employees" description="HR employee directory">
        <PermissionGuard permission="Users">
            <BlankCard>
                <UserList hrMode/>
            </BlankCard>
        </PermissionGuard>
    </PageContainer>
);

export default HrEmployeesPage;
