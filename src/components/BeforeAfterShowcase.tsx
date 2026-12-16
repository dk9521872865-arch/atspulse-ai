import { ArrowRight, CheckCircle2, XCircle } from "lucide-react";

export function BeforeAfterShowcase() {
  return (
    <section id="before-after" className="bg-white py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-xs font-bold uppercase tracking-widest text-blue-600">
            Real Transformation
          </span>
          <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            From Ignored (42/100) to Shortlist-Ready (91/100)
          </h2>
          <p className="mt-3 text-sm text-slate-600 sm:text-base">
            Same candidate, same real work history—rebuilt to speak the exact
            language hiring managers and ATS filters score for.
          </p>
        </div>

        <div className="mt-12 grid items-stretch gap-6 lg:grid-cols-[1fr_auto_1fr]">
          {/* Before Card */}
          <div className="rounded-2xl border border-rose-200/80 bg-rose-50/40 p-6">
            <div className="flex items-center justify-between border-b border-rose-200/60 pb-4">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-rose-700">
                  Before ATSPulse
                </span>
                <p className="text-sm font-semibold text-slate-800">
                  Generic Resume
                </p>
              </div>
              <div className="rounded-xl bg-rose-100 px-3.5 py-2 text-center">
                <span className="block text-2xl font-extrabold text-rose-700">
                  42
                </span>
                <span className="text-[10px] font-bold uppercase text-rose-600">
                  ATS Score
                </span>
              </div>
            </div>

            <div className="mt-5 space-y-3 text-xs leading-relaxed text-slate-700 sm:text-sm">
              <div className="rounded-xl border border-rose-200/60 bg-white p-3.5">
                <p className="font-semibold text-slate-900">
                  &ldquo;Worked on customer dashboard in React and fixed UI
                  bugs.&rdquo;
                </p>
                <p className="mt-1.5 flex items-center gap-1.5 text-xs text-rose-700">
                  <XCircle className="h-3.5 w-3.5 shrink-0" />
                  Vague verb, zero metrics, missing TypeScript &amp; REST APIs
                </p>
              </div>

              <div className="rounded-xl border border-rose-200/60 bg-white p-3.5">
                <p className="font-semibold text-slate-900">
                  &ldquo;Helped team with database and deployments.&rdquo;
                </p>
                <p className="mt-1.5 flex items-center gap-1.5 text-xs text-rose-700">
                  <XCircle className="h-3.5 w-3.5 shrink-0" />
                  Missing PostgreSQL, Docker, CI/CD &amp; impact context
                </p>
              </div>
            </div>
          </div>

          {/* Center Arrow */}
          <div className="hidden items-center justify-center lg:flex">
            <div className="flex h-12 w-12 items-center justify-center rounded-full border border-slate-200 bg-slate-900 text-white shadow-md">
              <ArrowRight className="h-5 w-5" />
            </div>
          </div>

          {/* After Card */}
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-6 shadow-sm">
            <div className="flex items-center justify-between border-b border-emerald-200/70 pb-4">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                  After ATSPulse
                </span>
                <p className="text-sm font-semibold text-slate-800">
                  Job-Tailored ATS Resume
                </p>
              </div>
              <div className="rounded-xl bg-emerald-100 px-3.5 py-2 text-center">
                <span className="block text-2xl font-extrabold text-emerald-700">
                  91
                </span>
                <span className="text-[10px] font-bold uppercase text-emerald-700">
                  ATS Score
                </span>
              </div>
            </div>

            <div className="mt-5 space-y-3 text-xs leading-relaxed text-slate-700 sm:text-sm">
              <div className="rounded-xl border border-emerald-200/80 bg-white p-3.5">
                <p className="font-semibold text-slate-900">
                  &ldquo;Built responsive customer dashboards in React &amp;
                  TypeScript, integrating REST APIs and cutting page load time
                  by{" "}
                  <span className="rounded bg-amber-100 px-1 font-mono text-amber-900">
                    [35%]
                  </span>
                  .&rdquo;
                </p>
                <p className="mt-1.5 flex items-center gap-1.5 text-xs text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                  Action verb + JD keywords + user-confirmed metric placeholder
                </p>
              </div>

              <div className="rounded-xl border border-emerald-200/80 bg-white p-3.5">
                <p className="font-semibold text-slate-900">
                  &ldquo;Optimized PostgreSQL queries and automated Docker
                  CI/CD builds across{" "}
                  <span className="rounded bg-amber-100 px-1 font-mono text-amber-900">
                    [4]
                  </span>{" "}
                  Agile sprint releases.&rdquo;
                </p>
                <p className="mt-1.5 flex items-center gap-1.5 text-xs text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                  100% single-column ATS-selectable PDF output
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
