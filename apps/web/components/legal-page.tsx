import { PageShell } from "@/components/page-shell";

export interface Section {
  heading: string;
  body: readonly string[];
}

export function LegalPage({ title, sections }: { title: string; sections: readonly Section[] }) {
  return (
    <PageShell title={title} intro="Draft. Not yet reviewed by a lawyer. Last updated 25 December 2026.">
      <div className="flex max-w-2xl flex-col gap-8">
        {sections.map((section) => (
          <section key={section.heading}>
            <h2 className="text-lg font-semibold">{section.heading}</h2>
            {section.body.map((text) => (
              <p key={text} className="mt-2 text-sm leading-6 text-muted">{text}</p>
            ))}
          </section>
        ))}
      </div>
    </PageShell>
  );
}
