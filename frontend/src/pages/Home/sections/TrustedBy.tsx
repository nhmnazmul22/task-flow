import Container from "@/components/common/Container";
import { memberRoleValues, memberRoleLabels } from "@/lib/roles";

const TrustedBy = () => {
  return (
    <section className="border-b border-line bg-surface">
      <Container>
        <div className="grid gap-8 py-12 md:grid-cols-[0.8fr_1.2fr] md:items-center">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted">
              Built around people
            </p>
            <h2 className="mt-3 font-display text-[30px] leading-tight text-ink">
              Six roles. One shared view of the work.
            </h2>
          </div>

          <div className="flex flex-wrap gap-2">
            {memberRoleValues.map((role) => (
              <span
                key={role}
                className="rounded-md border border-line bg-canvas px-3 py-1.5 text-[13px] font-medium text-ink-soft"
              >
                {memberRoleLabels[role]}
              </span>
            ))}
          </div>
        </div>
      </Container>
    </section>
  );
};

export default TrustedBy;
