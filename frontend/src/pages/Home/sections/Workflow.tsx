import { motion, useReducedMotion } from "motion/react";
import Container from "@/components/common/Container";

const stages = [
  { name: "Backlog", count: 4, active: false },
  { name: "To do", count: 2, active: false },
  { name: "In progress", count: 3, active: true },
  { name: "QA", count: 1, active: false },
  { name: "Done", count: 6, active: false },
];

const cards = [
  {
    title: "Refine signup copy",
    assignee: "A",
    priority: "bg-amber",
    due: "Mon",
  },
  {
    title: "Check invite permissions",
    assignee: "R",
    priority: "bg-plum",
    due: "Wed",
  },
  {
    title: "Update empty states",
    assignee: "M",
    priority: "bg-muted/50",
    due: "Fri",
  },
];

const Workflow = () => {
  const reduceMotion = useReducedMotion();

  return (
    <section id="workflow" className="overflow-hidden bg-surface py-20 sm:py-24">
      <Container>
        <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:items-center lg:gap-14">
          <motion.div
            {...(reduceMotion
              ? {}
              : {
                  initial: { opacity: 0, y: 16 },
                  whileInView: { opacity: 1, y: 0 },
                  viewport: { once: true, margin: "-80px" },
                  transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] },
                })}
          >
            <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-pine">
              Workflow
            </p>
            <h2 className="mt-3 font-display text-[38px] leading-[1.05] text-ink sm:text-[46px]">
              From backlog
              <br />
              to done.
            </h2>
            <p className="mt-5 max-w-md text-sm leading-relaxed text-muted">
              Move a task forward by changing its column. The board keeps the
              whole team aligned on what is next without a status meeting.
            </p>

            <dl className="mt-8 space-y-4">
              <div className="flex gap-3">
                <dt className="w-28 shrink-0 text-[13px] font-medium text-ink">
                  Visible stages
                </dt>
                <dd className="text-[13px] leading-relaxed text-muted">
                  Five columns give every task a clear, shared status.
                </dd>
              </div>
              <div className="flex gap-3 border-t border-line pt-4">
                <dt className="w-28 shrink-0 text-[13px] font-medium text-ink">
                  Card details
                </dt>
                <dd className="text-[13px] leading-relaxed text-muted">
                  Priority, assignee, and due date stay on the card.
                </dd>
              </div>
              <div className="flex gap-3 border-t border-line pt-4">
                <dt className="w-28 shrink-0 text-[13px] font-medium text-ink">
                  Focused work
                </dt>
                <dd className="text-[13px] leading-relaxed text-muted">
                  Open a task to edit the details without losing your place.
                </dd>
              </div>
            </dl>
          </motion.div>

          <motion.div
            {...(reduceMotion
              ? {}
              : {
                  initial: { opacity: 0, y: 20 },
                  whileInView: { opacity: 1, y: 0 },
                  viewport: { once: true, margin: "-80px" },
                  transition: {
                    duration: 0.65,
                    delay: 0.1,
                    ease: [0.22, 1, 0.36, 1],
                  },
                })}
            className="rounded-xl border border-line bg-canvas p-3 shadow-card"
          >
            <div className="rounded-lg border border-line bg-surface">
              <div className="flex items-center justify-between gap-4 border-b border-line px-4 py-3">
                <div className="flex items-center gap-2">
                  <span className="text-[13px] font-semibold text-ink">
                    Sprint board
                  </span>
                  <span className="rounded bg-canvas px-1.5 py-0.5 text-[10px] text-muted">
                    Website refresh
                  </span>
                </div>
                <span className="tabular text-[11px] text-muted">
                  16 tasks
                </span>
              </div>

              <div className="border-b border-line px-4">
                <div className="no-scrollbar flex gap-5 overflow-x-auto">
                  {stages.map((stage) => (
                    <div
                      key={stage.name}
                      className={`flex shrink-0 items-center gap-2 border-b-2 py-3 text-[12px] ${
                        stage.active
                          ? "border-pine font-medium text-ink"
                          : "border-transparent text-muted"
                      }`}
                    >
                      <span>{stage.name}</span>
                      <span
                        className={`tabular rounded px-1.5 py-0.5 text-[10px] ${
                          stage.active
                            ? "bg-pine-tint text-pine"
                            : "bg-canvas text-muted"
                        }`}
                      >
                        {stage.count}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-4">
                <div className="mb-3 flex items-center justify-between">
                  <p className="text-[11px] font-medium text-muted">
                    In progress
                  </p>
                  <p className="text-[11px] text-muted">3 cards</p>
                </div>
                <div className="space-y-2">
                  {cards.map((card, index) => (
                    <motion.div
                      key={card.title}
                      {...(reduceMotion
                        ? {}
                        : {
                            initial: { opacity: 0, x: 8 },
                            whileInView: { opacity: 1, x: 0 },
                            viewport: { once: true },
                            transition: {
                              duration: 0.4,
                              delay: 0.25 + index * 0.08,
                              ease: [0.22, 1, 0.36, 1],
                            },
                          })}
                      className="flex items-center justify-between gap-4 rounded-lg border border-line bg-canvas/50 px-3 py-3"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          className={`h-1.5 w-1.5 shrink-0 rounded-full ${card.priority}`}
                        />
                        <p className="truncate text-[13px] font-medium text-ink">
                          {card.title}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-3">
                        <span className="tabular text-[11px] text-muted">
                          {card.due}
                        </span>
                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-pine-tint text-[10px] font-semibold text-pine">
                          {card.assignee}
                        </span>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </Container>
    </section>
  );
};

export default Workflow;
