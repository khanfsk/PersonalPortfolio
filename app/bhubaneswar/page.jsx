'use client';

import { useEffect, useState } from 'react';
import { Rozha_One } from 'next/font/google';
import { experiences, projects, skills } from '../data';
import BadmintonRally from '../components/BadmintonRally';

const rozha = Rozha_One({ subsets: ['latin'], weight: '400' });

const C = {
  ivory: '#f2e6cc',
  ink: '#1c1510',
  red: '#a3301c',
  ochre: '#d9982a',
  indigo: '#24386a',
  soft: '#4a3f33',
  muted: '#86765f',
};

/* Temple-spire border in the Pattachitra manner: red field, ochre spires, ink dots */
function PattaBorder({ id }) {
  return (
    <svg className="block w-full h-10" aria-hidden>
      <defs>
        <pattern id={id} width="32" height="40" patternUnits="userSpaceOnUse">
          <rect width="32" height="40" fill={C.ivory} />
          <rect y="0" width="32" height="3" fill={C.ink} />
          <rect y="5" width="32" height="21" fill={C.red} />
          <polygon points="1,26 16,8 31,26" fill={C.ochre} stroke={C.ink} strokeWidth="1.5" strokeLinejoin="round" />
          <circle cx="16" cy="20" r="2.4" fill={C.ink} />
          <rect y="26" width="32" height="2" fill={C.ink} />
          <circle cx="8" cy="33" r="2" fill={C.ink} />
          <circle cx="24" cy="33" r="2" fill={C.red} />
          <rect y="37" width="32" height="2" fill={C.ink} />
        </pattern>
      </defs>
      <rect width="100%" height="40" fill={`url(#${id})`} />
    </svg>
  );
}

/* Ikat strip: stepped diamonds whose edges bleed, like resist-dyed thread */
function IkatBand({ id }) {
  return (
    <svg className="block w-full h-7 my-0" aria-hidden>
      <defs>
        <filter id={`${id}-bleed`} x="-5%" y="-20%" width="110%" height="140%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9 0.08" numOctaves="2" seed="4" />
          <feDisplacementMap in="SourceGraphic" scale="5" xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <pattern id={id} width="56" height="28" patternUnits="userSpaceOnUse">
          <polygon points="28,1 34,7 40,7 40,13 46,14 40,15 40,21 34,21 28,27 22,21 16,21 16,15 10,14 16,13 16,7 22,7" fill={C.indigo} />
          <polygon points="28,8 33,14 28,20 23,14" fill={C.red} />
          <rect x="0" y="12" width="6" height="4" fill={C.ochre} />
          <rect x="50" y="12" width="6" height="4" fill={C.ochre} />
        </pattern>
      </defs>
      <rect width="100%" height="28" fill={`url(#${id})`} filter={`url(#${id}-bleed)`} />
    </svg>
  );
}

/* Konark-inspired wheel: beaded rim, 8 major + 8 minor spokes, lotus hub */
function KonarkWheel({ rotation }) {
  const major = Array.from({ length: 8 }, (_, i) => i * 45);
  const minor = major.map((a) => a + 22.5);
  const beads = Array.from({ length: 48 }, (_, i) => i * 7.5);
  const petals = Array.from({ length: 12 }, (_, i) => i * 30);
  return (
    <svg viewBox="0 0 400 400" className="w-full h-auto" aria-hidden>
      <g transform={`rotate(${rotation} 200 200)`} stroke={C.ink} strokeLinejoin="round">
        <circle cx="200" cy="200" r="190" fill={C.ochre} strokeWidth="3" />
        <circle cx="200" cy="200" r="168" fill={C.ivory} strokeWidth="3" />
        {beads.map((a) => (
          <circle key={a} cx="200" cy="21" r="4" fill={C.red} strokeWidth="1.5" transform={`rotate(${a} 200 200)`} />
        ))}
        {minor.map((a) => (
          <g key={a} transform={`rotate(${a} 200 200)`}>
            <rect x="196" y="36" width="8" height="124" fill={C.ink} strokeWidth="0" />
            <circle cx="200" cy="96" r="7" fill={C.ochre} strokeWidth="2" />
          </g>
        ))}
        {major.map((a) => (
          <g key={a} transform={`rotate(${a} 200 200)`}>
            <path d="M191 160 L188 36 L212 36 L209 160 Z" fill={C.red} strokeWidth="2.5" />
            <ellipse cx="200" cy="88" rx="17" ry="24" fill={C.ivory} strokeWidth="2.5" />
            <circle cx="200" cy="88" r="7" fill={C.indigo} strokeWidth="2" />
          </g>
        ))}
        <circle cx="200" cy="200" r="52" fill={C.ivory} strokeWidth="3" />
        {petals.map((a) => (
          <ellipse key={a} cx="200" cy="168" rx="9" ry="19" fill={C.red} strokeWidth="2" transform={`rotate(${a} 200 200)`} />
        ))}
        <circle cx="200" cy="200" r="20" fill={C.indigo} strokeWidth="3" />
        <circle cx="200" cy="200" r="6" fill={C.ochre} strokeWidth="2" />
      </g>
    </svg>
  );
}

