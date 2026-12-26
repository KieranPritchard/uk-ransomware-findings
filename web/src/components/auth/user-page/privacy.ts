import type { PrivacyInfo } from "./types";

export const privacyNotice: PrivacyInfo = {
    controller: "UK Ransomware Findings",
    contactEmail: "privacy@example.com",
    dataCollected:
        "We hold your name, email address, a hashed password, and the dates your account was created and last updated. We also store session tokens so you stay signed in, and a password-reset token only while a reset link is outstanding. Passwords are stored as a hash, never in plain text. We do not collect a username or profile photo.",
    purposes:
        "We use this information to create your account and authenticate you (necessary for the service you asked for, and our legitimate interest in keeping accounts secure). If you request a password reset, we email you a single-use link. We also email you when your password changes or when your account is deleted.",
    recipients:
        "Your account is stored in this application’s database. Password and account emails are sent through the email provider configured for the service. We do not sell your data or share it with advertisers.",
    transfers:
        "Account data is processed on the servers that host this application. If a hosting or email provider processes it outside the UK, that transfer uses the UK safeguard which applies to that provider, such as an adequacy regulation or the International Data Transfer Agreement.",
    retention:
        "We keep your account until you delete it. Session tokens expire after 7 days. Password-reset tokens expire after 30 minutes or as soon as they are used. Deleting your account removes the account record, active sessions, and reset tokens.",
    required:
        "A name, email address, and password are required to register. Without them we cannot create an account. Pages that do not need an account stay available.",
    automated: "None. We do not use your account data for automated decisions or profiling.",
    lastUpdated: "26 December 2026",
};
