import { ContactLink, Part, TextPage } from "../components/TextPage";

export default function Privacy() {
  return (
    <TextPage title="Privacy" updated="December 27, 2026">
      <p>ModTap is a student project from KMUTT in Bangkok, run by Oakar. It lets people sign up for events and check in with a card. This page says what it keeps about you and who sees it.</p>
      <Part title="What we keep">
        <ul className="list-disc space-y-2 pl-6">
          <li>Your name and email.</li>
          <li>Your password, scrambled so nobody can read it, or your Google account's ID if you log in with Google.</li>
          <li>The number of each card you link, and the name you give it. We don't read or keep anything else on a card.</li>
          <li>The events you make, register for and check in to, and the pictures you add to them.</li>
          <li>When you logged in, and which browser you used.</li>
        </ul>
        <p>When you scan a box's code with the camera on this site, the picture stays on your phone.</p>
      </Part>
      <Part title="If you use Google">
        <p>Google gives us your name, your email and an ID for your account. We use them only to make your ModTap account and log you in. We don't get your password, and we can't open anything else in your Google account.</p>
      </Part>
      <Part title="Who sees it">
        <p>The organiser of an event sees the name and email of everyone who registers for it or checks in to it. When you tap your card, the box at the door shows your name on its screen. Event pages are public, including what the organiser writes on them.</p>
        <p>We don't sell your data or use it for ads. ModTap runs on Google Cloud, Neon and Cloudflare, and Resend sends our emails. They store and carry the data for us. The database is in Singapore. These companies also keep short records of visits, such as your network address, to run their services and keep them safe.</p>
      </Part>
      <Part title="Cookies">
        <p>One cookie keeps you logged in, for up to 30 days. Logging in with Google uses another one for a few minutes. There are no ad cookies.</p>
      </Part>
      <Part title="Changing or deleting it">
        <p>You can change your details and remove your cards in your account. You can also download a copy of your data there, or delete your account. Deleting it removes everything on this page right away, with the events you made. We keep your account until you do. If something doesn't work, write to <ContactLink />.</p>
      </Part>
    </TextPage>
  );
}