const ODIA = ['୧', '୨', '୩', '୪', '୫'];

function SectionHead({ i, title }) {
  return (
    <div className="md:col-span-3 mb-10 md:mb-0 flex md:block items-baseline gap-4">
      <div className="text-5xl leading-none" style={{ color: C.red }}>{ODIA[i]}</div>
      <h2 className={`${rozha.className} text-4xl md:mt-3`}>{title}</h2>
    </div>
  );
}

export default function Bhubaneswar() {
  const [rot, setRot] = useState(0);
  useEffect(() => {
    const onScroll = () => setRot(window.scrollY * 0.06);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const link = 'underline decoration-1 underline-offset-4 hover:decoration-2';

  return (
    <div className="min-h-screen" style={{ background: C.ivory, color: C.ink }}>
      <div className="paper-grain" aria-hidden />
      <PattaBorder id="b-top" />

      <header className="mx-auto max-w-6xl px-6 h-16 flex items-center justify-between" style={{ borderBottom: `2px solid ${C.ink}` }}>
        <a href="#top" className={`${rozha.className} text-2xl`}>Farhan Khan</a>
        <nav className="flex gap-6 text-sm" style={{ color: C.soft }}>
          <a href="#experience" className="hidden sm:inline hover:underline">Experience</a>
          <a href="#projects" className="hidden sm:inline hover:underline">Projects</a>
          <a href="#skills" className="hidden sm:inline hover:underline">Toolkit</a>
          <a href="#rally" className="hidden sm:inline hover:underline">Play</a>
          <a href="#contact" className="hover:underline">Contact</a>
        </nav>
      </header>

      <main id="top" className="mx-auto max-w-6xl px-6">
        {/* Hero */}
        <section className="py-16 md:py-24 grid md:grid-cols-12 gap-12 items-center">
          <div className="md:col-span-7">
            <div className="font-mono text-[13px] tracking-wide" style={{ color: C.red }}>
              ଭୁବନେଶ୍ୱର → Edmonton → Toronto
            </div>
            <h1 className={`${rozha.className} mt-6 text-[3.6rem] md:text-[5.4rem] leading-[0.98]`}>
              AI engineer from the <span style={{ color: C.red }}>temple city</span>.
            </h1>
            <p className="mt-8 max-w-xl text-lg leading-relaxed" style={{ color: C.soft }}>
              I'm Farhan, born in Bhubaneswar, studying Computer Science & AI at the University of Alberta,
              and currently an AI Engineer Intern at QuadReal. I build RAG applications, agents, and the
              tools that get them into people's hands.
            </p>
            <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4">
              <a href="/Farhan_Khan_Resume.pdf" download className="px-6 py-3 text-sm font-medium transition-colors"
                 style={{ background: C.ink, color: C.ivory, boxShadow: `4px 4px 0 ${C.red}` }}>
                Download résumé
              </a>
              <a href="mailto:fkhan3@ualberta.ca" className={`${link} text-sm`}>fkhan3@ualberta.ca</a>
            </div>
          </div>
          <div className="md:col-span-5 max-w-sm md:max-w-none mx-auto w-full">
            <KonarkWheel rotation={rot} />
          </div>
        </section>
      </main>

      <IkatBand id="ik1" />

      <main className="mx-auto max-w-6xl px-6">
        {/* Experience */}
        <section id="experience" className="py-20 grid md:grid-cols-12 scroll-mt-4">
          <SectionHead i={0} title="Experience" />
          <div className="md:col-span-9">
            {experiences.map((exp) => (
              <article key={exp.company} className="py-10 first:pt-0 grid sm:grid-cols-9 gap-y-4" style={{ borderBottom: `1px solid ${C.ink}33` }}>
                <div className="sm:col-span-3 font-mono text-[13px] leading-relaxed pr-6" style={{ color: C.muted }}>
                  <div>{exp.period}</div>
                  <div>{exp.location}</div>
                </div>
                <div className="sm:col-span-6">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: '#fbf6ea', border: `2px solid ${C.ink}` }}>
                      <img src={exp.logo} alt="" className="w-7 h-7 object-contain" />
                    </div>
                    <div>
                      <h3 className={`${rozha.className} text-[1.7rem] leading-tight`}>{exp.company}</h3>
                      <div className="text-sm" style={{ color: C.red }}>{exp.title}</div>
                    </div>
                  </div>
                  <ul className="mt-6 space-y-3 text-[15px] leading-relaxed" style={{ color: C.soft }}>
                    {exp.highlights.map((h) => (
                      <li key={h} className="pl-6 relative">
                        <span className="absolute left-0 top-[0.55em] w-2 h-2 rotate-45" style={{ background: C.ochre, outline: `1.5px solid ${C.ink}` }} />
                        {h}
                      </li>
                    ))}
                  </ul>
                </div>
              </article>
            ))}
          </div>
        </section>
      </main>

      <IkatBand id="ik2" />

      <main className="mx-auto max-w-6xl px-6">
        {/* Projects */}
        <section id="projects" className="py-20 grid md:grid-cols-12 scroll-mt-4">
          <SectionHead i={1} title="Projects" />
          <div className="md:col-span-9">
            {projects.map((p) => (
              <article key={p.title} className="py-10 first:pt-0 grid sm:grid-cols-9 gap-y-4" style={{ borderBottom: `1px solid ${C.ink}33` }}>
                <div className="sm:col-span-3 font-mono text-[13px] leading-relaxed pr-6" style={{ color: C.muted }}>
                  <div>{p.year}</div>
                  <div>{p.context}</div>
                </div>
                <div className="sm:col-span-6">
                  <h3 className={`${rozha.className} text-[2rem] leading-tight`}>{p.title}</h3>
                  <div className="mt-1" style={{ color: C.red }}>{p.subtitle}</div>
                  <p className="mt-5 text-[15px] leading-relaxed max-w-prose" style={{ color: C.soft }}>{p.description}</p>
                  <div className="mt-5 font-mono text-xs" style={{ color: C.muted }}>{p.tech.join('  ·  ')}</div>
                  <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm">
                    {p.links.map((l) => (
                      <a key={l.href} href={l.href} target="_blank" rel="noopener noreferrer" className={link}>{l.label} ↗</a>
                    ))}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Skills */}
        <section id="skills" className="pb-20 grid md:grid-cols-12 scroll-mt-4">
          <SectionHead i={2} title="Toolkit" />
          <dl className="md:col-span-9">
            {skills.map(([k, v]) => (
              <div key={k} className="py-4 first:pt-0 grid sm:grid-cols-9 gap-y-1" style={{ borderBottom: `1px solid ${C.ink}33` }}>
                <dt className="sm:col-span-3 font-mono text-[13px] pt-0.5" style={{ color: C.muted }}>{k}</dt>
                <dd className="sm:col-span-6 text-[15px] leading-relaxed">{v}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* Rally */}
        <section id="rally" className="pb-24 grid md:grid-cols-12 scroll-mt-4">
          <SectionHead i={3} title="Rally" />
          <div className="md:col-span-9">
            <p className="mb-6 max-w-xl text-[15px] leading-relaxed" style={{ color: C.soft }}>
              Off the clock I play competitive badminton (#87 in Alberta, formerly #2 in Saudi Arabia).
              Here's a rally against a computer version of me. First to 7.
            </p>
            <BadmintonRally fontFamily={rozha.style.fontFamily} />
          </div>
        </section>
      </main>

      {/* Contact */}
      <section id="contact" style={{ background: C.red, color: C.ivory }}>
        <PattaBorder id="b-mid" />
        <div className="mx-auto max-w-6xl px-6 py-24 grid md:grid-cols-12">
          <div className="md:col-span-3 mb-10 md:mb-0">
            <div className="text-5xl leading-none" style={{ color: C.ochre }}>{ODIA[4]}</div>
            <h2 className={`${rozha.className} text-4xl mt-3`}>Contact</h2>
          </div>
          <div className="md:col-span-9">
            <p className={`${rozha.className} text-4xl md:text-6xl leading-[1.05] max-w-3xl`}>
              Have a role, a project, or a question? I'd like to hear about it.
            </p>
            <div className="mt-12 flex flex-wrap gap-x-10 gap-y-4 text-lg">
              <a href="mailto:fkhan3@ualberta.ca" className={link}>fkhan3@ualberta.ca ↗</a>
              <a href="https://linkedin.com/in/farhankhan-ai" target="_blank" rel="noopener noreferrer" className={link}>LinkedIn ↗</a>
              <a href="https://github.com/khanfsk" target="_blank" rel="noopener noreferrer" className={link}>GitHub ↗</a>
            </div>
          </div>
        </div>
      </section>

      <footer style={{ background: C.ink, color: C.ivory }}>
        <div className="mx-auto max-w-6xl px-6 py-8 flex flex-col sm:flex-row justify-between gap-2 font-mono text-xs opacity-80">
          <span>© 2026 Farhan Khan</span>
          <span>Fuelled by dalma and chhena poda</span>
        </div>
      </footer>
    </div>
  );
}
