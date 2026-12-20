import { Link } from "react-router";
import { motion, useReducedMotion } from "motion/react";
import { ArrowRight } from "lucide-react";
import Container from "@/components/common/Container";
import Button from "@/components/ui/Button";

const CTA = () => {
  const reduceMotion = useReducedMotion();

  return (
    <section className="bg-canvas py-16 sm:py-20">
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
          className="relative overflow-hidden rounded-2xl border border-line bg-pine-deep px-6 py-10 text-white sm:px-10 sm:py-12"
        >
          <div className="grid-field absolute inset-0" aria-hidden="true" />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-[-6rem] right-[-4rem] h-56 w-56 rounded-full bg-pine/70 blur-3xl"
          />

          <div className="relative flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-xl">
              <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-pine-tint">
                Ready when you are
              </p>
              <h2 className="mt-4 font-display text-[38px] leading-[1.02] sm:text-[50px]">
                Give your next project
                <br />
                a clear place to land.
              </h2>
              <p className="mt-4 max-w-md text-sm leading-relaxed text-white/65">
                Create a workspace, invite the people who do the work, and keep
                every task moving in the same direction.
              </p>
            </div>

            <div className="shrink-0">
              <Link to="/signup">
                <Button variant="secondary" size="lg">
                  Create your workspace
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <p className="mt-3 text-[12px] text-white/45">
                Set up your workspace in minutes.
              </p>
            </div>
          </div>
        </motion.div>
      </Container>
    </section>
  );
};

export default CTA;
