type LegalSection = { heading: string; paragraphs: string[] }

export function LegalPage({ title, intro, sections }: { title: string; intro: string; sections: LegalSection[] }) {
  return (
    <main id="main-content">
      <section className="listing-hero legal-hero">
        <span className="eyebrow">DIARY TV / POLICIES</span>
        <h1>{title}</h1>
        <p>{intro}</p>
      </section>
      <article className="legal-content">
        <p>Diary TV is a campus WhatsApp TV in Lafia, Nigeria, known as @fulafiadiary.</p>
        {sections.map((section) => (
          <section key={section.heading}>
            <h2>{section.heading}</h2>
            {section.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
          </section>
        ))}
        <p className="legal-contact">Questions? Contact Diary TV on WhatsApp TV or Instagram <a href="https://www.instagram.com/fulafiadiary/" target="_blank" rel="noreferrer">@fulafiadiary</a>.</p>
      </article>
    </main>
  )
}
