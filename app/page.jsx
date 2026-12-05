const experiences = [
  {
    title: "AI Engineer Intern",
    company: "QuadReal",
    logo: "/logos/quadreal.svg",
    location: "Calgary → Toronto",
    period: "May 2026 — Present",
    highlights: [
      "Built RAG applications and AI agents, including a document-intelligence platform on Azure AI Search with vector retrieval and Azure OpenAI embeddings. Demoed them to QuadReal's entire Board of Directors.",
      "Built tools for the Investment team that improved analyst productivity by 47%.",
      "Built a Rust harness for citizen vibecoders (non-engineer builders) across QuadReal, raising their productivity by 50%.",
      "Built a harness that takes AI use cases from idea to delivery."
    ]
  },
  {
    title: "Software Engineering Intern",
    company: "Inova Geophysical",
    logo: "/logos/inova.png",
    location: "Calgary",
    period: "May 2025 — Dec 2025",
    highlights: [
      "Developed production C#/.NET 8 services processing 500+ records a day.",
      "Designed and deployed a REST API on Azure (SQL, App Services, Key Vault) for conflict-free assignment of 10,000+ entities per batch.",
      "Built a React (TypeScript) + .NET web application used by 50+ people worldwide.",
      "Raised automated test coverage by 30% with NUnit and Moq; maintained CI/CD across dev and production."
    ]
  },
  {
    title: "AI/ML Research Intern",
    company: "National University of Singapore",
    logo: "/logos/nus.svg",
    location: "Singapore",
    period: "May 2024 — Jan 2025",
    highlights: [
      "Built a multimodal (text, audio, video) mental health assistant on OpenAI APIs, improving emotion detection by 20%.",
      "Led a team building a MobileNetV2 driver-behavior classifier that reached 95% accuracy.",
      "Deployed on AWS (S3, EMR, Lambda, SageMaker) with a Streamlit monitoring front end, cutting fleet alert response times by 30%."
    ]
  }
];

const projects = [
  {
    title: "RAG-Tag",
    subtitle: "Natural-language queries over building models",
    context: "PCL Construction capstone",
    year: "2026",
    description:
      "Turns IFC/BIM digital-twin models into a SQLite database and a NetworkX knowledge graph. A PydanticAI router sends counting questions to SQL and spatial ones to a graph agent with 13+ tools.",
    tech: ["Python", "PydanticAI", "NetworkX", "SQLite", "IFC"],
    links: [{ label: "GitHub", href: "https://github.com/469-ragtag/rag-tag" }]
  },
  {
    title: "Closed-Loop Auto-Driller",
    subtitle: "Stick-slip detection on real drilling data",
    context: "Personal project",
    year: "2026",
    description:
      "Processes 300,000+ rows of WITSML telemetry from the Equinor Volve field. A 4-state controller reduces weight-on-bit and adjusts RPM, validated against downhole measurements, with live playback in a Next.js dashboard.",
    tech: ["Python", "NumPy", "FFT", "Next.js", "WITSML"],
    links: [
      { label: "autodriller.xyz", href: "https://autodriller.xyz" },
      { label: "drillmanage.com", href: "https://drillmanage.com" }
    ]
  },
  {
    title: "Sentio",
    subtitle: "Mood-tracking app for Android",
    context: "Course project",
    year: "2025",
    description:
      "Led a team of six over three sprints. Firebase Auth and Firestore with offline sync for 100+ profiles; real-time validation cut sign-up errors by 40%.",
    tech: ["Java", "Android", "Firebase"],
    links: [{ label: "GitHub", href: "https://github.com/cmput301-w25/project-bread" }]
  }
];

const skills = [
  ["Languages", "Python, TypeScript, Rust, C#, C++, Java, SQL"],
  ["AI", "PydanticAI, LangChain, agentic RAG, MCP, PyTorch, TensorFlow"],
  ["Web & backend", "React, Next.js, .NET 8, Node.js, Flask, REST APIs"],
  ["Cloud", "Azure (AI Search, OpenAI, AI Foundry, SQL, App Services), AWS (S3, EMR, Lambda, SageMaker), GCP"],
  ["Data & tooling", "PostgreSQL, SQLite, MongoDB, Pandas, PySpark, Docker, Git, CI/CD"]
];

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
