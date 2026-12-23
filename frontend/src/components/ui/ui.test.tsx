import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Button from "@/components/ui/Button";
import DropdownSelect from "@/components/ui/DropdownSelect";
import Select from "@/components/ui/Select";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import EmptyState from "@/components/ui/EmptyState";
import ErrorState from "@/components/ui/ErrorState";
import Input from "@/components/ui/Input";
import Modal from "@/components/ui/Modal";
import { Building2 } from "lucide-react";

describe("Button", () => {
  it("renders its label and handles clicks", async () => {
    const onClick = vi.fn();
    const user = userEvent.setup();

    render(<Button onClick={onClick}>Save changes</Button>);
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("does not fire when disabled", async () => {
    const onClick = vi.fn();
    const user = userEvent.setup();

    render(
      <Button disabled onClick={onClick}>
        Saving...
      </Button>,
    );
    await user.click(screen.getByRole("button", { name: "Saving..." }));

    expect(onClick).not.toHaveBeenCalled();
  });
});

describe("Input", () => {
  it("links the label and describes validation errors", () => {
    render(
      <Input
        id="email"
        label="Email"
        value="not-an-email"
        error="Enter a valid email"
        readOnly
      />,
    );

    const input = screen.getByLabelText("Email");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("Enter a valid email");
  });
});

describe("EmptyState", () => {
  it("renders the title, description, and action", () => {
    render(
      <EmptyState
        icon={Building2}
        title="No workspaces yet"
        description="Create your first workspace."
        action={<Button>Create workspace</Button>}
      />,
    );

    expect(screen.getByText("No workspaces yet")).toBeInTheDocument();
    expect(screen.getByText("Create your first workspace.")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Create workspace" }),
    ).toBeInTheDocument();
  });
});

describe("ErrorState", () => {
  it("shows the failure message and retries", async () => {
    const onRetry = vi.fn();
    const user = userEvent.setup();

    render(
      <ErrorState message="Network unavailable" onRetry={onRetry} />,
    );

    expect(screen.getByText("Network unavailable")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Try again" }));

    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("shows an access message and hides retry for forbidden responses", () => {
    render(
      <ErrorState message="Forbidden" status={403} onRetry={vi.fn()} />,
    );

    expect(screen.getByText("You do not have access")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Try again" }),
    ).not.toBeInTheDocument();
  });
});

describe("ConfirmDialog", () => {
  it("confirms and cancels the action", async () => {
    const onConfirm = vi.fn();
    const onClose = vi.fn();
    const user = userEvent.setup();

    render(
      <ConfirmDialog
        open
        title="Delete board"
        message="This cannot be undone."
        confirmLabel="Delete board"
        onConfirm={onConfirm}
        onClose={onClose}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Delete board" }));
    expect(onConfirm).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

const ModalHarness = () => {
  const [open, setOpen] = useState(false);

  return (
    <div>
      <button type="button" onClick={() => setOpen(true)}>
        Open modal
      </button>
      <Modal
        open={open}
        title="Edit profile"
        onClose={() => setOpen(false)}
        footer={<Button type="button">Save</Button>}
      >
        <Input id="modal-name" label="Name" defaultValue="Ada" />
      </Modal>
    </div>
  );
};

describe("Modal", () => {
  it("moves focus inside, closes on Escape, and restores focus", async () => {
    const user = userEvent.setup();

    render(<ModalHarness />);
    await user.click(screen.getByRole("button", { name: "Open modal" }));

    const closeButton = screen.getByRole("button", { name: "Close" });
    expect(closeButton).toHaveFocus();

    await user.keyboard("{Escape}");

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Open modal" })).toHaveFocus();
  });

  it("supports a right-side drawer placement", () => {
    render(
      <Modal open title="Task details" placement="right" onClose={vi.fn()}>
        <p>Task content</p>
      </Modal>,
    );

    expect(screen.getByRole("dialog")).toHaveClass("animate-slide-in-right");
  });
});

describe("Select", () => {
  it("uses a custom chevron and supports compact mode", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(
      <Select
        id="workspace-select"
        label="Workspace"
        hideLabel
        compact
        aria-label="Select workspace"
        onChange={onChange}
      >
        <option value="a">Acme</option>
        <option value="b">Side project</option>
      </Select>,
    );

    const select = screen.getByRole("combobox", { name: "Select workspace" });
    expect(select).toHaveClass("appearance-none", "h-9");
    expect(document.querySelector("svg.lucide-chevron-down")).toHaveClass(
      "pointer-events-none",
    );

    await user.selectOptions(select, "b");
    expect(onChange).toHaveBeenCalledTimes(1);
  });
});

describe("DropdownSelect", () => {
  it("renders styled options and an action button, then closes on Escape", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    const onAction = vi.fn();

    render(
      <DropdownSelect
        id="org-dropdown"
        label="Nazmul's Organization"
        value="a"
        options={[
          { value: "a", label: "Acme" },
          { value: "b", label: "Side project" },
        ]}
        action={{ label: "Create new workspace", onSelect: onAction }}
        onSelect={onSelect}
      />,
    );

    const trigger = screen.getByRole("button", {
      name: "Nazmul's Organization",
    });
    expect(trigger).toHaveAttribute("aria-expanded", "false");

    await user.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("option", { name: "Acme" })).toHaveAttribute(
      "aria-selected",
      "true",
    );

    await user.click(screen.getByRole("option", { name: "Side project" }));
    expect(onSelect).toHaveBeenCalledWith("b");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();

    await user.click(trigger);
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();

    await user.click(trigger);
    await user.click(screen.getByRole("button", { name: "Create new workspace" }));
    expect(onAction).toHaveBeenCalledTimes(1);
  });
});
