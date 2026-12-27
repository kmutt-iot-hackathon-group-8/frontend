import type { ReactNode } from "react";

const CONTACT = "me@oakar.dev";

export function TextPage({ title, updated, children }: { title: string; updated: string; children: ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 pt-10 pb-16 text-lg leading-relaxed sm:px-6">
      <title>{`${title} | ModTap`}</title>
      <h1 className="text-4xl leading-tight sm:text-5xl">{title}</h1>
      <p className="mt-3 text-soft">Last changed on {updated}</p>
      <div className="mt-8 space-y-8">{children}</div>
    </main>
  );
}

export function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="text-2xl">{title}</h2>
      {children}
    </section>
  );
}

export function ContactLink() {
  return <a href={`mailto:${CONTACT}`} className="link">{CONTACT}</a>;
}
