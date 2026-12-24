// const { Resend } = require("resend");

// const resend = new Resend(process.env.RESEND_API_KEY);

// const sendEmail = async ({
//     to,
//     subject,
//     html,
// }) => {
//     try {
//         await resend.emails.send({
//             from: process.env.EMAIL_FROM,
//             to,
//             subject,
//             html,
//         });

//         return true;
//     } catch (error) {
//         console.error(
//             "Resend Error:",
//             error?.message || error
//         );

//         throw new Error("Failed to send email.");
//     }
// };

// module.exports = sendEmail;



const { Resend } = require("resend");

const resend = new Resend(process.env.RESEND_API_KEY);

const sendEmail = async ({ to, subject, html }) => {
    try {
        if (!process.env.RESEND_API_KEY) {
            throw new Error("RESEND_API_KEY is missing.");
        }

        if (!process.env.EMAIL_FROM) {
            throw new Error("EMAIL_FROM is missing.");
        }

        if (!to) {
            throw new Error("Recipient email address is missing.");
        }

        const result = await resend.emails.send({
            from: process.env.EMAIL_FROM,
            to,
            subject,
            html,
        });

        if (result.error) {
            console.error("Resend API Error:", result.error);
            throw new Error(result.error.message);
        }

        console.log("Email successfully accepted by Resend:", result.data?.id);

        return true;

    } catch (error) {
        console.error(
            "Email sending failed:",
            error.message || error
        );

        throw error;
    }
};

module.exports = sendEmail;
