import { useState, type FormEvent } from "react";
import { useParams } from "react-router";
import { Mail, Pencil, RotateCw, Search, Trash2, UserPlus, Users } from "lucide-react";
import PageHeader from "@/components/common/PageHeader";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import EmptyState from "@/components/ui/EmptyState";
import ErrorState from "@/components/ui/ErrorState";
import Input from "@/components/ui/Input";
import Modal from "@/components/ui/Modal";
import Select from "@/components/ui/Select";
import Textarea from "@/components/ui/Textarea";
import { toast } from "@/components/ui/Toast";
import { useAuth } from "@/hooks/useAuth";
import {
  useWorkspaceInvitations,
  useWorkspaceMembers,
} from "@/hooks/useWorkspaceMembers";
import { useWorkspace } from "@/hooks/useWorkspaces";
import {
  addMemberSchema,
  inviteSchema,
  memberProfileSchema,
} from "@/lib/memberValidation";
import {
  assignableRoleValues,
  canManageMembers,
  getRoleLabel,
  memberRoleDescriptions,
} from "@/lib/roles";
import { toFieldErrors, type FieldErrors } from "@/lib/validation";
import { invitationService } from "@/services/invitation.service";
import { workspaceMemberService } from "@/services/workspaceMember.service";
import {
  getInvitationStatus,
  type Invitation,
  type InvitationRole,
} from "@/types/invitation";
import {
  getMemberUser,
  type MemberProfile,
  type MemberRole,
  type WorkspaceMember,
} from "@/types/workspace";

const invitationStatusVariant = {
  pending: "warning",
  accepted: "success",
  expired: "neutral",
} as const;

