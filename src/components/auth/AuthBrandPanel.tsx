import { GomLogo } from "@/components/brand/GomLogo";
import { Logo } from "@/components/brand/Logo";

const STATS = [
  { value: "6", label: "Role workspaces" },
  { value: "12", label: "Districts" },
  { value: "1", label: "Shared student record" },
];

// Premium institutional brand panel for sign-in.
export function AuthBrandPanel() {
  return (
    <aside className="brand-grain relative hidden overflow-hidden bg-ink text-[#f4f1ea] lg:flex lg:w-[46%] lg:flex-col lg:justify-between lg:px-14 lg:py-14">
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <div className="absolute inset-0 bg-gradient-to-br from-ember/10 via-transparent to-transparent" />
        <div className="absolute -bottom-32 left-[22%] h-[140%] w-px rotate-[27deg] bg-gradient-to-t from-transparent via-ember/55 to-transparent" />
        <div className="absolute -bottom-32 left-[33%] h-[128%] w-px rotate-[31deg] bg-gradient-to-t from-transparent via-ember/25 to-transparent" />
      </div>

      <div className="relative">
        <div className="flex flex-col gap-3">
          <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#f4f1ea]/50">
            Programme collaborators
          </p>
          <div className="flex items-center gap-5">
            <Logo bordered height={92} className="avenues-brand-logo--panel w-fit text-[#f7f2ea]" />
            <span
              className="h-14 w-px shrink-0 bg-gradient-to-b from-transparent via-white/35 to-transparent"
              aria-hidden="true"
            />
            <GomLogo height={108} light className="avenues-gom-logo--panel" />
          </div>
        </div>
        <p className="mt-12 text-[11px] font-semibold uppercase tracking-[0.28em] text-ember">
          Government programme platform
        </p>
        <h2 className="mt-4 max-w-sm font-heading text-4xl font-semibold leading-[1.08] tracking-tight text-[#faf7f2] xl:text-[2.75rem]">
          Trusted guidance.
          <br />
          Clear pathways.
        </h2>
        <p className="mt-5 max-w-sm text-[14.5px] font-normal leading-relaxed text-[#f4f1ea]/70">
          Psychometric assessment, counselling and live programme insight — one shared record for
          every student across Meghalaya.
        </p>
      </div>

      <div className="relative">
        <div className="grid grid-cols-3 gap-4 border-t border-white/10 pt-8">
          {STATS.map((stat) => (
            <div key={stat.label}>
              <p className="font-heading text-3xl font-semibold tracking-tight text-ember">{stat.value}</p>
              <p className="mt-1.5 text-[11px] font-medium uppercase tracking-[0.12em] text-[#f4f1ea]/55">
                {stat.label}
              </p>
            </div>
          ))}
        </div>
        <div className="mt-10 flex flex-wrap items-center justify-between gap-2 text-[11px] font-medium text-[#f4f1ea]/45">
          <span>Challenging beliefs. Nurturing minds.</span>
          <span>Shillong, Meghalaya</span>
        </div>
      </div>
    </aside>
  );
}
