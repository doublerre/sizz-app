import type { ReactNode } from "react";
import AdminPageHeader from "./AdminPageHeader";
import "./AdminPage.css";

export function SkeletonBlock({ className = "" }: { className?: string }) {
  return <div aria-hidden="true" className={`admin-skeleton-block ${className}`} />;
}

export function SkeletonStatus({ label, children }: { label: string; children: ReactNode }) {
  return (
    <>
      <span className="admin-loading-status" role="status">{label}</span>
      <div aria-hidden="true">{children}</div>
    </>
  );
}

export default function AdminSkeleton({
  label,
  variant = "rows",
  count = 4,
}: {
  label: string;
  variant?: "rows" | "cards" | "form" | "stats";
  count?: number;
}) {
  return (
    <SkeletonStatus label={label}>
      <div className={`admin-skeleton-layout admin-skeleton-layout--${variant}`}>
        {Array.from({ length: count }, (_, index) => (
          <div className="admin-skeleton-item" key={index}>
            <SkeletonBlock className="admin-skeleton-lead" />
            <SkeletonBlock className="admin-skeleton-line" />
            <SkeletonBlock className="admin-skeleton-short" />
          </div>
        ))}
      </div>
    </SkeletonStatus>
  );
}

export function AdminLoadingPage({
  title,
  variant,
}: {
  title: string;
  variant: "cards" | "rows" | "form";
}) {
  return (
    <section className="admin-workspace">
      <AdminPageHeader>
        <div>
          <h1 className="admin-page-title">{title}</h1>
          <SkeletonBlock className="admin-loading-subtitle" />
        </div>
      </AdminPageHeader>
      <div className="admin-page-body">
        <AdminSkeleton label={`Cargando ${title.toLocaleLowerCase("es-MX")}…`} variant={variant} />
      </div>
    </section>
  );
}
