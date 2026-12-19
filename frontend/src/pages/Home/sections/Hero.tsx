import { Link } from "react-router";
import { ArrowUpRight } from "lucide-react";
import Container from "@/components/common/Container";
import Button from "@/components/ui/Button";

type PreviewCard = {
  title: string;
  priority?: "amber" | "plum" | "danger";
  meta?: string;
};

type PreviewColumn = {
  title: string;
  marker: string;
  cards: PreviewCard[];
};

const columns: PreviewColumn[] = [
  {
    title: "Backlog",
    marker: "bg-muted/50",
    cards: [{ title: "Scope handoff rules" }, { title: "Audit empty states" }],
  },
  {
    title: "To do",
    marker: "bg-ink/35",
    cards: [{ title: "Set up QA pass" }],
  },
  {
    title: "In progress",
    marker: "bg-amber",
    cards: [
      { title: "Board filters", priority: "amber", meta: "Today" },
      { title: "Session refresh", priority: "plum" },
    ],
  },
  {
    title: "QA",
    marker: "bg-plum",
    cards: [{ title: "Invite flow", priority: "plum" }],
  },
  {
    title: "Done",
    marker: "bg-pine",
    cards: [{ title: "Workspace setup", priority: "danger" }],
  },
];

const priorityTone: Record<NonNullable<PreviewCard["priority"]>, string> = {
  amber: "bg-amber",
  plum: "bg-plum",
  danger: "bg-danger",
};

const Hero = () => {
  return (
    <section className="relative overflow-hidden bg-pine-deep text-white">
      <div className="grid-field absolute inset-0" aria-hidden="true" />
      <div
        aria-hidden="true"
        className="absolute -top-40 -right-32 h-[28rem] w-[28rem] rounded-full bg-pine/60 blur-3xl"
      />

      <Container className="relative pt-20 pb-16 sm:pt-28 lg:pt-32">
        <div className="grid items-end gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
          <div className="max-w-2xl animate-rise">
            <span className="inline-flex items-center gap-2 rounded-md border border-white/15 bg-white/5 px-2.5 py-1 text-xs font-medium text-pine-tint">
              <span className="h-1.5 w-1.5 rounded-full bg-pine-tint" />
              Task management without the noise
            </span>

            <h1 className="mt-7 font-display text-[52px] leading-[0.98] sm:text-[68px] lg:text-[76px]">
              Work, in flow.
            </h1>
            <p className="mt-6 max-w-xl text-[16px] leading-relaxed text-white/65 sm:text-lg">
              Workspaces, projects, and boards share one source of truth. Every
              role sees the same next step, from backlog to done.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-3">
              <Link to="/signup">
                <Button variant="secondary" size="lg">
                  Start a workspace
                  <ArrowUpRight className="h-4 w-4" />
                </Button>
              </Link>
              <a
                href="#how-it-works"
                className="inline-flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-white/70 transition-colors hover:text-white"
              >
                See how it works
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </div>

            <div className="mt-10 flex flex-wrap gap-x-5 gap-y-2 text-[12px] text-white/45">
              <span>Five delivery stages</span>
              <span aria-hidden="true">·</span>
              <span>Six workspace roles</span>
              <span aria-hidden="true">·</span>
              <span>Tenant-isolated work</span>
            </div>
          </div>

          <div className="animate-rise rounded-xl border border-white/10 bg-surface p-3 shadow-lift">
            <div className="flex items-center justify-between border-b border-line px-2 pb-2.5">
              <p className="text-[12px] font-semibold text-ink">Delivery board</p>
              <p className="tabular text-[11px] text-muted">
                5 stages · 1 source of truth
              </p>
            </div>

            <div className="no-scrollbar flex gap-2 overflow-x-auto pt-2.5">
              {columns.map((column) => (
                <div
                  key={column.title}
                  className="min-w-[150px] flex-1 rounded-md bg-canvas p-2"
                >
                  <div className="flex items-center gap-1.5 px-1 pb-2 text-[10px] font-medium text-ink-soft">
                    <span
                      className={`h-1.5 w-1.5 shrink-0 rounded-full ${column.marker}`}
                    />
                    <span className="truncate">{column.title}</span>
                    <span className="tabular ml-auto text-muted">
                      {column.cards.length}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    {column.cards.map((card) => (
                      <div
                        key={card.title}
                        className="rounded border border-line bg-surface p-2"
                      >
                        <div className="flex items-start gap-1.5">
                          {card.priority && (
                            <span
                              className={`mt-0.5 h-1 w-1 shrink-0 rounded-full ${priorityTone[card.priority]}`}
                            />
                          )}
                          <p className="text-[11px] leading-snug font-medium text-ink">
                            {card.title}
                          </p>
                        </div>
                        {card.meta && (
                          <p className="tabular mt-1.5 text-[10px] text-muted">
                            {card.meta}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between border-t border-line px-2 pt-2.5 text-[10px] text-muted">
              <span>Assignees, priority, and due dates stay on the card.</span>
              <span className="tabular hidden sm:inline">Workspace / Board</span>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
};

export default Hero;
