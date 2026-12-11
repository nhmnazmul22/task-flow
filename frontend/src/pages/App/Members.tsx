import { useState, type FormEvent } from "react";
import { Link, useParams } from "react-router";
import { ArrowLeft, Mail, Pencil, RefreshCw, UserPlus } from "lucide-react";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import EmptyState from "@/components/ui/EmptyState";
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
} from "@/lib/roles";
import { toFieldErrors, type FieldErrors } from "@/lib/validation";
import { invitationService } from "@/services/invitation.service";
import { workspaceMemberService } from "@/services/workspaceMember.service";
import {
  getInvitationStatus,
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
  const { members, loading, error, reload } =
    useWorkspaceMembers(workspaceId);

  const currentMember = members.find(
    (member) => getMemberUser(member)?._id === user?._id,
  );
  const canManage = canManageMembers(currentMember?.role);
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
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <Link
          to={`/app/workspaces/${workspaceId}`}
          className="inline-flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-slate-700"
        >
          <ArrowLeft className="w-4 h-4" />
          {workspace?.name ?? "Workspace"}
        </Link>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Members</h1>
            <p className="mt-1 text-sm text-slate-500">
              Manage who can access this workspace.
            </p>
          </div>
          {canManage && (
            <div className="flex items-center gap-2">
              <Button variant="secondary" onClick={() => setAddOpen(true)}>
                <span className="flex items-center gap-2">
                  <UserPlus className="w-4 h-4" />
                  Add by user ID
                </span>
              </Button>
              <Button variant="primary" onClick={openInvite}>
                <span className="flex items-center gap-2">
                  <Mail className="w-4 h-4" />
                  Invite people
                </span>
              </Button>
            </div>
          )}
        </div>
      </div>

      {loading && (
        <div className="h-40 animate-pulse rounded-xl border border-slate-200 bg-white" />
      )}

      {!loading && error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-5">
          <p className="text-sm text-red-600">{error}</p>
          <Button variant="secondary" className="mt-3" onClick={reload}>
            <span className="flex items-center gap-2">
              <RefreshCw className="w-4 h-4" />
              Try again
            </span>
          </Button>
        </div>
      )}

      {!loading && !error && (
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-medium">Member</th>
                  <th className="px-5 py-3 font-medium">Role</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {members.map((member) => {
                  const memberUser = getMemberUser(member);
                  const isSelf = memberUser?._id === user?._id;
                  const isOwner = member.role === "owner";
                  const busy = busyId === member._id;
                  const canChangeRole =
                    canManage && !isOwner && !isSelf && !busy;

                  return (
                    <tr key={member._id}>
                      <td className="px-5 py-4">
                        <p className="font-medium text-slate-800">
                          {memberUser?.fullName ?? "Unknown user"}
                          {isSelf && (
                            <span className="ml-2 text-xs text-slate-400">
                              you
                            </span>
                          )}
                        </p>
                        <p className="text-xs text-slate-500">
                          {memberUser?.email ??
                            (typeof member.userId === "string"
                              ? member.userId
                              : "")}
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        {canChangeRole ? (
                          <select
                            aria-label={`Role for ${memberUser?.fullName ?? "member"}`}
                            value={member.role}
                            onChange={(event) =>
                              handleRoleChange(
                                member,
                                event.target.value as MemberRole,
                              )
                            }
                            className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-400"
                          >
                            {member.role === "owner" && (
                              <option value="owner">Owner</option>
                            )}
                            {assignableRoleValues.map((role) => (
                              <option key={role} value={role}>
                                {getRoleLabel(role)}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <span className="text-slate-700">
                            {getRoleLabel(member.role)}
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <Badge
                          variant={member.isActive ? "success" : "danger"}
                        >
                          {member.isActive ? "Active" : "Disabled"}
                        </Badge>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-2">
                          {(isSelf || canManage) && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => openProfile(member)}
                            >
                              <span className="flex items-center gap-1">
                                <Pencil className="w-3.5 h-3.5" />
                                Profile
                              </span>
                            </Button>
                          )}
                          {canManage && !isSelf && !isOwner && (
                            <>
                              <Button
                                variant="secondary"
                                size="sm"
                                disabled={busy}
                                onClick={() => handleToggleActive(member)}
                              >
                                {member.isActive ? "Disable" : "Enable"}
                              </Button>
                              <Button
                                variant="danger"
                                size="sm"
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
        </section>
      )}

      {canManage && (
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">
              Invitations
            </h2>
            <Button variant="secondary" size="sm" onClick={openInvite}>
              <span className="flex items-center gap-2">
                <Mail className="w-4 h-4" />
                Invite
              </span>
            </Button>
          </div>

          {invitationsLoading && (
            <div className="mt-4 h-16 animate-pulse rounded-lg bg-slate-100" />
          )}

          {!invitationsLoading && invitationsError && (
            <p className="mt-4 text-sm text-red-600">{invitationsError}</p>
          )}

          {!invitationsLoading &&
            !invitationsError &&
            invitations.length === 0 && (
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
            )}

          {!invitationsLoading &&
            !invitationsError &&
            invitations.length > 0 && (
              <div className="mt-4 overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-sm">
                  <thead className="text-left text-xs uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="py-2 pr-4 font-medium">Email</th>
                      <th className="py-2 pr-4 font-medium">Role</th>
                      <th className="py-2 pr-4 font-medium">Status</th>
                      <th className="py-2 font-medium">Sent</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {invitations.map((invitation) => {
                      const status = getInvitationStatus(invitation);
                      return (
                        <tr key={invitation._id}>
                          <td className="py-3 pr-4 text-slate-700">
                            {invitation.email}
                          </td>
                          <td className="py-3 pr-4 capitalize text-slate-700">
                            {invitation.role}
                          </td>
                          <td className="py-3 pr-4">
                            <Badge variant={invitationStatusVariant[status]}>
                              {status}
                            </Badge>
                          </td>
                          <td className="py-3 text-slate-500">
                            {invitation.createdAt
                              ? new Date(
                                  invitation.createdAt,
                                ).toLocaleDateString()
                              : "—"}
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
          <p className="text-xs text-slate-500">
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
          <p className="text-xs text-slate-500">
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
            placeholder="+15551234567"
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
            placeholder="Europe/London"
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
        <p className="text-sm text-slate-600">
          The member keeps their record but loses access until enabled again.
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
        message="This permanently removes the member from the workspace. This cannot be undone."
        confirmLabel="Delete member"
        loading={Boolean(busyId)}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
};

export default Members;
