import { createFileRoute } from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import BrainZoom from "@/components/ScrollBrain";
import { useReveal } from "@/hooks/use-reveal";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Dr. med. Ulrike Bongartz — Neurologie Köln" },
      {
        name: "description",
        content:
          "Neurologische Fachpraxis in Köln. Ganzheitliche, fachübergreifende und personalisierte Diagnostik und Therapie.",
      },
      {
        property: "og:title",
        content: "Dr. Bongartz — Neurologie Köln",
      },
      {
        property: "og:description",
        content: "Präzision in jeder Verbindung.",
      },
      { property: "og:type", content: "website" },
    ],
  }),
  component: Index,
});

function Panel({
  id,
  eyebrow,
  title,
  side = "left",
  children,
}: {
  id?: string;
  eyebrow: string;
  title: ReactNode;
  side?: "left" | "right";
  children: ReactNode;
}) {
  const ref = useReveal();

  const alignClass = side === "right" ? "lg:justify-end" : "lg:justify-start";
  const textClass = side === "right" ? "lg:text-right" : "lg:text-left";

  return (
    <section
      id={id}
      ref={ref}
      className={`reveal min-h-screen flex items-center px-6 md:px-12 lg:px-20 py-20 ${alignClass}`}
    >
      <div
        className={`panel max-w-2xl w-full p-8 md:p-12 lg:p-16 ${textClass}`}
      >
        <div className="eyebrow mb-4">{eyebrow}</div>
        <h2 className="headline text-3xl md:text-4xl lg:text-5xl mb-5">
          {title}
        </h2>
        <div className="text-[var(--muted)] text-base md:text-lg leading-relaxed">
          {children}
        </div>
      </div>
    </section>
  );
}

