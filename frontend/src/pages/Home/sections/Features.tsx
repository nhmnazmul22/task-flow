import { motion, useReducedMotion } from "motion/react";
import {
  KanbanSquare,
  ListChecks,
  Mail,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";
import Container from "@/components/common/Container";

type Feature = {
  title: string;
  description: string;
  icon: LucideIcon;
  detail: string;
};

const features: Feature[] = [
  {
    title: "Boards that show progress",
    description:
      "Every new board starts with Backlog, To do, In progress, QA, and Done, so work has a clear path from idea to finish.",
    icon: KanbanSquare,
    detail: "5 default stages",
  },
  {
    title: "Tasks with real context",
    description:
      "Give each task an owner, a priority, a due date, and a description. The details stay with the card, not in a separate thread.",
    icon: ListChecks,
    detail: "Assignee, priority, due date",
  },
  {
    title: "Access that matches the role",
    description:
      "Owners, admins, project managers, QA, developers, and members each get the level of access their role needs.",
    icon: ShieldCheck,
    detail: "6 workspace roles",
  },
  {
    title: "Invitations by email",
    description:
      "Bring people in with an email invite and choose their role before they join. No manual setup after the fact.",
    icon: Mail,
    detail: "Email invites with roles",
  },
];

const Features = () => {
  const reduceMotion = useReducedMotion();

  return (
    <section id="features" className="bg-canvas py-20 sm:py-24">
      <Container>
        <div className="mb-14 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div className="max-w-xl">
            <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-pine">
              Capabilities
            </p>
            <h2 className="mt-3 font-display text-[38px] leading-[1.05] text-ink sm:text-[46px]">
              Built for the way
              <br />
              teams actually deliver.
            </h2>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-muted md:pb-2">
            The essentials are deliberate: clear stages, useful task details,
            and access control that stays out of the way.
          </p>
        </div>

        <div className="grid gap-x-10 gap-y-0 border-t border-line md:grid-cols-2">
          {features.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <motion.article
                key={feature.title}
                {...(reduceMotion
                  ? {}
                  : {
                      initial: { opacity: 0, y: 14 },
                      whileInView: { opacity: 1, y: 0 },
                      viewport: { once: true, margin: "-60px" },
                      transition: {
                        duration: 0.45,
                        delay: index * 0.06,
                        ease: [0.22, 1, 0.36, 1],
                      },
                    })}
                className="group border-b border-line py-7"
              >
                <div className="flex items-start gap-4">
                  <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line bg-surface text-pine transition-colors duration-300 group-hover:bg-pine-tint">
                    <Icon className="h-[18px] w-[18px]" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                      <h3 className="text-[15px] font-semibold text-ink">
                        {feature.title}
                      </h3>
                      <span className="text-[11px] text-muted">
                        {feature.detail}
                      </span>
                    </div>
                    <p className="mt-2 max-w-md text-[13px] leading-relaxed text-muted">
                      {feature.description}
                    </p>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      </Container>
    </section>
  );
};

export default Features;
