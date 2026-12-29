import { PageShell } from "@/components/page-shell";
import { getLocale, getT } from "@/lib/i18n/server";

export interface Section {
  heading: string;
  body: readonly string[];
}

/** Legal text is kept in English only, so a translation cannot change its meaning. */
export async function LegalPage({ title, sections }: { title: string; sections: readonly Section[] }) {
  const [locale, t] = [await getLocale(), await getT()];
  return (
    <>
      {locale !== "en" && (
        <p role="note" className="mx-auto max-w-6xl px-5 pt-6 text-sm text-accent">{t("This page is available in English only.")}</p>
      )}
      <div lang="en" dir="ltr">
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
      </div>
    </>
  );
}
