import { Link } from "react-router";
import { motion, useReducedMotion } from "motion/react";
import { ArrowRight } from "lucide-react";
import Container from "@/components/common/Container";
import Button from "@/components/ui/Button";

type PreviewCard = {
  title: string;
  note?: string;
  tone?: "amber" | "plum" | "pine";
};

type PreviewColumn = {
  name: string;
  dot: string;
  cards: PreviewCard[];
};

const columns: PreviewColumn[] = [
  {
    name: "Backlog",
    dot: "bg-muted/45",
    cards: [
      { title: "Write release notes" },
      { title: "Sort onboarding feedback", note: "3 items" },
    ],
  },
  {
    name: "In progress",
    dot: "bg-amber",
    cards: [
      { title: "Board permissions", tone: "amber", note: "Today" },
      { title: "Invite flow copy", tone: "plum" },
    ],
  },
  {
    name: "QA",
    dot: "bg-plum",
    cards: [{ title: "Workspace settings", tone: "plum", note: "Review" }],
  },
  {
    name: "Done",
    dot: "bg-pine",
    cards: [{ title: "Project setup", tone: "pine" }],
  },
];

const toneClass: Record<NonNullable<PreviewCard["tone"]>, string> = {
  amber: "bg-amber",
  plum: "bg-plum",
  pine: "bg-pine",
};

const Opening = () => {
  const reduceMotion = useReducedMotion();

  const reveal = (delay: number) =>
    reduceMotion
      ? {}
      : {
          initial: { opacity: 0, y: 14 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.55, delay, ease: [0.22, 1, 0.36, 1] as const },
        };

  const revealSoft = (delay: number) =>
    reduceMotion
      ? {}
      : {
          initial: { opacity: 0, y: 18 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] as const },
        };

  return (
    <section className="relative overflow-hidden border-b border-line bg-canvas">
      <div className="grid-field-light absolute inset-0" aria-hidden="true" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-[-8rem] right-[-6rem] h-[24rem] w-[24rem] rounded-full bg-pine/6 blur-3xl"
      />

      <Container className="relative py-16 sm:py-20 lg:py-24">
        <div className="grid items-end gap-12 lg:grid-cols-[0.95fr_1.05fr] lg:gap-10">
          <div className="max-w-xl">
            <motion.p
              {...reveal(0)}
              className="text-[13px] font-medium tracking-[0.01em] text-pine"
            >
              Task management for teams that need clarity
            </motion.p>

            <motion.h1
              {...reveal(0.06)}
              className="mt-5 font-display text-[48px] leading-[0.96] text-ink sm:text-[62px] lg:text-[74px]"
            >
              The shape of
              <br />
              your work, visible.
            </motion.h1>

            <motion.p
              {...reveal(0.14)}
              className="mt-6 max-w-lg text-[16px] leading-relaxed text-ink-soft"
            >
              TaskFlow brings workspaces, projects, and boards into one calm
              place. Everyone sees what is moving, what is blocked, and what is
              done.
            </motion.p>

            <motion.div
              {...reveal(0.22)}
              className="mt-8 flex flex-wrap items-center gap-3"
            >
              <Link to="/signup">
                <Button variant="primary" size="lg">
                  Create a workspace
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <a
                href="#structure"
                className="inline-flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-ink-soft transition-colors hover:text-ink"
              >
                See the structure
              </a>
            </motion.div>

            <motion.div
              {...reveal(0.3)}
              className="mt-10 flex items-center gap-6 border-t border-line pt-5 text-[12px] text-muted"
            >
              <span className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-pine" />
                Multi-tenant workspaces
              </span>
              <span className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-amber" />
                Five delivery stages
              </span>
            </motion.div>
          </div>

          <motion.div
            {...revealSoft(0.18)}
            className="rounded-xl border border-line bg-surface p-3 shadow-lift"
            aria-label="Preview of a TaskFlow board"
          >
            <div className="flex items-center justify-between gap-4 border-b border-line px-2 pb-3">
              <div>
                <p className="text-[13px] font-semibold text-ink">
                  Product delivery
                </p>
                <p className="mt-0.5 text-[11px] text-muted">
                  Workspace / Website project
                </p>
              </div>
              <div className="flex items-center gap-2 text-[11px] text-muted">
                <span className="tabular">8 tasks</span>
                <span className="h-1 w-1 rounded-full bg-line" />
                <span className="flex items-center gap-1.5 text-pine">
                  <span className="h-1.5 w-1.5 rounded-full bg-pine" />
                  On track
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-3 sm:grid-cols-4">
              {columns.map((column, columnIndex) => (
                <motion.div
                  key={column.name}
                  {...(reduceMotion
                    ? {}
                    : {
                        initial: { opacity: 0, y: 10 },
                        animate: { opacity: 1, y: 0 },
                        transition: {
                          duration: 0.45,
                          delay: 0.28 + columnIndex * 0.06,
                          ease: [0.22, 1, 0.36, 1],
                        },
                      })}
                  className="rounded-lg bg-canvas p-2"
                >
                  <div className="flex items-center gap-1.5 px-1 pb-2">
                    <span
                      className={`h-1.5 w-1.5 shrink-0 rounded-full ${column.dot}`}
                    />
                    <p className="truncate text-[11px] font-medium text-ink-soft">
                      {column.name}
                    </p>
                    <span className="tabular ml-auto text-[10px] text-muted">
                      {column.cards.length}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    {column.cards.map((card) => (
                      <div
                        key={card.title}
                        className="rounded-md border border-line bg-surface px-2 py-2"
                      >
                        <div className="flex items-start gap-1.5">
                          {card.tone && (
                            <span
                              className={`mt-1 h-1.5 w-1.5 shrink-0 rounded-full ${toneClass[card.tone]}`}
                            />
                          )}
                          <p className="text-[11px] leading-snug font-medium text-ink">
                            {card.title}
                          </p>
                        </div>
                        {card.note && (
                          <p className="tabular mt-2 text-[10px] text-muted">
                            {card.note}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </Container>
    </section>
  );
};

export default Opening;
