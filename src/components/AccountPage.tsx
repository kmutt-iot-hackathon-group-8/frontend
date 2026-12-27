import type { FocusEvent, ReactNode } from "react";
import { useState } from "react";
import { Link } from "react-router-dom";
import Footer from "./Footer";
import { PeekingMod, type Mood } from "./Mod";
import { Logo } from "./NavBar";

type AccountPageProps = { title: string; mood?: Mood; children: ReactNode };

export function OtherWay({ question, to, action, className }: { question: string; to: string; action: string; className: string }) {
  return (
    <p className={`text-center ${className}`}>
      {question} <Link to={to} className="link inline-flex min-h-11 items-center">{action}</Link>
    </p>
  );
}

// Mod looks over the form, and shuts her eyes while you type a password.
export default function AccountPage({ title, mood = "waiting", children }: AccountPageProps) {
  const [secret, setSecret] = useState(false);
  const isPassword = (event: FocusEvent) => event.target instanceof HTMLInputElement && event.target.autocomplete.endsWith("password");
  return (
    <main className="flex min-h-svh flex-col items-center bg-mint px-4 pt-6 pb-6">
      <Logo />
      <PeekingMod mood={secret ? "waiting" : mood} pose="wave" eyesShut={secret} className="mt-7" />
      <div onFocus={(event) => setSecret(isPassword(event))} onBlur={() => setSecret(false)} className="w-full max-w-lg rounded-3xl border-2 border-line bg-white p-6 sm:p-10">
        <h1 className="mb-6 text-center text-3xl leading-tight wrap-anywhere">{title}</h1>
        {children}
      </div>
      <Footer className="mt-6" />
    </main>
  );
}
