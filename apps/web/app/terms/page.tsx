import type { Metadata } from "next";
import { LegalPage, type Section } from "@/components/legal-page";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT())("Terms of Service") };
}

const SECTIONS: readonly Section[] = [
  { heading: "What PRESSWIN is", body: [
    "PRESSWIN is a giveaway platform in development. It runs on Stellar testnet: locked prizes are test XLM with no real value. The only reward held is a fixed 10 test XLM funded by PRESSWIN; nothing an organizer advertises is held. PRESSWIN approves which wallet belongs to a winner, so it is not fully trustless.",
    "By logging in you agree to these terms. If you do not agree, do not use PRESSWIN.",
  ] },
  { heading: "Your account", body: [
    "You log in with your X account and must follow X's own rules. You are responsible for activity under your account.",
    "You must be old enough to use X and to take part in giveaways where you live.",
  ] },
  { heading: "Entries", body: [
    "Each X account may enter a giveaway once. Using multiple or automated accounts to gain extra entries is not allowed.",
    "Organizers cannot enter their own giveaways. Entries may be rejected if they break these terms or a giveaway's rules.",
  ] },
  { heading: "Organizers", body: [
    "Organizers are responsible for their giveaways, their prizes and following the laws that apply, including rules on contests and promotions.",
    "Taking part must never require a payment unless the law allows it and the giveaway says so clearly.",
  ] },
  { heading: "No guarantees", body: [
    "PRESSWIN is provided as is. It may change, stop or contain errors. To the extent the law allows, we are not liable for losses from using it.",
    "PRESSWIN is not affiliated with or endorsed by X.",
  ] },
  { heading: "Changes and contact", body: [
    "We may update these terms and will change the date above. Contact details will be added before any live giveaway.",
  ] },
];

export default function TermsPage() {
  return <LegalPage title="Terms of Service" sections={SECTIONS} />;
}
