import { motion, useReducedMotion } from "motion/react";
import Container from "@/components/common/Container";

const steps = [
  {
    number: "01",
    title: "Create a workspace",
    description:
      "Name it and TaskFlow generates a clean slug. Your workspace becomes the home for the team.",
  },
  {
    number: "02",
    title: "Invite the team",
    description:
      "Send email invitations and assign one of six workspace roles. Permissions follow the role.",
  },
  {
    number: "03",
    title: "Move the work",
    description:
      "Open a board and update a task's column as it moves from backlog through QA to done.",
  },
];

const HowItWorks = () => {
  const reduceMotion = useReducedMotion();

  return (
    <section id="how-it-works" className="bg-surface py-20 sm:py-24">
      <Container>
        <motion.div
          {...(reduceMotion
            ? {}
            : {
                initial: { opacity: 0, y: 16 },
                whileInView: { opacity: 1, y: 0 },
                viewport: { once: true, margin: "-80px" },
                transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] },
              })}
          className="mb-14 max-w-2xl"
        >
          <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-pine">
            How it works
          </p>
          <h2 className="mt-3 font-display text-[38px] leading-[1.05] text-ink sm:text-[46px]">
            Three steps to a clear board.
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-muted">
            No complex setup. A workspace, a team, and a board are all it takes.
          </p>
        </motion.div>

        <ol className="grid gap-px overflow-hidden rounded-xl border border-line bg-line md:grid-cols-3">
          {steps.map((step, index) => (
            <motion.li
              key={step.number}
              {...(reduceMotion
                ? {}
                : {
                    initial: { opacity: 0, y: 12 },
                    whileInView: { opacity: 1, y: 0 },
                    viewport: { once: true, margin: "-60px" },
                    transition: {
                      duration: 0.45,
                      delay: index * 0.08,
                      ease: [0.22, 1, 0.36, 1],
                    },
                  })}
              className="bg-surface px-6 py-7"
            >
              <span className="font-display text-[42px] leading-none text-pine/25">
                {step.number}
              </span>
              <h3 className="mt-5 text-[15px] font-semibold text-ink">
                {step.title}
              </h3>
              <p className="mt-2 text-[13px] leading-relaxed text-muted">
                {step.description}
              </p>
            </motion.li>
          ))}
        </ol>
      </Container>
    </section>
  );
};

export default HowItWorks;
