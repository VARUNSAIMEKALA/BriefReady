import { WorkspaceHost } from "@/frontend/components/WorkspaceHost";

export default function WorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <WorkspaceHost>{children}</WorkspaceHost>;
}
