import { motion, useReducedMotion } from "motion/react";
import { Building2, FolderKanban, KanbanSquare, SquareCheck } from "lucide-react";
import Container from "@/components/common/Container";

const levels = [
  {
    name: "Workspace",
    note: "People, roles, and boundaries",
    icon: Building2,
    example: "Product team",
  },
  {
    name: "Project",
    note: "A shared outcome",
    icon: FolderKanban,
    example: "Website refresh",
  },
  {
    name: "Board",
    note: "Where work moves",
    icon: KanbanSquare,
    example: "Sprint board",
  },
  {
    name: "Task",
    note: "Owner, priority, due date",
    icon: SquareCheck,
    example: "Review release notes",
  },
];

const Structure = () => {
  const reduceMotion = useReducedMotion();

  return (
    <section id="structure" className="bg-surface py-20 sm:py-24">
      <Container>
        <div className="grid gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:items-start lg:gap-16">
          <motion.div
            {...(reduceMotion
              ? {}
              : {
                  initial: { opacity: 0, y: 16 },
                  whileInView: { opacity: 1, y: 0 },
                  viewport: { once: true, margin: "-80px" },
                  transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] },
                })}
            className="max-w-md"
          >
            <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-pine">
              Structure
            </p>
            <h2 className="mt-3 font-display text-[38px] leading-[1.05] text-ink sm:text-[46px]">
              Everything has a place.
            </h2>
            <p className="mt-5 text-sm leading-relaxed text-muted">
              TaskFlow keeps the model simple on purpose. A workspace holds the
              team, projects hold the outcomes, and boards hold the work that
              gets you there.
            </p>
            <p className="mt-8 border-l border-line pl-4 text-[13px] leading-relaxed text-ink-soft">
              Each workspace is a separate tenant, so one team&apos;s work never
              bleeds into another&apos;s.
            </p>
          </motion.div>

          <div className="relative">
            <div
              aria-hidden="true"
              className="absolute top-6 bottom-6 left-[23px] w-px bg-line"
            />
            <ol className="space-y-0">
              {levels.map((level, index) => {
                const Icon = level.icon;
                return (
                  <motion.li
                    key={level.name}
                    {...(reduceMotion
                      ? {}
                      : {
                          initial: { opacity: 0, x: 10 },
                          whileInView: { opacity: 1, x: 0 },
                          viewport: { once: true, margin: "-60px" },
                          transition: {
                            duration: 0.45,
                            delay: index * 0.07,
                            ease: [0.22, 1, 0.36, 1],
                          },
                        })}
                    className="relative grid grid-cols-[48px_1fr] gap-4 py-5"
                  >
                    <span className="relative z-10 flex h-12 w-12 items-center justify-center rounded-xl border border-line bg-canvas text-pine">
                      <Icon className="h-[18px] w-[18px]" />
                    </span>
                    <div className="flex min-w-0 items-start justify-between gap-4 border-b border-line pb-5 pt-1">
                      <div>
                        <div className="flex items-baseline gap-3">
                          <span className="tabular text-[11px] text-muted">
                            0{index + 1}
                          </span>
                          <h3 className="text-[15px] font-semibold text-ink">
                            {level.name}
                          </h3>
                        </div>
                        <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
                          {level.note}
                        </p>
                      </div>
                      <span className="hidden shrink-0 rounded-md bg-canvas px-2.5 py-1 text-[11px] text-ink-soft sm:inline-block">
                        {level.example}
                      </span>
                    </div>
                  </motion.li>
                );
              })}
            </ol>
          </div>
        </div>
      </Container>
    </section>
  );
};

export default Structure;
