import type { useClaim } from "../lib/useClaim";

const style = "mb-6 rounded-2xl p-4 font-semibold wrap-anywhere";

export default function ClaimNotice({ claim }: { claim: ReturnType<typeof useClaim> }) {
  if (claim.error) return <p role="alert" className={`${style} bg-rose`}>{claim.error.message}</p>;
  if (!claim.data) return null;
  const { event, hasCard } = claim.data;
  return (
    <p className={`${style} bg-mint`}>
      {!event
        ? "This links your card to your account."
        : hasCard
          ? `This links your card and checks you in to ${event.title}. Next time, just tap it at any event.`
          : `This checks you in to ${event.title}.`}
    </p>
  );
}
