import type { Metadata } from "next";
import { LegalPage, type Section } from "@/components/legal-page";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT())("Privacy Policy") };
}

const SECTIONS: readonly Section[] = [
  { heading: "What we receive from X", body: [
    "When you continue with X we receive your X user ID, username, display name, profile picture, profile and website links, the date your X account was created, and your confirmed email address if X provides it.",
    "X's consent screen also asks for permission to read posts and to stay connected. PRESSWIN does not read your posts, cannot post for you, and removes the X access tokens from your session right after login.",
  ] },
  { heading: "What we store", body: [
    "Your account and profile, your giveaway entries, and giveaways you create. We never receive your X password.",
    "Cookies are used only to log you in and keep you logged in. There is no advertising or analytics tracking.",
  ] },
  { heading: "Who can see it", body: [
    "Your profile is visible to you. A giveaway's organizer can see who entered it: X username, display name, profile picture, entry time and X user ID. Your name is shown on any giveaway you publish.",
    "We do not sell personal data.",
  ] },
  { heading: "Service providers", body: [
    "Supabase handles login and the database. Vercel hosts the website. X handles the login you choose. Each processes data under its own terms.",
  ] },
  { heading: "Records on Stellar", body: [
    "Draws record a fingerprint of the entry list on Stellar testnet, and the proof page publishes the random entry IDs behind it. If you claim a prize, your wallet address is written there publicly. Public blockchain records cannot be deleted. Names and X details are not written there.",
  ] },
  { heading: "Your choices and contact", body: [
    "You can disconnect PRESSWIN in your X settings. You may ask for your data to be deleted, though entries in finished draws may need to be kept so results can be checked.",
    "A contact address for privacy requests will be added before any live giveaway.",
  ] },
];

export default function PrivacyPage() {
  return <LegalPage title="Privacy Policy" sections={SECTIONS} />;
}
