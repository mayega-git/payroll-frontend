import { setRequestLocale } from "next-intl/server";

import { PageHeader } from "@ksm/shared/components/shell/page-header";
import { Card, CardContent } from "@ksm/shared/components/ui/card";
import { HELP } from "@ksm/shared/help/help-content";

/** What each role can do, in one place instead of explanations scattered over the screens. */
export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return (
    <>
      <PageHeader title="À propos et aide" subtitle="Les actions possibles pour chaque rôle." />
      <div className="grid gap-4 md:grid-cols-2">
        {HELP.roles.map((entry) => (
          <Card key={entry.role}>
            <CardContent padding="lg">
              <h2 className="mb-2 font-display text-[16px] font-bold text-ink">{entry.role}</h2>
              <ul className="list-disc space-y-1 pl-5 text-[13.5px] text-ink-2">
                {entry.actions.map((action) => (
                  <li key={action}>{action}</li>
                ))}
              </ul>
            </CardContent>
          </Card>
        ))}
        {HELP.tips.map((tip) => (
          <Card key={tip.title}>
            <CardContent padding="lg">
              <h2 className="mb-2 font-display text-[16px] font-bold text-ink">{tip.title}</h2>
              <ol className="list-decimal space-y-1 pl-5 text-[13.5px] text-ink-2">
                {tip.steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            </CardContent>
          </Card>
        ))}
      </div>
    </>
  );
}
