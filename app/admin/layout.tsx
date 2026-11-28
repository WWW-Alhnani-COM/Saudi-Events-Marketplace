import type { ReactNode } from "react";
import { AdminAuthGuard } from "./admin-auth-guard";

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <AdminAuthGuard>{children}</AdminAuthGuard>;
}
