import React from "react";
import PageContainer from "@/app/components/container/PageContainer";
import HealthSafety from "@/app/components/apps/health-safety/index";

const NearMissPage = () => {
  return (
    <PageContainer title="Near Miss Reporting">
      <HealthSafety section="near-miss" />
    </PageContainer>
  );
};
export default NearMissPage;
