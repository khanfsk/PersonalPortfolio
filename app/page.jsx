import { reemKufi } from './fontfaces';
import { experiences, projects, skills } from './data';

// The plain, fast front page. Server-rendered so it loads instantly, reads well to search engines
// and link previews, and works without WebGL. The drift game lives at /drive.

const INK = 'text-[#1c1510]';
const SOFT = 'text-[#4a3f33]';
const ar = reemKufi.className;

// Section heading styled like a Saudi highway sign: green panel, inset white border,
// Arabic over English, and a distance in both numeral systems like the real signs.
const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';
function RoadSign({ id, arabic, english, km }) {
  return (
    <a href={`#${id}`} className="group inline-block bg-[#0f6b3f] p-[5px] rounded-[6px] shadow-[4px_4px_0_#1c1510]">
      <div className="border-2 border-[#f2e6cc] rounded-[3px] px-4 pt-1.5 pb-2 text-[#f2e6cc] flex items-end gap-6">
        <div>
          <div className={`${ar} text-2xl leading-tight`} lang="ar" dir="rtl">{arabic}</div>
          <h2 className="font-sans font-semibold text-lg tracking-wide leading-tight">{english}</h2>
        </div>
        <div className="text-right font-mono text-xs leading-tight pb-0.5 opacity-90">
          <div className={ar} lang="ar" dir="rtl">{ARABIC_DIGITS[km]} كم</div>
          <div>{km} km</div>
        </div>
      </div>
    </a>
  );
}

function Section({ id, arabic, english, km, children }) {
  return (
    <section id={id} className="scroll-mt-20 py-14 sm:py-20 border-t-2 border-[#1c1510]/15">
      <RoadSign id={id} arabic={arabic} english={english} km={km} />
      <div className="mt-10">{children}</div>
    </section>
  );
}

function DriveCard({ className = '' }) {
  return (
    <a href="/drive" className={`group block bg-[#1c1510] text-[#f2e6cc] border-2 border-[#1c1510] shadow-[8px_8px_0_#a3301c] hover:shadow-[4px_4px_0_#a3301c] hover:translate-x-[4px] hover:translate-y-[4px] transition-all ${className}`}>
      <img src="/drive-preview.jpg" alt="My white 2015 Land Cruiser Prado on the desert lot in the drift game" width="1200" height="750" className="block w-full h-auto" />
      <div className="px-5 py-4 flex items-center justify-between gap-4">
        <div>
          <div className={`${ar} text-[#e9b44c] text-xl leading-none`} lang="ar">هجولة</div>
          <div className="font-display text-2xl leading-tight mt-1">Drive with me</div>
          <div className="text-[13px] opacity-75 mt-0.5">A 3D Saudi drift game. Same portfolio, on billboards.</div>
        </div>
        <span className="shrink-0 bg-[#a3301c] group-hover:bg-[#e9b44c] group-hover:text-[#1c1510] transition-colors px-4 py-2.5 font-mono text-sm font-medium">Start ↗</span>
      </div>
    </a>
  );
}

