import { Resend } from "resend";

export async function sendMail(to: string, subject: string, text: string) {
    const resend = new Resend(process.env.RESEND_API_KEY);
    const { error } = await resend.emails.send({ from: process.env.MAIL_FROM!, to, subject, text });
    if (error) throw new Error(`Email failed: ${error.message}`);
}