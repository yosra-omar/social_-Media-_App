 
import nodemailer from 'nodemailer'

import { MailOptions } from "nodemailer/lib/sendmail-transport";
import { APPLICATION_NAME, PASSWORD, USER_EMAIL } from '../../../config/config.service';
import { BadRequestException } from '../../exception';

export const sendEmail = async ({
    to,
    cc,
    bcc,
    subject,
    html,
    attachments = [],
    }: MailOptions):Promise<void> => {
        if(!to && !cc && !bcc){
            throw new BadRequestException("inValid recaption")
        }

        if(! (html as string)?.length && !attachments.length){
            throw new BadRequestException("inValid mail content")
        }
    const transporter = nodemailer.createTransport({
        service: "gmail",
        auth: {
        user: USER_EMAIL,
        pass: PASSWORD,
        },
        tls: {
        rejectUnauthorized: false
    }
    });

    try {
        const info = await transporter.sendMail({
        from: `"${APPLICATION_NAME}📱" <${USER_EMAIL}>`,
        to,
        cc,
        bcc,
        subject,
        html,
        attachments,
        });

        console.log("Message sent:", info.messageId);
    } catch (error) {
        console.error("Failed to send email:", error);
        throw error;
    }
};