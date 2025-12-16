import nodemailer from "nodemailer";

export const sendNotificationEmail = async (
  email: string,
  full_name: string,
  subject: string,
  message: string,
): Promise<string> => {
  try {
    console.log('Sending email to:', email);

    // Check if email credentials are configured
    if (!process.env.EMAIL_SENDER || !process.env.EMAIL_PASSWORD) {
      console.log('Email credentials missing');
      return "Email service not configured";
    }

    const transporter = nodemailer.createTransport({
      service: "gmail",
      host: 'smtp.gmail.com',
      secure: true,
      auth: {
        user: process.env.EMAIL_SENDER,
        pass: process.env.EMAIL_PASSWORD,
      },
    });

    const mailOptions = {
      from: process.env.EMAIL_SENDER,
      to: email,
      subject: subject,
      text: `${message}\n`,
      html: `
        <html>
        <head>
          <style>
            .email-container {
              font-family: Arial, sans-serif;
              background-color: #f9f9f9;
              padding: 20px;
              border-radius: 5px;
            }
          </style>
        </head>
        <body>
          <div class="email-container">    
            <h2>${subject}</h2>
            <p>Hello, <strong>${full_name}</strong>, ${message}</p>
            <p>Enjoy Our Services!</p>            
          </div>
        </body>
        </html>
      `,
    };

    const mailRes = await transporter.sendMail(mailOptions);

    if (mailRes.accepted.length > 0) {
      console.log('Email sent successfully to:', email);
      return "Email sent successfully";
    } else {
      console.log('Email failed for:', email);
      return "Email not sent";
    }
  } catch (error) {
    if (error instanceof Error) {
      console.log('Email error:', error.message);
    } else {
      console.log('Email error:', String(error));
    }
    return "Email server error";
  }
};