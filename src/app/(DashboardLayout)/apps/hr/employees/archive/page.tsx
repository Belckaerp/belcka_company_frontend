import React from "react";
import PageContainer from "@/app/components/container/PageContainer";
import BlankCard from "@/app/components/shared/BlankCard";
import ArchiveUserList from "@/app/components/apps/users/archive";

// HR > Employees > Archived employees (stays in HR instead of Bookkeeper > Users).
const HrArchivedEmployeesPage = () => (
  <PageContainer title="Archived employees" description="Archived employees">
    <BlankCard>
      <ArchiveUserList hrMode />
    </BlankCard>
  </PageContainer>
);

export default HrArchivedEmployeesPage;