function CheckList({ items }: { items: string[] }) {
  return (
    <ul className="mt-5 space-y-3">
      {items.map((item, i) => (
        <li key={i} className="flex items-start gap-3 text-[var(--muted)]">
          <span className="text-[var(--ember-hot)] mt-0.5">✦</span>
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

function Index() {
  useEffect(() => {
    const bar = document.getElementById("progress");
    if (!bar) return;
    const on = () => {
      const max = document.body.scrollHeight - window.innerHeight;
      const p = max > 0 ? window.scrollY / max : 0;
      bar.style.width = `${p * 100}%`;
    };
    window.addEventListener("scroll", on, { passive: true });
    on();
    return () => window.removeEventListener("scroll", on);
  }, []);

  const heroRef = useReveal();

  return (
    <>
      <div id="progress" />
      <BrainZoom />
      <div className="content-layer relative z-10">
        {/* ===== HERO ===== */}
        <section
          ref={heroRef}
          className="reveal min-h-screen flex items-center px-6 md:px-12 lg:px-20 pt-24 pb-16"
        >
          <div className="max-w-4xl">
            <div className="flex items-center justify-between w-full mb-12">
              <div className="flex items-center gap-3">
                <span className="font-mono text-xs tracking-[0.3em] text-[var(--muted)] opacity-60">
                  BONGARTZ
                </span>
                <span className="font-mono text-xs tracking-[0.2em] text-[var(--ink)] font-medium">
                  NEUROLOGIE
                </span>
              </div>
              <nav className="hidden md:flex items-center gap-8 text-sm text-[var(--muted)]">
                <a href="#ueber" className="hover:text-white transition-colors">
                  Über
                </a>
                <a
                  href="#leistungen"
                  className="hover:text-white transition-colors"
                >
                  Leistungen
                </a>
                <a
                  href="#praxis"
                  className="hover:text-white transition-colors"
                >
                  Praxis
                </a>
                <a
                  href="#aerztin"
                  className="hover:text-white transition-colors"
                >
                  Ärztin
                </a>
                <a
                  href="#kontakt"
                  className="hover:text-white transition-colors"
                >
                  Kontakt
                </a>
              </nav>
              <a href="#kontakt" className="btn-primary text-sm">
                Termin →
              </a>
            </div>

            <div className="mt-12 md:mt-20">
              <h1 className="headline text-5xl md:text-7xl lg:text-8xl leading-[0.92]">
                Neurologie.
                <br />
                <span className="soft">Präzision in jeder</span>
                <br />
                <span className="accent">Verbindung.</span>
              </h1>

              <p className="text-[var(--muted)] text-lg md:text-xl max-w-2xl mt-6 leading-relaxed">
                Ganzheitliche, fachübergreifende und personalisierte
                neurologische Behandlung — seit über 20 Jahren in Köln.
              </p>

              <div className="flex flex-wrap gap-4 mt-8">
                <a href="#leistungen" className="btn-primary">
                  Leistungen entdecken →
                </a>
                <a href="#kontakt" className="btn-ghost">
                  Kontakt
                </a>
              </div>

              <div className="mt-16 font-mono text-xs tracking-[0.2em] text-[var(--muted)] opacity-40">
                scrollen — durch das gehirn
              </div>
            </div>
          </div>
        </section>

        {/* ===== PANEL 1: Über uns ===== */}
        <Panel
          id="ueber"
          eyebrow="Über uns"
          title={
            <>
              Wo Expertise <br className="hidden sm:block" />
              auf Empathie trifft.
            </>
          }
          side="right"
        >
          <p>
            In der Praxis Bongartz verbinden wir fortschrittliche Diagnostik mit
            einer patientenzentrierten Herangehensweise — für den höchsten
            Standard neurologischer Versorgung.
          </p>
          <div className="flex flex-wrap gap-8 mt-6">
            <div>
              <div className="headline text-4xl font-display text-white">
                20+
              </div>
              <div className="text-sm text-[var(--muted)]">Jahre Erfahrung</div>
            </div>
            <div>
              <div className="headline text-4xl font-display text-white">
                5k+
              </div>
              <div className="text-sm text-[var(--muted)]">
                Patient:innen jährlich
              </div>
            </div>
          </div>
        </Panel>

        {/* ===== PANEL 2: Leistungen ===== */}
        <Panel
          id="leistungen"
          eyebrow="Leistungen"
          title={
            <>
              Umfassende <br />
              neurologische Versorgung.
            </>
          }
          side="left"
        >
          <p>
            Das gesamte Spektrum der Neurologie — evidenzbasiert und individuell
            abgestimmt.
          </p>
          <CheckList
            items={[
              "Allgemeine Neurologie",
              "Epileptologie",
              "Schmerztherapie",
              "Bewegungsstörungen",
              "Neurovaskuläre Erkrankungen",
              "Neuroimmunologie",
            ]}
          />
        </Panel>

        {/* ===== PANEL 3: Schmerz ===== */}
        <Panel
          id="schmerz"
          eyebrow="Schwerpunkt"
          title={
            <>
              Wenn Nerven <br />
              schmerzen.
            </>
          }
          side="right"
        >
          <p>
            Differenzierte Diagnostik und Therapie von Schmerzsyndromen
            peripherer und zentraler Nerven.
          </p>
          <div className="mt-4">
            <a href="#kontakt" className="btn-primary text-sm">
              Termin vereinbaren →
            </a>
          </div>
        </Panel>

        {/* ===== PANEL 4: Praxis ===== */}
        <Panel
          id="praxis"
          eyebrow="Praxis"
          title={
            <>
              Der Mensch hat <br />
              viele Facetten.
            </>
          }
          side="left"
        >
          <p>
            Die Differentialdiagnostik der Beschwerden und die interdisziplinäre
            Behandlung steht bei uns im Vordergrund.
          </p>
          <div className="mt-4">
            <span className="text-sm font-mono tracking-wider text-[var(--ember-hot)]">
              Spezialgebiete
            </span>
            <CheckList
              items={[
                "Epilepsie & Anfallsleiden",
                "Schmerzsyndrome",
                "Neuropathien",
                "Demenz & Kognitive Störungen",
                "Schlaganfall & TIA",
                "Multiple Sklerose",
              ]}
            />
          </div>
        </Panel>

        {/* ===== PANEL 5: Ärztin ===== */}
        <Panel
          id="aerztin"
          eyebrow="Ärztin"
          title={
            <>
              Wissenschaft trifft <br />
              Behandlung.
            </>
          }
          side="right"
        >
          <p>
            Nach dem Studium der Biologie und Medizin und langjähriger
            universitärer Tätigkeit in Köln, Bonn, München und Bochum bin ich
            seit 2002 als approbierte Ärztin in eigener Praxis tätig.
          </p>
          <div className="mt-4">
            <span className="text-sm font-mono tracking-wider text-[var(--ember-hot)]">
              Zertifikate
            </span>
            <CheckList
              items={[
                "Epileptologin (DGfE)",
                "Neurologische Schmerzmedizin",
                "Geriatrische Neurologie",
                "Neurosonologie (DGN)",
              ]}
            />
          </div>
        </Panel>

        {/* ===== CONTACT SECTION ===== */}
        <section
          id="kontakt"
          className="min-h-screen flex items-center px-6 md:px-12 lg:px-20 py-20"
        >
          <div className="max-w-6xl w-full mx-auto">
            <div className="grid md:grid-cols-2 gap-12 lg:gap-20">
              <div className="panel p-8 md:p-12">
                <div className="eyebrow mb-4">Kontakt</div>
                <h2 className="headline text-3xl md:text-4xl lg:text-5xl mb-4">
                  Ihre Gesundheit.
                  <br />
                  <span className="accent">Unsere Priorität.</span>
                </h2>
                <p className="text-[var(--muted)] text-lg">
                  Vereinbaren Sie einen Termin mit unserer Praxis.
                </p>

                <div className="mt-8 space-y-6">
                  <div>
                    <div className="text-sm font-mono tracking-wider text-[var(--muted)] opacity-60">
                      Sprechzeiten
                    </div>
                    <div className="mt-2 space-y-1 text-[var(--ink)]">
                      <div>
                        Mo · Di · Do <br className="sm:hidden" />
                        <span className="text-[var(--muted)]">
                          8:30 – 13:00 · 14:00 – 17:00
                        </span>
                      </div>
                      <div>
                        Mi · Fr <br className="sm:hidden" />
                        <span className="text-[var(--muted)]">
                          8:30 – 13:00
                        </span>
                      </div>
                    </div>
                    <div className="mt-3 text-sm text-[var(--muted)] opacity-60">
                      Im Notfall außerhalb der Sprechstunde: 116 117
                    </div>
                  </div>

                  <div>
                    <div className="text-sm font-mono tracking-wider text-[var(--muted)] opacity-60">
                      Direkt erreichen
                    </div>
                    <div className="mt-2 space-y-2">
                      <a
                        href="tel:+492219255007"
                        className="text-xl font-medium text-white hover:text-[var(--ember-hot)] transition-colors block"
                      >
                        0221 92 55 007
                      </a>
                      <a
                        href="mailto:praxis@bongartz-neurologie.de?subject=Terminanfrage"
                        className="text-[var(--muted)] hover:text-white transition-colors"
                      >
                        praxis@bongartz-neurologie.de
                      </a>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-6 justify-center">
                <a
                  href="tel:+492219255007"
                  className="btn-primary text-lg justify-center"
                >
                  Anrufen
                </a>
                <a
                  href="mailto:praxis@bongartz-neurologie.de?subject=Terminanfrage"
                  className="btn-ghost justify-center"
                >
                  E-Mail schreiben
                </a>
                <a
                  href="mailto:praxis@bongartz-neurologie.de?subject=Rezept%20anfordern"
                  className="btn-ghost justify-center"
                >
                  Rezept anfordern
                </a>
                <a
                  href="#"
                  className="btn-ghost justify-center"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Anfahrt planen ↗
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* ===== FOOTER ===== */}
        <footer className="px-6 md:px-12 lg:px-20 py-8 border-t border-white/5">
          <div className="max-w-6xl mx-auto flex flex-col md:flex-row justify-between items-center gap-4 text-sm text-[var(--muted)] opacity-60">
            <span>© Dr. med. Ulrike Bongartz — Neurologie Köln</span>
            <span className="font-mono text-xs tracking-wider">
              gerendert in Echtzeit
            </span>
          </div>
        </footer>
      </div>
    </>
  );
}