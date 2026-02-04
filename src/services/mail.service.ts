import nodemailer from 'nodemailer';
import dotenv from 'dotenv';
dotenv.config();

let transporterPromise: Promise<nodemailer.Transporter>;

if (process.env.USE_ETHEREAL === 'true') {
    transporterPromise = nodemailer.createTestAccount().then(testAccount =>
        nodemailer.createTransport({
            host:   testAccount.smtp.host,
            port:   testAccount.smtp.port,
            secure: testAccount.smtp.secure,
            auth: {
                user: testAccount.user,
                pass: testAccount.pass
            }
        })
    );
} else {
    transporterPromise = Promise.resolve(
        nodemailer.createTransport({
            host:   process.env.SMTP_HOST,
            port:   parseInt(process.env.SMTP_PORT!, 10),
            secure: false,
            auth: {
                user: process.env.SMTP_USER,
                pass: process.env.SMTP_PASS
            }
        })
    );
}

export async function sendEmail(to: string, subject: string, html: string) {
    const transporter = await transporterPromise;
    const info = await transporter.sendMail({
        from: `"AgendaApp" <${process.env.SMTP_USER}>`,
        to,
        subject,
        html
    });
    if (process.env.USE_ETHEREAL === 'true') {
        console.log('Preview URL:', nodemailer.getTestMessageUrl(info));
    }
}