const Members = () => {
  const { workspaceId = "" } = useParams();
  const { user } = useAuth();
  const { workspace } = useWorkspace(workspaceId);
  const { members, loading, error, errorStatus, reload } =
    useWorkspaceMembers(workspaceId);
  const [memberQuery, setMemberQuery] = useState("");
  const [memberStatus, setMemberStatus] = useState<"all" | "active" | "disabled">("all");

  const currentMember = members.find(
    (member) => getMemberUser(member)?._id === user?._id,
  );
  const canManage = canManageMembers(currentMember?.role);

  const normalizedQuery = memberQuery.trim().toLowerCase();
  const visibleMembers = members.filter((member) => {
    if (memberStatus === "active" && !member.isActive) {
      return false;
    }
    if (memberStatus === "disabled" && member.isActive) {
      return false;
    }

    if (!normalizedQuery) {
      return true;
    }

    const memberUser = getMemberUser(member);
    const name = memberUser?.fullName ?? "";
    const email = memberUser?.email ?? "";
    const userId =
      typeof member.userId === "string"
        ? member.userId
        : (member.userId?._id ?? "");

    return [name, email, userId].some((value) =>
      value.toLowerCase().includes(normalizedQuery),
    );
  });
  const {
    invitations,
    loading: invitationsLoading,
    error: invitationsError,
    reload: reloadInvitations,
  } = useWorkspaceInvitations(workspaceId, canManage);

  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteForm, setInviteForm] = useState<{
    emails: string;
    role: InvitationRole;
  }>({ emails: "", role: "member" });
  const [inviteErrors, setInviteErrors] = useState<FieldErrors>({});
  const [inviting, setInviting] = useState(false);

  const [addOpen, setAddOpen] = useState(false);
  const [addForm, setAddForm] = useState<{
    userId: string;
    role: MemberRole;
  }>({ userId: "", role: "member" });
  const [addErrors, setAddErrors] = useState<FieldErrors>({});
  const [adding, setAdding] = useState(false);

  const [profileMember, setProfileMember] = useState<WorkspaceMember | null>(
    null,
  );
  const [profileForm, setProfileForm] = useState({
    bio: "",
    avatarUrl: "",
    phone: "",
    timezone: "",
  });
  const [profileErrors, setProfileErrors] = useState<FieldErrors>({});
  const [savingProfile, setSavingProfile] = useState(false);

  const [busyId, setBusyId] = useState<string | null>(null);
  const [disableTarget, setDisableTarget] = useState<WorkspaceMember | null>(
    null,
  );
  const [disableReason, setDisableReason] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<WorkspaceMember | null>(
    null,
  );
  const [invitationBusyId, setInvitationBusyId] = useState<string | null>(null);
  const [cancelInvitationTarget, setCancelInvitationTarget] =
    useState<Invitation | null>(null);

  const openInvite = () => {
    setInviteForm({ emails: "", role: "member" });
    setInviteErrors({});
    setInviteOpen(true);
  };

  const handleInvite = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const result = inviteSchema.safeParse(inviteForm);
    if (!result.success) {
      setInviteErrors(toFieldErrors(result.error));
      return;
    }

    setInviting(true);
    try {
      const response = await invitationService.send(workspaceId, result.data);
      if (!response.success) {
        toast.error(response.message);
        return;
      }

      const { created, skipped } = response.data;
      toast.success(
        `${created} invitation${created === 1 ? "" : "s"} sent`,
        skipped.length > 0
          ? { description: `Skipped existing invitations: ${skipped.join(", ")}` }
          : undefined,
      );
      setInviteOpen(false);
      await reloadInvitations();
    } catch (inviteError) {
      toast.error(
        inviteError instanceof Error
          ? inviteError.message
          : "Invitations could not be sent",
      );
    } finally {
      setInviting(false);
    }
  };

  const handleResendInvitation = async (invitationId: string) => {
    setInvitationBusyId(invitationId);
    try {
      const response = await invitationService.resend(workspaceId, invitationId);
      if (!response.success) {
        toast.error(response.message);
        return;
      }

      toast.success("Invitation resent");
      await reloadInvitations();
    } catch (resendError) {
      toast.error(
        resendError instanceof Error
          ? resendError.message
          : "Invitation could not be resent",
      );
    } finally {
      setInvitationBusyId(null);
    }
  };

  const handleCancelInvitation = async () => {
    if (!cancelInvitationTarget) {
      return;
    }

    setInvitationBusyId(cancelInvitationTarget._id);
    try {
      const response = await invitationService.cancel(
        workspaceId,
        cancelInvitationTarget._id,
      );
      if (!response.success) {
        toast.error(response.message);
        return;
      }

      toast.success("Invitation cancelled");
      setCancelInvitationTarget(null);
      await reloadInvitations();
    } catch (cancelError) {
      toast.error(
        cancelError instanceof Error
          ? cancelError.message
          : "Invitation could not be cancelled",
      );
    } finally {
      setInvitationBusyId(null);
    }
  };

  const handleAddMember = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const result = addMemberSchema.safeParse(addForm);
    if (!result.success) {
      setAddErrors(toFieldErrors(result.error));
      return;
    }

    setAdding(true);
    try {
      const response = await workspaceMemberService.add({
        workspaceId,
        userId: result.data.userId,
        role: result.data.role,
      });
      if (!response.success) {
        toast.error(response.message);
        return;
      }

      toast.success("Member added");
      setAddOpen(false);
      await reload();
    } catch (addError) {
      toast.error(
        addError instanceof Error ? addError.message : "Member could not be added",
      );
    } finally {
      setAdding(false);
    }
  };

  const handleRoleChange = async (member: WorkspaceMember, role: MemberRole) => {
    if (member.role === role) {
      return;
    }

    setBusyId(member._id);
    try {
      const response = await workspaceMemberService.updateRole(
        workspaceId,
        member._id,
        role,
      );
      if (!response.success) {
        toast.error(response.message);
        return;
      }
      toast.success("Member role updated");
      await reload();
    } catch (roleError) {
      toast.error(
        roleError instanceof Error
          ? roleError.message
          : "Member role could not be updated",
      );
    } finally {
      setBusyId(null);
    }
  };

  const openProfile = (member: WorkspaceMember) => {
    setProfileMember(member);
    setProfileForm({
      bio: member.profile?.bio ?? "",
      avatarUrl: member.profile?.avatarUrl ?? "",
      phone: member.profile?.phone ?? "",
      timezone: member.profile?.timezone ?? "",
    });
    setProfileErrors({});
  };

  const handleProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!profileMember) {
      return;
    }

    const result = memberProfileSchema.safeParse(profileForm);
    if (!result.success) {
      setProfileErrors(toFieldErrors(result.error));
      return;
    }

    const payload: MemberProfile = {
      bio: result.data.bio ?? "",
      avatarUrl: result.data.avatarUrl ?? "",
      phone: result.data.phone ?? "",
      timezone: result.data.timezone ?? "",
    };

    setSavingProfile(true);
    try {
      const response = await workspaceMemberService.updateProfile(
        workspaceId,
        profileMember._id,
        payload,
      );
      if (!response.success) {
        toast.error(response.message);
        return;
      }
      toast.success("Profile updated");
      setProfileMember(null);
      await reload();
    } catch (profileError) {
      toast.error(
        profileError instanceof Error
          ? profileError.message
          : "Profile could not be updated",
      );
    } finally {
      setSavingProfile(false);
    }
  };

  const handleToggleActive = async (member: WorkspaceMember) => {
    if (member.isActive) {
      setDisableReason("");
      setDisableTarget(member);
      return;
    }

    setBusyId(member._id);
    try {
      await workspaceMemberService.enable(workspaceId, member._id);
      toast.success("Member enabled");
      await reload();
    } catch (enableError) {
      toast.error(
        enableError instanceof Error
          ? enableError.message
          : "Member could not be enabled",
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleDisable = async () => {
    if (!disableTarget) {
      return;
    }

    setBusyId(disableTarget._id);
    try {
      await workspaceMemberService.disable(
        workspaceId,
        disableTarget._id,
        disableReason || undefined,
      );
      toast.success("Member disabled");
      setDisableTarget(null);
      await reload();
    } catch (disableError) {
      toast.error(
        disableError instanceof Error
          ? disableError.message
          : "Member could not be disabled",
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) {
      return;
    }

    setBusyId(deleteTarget._id);
    try {
      await workspaceMemberService.hardDelete(workspaceId, deleteTarget._id);
      toast.success("Member deleted");
      setDeleteTarget(null);
      await reload();
    } catch (deleteError) {
      toast.error(
        deleteError instanceof Error
          ? deleteError.message
          : "Member could not be deleted",
      );
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        breadcrumb={{
          label: workspace?.name ?? "Workspace",
          to: `/app/workspaces/${workspaceId}`,
        }}
        title="Members"
        description="Manage who can access this workspace and what role they hold."
        actions={
          canManage ? (
            <>
              <Button variant="secondary" onClick={() => setAddOpen(true)}>
                <UserPlus className="h-4 w-4" />
                Add by user ID
              </Button>
              <Button variant="primary" onClick={openInvite}>
                <Mail className="h-4 w-4" />
                Invite people
              </Button>
            </>
          ) : undefined
        }
      />

      {loading && (
        <div className="overflow-hidden rounded-xl border border-line bg-surface">
          <div className="flex flex-col gap-3 border-b border-line px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="h-4 w-32 animate-pulse rounded bg-line" />
            <div className="h-9 w-full animate-pulse rounded-lg bg-line/70 sm:w-72" />
          </div>
          <div className="divide-y divide-line">
            {[0, 1, 2, 3].map((item) => (
              <div key={item} className="flex items-center gap-3 px-5 py-4">
                <div className="h-8 w-8 shrink-0 animate-pulse rounded-full bg-line" />
                <div className="flex-1 space-y-2">
                  <div className="h-3.5 w-40 animate-pulse rounded bg-line" />
                  <div className="h-3 w-56 animate-pulse rounded bg-line/70" />
                </div>
                <div className="h-6 w-20 animate-pulse rounded-md bg-line" />
              </div>
            ))}
          </div>
        </div>
      )}

      {!loading && error && (
        <ErrorState message={error} status={errorStatus} onRetry={reload} />
      )}

      {!loading && !error && (
        <section className="overflow-hidden rounded-xl border border-line bg-surface">
          <div className="flex flex-col gap-3 border-b border-line px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-[13px] font-medium text-ink-soft">
              {visibleMembers.length} of {members.length} member
              {members.length === 1 ? "" : "s"}
            </h2>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="relative sm:w-64">
                <Search
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted"
                />
                <Input
                  id="member-search"
                  label="Search members"
                  type="search"
                  placeholder="Name, email, or ID"
                  value={memberQuery}
                  onChange={(event) => setMemberQuery(event.target.value)}
                  wrapperClassName="mb-0"
                  className="pl-9"
                  hideLabel
                />
              </div>
              <Select
                id="member-status-filter"
                label="Filter by status"
                value={memberStatus}
                onChange={(event) =>
                  setMemberStatus(
                    event.target.value as "all" | "active" | "disabled",
                  )
                }
                className="sm:w-36"
                hideLabel
              >
                <option value="all">All statuses</option>
                <option value="active">Active</option>
                <option value="disabled">Disabled</option>
              </Select>
            </div>
          </div>
          {members.length === 0 ? (
            <div className="p-5">
              <EmptyState
                icon={Users}
                title="No members yet"
                description="Add or invite people to give them access to this workspace."
                action={
                  canManage ? (
                    <Button variant="primary" onClick={openInvite}>
                      Invite people
                    </Button>
                  ) : undefined
                }
              />
            </div>
          ) : visibleMembers.length === 0 ? (
            <div className="p-5">
              <EmptyState
                icon={Users}
                title="No matching members"
                description="Try a different name, email, ID, or status."
                action={
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setMemberQuery("");
                      setMemberStatus("all");
                    }}
                  >
                    Clear filters
                  </Button>
                }
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead className="border-b border-line bg-canvas/60 text-left text-[11px] font-medium uppercase tracking-[0.08em] text-muted">
                  <tr>
                    <th className="px-5 py-3">Member</th>
                    <th className="px-5 py-3">Role</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {visibleMembers.map((member) => {
                    const memberUser = getMemberUser(member);
                    const isSelf = memberUser?._id === user?._id;
                    const isOwner = member.role === "owner";
                    const busy = busyId === member._id;
                    const canChangeRole =
                      canManage && !isOwner && !isSelf && !busy;
                    const name = memberUser?.fullName ?? "Unknown user";
                    const email =
                      memberUser?.email ??
                      (typeof member.userId === "string" ? member.userId : "");

                    return (
                      <tr key={member._id} className="hover:bg-canvas/50">
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-pine-tint text-xs font-semibold text-pine">
                              {name.trim().charAt(0).toUpperCase() || "?"}
                            </span>
                            <div className="min-w-0">
                              <p className="truncate font-medium text-ink">
                                {name}
                                {isSelf && (
                                  <span className="ml-2 text-[11px] font-normal text-muted">
                                    you
                                  </span>
                                )}
                              </p>
                              <p className="truncate text-xs text-muted">
                                {email}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-3.5">
                          {canChangeRole ? (
                            <div>
                              <Select
                                id={`role-${member._id}`}
                                label={`Role for ${name}`}
                                hideLabel
                                wrapperClassName=""
                                compact
                                aria-label={`Role for ${name}`}
                                aria-describedby={`role-description-${member._id}`}
                                value={member.role}
                                onChange={(event) =>
                                  handleRoleChange(
                                    member,
                                    event.target.value as MemberRole,
                                  )
                                }
                              >
                                {assignableRoleValues.map((role) => (
                                  <option
                                    key={role}
                                    value={role}
                                    title={memberRoleDescriptions[role]}
                                  >
                                    {getRoleLabel(role)}
                                  </option>
                                ))}
                              </Select>
                              <p
                                id={`role-description-${member._id}`}
                                className="mt-1 max-w-[220px] text-[11px] leading-snug text-muted"
                              >
                                {memberRoleDescriptions[member.role]}
                              </p>
                            </div>
                          ) : (
                            <span
                              className="text-[13px] text-ink-soft"
                              title={memberRoleDescriptions[member.role]}
                            >
                              {getRoleLabel(member.role)}
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-3.5">
                          <Badge
                            variant={member.isActive ? "success" : "danger"}
                            dot
                          >
                            {member.isActive ? "Active" : "Disabled"}
                          </Badge>
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="flex items-center justify-end gap-1">
                            {(isSelf || canManage) && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => openProfile(member)}
                              >
                                <Pencil className="h-3.5 w-3.5" />
                                Profile
                              </Button>
                            )}
                            {canManage && !isSelf && !isOwner && (
                              <>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  disabled={busy}
                                  onClick={() => handleToggleActive(member)}
                                >
                                  {member.isActive ? "Disable" : "Enable"}
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="text-danger hover:bg-danger-tint hover:text-danger"
                                  disabled={busy}
                                  onClick={() => setDeleteTarget(member)}
                                >
                                  Delete
                                </Button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {canManage && (
        <section className="overflow-hidden rounded-xl border border-line bg-surface">
          <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-4">
            <div>
              <h2 className="text-sm font-semibold text-ink">Invitations</h2>
              <p className="mt-0.5 text-[13px] text-muted">
                People invited by email to join this workspace.
              </p>
            </div>
            <Button variant="secondary" size="sm" onClick={openInvite}>
              <Mail className="h-4 w-4" />
              Invite
            </Button>
          </div>

          {invitationsLoading && (
            <div className="p-5">
              <div className="h-16 animate-pulse rounded-lg bg-canvas" />
            </div>
          )}

          {!invitationsLoading && invitationsError && (
            <div className="p-5">
              <p className="text-sm text-danger">{invitationsError}</p>
            </div>
          )}

          {!invitationsLoading &&
            !invitationsError &&
            invitations.length === 0 && (
              <div className="p-5">
                <EmptyState
                  icon={Mail}
                  title="No invitations yet"
                  description="Invite teammates by email to join this workspace."
                  action={
                    <Button variant="primary" onClick={openInvite}>
                      Invite people
                    </Button>
                  }
                />
              </div>
            )}

          {!invitationsLoading &&
            !invitationsError &&
            invitations.length > 0 && (
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead className="border-b border-line bg-canvas/60 text-left text-[11px] font-medium uppercase tracking-[0.08em] text-muted">
                    <tr>
                      <th className="px-5 py-3">Email</th>
                      <th className="px-5 py-3">Role</th>
                      <th className="px-5 py-3">Status</th>
                      <th className="px-5 py-3">Sent</th>
                      <th className="px-5 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {invitations.map((invitation) => {
                      const status = getInvitationStatus(invitation);
                      const busy = invitationBusyId === invitation._id;
                      return (
                        <tr key={invitation._id} className="hover:bg-canvas/50">
                          <td className="px-5 py-3.5 text-ink">
                            {invitation.email}
                          </td>
                          <td className="px-5 py-3.5 capitalize text-ink-soft">
                            {invitation.role}
                          </td>
                          <td className="px-5 py-3.5">
                            <Badge variant={invitationStatusVariant[status]} dot>
                              {status}
                            </Badge>
                          </td>
                          <td className="px-5 py-3.5 text-muted">
                            {invitation.createdAt
                              ? new Date(
                                  invitation.createdAt,
                                ).toLocaleDateString()
                              : "Not recorded"}
                          </td>
                          <td className="px-5 py-3.5">
                            {status !== "accepted" && (
                              <div className="flex justify-end gap-1">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() =>
                                    handleResendInvitation(invitation._id)
                                  }
                                  disabled={Boolean(invitationBusyId)}
                                  aria-label={`Resend invitation to ${invitation.email}`}
                                >
                                  <RotateCw className="h-3.5 w-3.5" />
                                  {busy ? "Working..." : "Resend"}
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="text-danger hover:bg-danger-tint hover:text-danger"
                                  onClick={() =>
                                    setCancelInvitationTarget(invitation)
                                  }
                                  disabled={Boolean(invitationBusyId)}
                                  aria-label={`Cancel invitation to ${invitation.email}`}
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                  Cancel
                                </Button>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
        </section>
      )}

      <Modal
        open={inviteOpen}
        title="Invite people"
        onClose={() => setInviteOpen(false)}
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setInviteOpen(false)}
              disabled={inviting}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              type="submit"
              form="invite-form"
              disabled={inviting}
            >
              {inviting ? "Sending..." : "Send invitations"}
            </Button>
          </>
        }
      >
        <form id="invite-form" onSubmit={handleInvite} noValidate>
          <Textarea
            id="invite-emails"
            label="Emails"
            rows={3}
            placeholder="ada@company.com, grace@company.com"
            value={inviteForm.emails}
            onChange={(event) => {
              setInviteForm((prev) => ({
                ...prev,
                emails: event.target.value,
              }));
              setInviteErrors((prev) => {
                const next = { ...prev };
                delete next.emails;
                return next;
              });
            }}
            error={inviteErrors.emails}
            required
          />
          <Select
            id="invite-role"
            label="Role"
            value={inviteForm.role}
            onChange={(event) =>
              setInviteForm((prev) => ({
                ...prev,
                role: event.target.value as InvitationRole,
              }))
            }
          >
            <option value="member">Member</option>
            <option value="admin">Admin</option>
          </Select>
          <p className="mt-3 text-xs text-muted">
            {memberRoleDescriptions[inviteForm.role]}
          </p>
          <p className="mt-1 text-xs text-muted">
            Separate multiple emails with commas, spaces, or new lines.
          </p>
        </form>
      </Modal>

      <Modal
        open={addOpen}
        title="Add member by user ID"
        onClose={() => setAddOpen(false)}
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setAddOpen(false)}
              disabled={adding}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              type="submit"
              form="add-member-form"
              disabled={adding}
            >
              {adding ? "Adding..." : "Add member"}
            </Button>
          </>
        }
      >
        <form id="add-member-form" onSubmit={handleAddMember} noValidate>
          <Input
            id="add-member-user-id"
            label="User ID"
            placeholder="MongoDB user id"
            value={addForm.userId}
            onChange={(event) => {
              setAddForm((prev) => ({
                ...prev,
                userId: event.target.value,
              }));
              setAddErrors((prev) => {
                const next = { ...prev };
                delete next.userId;
                return next;
              });
            }}
            error={addErrors.userId}
            required
          />
          <Select
            id="add-member-role"
            label="Role"
            value={addForm.role}
            onChange={(event) =>
              setAddForm((prev) => ({
                ...prev,
                role: event.target.value as MemberRole,
              }))
            }
          >
            {assignableRoleValues.map((role) => (
              <option key={role} value={role}>
                {getRoleLabel(role)}
              </option>
            ))}
          </Select>
          <p className="mt-3 text-xs text-muted">
            {memberRoleDescriptions[addForm.role]}
          </p>
          <p className="mt-1 text-xs text-muted">
            Prefer invitations for people who are not in the workspace yet.
          </p>
        </form>
      </Modal>

      <Modal
        open={Boolean(profileMember)}
        title="Member profile"
        onClose={() => setProfileMember(null)}
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setProfileMember(null)}
              disabled={savingProfile}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              type="submit"
              form="member-profile-form"
              disabled={savingProfile}
            >
              {savingProfile ? "Saving..." : "Save profile"}
            </Button>
          </>
        }
      >
        <form id="member-profile-form" onSubmit={handleProfile} noValidate>
          <Textarea
            id="profile-bio"
            label="Bio"
            rows={3}
            value={profileForm.bio}
            onChange={(event) => {
              setProfileForm((prev) => ({ ...prev, bio: event.target.value }));
              setProfileErrors((prev) => {
                const next = { ...prev };
                delete next.bio;
                return next;
              });
            }}
            error={profileErrors.bio}
          />
          <Input
            id="profile-avatar"
            label="Avatar URL"
            placeholder="https://example.com/avatar.png"
            value={profileForm.avatarUrl}
            onChange={(event) => {
              setProfileForm((prev) => ({
                ...prev,
                avatarUrl: event.target.value,
              }));
              setProfileErrors((prev) => {
                const next = { ...prev };
                delete next.avatarUrl;
                return next;
              });
            }}
            error={profileErrors.avatarUrl}
          />
          <Input
            id="profile-phone"
            label="Phone"
            value={profileForm.phone}
            onChange={(event) => {
              setProfileForm((prev) => ({ ...prev, phone: event.target.value }));
              setProfileErrors((prev) => {
                const next = { ...prev };
                delete next.phone;
                return next;
              });
            }}
            error={profileErrors.phone}
          />
          <Input
            id="profile-timezone"
            label="Timezone"
            placeholder="Asia/Dhaka"
            value={profileForm.timezone}
            onChange={(event) => {
              setProfileForm((prev) => ({
                ...prev,
                timezone: event.target.value,
              }));
              setProfileErrors((prev) => {
                const next = { ...prev };
                delete next.timezone;
                return next;
              });
            }}
            error={profileErrors.timezone}
          />
        </form>
      </Modal>

      <Modal
        open={Boolean(disableTarget)}
        title="Disable member"
        onClose={() => setDisableTarget(null)}
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setDisableTarget(null)}
              disabled={Boolean(busyId)}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={handleDisable}
              disabled={Boolean(busyId)}
            >
              {busyId ? "Disabling..." : "Disable member"}
            </Button>
          </>
        }
      >
        <p className="mb-4 text-sm leading-relaxed text-ink-soft">
          This member will lose access to the workspace until they are enabled
          again.
        </p>
        <Textarea
          id="disable-reason"
          label="Reason (optional)"
          rows={2}
          value={disableReason}
          onChange={(event) => setDisableReason(event.target.value)}
        />
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete member"
        message={`Delete ${
          deleteTarget
            ? (getMemberUser(deleteTarget)?.fullName ?? "this member")
            : "this member"
        } from the workspace? This cannot be undone.`}
        confirmLabel="Delete member"
        loading={Boolean(busyId)}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(cancelInvitationTarget)}
        title="Cancel invitation"
        message={`Cancel the invitation to ${cancelInvitationTarget?.email ?? "this person"}? They will no longer be able to accept it.`}
        confirmLabel="Cancel invitation"
        loading={Boolean(invitationBusyId)}
        onConfirm={handleCancelInvitation}
        onClose={() => setCancelInvitationTarget(null)}
      />
    </div>
  );
};

export default Members;
