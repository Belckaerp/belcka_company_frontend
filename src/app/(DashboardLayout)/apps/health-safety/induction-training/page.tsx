import React from "react";
import PageContainer from "@/app/components/container/PageContainer";
import HealthSafety from "@/app/components/apps/health-safety/index";

const InductionTrainingPage = () => {
  return (
    <PageContainer title="Induction & Training">
      <HealthSafety section="induction-training" />
    </PageContainer>
  );
};
export default InductionTrainingPage;
