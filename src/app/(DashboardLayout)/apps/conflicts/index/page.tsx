import React from "react";
import PageContainer from "@/app/components/container/PageContainer";
import BlankCard from "@/app/components/shared/BlankCard";
import Conflicts from "@/app/components/apps/conflicts/index";

const ConflictsPage = () => {
  return (
    <PageContainer title="Conflicts">
      <BlankCard>
        <Conflicts />
      </BlankCard>
    </PageContainer>
  );
};
export default ConflictsPage;
