"use client";

import React from "react";
import PageContainer from "@/app/components/container/PageContainer";
import BlankCard from "@/app/components/shared/BlankCard";
import PermissionGuard from "@/app/auth/PermissionGuard";
import BookkeeperActivityList from "@/app/components/apps/time-clock/activity";

const BookkeeperActivityPage = () => {
  return (
    <PageContainer title="Activity" description="Bookkeeper activities">
      <PermissionGuard permission="Bookkeeper">
        <BlankCard>
          <BookkeeperActivityList />
        </BlankCard>
      </PermissionGuard>
    </PageContainer>
  );
};

export default BookkeeperActivityPage;
