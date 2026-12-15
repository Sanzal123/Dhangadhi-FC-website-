
require("dotenv").config();
const nodemailer = require("nodemailer");
const crypto = require("crypto");

async function sendVerification() {
    const transporter = nodemailer.createTransport({
        host: "smtp.gmail.com",
        port: 465,
        secure: true,
        auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASSWORD
        }
    });

    const token = crypto.randomBytes(32).toString("hex");

    const verificationLink =
        `${process.env.APP_URL}/verify-email?token=${token}`;

    await transporter.sendMail({
        from: process.env.SMTP_FROM,
        to: process.env.SMTP_USER,
        subject: "Dhangadhi FC - Email Verification",
        html: `
            <h2>Welcome to Dhangadhi FC!</h2>
            <p>Click below to verify your email:</p>
            <a href="${verificationLink}">
                Verify My Email
            </a>
        `
    });

    console.log("Verification link sent to your Gmail!");
}

sendVerification().catch(console.error);
