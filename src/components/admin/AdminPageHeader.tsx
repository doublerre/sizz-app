import type { ReactNode } from "react";
import "./AdminPage.css";

export default function AdminPageHeader({ children }: { children: ReactNode }) {
  return <header className="admin-page-header">{children}</header>;
}
