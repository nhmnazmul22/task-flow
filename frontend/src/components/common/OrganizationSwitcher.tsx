import { useEffect, useState } from "react";
import { toast } from "@/components/ui/Toast";
import { useAuth } from "@/hooks/useAuth";
import { authService } from "@/services/auth.service";
import { getUserTenantId, type Organization } from "@/types/auth";

type OrganizationSwitcherProps = {
  compact?: boolean;
};

const OrganizationSwitcher = ({ compact = false }: OrganizationSwitcherProps) => {
  const { user } = useAuth();
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [switching, setSwitching] = useState(false);
  const currentTenantId = getUserTenantId(user?.tenantId);

  useEffect(() => {
    authService
      .organizations()
      .then((response) => {
        if (response.success) {
          setOrganizations(response.data);
        }
      })
      .catch(() => {
        // The sidebar stays usable without the switcher if the request fails.
      });
  }, []);

  const handleSwitch = async (tenantId: string) => {
    if (tenantId === currentTenantId || switching) {
      return;
    }

    setSwitching(true);
    try {
      const response = await authService.switchOrganization(tenantId);
      if (!response.success) {
        toast.error(response.message);
        setSwitching(false);
        return;
      }
      window.location.assign("/app");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Organization could not be switched",
      );
      setSwitching(false);
    }
  };

  const currentOrganization = organizations.find(
    (organization) => organization._id === currentTenantId,
  );

  return (
    <div>
      {!compact && (
        <label
          htmlFor="organization-switcher"
          className="mb-1 block text-[11px] font-medium text-muted"
        >
          {currentOrganization?.name ?? "Organization"}
        </label>
      )}
      <select
        id={compact ? "organization-switcher-compact" : "organization-switcher"}
        aria-label={compact ? "Switch organization" : "Select organization"}
        value={currentTenantId ?? ""}
        disabled={switching || organizations.length === 0}
        onChange={(event) => handleSwitch(event.target.value)}
        className="h-8 w-full rounded-md border border-line bg-canvas px-2 text-[13px] font-medium text-ink transition-colors focus:outline-none focus:ring-2 focus:ring-pine/20 disabled:opacity-60"
      >
        {organizations.length === 0 && <option value="">Organization</option>}
        {organizations.map((organization) => (
          <option key={organization._id} value={organization._id}>
            {organization.name}
          </option>
        ))}
      </select>
    </div>
  );
};

export default OrganizationSwitcher;
