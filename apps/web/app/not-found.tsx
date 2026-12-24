import { PageShell } from "@/components/page-shell";
import { ButtonLink } from "@/components/ui/button";

export default function NotFound() {
  return (
    <PageShell title="Page not found" intro="That page does not exist.">
      <ButtonLink href="/">Go home</ButtonLink>
    </PageShell>
  );
}
