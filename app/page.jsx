import { experiences, projects, skills } from "./data";

function SectionHead({ n, title }) {
  return (
    <div className="md:col-span-3 mb-8 md:mb-0">
      <div className="font-mono text-xs text-muted">{n}</div>
      <h2 className="font-display text-3xl md:text-[2.1rem] leading-none mt-2">{title}</h2>
    </div>
  );
}

function Arrow() {
  return <span aria-hidden className="inline-block transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5">↗</span>;
}

export default function Portfolio() {
  return (
    <div className="min-h-screen bg-paper text-ink">
      <div className="paper-grain" aria-hidden />

      {/* Header */}
      <header className="border-b border-rule">
        <div className="mx-auto max-w-6xl px-6 h-16 flex items-center justify-between">
          <a href="#top" className="font-display text-xl">Farhan Khan</a>
          <nav className="flex gap-6 text-sm">
            <a href="#experience" className="link-quiet hidden sm:inline">Experience</a>
            <a href="#projects" className="link-quiet hidden sm:inline">Projects</a>
            <a href="#skills" className="link-quiet hidden sm:inline">Skills</a>
            <a href="#contact" className="link-quiet">Contact</a>
          </nav>
        </div>
      </header>

      <main id="top" className="mx-auto max-w-6xl px-6">
        {/* Hero */}
        <section className="pt-20 pb-24 md:pt-28 md:pb-32 grid md:grid-cols-12 gap-y-14 border-b border-rule">
          <div className="md:col-span-8">
            <h1 className="font-display text-[3.4rem] leading-[1.02] md:text-[5.2rem] tracking-[-0.02em]">
              I build AI systems
              <br />
              people actually{" "}
              <span className="relative inline-block">
                use
                <svg className="absolute left-0 -bottom-2 w-full h-4 text-accent" viewBox="0 0 120 16" preserveAspectRatio="none" aria-hidden>
                  <path d="M2 11 C 22 4, 48 4, 70 8 S 106 13, 118 5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                </svg>
              </span>
              .
            </h1>
            <p className="mt-10 max-w-xl text-lg leading-relaxed text-ink-soft">
              I'm Farhan, a Computer Science & AI student at the University of Alberta, currently an
              AI Engineer Intern at QuadReal in Toronto. I work on RAG applications, agents, and the
              tooling that gets them into people's hands.
            </p>
            <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4">
              <a href="/Farhan_Khan_Resume.pdf" download className="bg-ink text-paper px-6 py-3 text-sm font-medium hover:bg-accent transition-colors">
                Download résumé
              </a>
              <a href="mailto:fkhan3@ualberta.ca" className="link-underline text-sm">fkhan3@ualberta.ca</a>
            </div>
          </div>

          <dl className="md:col-span-3 md:col-start-10 self-end font-mono text-[13px] leading-relaxed space-y-5">
            {[
              ["Now", "AI Engineer Intern, QuadReal"],
              ["Based in", "Toronto, ON"],
              ["Studying", "BSc CS & AI, University of Alberta, class of 2028"],
              ["Off the clock", "Competitive badminton, ranked #87 in Alberta"]
            ].map(([k, v]) => (
              <div key={k}>
                <dt className="text-muted">{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* Experience */}
        <section id="experience" className="py-20 md:py-28 grid md:grid-cols-12 border-b border-rule scroll-mt-4">
          <SectionHead n="01" title="Experience" />
          <div className="md:col-span-9 divide-y divide-rule">
            {experiences.map((exp) => (
              <article key={exp.company} className="py-10 first:pt-0 last:pb-0 grid sm:grid-cols-9 gap-y-4">
                <div className="sm:col-span-3 font-mono text-[13px] text-muted leading-relaxed pr-6">
                  <div>{exp.period}</div>
                  <div>{exp.location}</div>
                </div>
                <div className="sm:col-span-6">
                  <div className="flex items-center gap-4">
                    <img src={exp.logo} alt="" className="w-9 h-9 object-contain" />
                    <div>
                      <h3 className="font-display text-2xl leading-tight">{exp.company}</h3>
                      <div className="text-sm text-ink-soft">{exp.title}</div>
                    </div>
                  </div>
                  <ul className="mt-6 space-y-3 text-[15px] leading-relaxed text-ink-soft">
                    {exp.highlights.map((h) => (
                      <li key={h} className="pl-5 relative">
                        <span className="absolute left-0 text-muted">–</span>
                        {h}
                      </li>
                    ))}
                  </ul>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Projects */}
        <section id="projects" className="py-20 md:py-28 grid md:grid-cols-12 border-b border-rule scroll-mt-4">
          <SectionHead n="02" title="Projects" />
          <div className="md:col-span-9 divide-y divide-rule">
            {projects.map((p) => (
              <article key={p.title} className="py-10 first:pt-0 last:pb-0 grid sm:grid-cols-9 gap-y-4">
                <div className="sm:col-span-3 font-mono text-[13px] text-muted leading-relaxed pr-6">
                  <div>{p.year}</div>
                  <div>{p.context}</div>
                </div>
                <div className="sm:col-span-6">
                  <h3 className="font-display text-[1.9rem] leading-tight">{p.title}</h3>
                  <div className="text-ink-soft mt-1">{p.subtitle}</div>
                  <p className="mt-5 text-[15px] leading-relaxed text-ink-soft max-w-prose">{p.description}</p>
                  <div className="mt-5 font-mono text-xs text-muted">{p.tech.join("  /  ")}</div>
                  <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm">
                    {p.links.map((l) => (
                      <a key={l.href} href={l.href} target="_blank" rel="noopener noreferrer" className="group link-underline">
                        {l.label} <Arrow />
                      </a>
                    ))}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Skills */}
        <section id="skills" className="py-20 md:py-28 grid md:grid-cols-12 border-b border-rule scroll-mt-4">
          <SectionHead n="03" title="Toolkit" />
          <dl className="md:col-span-9 divide-y divide-rule">
            {skills.map(([k, v]) => (
              <div key={k} className="py-4 first:pt-0 grid sm:grid-cols-9 gap-y-1">
                <dt className="sm:col-span-3 font-mono text-[13px] text-muted pt-0.5">{k}</dt>
                <dd className="sm:col-span-6 text-[15px] leading-relaxed">{v}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* Contact */}
        <section id="contact" className="py-24 md:py-32 grid md:grid-cols-12">
          <SectionHead n="04" title="Contact" />
          <div className="md:col-span-9">
            <p className="font-display text-4xl md:text-6xl leading-[1.05] tracking-[-0.015em] max-w-3xl">
              Have a role, a project, or a question? I'd like to hear about it.
            </p>
            <div className="mt-12 flex flex-wrap gap-x-10 gap-y-4 text-lg">
              <a href="mailto:fkhan3@ualberta.ca" className="group link-underline text-accent">fkhan3@ualberta.ca <Arrow /></a>
              <a href="https://linkedin.com/in/farhankhan-ai" target="_blank" rel="noopener noreferrer" className="group link-underline">LinkedIn <Arrow /></a>
              <a href="https://github.com/khanfsk" target="_blank" rel="noopener noreferrer" className="group link-underline">GitHub <Arrow /></a>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-rule">
        <div className="mx-auto max-w-6xl px-6 py-8 flex flex-col sm:flex-row justify-between gap-2 font-mono text-xs text-muted">
          <span>© 2026 Farhan Khan</span>
          <span>Edmonton / Toronto</span>
        </div>
      </footer>
    </div>
  );
}
