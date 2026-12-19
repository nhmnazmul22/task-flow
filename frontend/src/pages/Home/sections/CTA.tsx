import { Link } from "react-router";
import { ArrowUpRight } from "lucide-react";
import Container from "@/components/common/Container";
import Button from "@/components/ui/Button";

const CTA = () => {
  return (
    <section className="relative overflow-hidden bg-pine-deep text-white">
      <div className="grid-field absolute inset-0" aria-hidden="true" />
      <div
        aria-hidden="true"
        className="absolute -right-24 -bottom-32 h-80 w-80 rounded-full bg-pine/60 blur-3xl"
      />

      <Container className="relative">
        <div className="flex flex-col gap-8 py-16 sm:py-20 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-pine-tint">
              Get started
            </p>
            <h2 className="mt-4 font-display text-[38px] leading-[1.05] sm:text-[50px]">
              Bring your team into one flow.
            </h2>
            <p className="mt-5 text-sm leading-relaxed text-white/60 sm:text-[15px]">
              Create a workspace, invite your people, and start moving work
              through a board.
            </p>
          </div>

          <Link to="/signup" className="shrink-0">
            <Button variant="secondary" size="lg">
              Create your workspace
              <ArrowUpRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </Container>
    </section>
  );
};

export default CTA;
