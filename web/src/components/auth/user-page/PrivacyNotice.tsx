"use client";

import { useTheme } from "@/theme/ThemeProvider";
import { cardClass } from "./styles";
import PrivacySection from "./PrivacySection";
import { PrivacyInfo } from "./types";

export default function PrivacyNotice({ privacy }: { privacy: PrivacyInfo }) {
    const { a, s } = useTheme();
    const mail = (
        <a className={`underline ${a.text}`} href={`mailto:${privacy.contactEmail}`}>
            {privacy.contactEmail}
        </a>
    );

    const sections = [
        ["What we collect", privacy.dataCollected],
        ["Why we use it and our lawful basis", privacy.purposes],
        ["Who we share it with", privacy.recipients],
        ["Transfers outside the UK or EEA", privacy.transfers],
        ["How long we keep it", privacy.retention],
        ["Whether you have to provide it", privacy.required],
        ["Automated decisions", privacy.automated],
    ];

    return (
        <section className={cardClass(s)}>
            <h2 className="text-lg font-semibold">Privacy notice</h2>
            <p className={`mb-4 mt-1 text-sm ${s.textSecondary}`}>Last updated {privacy.lastUpdated}</p>
            <PrivacySection title="Who holds your data">
                {privacy.controller}. Contact: {mail}
            </PrivacySection>
            {sections.map(([title, text]) => (
                <PrivacySection key={title} title={title}>
                    {text}
                </PrivacySection>
            ))}
            <PrivacySection title="Your rights">
                You can ask to access, correct, delete or restrict your data, object to how we use it,
                or receive a portable copy. Where we rely on consent, you can withdraw it at any time.
                Some rights only apply in certain circumstances. Email {mail}.
            </PrivacySection>
            <PrivacySection title="How to complain">
                Send a data protection complaint to {mail}. We’ll acknowledge it within 30 days. You can
                also complain to the{" "}
                <a
                    className={`underline ${a.text}`}
                    href="https://ico.org.uk/make-a-complaint/"
                    target="_blank"
                    rel="noreferrer"
                >
                    Information Commissioner’s Office
                </a>{" "}
                or, if you’re in the EU, your local data protection authority.
            </PrivacySection>
        </section>
    );
}
