import React from "react";
import { StudentShell } from "@/components/StudentShell";

export default function PanelLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <StudentShell>{children}</StudentShell>;
}
