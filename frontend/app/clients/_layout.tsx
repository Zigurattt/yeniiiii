import { Stack } from "expo-router";
import React from "react";

export default function ClientsLayout() {
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: "#fff" } }} />;
}
