import { Stack } from "expo-router";
import React from "react";
import { RouteErrorBoundary } from "@/components/RouteErrorBoundary";

export { RouteErrorBoundary as ErrorBoundary };

export default function SubscriptionLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
      }}
    />
  );
}