export default function Home() {
  return (
    <div className={`min-h-screen bg-[#f2e6cc] ${INK}`}>
      {/* top bar */}
      <header className="sticky top-0 z-10 bg-[#f2e6cc]/95 backdrop-blur border-b-2 border-[#1c1510]">
        <div className="max-w-5xl mx-auto px-5 h-14 flex items-center justify-between gap-4">
          <a href="#top" className="font-display text-lg whitespace-nowrap">Farhan Khan</a>
          <nav className="flex items-center gap-4 sm:gap-5 text-sm whitespace-nowrap">
            <a href="#experience" className="hidden md:inline hover:text-[#a3301c]">Experience</a>
            <a href="#projects" className="hidden md:inline hover:text-[#a3301c]">Projects</a>
            <a href="#toolkit" className="hidden md:inline hover:text-[#a3301c]">Toolkit</a>
            <a href="#contact" className="hidden sm:inline hover:text-[#a3301c]">Contact</a>
            <a href="/Farhan_Khan_Resume.pdf" download className="hidden min-[380px]:inline underline underline-offset-4">Résumé</a>
            <a href="/drive" className="bg-[#1c1510] text-[#f2e6cc] px-3 py-1.5 font-mono text-xs hover:bg-[#a3301c] transition-colors">Drive with me ↗</a>
          </nav>
        </div>
      </header>

      <main id="top" className="max-w-5xl mx-auto px-5">
        {/* intro */}
        <div className="pt-12 sm:pt-20 pb-16 sm:pb-24 grid md:grid-cols-[1fr_24rem] gap-12 md:gap-14 items-center">
          <div>
            <div className={`${ar} text-[#0f6b3f] text-3xl sm:text-4xl`} lang="ar" dir="rtl" style={{ textAlign: 'left' }}>فرحان خان</div>
            <h1 className="font-display text-5xl sm:text-7xl leading-[0.98] mt-2">Farhan Khan</h1>
            <p className="mt-6 text-lg sm:text-xl leading-relaxed max-w-xl">
              AI Engineer Intern at <span className="font-semibold">QuadReal</span> and co-founder of <span className="font-semibold">GeoCore Analytics</span>,
              studying Computer Science and AI at the University of Alberta. I build AI agents and RAG applications that people actually use.
            </p>
            <p className={`mt-4 text-[15px] leading-relaxed max-w-xl ${SOFT}`}>
              Born in Bhubaneswar, raised for nineteen years in Saudi Arabia, in the Aramco community, now in Canada.
              Weekends back then meant Al Baik, shawarma from Raiq, and watching hajwala videos.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <a href="#contact" className="bg-[#a3301c] text-[#f2e6cc] px-5 py-3 text-sm font-medium border-2 border-[#1c1510] shadow-[4px_4px_0_#1c1510] hover:shadow-[2px_2px_0_#1c1510] hover:translate-x-[2px] hover:translate-y-[2px] transition-all">Get in touch</a>
              <a href="/Farhan_Khan_Resume.pdf" download className="bg-[#f2e6cc] px-5 py-3 text-sm font-medium border-2 border-[#1c1510] shadow-[4px_4px_0_#1c1510] hover:shadow-[2px_2px_0_#1c1510] hover:translate-x-[2px] hover:translate-y-[2px] transition-all">Résumé (PDF)</a>
            </div>
          </div>
          <DriveCard />
        </div>

        <Section id="experience" arabic="الخبرات" english="Experience" km={1}>
          <div className="space-y-12">
            {experiences.map((e) => (
              <article key={e.company} className="grid sm:grid-cols-[12rem_1fr] gap-x-10 gap-y-3">
                <div className="font-mono text-xs leading-relaxed text-[#86765f] sm:pt-1.5">
                  <div>{e.period}</div>
                  <div>{e.url ? <a href={e.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-[#a3301c]">{e.location}</a> : e.location}</div>
                </div>
                <div>
                  <div className="flex items-center gap-3">
                    <img src={e.logo} alt="" className="w-10 h-10 object-contain bg-white border border-[#1c1510]/15 p-1" />
                    <div>
                      <h3 className="font-display text-2xl leading-tight">{e.company}</h3>
                      <div className="text-sm text-[#a3301c]">{e.title}{e.team && <span className="text-[#86765f]"> · {e.team}</span>}</div>
                    </div>
                  </div>
                  <ul className={`mt-4 space-y-2.5 text-[15px] leading-relaxed ${SOFT} max-w-2xl`}>
                    {e.highlights.map((h) => <li key={h} className="pl-5 relative"><span className="absolute left-0 text-[#0f6b3f]">◆</span>{h}</li>)}
                  </ul>
                </div>
              </article>
            ))}
          </div>
        </Section>

        <Section id="projects" arabic="المشاريع" english="Projects" km={2}>
          <div className={`grid gap-6 ${projects.length > 1 ? 'md:grid-cols-3' : 'max-w-2xl'}`}>
            {projects.map((p) => (
              <article key={p.title} className="bg-[#fbf4e4] border-2 border-[#1c1510] shadow-[4px_4px_0_#1c1510] p-5 flex flex-col">
                <div className="font-mono text-[11px] text-[#86765f]">{p.context} · {p.year}</div>
                <h3 className="font-display text-2xl leading-tight mt-2">{p.title}</h3>
                <div className="text-sm text-[#a3301c] mt-0.5">{p.subtitle}</div>
                <p className={`mt-3 text-[14px] leading-relaxed ${SOFT}`}>{p.description}</p>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {p.tech.map((t) => <span key={t} className="font-mono text-[11px] border border-[#1c1510]/30 px-1.5 py-0.5">{t}</span>)}
                </div>
                <div className="mt-auto pt-5 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                  {p.links.map((l) => <a key={l.href} href={l.href} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 hover:text-[#a3301c]">{l.label} ↗</a>)}
                </div>
              </article>
            ))}
          </div>
        </Section>

        <Section id="toolkit" arabic="الأدوات" english="Toolkit" km={3}>
          <dl className="max-w-3xl divide-y-2 divide-[#1c1510]/10">
            {skills.map(([k, v]) => (
              <div key={k} className="py-4 grid sm:grid-cols-[12rem_1fr] gap-x-10 gap-y-1">
                <dt className="font-mono text-xs text-[#86765f] sm:pt-1">{k}</dt>
                <dd className="text-[15px] leading-relaxed">{v}</dd>
              </div>
            ))}
          </dl>
        </Section>

        <Section id="contact" arabic="تواصل" english="Contact" km={4}>
          <div className="grid md:grid-cols-[1fr_20rem] gap-12 items-start">
            <div>
              <p className="font-display text-3xl sm:text-4xl leading-tight max-w-xl">Have a role, a project, or a question? I'd like to hear about it.</p>
              <div className="mt-8 flex flex-col gap-3 text-lg">
                <a href="mailto:fkhan3@ualberta.ca" className="underline underline-offset-4 text-[#a3301c]">fkhan3@ualberta.ca</a>
                <a href="https://linkedin.com/in/farhankhan-ai" target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">LinkedIn ↗</a>
                <a href="https://github.com/khanfsk" target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">GitHub ↗</a>
              </div>
            </div>
            <div className="bg-[#efc999] border-2 border-[#1c1510] p-5">
              <div className={`${ar} text-[#0f6b3f] text-2xl`} lang="ar" id="yalla">يلا</div>
              <p className="text-[15px] leading-relaxed mt-1">Before you go, take the Prado for a spin. Drift long enough and the score starts counting.</p>
              <a href="/drive" className="inline-block mt-4 bg-[#1c1510] text-[#f2e6cc] px-4 py-2 font-mono text-sm hover:bg-[#a3301c] transition-colors">Drive with me ↗</a>
            </div>
          </div>
        </Section>
      </main>

      <footer className="border-t-2 border-[#1c1510] bg-[#1c1510] text-[#f2e6cc]/80">
        <div className="max-w-5xl mx-auto px-5 py-6 flex flex-wrap items-center justify-between gap-3 font-mono text-xs">
          <span>© {new Date().getFullYear()} Farhan Khan</span>
          <span className={`${ar} text-base text-[#e9b44c]`} lang="ar">مع السلامة</span>
        </div>
      </footer>
    </div>
  );
}
