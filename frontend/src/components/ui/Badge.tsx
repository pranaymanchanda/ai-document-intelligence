import { cn } from "@/lib/utils";

interface BadgeProps {
  children: React.ReactNode;
  className?: string;
  variant?: "default" | "success" | "warning" | "error" | "info";
}

const variants = {
  default: "bg-gray-100 text-gray-700",
  success: "bg-green-100 text-green-800",
  warning: "bg-yellow-100 text-yellow-800",
  error: "bg-red-100 text-red-800",
  info: "bg-blue-100 text-blue-800",
};

export function Badge({ children, className, variant = "default" }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium",
        variants[variant],
        className
      )}
    >
      {children}
    </span>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const config: Record<string, { label: string; variant: BadgeProps["variant"] }> = {
    pending: { label: "Pending", variant: "warning" },
    processing: { label: "Processing", variant: "info" },
    ready: { label: "Ready", variant: "success" },
    failed: { label: "Failed", variant: "error" },
  };
  const c = config[status] ?? { label: status, variant: "default" };
  return <Badge variant={c.variant}>{c.label}</Badge>;
}

export function RoleBadge({ role }: { role: string }) {
  const config: Record<string, { label: string; variant: BadgeProps["variant"] }> = {
    admin: { label: "Admin", variant: "error" },
    editor: { label: "Editor", variant: "info" },
    viewer: { label: "Viewer", variant: "default" },
  };
  const c = config[role] ?? { label: role, variant: "default" };
  return <Badge variant={c.variant}>{c.label}</Badge>;
}
