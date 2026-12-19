import {
  Building2,
  FolderKanban,
  KanbanSquare,
  ListChecks,
  Mail,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";
import Container from "@/components/common/Container";

type Feature = {
  number: string;
  title: string;
  description: string;
  icon: LucideIcon;
};

const features: Feature[] = [
  {
    number: "01",
    title: "Workspaces",
    description:
      "Give each team its own boundary for people, projects, and boards.",
    icon: Building2,
  },
  {
    number: "02",
    title: "Projects",
    description: "Group related boards under one outcome inside a workspace.",
    icon: FolderKanban,
  },
  {
    number: "03",
    title: "Five-stage boards",
    description:
      "Backlog, To do, In progress, QA, and Done are ready on every new board.",
    icon: KanbanSquare,
  },
  {
    number: "04",
    title: "Task details",
    description:
      "Assign an owner, set priority, add a due date, and keep notes with the work.",
    icon: ListChecks,
  },
  {
    number: "05",
    title: "Role-based access",
    description:
      "Six workspace roles decide who can manage people, projects, and boards.",
    icon: ShieldCheck,
  },
  {
    number: "06",
    title: "Email invitations",
    description:
      "Invite teammates by email and choose the role they join the workspace with.",
    icon: Mail,
  },
];

const Features = () => {
  return (
    <section id="features" className="bg-canvas py-20 sm:py-24">
      <Container>
        <div className="mb-14 grid gap-6 md:grid-cols-[1fr_0.8fr] md:items-end">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-pine">
              Product
            </p>
            <h2 className="mt-3 font-display text-[38px] leading-[1.05] text-ink sm:text-[46px]">
              The pieces fit together.
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-muted md:justify-self-end">
            No disconnected tools. Workspaces hold the people, projects hold
            the intent, and boards hold the work.
          </p>
        </div>

        <div className="grid gap-x-10 md:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => {
            const Icon = feature.icon;
            return (
              <article
                key={feature.title}
                className="border-t border-line py-6"
              >
                <div className="flex items-center justify-between">
                  <span className="flex h-8 w-8 items-center justify-center rounded-md bg-pine-tint text-pine">
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="tabular text-[11px] text-muted">
                    {feature.number}
                  </span>
                </div>
                <h3 className="mt-4 text-[15px] font-semibold text-ink">
                  {feature.title}
                </h3>
                <p className="mt-2 max-w-sm text-[13px] leading-relaxed text-muted">
                  {feature.description}
                </p>
              </article>
            );
          })}
        </div>
      </Container>
    </section>
  );
};

export default Features;
