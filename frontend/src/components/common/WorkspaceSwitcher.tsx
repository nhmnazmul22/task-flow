import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { useAuth } from "@/hooks/useAuth";
import { useWorkspaceList } from "@/hooks/useWorkspaces";
import { authService } from "@/services/auth.service";
import { getUserTenantId, type Organization } from "@/types/auth";

type WorkspaceSwitcherProps = {
  compact?: boolean;
  onNavigate?: () => void;
};

const WorkspaceSwitcher = ({
  compact = false,
  onNavigate,
}: WorkspaceSwitcherProps) => {
  const { workspaceId = "" } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { workspaces } = useWorkspaceList();
  const [organizations, setOrganizations] = useState<Organization[]>([]);

  useEffect(() => {
    authService
      .organizations()
      .then((response) => {
        if (response.success) {
          setOrganizations(response.data);
        }
      })
      .catch(() => {
        // The workspace selector stays usable without the organization label.
      });
  }, []);

  const activeId = workspaceId || workspaces[0]?._id || "";
  const currentOrganization = organizations.find(
    (organization) => organization._id === getUserTenantId(user?.tenantId),
  );

  const handleSelect = (id: string) => {
    onNavigate?.();
    if (id) {
      navigate(`/app/workspaces/${id}`);
    }
  };

  return (
    <div>
      {!compact && (
        <label
          htmlFor="workspace-switcher"
          className="mb-1 block text-[11px] font-medium text-muted"
        >
          {currentOrganization?.name ?? "Organization"}
        </label>
      )}
      <select
        id={compact ? "workspace-switcher-compact" : "workspace-switcher"}
        aria-label="Select workspace"
        value={activeId}
        onChange={(event) => handleSelect(event.target.value)}
        className="h-8 w-full rounded-md border border-line bg-canvas px-2 text-[13px] font-medium text-ink transition-colors focus:outline-none focus:ring-2 focus:ring-pine/20 disabled:opacity-60"
      >
        {workspaces.length === 0 && <option value="">No workspaces</option>}
        {workspaces.map((item) => (
          <option key={item._id} value={item._id}>
            {item.name}
          </option>
        ))}
      </select>
    </div>
  );
};

export default WorkspaceSwitcher;
