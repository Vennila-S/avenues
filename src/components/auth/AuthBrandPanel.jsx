import { Logo } from "@/components/brand/Logo";

const STATS = [
  { value: "6", label: "Role workspaces" },
  { value: "12", label: "Districts" },
  { value: "1", label: "Shared student record" },
];

// The dark brand panel that sits beside every sign-in screen.
export function AuthBrandPanel() {
  return (
    <aside className="brand-grain relative hidden overflow-hidden bg-ink text-[#f5efe6] lg:flex lg:w-[46%] lg:flex-col lg:justify-between lg:px-14 lg:py-12">
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <div className="absolute -bottom-32 left-[22%] h-[140%] w-px rotate-[27deg] bg-gradient-to-t from-transparent via-ember/70 to-transparent" />
        <div className="absolute -bottom-32 left-[33%] h-[128%] w-px rotate-[31deg] bg-gradient-to-t from-transparent via-ember/35 to-transparent" />
      </div>

      <div className="relative">
        <Logo bordered size={28} className="w-fit text-[#f7f2ea]" />
        <p className="mt-12 text-[11px] font-medium uppercase tracking-[0.32em] text-ember">
          Championing potential
        </p>
        <h2 className="mt-4 max-w-sm font-heading text-4xl font-semibold leading-[1.08] tracking-tight text-[#faf6f0] xl:text-[2.9rem]">
          A clearer path.
          <br />
          A brighter future.
        </h2>
        <p className="mt-5 max-w-sm text-sm leading-relaxed text-[#f5efe6]/60">
          Psychometric assessment, one-on-one counselling and live programme insight — one
          shared record for every student across Meghalaya.
        </p>
      </div>

      <div className="relative">
        <div className="grid grid-cols-3 gap-4 border-t border-white/10 pt-8">
          {STATS.map((stat) => (
            <div key={stat.label}>
              <p className="font-heading text-3xl font-semibold text-ember">{stat.value}</p>
              <p className="mt-1 text-[11px] uppercase tracking-[0.14em] text-[#f5efe6]/45">
                {stat.label}
              </p>
            </div>
          ))}
        </div>
        <div className="mt-10 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#f5efe6]/40">
          <span>Challenging beliefs. Nurturing minds.</span>
          <span>Shillong, Meghalaya</span>
        </div>
      </div>
    </aside>
  );
}