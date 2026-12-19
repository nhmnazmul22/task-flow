import Container from "@/components/common/Container";

const facts = [
  { value: "5", label: "Default board stages" },
  { value: "6", label: "Workspace roles" },
  { value: "1", label: "Tenant boundary per workspace" },
  { value: "3", label: "Levels: workspace, project, board" },
];

const Stats = () => {
  return (
    <section className="bg-canvas py-20 sm:py-24">
      <Container>
        <div className="grid gap-12 lg:grid-cols-[1fr_0.9fr] lg:items-center">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-pine">
              By the numbers
            </p>
            <h2 className="mt-3 font-display text-[38px] leading-[1.05] text-ink sm:text-[46px]">
              Small system. Clear boundaries.
            </h2>

            <dl className="mt-10 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line">
              {facts.map((fact) => (
                <div key={fact.label} className="bg-surface px-5 py-6">
                  <dt className="sr-only">{fact.label}</dt>
                  <dd className="tabular font-display text-[40px] leading-none text-pine">
                    {fact.value}
                  </dd>
                  <p className="mt-2 text-[12px] leading-snug text-muted">
                    {fact.label}
                  </p>
                </div>
              ))}
            </dl>
          </div>

          <div className="rounded-xl border border-line bg-surface p-7 shadow-card">
            <p className="font-display text-[26px] leading-snug text-ink">
              A board should make the next step obvious.
            </p>
            <p className="mt-4 text-[13px] leading-relaxed text-muted">
              TaskFlow keeps the structure small on purpose. Work belongs to a
              board, boards belong to a project, and projects belong to a
              workspace. Roles decide who can change what. Tenants keep one
              team's work away from another's.
            </p>
            <div className="mt-6 border-t border-line pt-4 text-[11px] text-muted">
              Design principles — separation, clarity, restraint.
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
};

export default Stats;
