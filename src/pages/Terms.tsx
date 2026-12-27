import { ContactLink, Part, TextPage } from "../components/TextPage";

export default function Terms() {
  return (
    <TextPage title="Terms" updated="December 27, 2026">
      <p>ModTap is a free student project from KMUTT in Bangkok, run by Oakar. By using it, you agree to what's on this page.</p>
      <Part title="Your account">
        <p>Use your own name and email, and link only a card that belongs to you. Keep your password to yourself. If you lose your card, remove it in your account.</p>
      </Part>
      <Part title="Events">
        <p>Organisers run their own events and are responsible for what they post. Only add pictures and text you're allowed to use. Use the guest list only for that event, and don't pass it on.</p>
        <p>Don't use ModTap for anything illegal, to pretend to be someone else, or to break into the site or the boxes. We can remove events and close accounts that do.</p>
      </Part>
      <Part title="No promises">
        <p>ModTap can stop working, lose data or shut down. Don't make it the only record of something important.</p>
      </Part>
      <Part title="Questions">
        <p>If these terms change, the date at the top changes too. Write to <ContactLink /> about anything on this page.</p>
      </Part>
    </TextPage>
  );
}
