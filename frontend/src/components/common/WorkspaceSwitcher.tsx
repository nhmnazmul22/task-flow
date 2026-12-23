import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";
import CreateWorkspaceModal from "@/components/workspaces/CreateWorkspaceModal";
import DropdownSelect from "@/components/ui/DropdownSelect";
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
  const { workspaces, reload } = useWorkspaceList();
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [createOpen, setCreateOpen] = useState(false);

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
    navigate(`/app/workspaces/${id}`);
  };

  return (
    <>
      <DropdownSelect
        id={compact ? "workspace-switcher-compact" : "workspace-switcher"}
        label={currentOrganization?.name ?? "Organization"}
        hideLabel={compact}
        labelClassName="mb-1 block text-[11px] font-medium text-muted"
        wrapperClassName={compact ? "" : "mb-0"}
        ariaLabel={compact ? "Select workspace" : undefined}
        emptyLabel="No workspaces"
        value={activeId}
        options={workspaces.map((item) => ({
          value: item._id,
          label: item.name,
        }))}
        action={{
          label: "Create new workspace",
          onSelect: () => {
            onNavigate?.();
            setCreateOpen(true);
          },
        }}
        onSelect={handleSelect}
      />
      <CreateWorkspaceModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={(created) => {
          setCreateOpen(false);
          void reload();
          navigate(`/app/workspaces/${created._id}`);
        }}
      />
    </>
  );
};

export default WorkspaceSwitcher;
