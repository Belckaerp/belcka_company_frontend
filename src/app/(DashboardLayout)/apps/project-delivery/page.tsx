"use client";

import React from "react";
import { Box, Typography } from "@mui/material";
import PageContainer from "@/app/components/container/PageContainer";
import BlankCard from "@/app/components/shared/BlankCard";

// Project Delivery section: no screens yet.
export default function ProjectDeliveryPage() {
  return (
    <PageContainer title="Project Delivery" description="Project Delivery">
      <BlankCard>
        <Box sx={{ p: 6, textAlign: "center" }}>
          <Typography variant="h6">Project Delivery</Typography>
          <Typography color="text.secondary" sx={{ mt: 1 }}>
            No screens have been added to this section yet.
          </Typography>
        </Box>
      </BlankCard>
    </PageContainer>
  );
}
