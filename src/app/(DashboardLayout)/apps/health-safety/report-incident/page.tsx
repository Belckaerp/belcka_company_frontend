import React from "react";
import PageContainer from "@/app/components/container/PageContainer";
import HealthSafety from "@/app/components/apps/health-safety/index";

const ReportIncidentPage = () => {
  return (
    <PageContainer title="Report Incident">
      <HealthSafety section="report-incident" />
    </PageContainer>
  );
};
export default ReportIncidentPage;
