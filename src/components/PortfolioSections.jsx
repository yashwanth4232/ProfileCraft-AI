function safeArray(value) {
  return Array.isArray(value) ? value : [];
}

function Section({ title, styles, children }) {
  return (
    <section className={`border-t px-5 py-14 sm:px-8 ${styles.section}`}>
      <div className="mx-auto max-w-5xl">
        <h2 className={`text-2xl font-bold tracking-normal ${styles.accent}`}>{title}</h2>
        <div className="mt-6">{children}</div>
      </div>
    </section>
  );
}

function AssetList({ title, files, styles }) {
  if (!safeArray(files).length) return null;

  return (
    <div className={`rounded-lg border p-5 ${styles.card}`}>
      <h3 className="font-bold">{title}</h3>
      <ul className="mt-3 space-y-2 text-sm opacity-80">
        {files.map((file) => (
          <li key={`${title}-${file.name}`}>{file.name}</li>
        ))}
      </ul>
    </div>
  );
}

export default function PortfolioSections({ portfolioData, assets, styles }) {
  const skills = safeArray(portfolioData.skills);
  const projects = safeArray(portfolioData.projects);
  const experience = safeArray(portfolioData.experience);
  const education = safeArray(portfolioData.education);
  const certifications = safeArray(portfolioData.certifications);
  const testimonials = safeArray(portfolioData.testimonials);

  return (
    <>
      <Section title="About" styles={styles}>
        <p className="max-w-3xl text-base leading-8 opacity-85">{portfolioData.about?.content}</p>
        <p className="mt-5 max-w-3xl text-base leading-8 opacity-85">{portfolioData.professionalSummary}</p>
      </Section>

      <Section title="Skills" styles={styles}>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {skills.map((skill) => (
            <div key={`${skill.name}-${skill.category}`} className={`rounded-lg border p-4 ${styles.card}`}>
              <p className="font-bold">{skill.name}</p>
              <p className="mt-1 text-sm opacity-70">{[skill.category, skill.level].filter(Boolean).join(' • ')}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Projects" styles={styles}>
        <div className="grid gap-5 md:grid-cols-2">
          {projects.map((project) => (
            <article key={project.title} className={`rounded-lg border p-5 ${styles.card}`}>
              <h3 className="text-lg font-bold">{project.title}</h3>
              <p className="mt-3 text-sm leading-6 opacity-80">{project.description}</p>
              <p className="mt-3 text-sm font-semibold">{project.impact}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {safeArray(project.technologies).map((technology) => (
                  <span key={technology} className="rounded-lg bg-black/10 px-3 py-1 text-xs font-semibold">
                    {technology}
                  </span>
                ))}
              </div>
            </article>
          ))}
        </div>
        <div className="mt-5 grid gap-5 md:grid-cols-2">
          <AssetList title="Project Screenshots" files={assets.screenshots} styles={styles} />
          <AssetList title="Case Studies" files={assets.caseStudies} styles={styles} />
        </div>
      </Section>

      <Section title="Experience" styles={styles}>
        <div className="grid gap-4">
          {experience.map((item) => (
            <article key={`${item.role}-${item.company}`} className={`rounded-lg border p-5 ${styles.card}`}>
              <h3 className="font-bold">{item.role}</h3>
              <p className="mt-1 text-sm opacity-70">{[item.company, item.period].filter(Boolean).join(' • ')}</p>
              <p className="mt-3 text-sm leading-6 opacity-80">{item.summary}</p>
            </article>
          ))}
        </div>
      </Section>

      <Section title="Education" styles={styles}>
        <div className="grid gap-4 md:grid-cols-2">
          {education.map((item) => (
            <article key={`${item.institution}-${item.degree}`} className={`rounded-lg border p-5 ${styles.card}`}>
              <h3 className="font-bold">{item.degree}</h3>
              <p className="mt-1 text-sm opacity-70">{[item.institution, item.period].filter(Boolean).join(' • ')}</p>
              <p className="mt-3 text-sm leading-6 opacity-80">{item.summary}</p>
            </article>
          ))}
        </div>
      </Section>

      <Section title="Certifications" styles={styles}>
        <div className="grid gap-4 md:grid-cols-2">
          {certifications.map((item) => (
            <article key={`${item.name}-${item.issuer}`} className={`rounded-lg border p-5 ${styles.card}`}>
              <h3 className="font-bold">{item.name}</h3>
              <p className="mt-1 text-sm opacity-70">{item.issuer}</p>
              <p className="mt-3 text-sm leading-6 opacity-80">{item.summary}</p>
            </article>
          ))}
          <AssetList title="Uploaded Certificates" files={assets.certificates} styles={styles} />
        </div>
      </Section>

      <Section title="Testimonials" styles={styles}>
        <div className="grid gap-4 md:grid-cols-2">
          {testimonials.map((testimonial) => (
            <article key={`${testimonial.personName}-${testimonial.company}`} className={`rounded-lg border p-5 ${styles.card}`}>
              <p className="text-sm leading-6 opacity-85">{testimonial.text}</p>
              <p className="mt-4 font-bold">{testimonial.personName}</p>
              <p className="text-sm opacity-70">
                {[testimonial.role, testimonial.company].filter(Boolean).join(', ')}
              </p>
            </article>
          ))}
        </div>
      </Section>

      <Section title="Contact" styles={styles}>
        <p className="max-w-2xl text-base leading-8 opacity-85">{portfolioData.callToAction?.text}</p>
        <div className="mt-5 flex flex-wrap gap-3">
          {Object.entries(portfolioData.contact || {})
            .filter(([, value]) => value)
            .map(([label, value]) => (
              <a key={label} href={value.includes('@') ? `mailto:${value}` : value} className={`rounded-lg px-4 py-2 text-sm font-semibold ${styles.button}`}>
                {label}
              </a>
            ))}
        </div>
      </Section>
    </>
  );
}
