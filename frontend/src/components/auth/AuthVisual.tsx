import { motion, useReducedMotion } from "motion/react";
import Logo from "@/components/common/Logo.tsx";

type PreviewCard = {
  title: string;
  priority?: "amber" | "plum" | "pine";
  due?: string;
};

type PreviewColumn = {
  name: string;
  marker: string;
  cards: PreviewCard[];
};

const COLUMNS: PreviewColumn[] = [
  {
    name: "Backlog",
    marker: "bg-muted/50",
    cards: [
      { title: "Scope billing rules" },
      { title: "Audit empty states", due: "Fri" },
    ],
  },
  {
    name: "In progress",
    marker: "bg-amber",
    cards: [
      { title: "Board filters", priority: "amber", due: "Today" },
      { title: "Session refresh", priority: "plum" },
    ],
  },
  {
    name: "Done",
    marker: "bg-pine",
    cards: [{ title: "Invite flow", priority: "pine" }],
  },
];

const priorityRail: Record<NonNullable<PreviewCard["priority"]>, string> = {
  amber: "bg-amber",
  plum: "bg-plum",
  pine: "bg-pine",
};

const AuthVisual = () => {
  const reduceMotion = useReducedMotion();

  const rise = (delay: number) =>
    reduceMotion
      ? {}
      : {
          initial: { opacity: 0, y: 12 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.5, delay, ease: "easeOut" as const },
        };

  return (
    <div className="relative hidden overflow-hidden bg-pine-deep lg:flex lg:flex-col">
      <div className="grid-field absolute inset-0" aria-hidden="true" />
      <div
        aria-hidden="true"
        className="absolute -top-32 -right-24 h-96 w-96 rounded-full bg-pine/60 blur-3xl"
      />

      <div className="relative z-10 flex items-center justify-between px-10 pt-8">
        <Logo />
      </div>

      <div className="relative z-10 flex flex-1 flex-col justify-center px-10 py-10">
        <motion.div {...rise(0.05)}>
          <span className="inline-flex items-center gap-2 rounded-md border border-white/15 bg-white/5 px-2.5 py-1 text-xs font-medium text-pine-tint">
            <span className="h-1.5 w-1.5 rounded-full bg-pine-tint" />
            Built for delivery teams
          </span>

          <h1 className="mt-6 max-w-md font-display text-[44px] leading-[1.05] text-white">
            Every handoff,
            <br />
            in plain sight.
          </h1>
          <p className="mt-4 max-w-sm text-[15px] leading-relaxed text-white/60">
            Workspaces, projects, and boards share one source of truth, so the
            next step is always obvious.
          </p>
        </motion.div>

        <motion.div
          {...rise(0.15)}
          className="mt-9 w-full max-w-[430px] rounded-xl border border-white/10 bg-surface p-3 shadow-lift"
        >
          <div className="flex items-center justify-between border-b border-line px-1 pb-2.5">
            <p className="text-[12px] font-medium text-ink">Delivery board</p>
            <p className="tabular text-[11px] text-muted">5 of 12 done</p>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-2.5">
            {COLUMNS.map((column) => (
              <div
                key={column.name}
                className="rounded-md bg-canvas p-1.5"
              >
                <div className="flex items-center gap-1.5 px-1 pb-2 text-[10px] font-medium text-ink-soft">
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${column.marker}`}
                  />
                  <span className="truncate">{column.name}</span>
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
                            className={`mt-0.5 h-1 w-1 shrink-0 rounded-full ${priorityRail[card.priority]}`}
                          />
                        )}
                        <p className="text-[11px] leading-snug font-medium text-ink">
                          {card.title}
                        </p>
                      </div>
                      {card.due && (
                        <p className="tabular mt-1.5 text-[10px] text-muted">
                          {card.due}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </motion.div>

        <motion.div {...rise(0.25)} className="mt-8 flex flex-wrap gap-2">
          {["Owner", "Project manager", "QA", "Developer"].map((role) => (
            <span
              key={role}
              className="rounded-md border border-white/10 px-2.5 py-1 text-[11px] text-white/55"
            >
              {role}
            </span>
          ))}
        </motion.div>
      </div>

      <p className="relative z-10 px-10 pb-8 text-[11px] text-white/35">
        Multi-tenant by design. Your work stays in its workspace.
      </p>
    </div>
  );
};

export default AuthVisual;
