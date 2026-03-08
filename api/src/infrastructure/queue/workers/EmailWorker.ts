import { Worker, Job } from "bullmq";
import nodemailer, { Transporter } from "nodemailer";
import { Redis } from "ioredis";
import { renderEmailTemplate } from "../templates/emailTemplates";
import { logger } from "@infrastructure/http/middlewares/logger";
import { EmailJobData } from "@infrastructure/services/BullMQNotificationService";

export const EMAIL_QUEUE_NAME = "email";

function createTransporter(): Transporter {
  if (process.env.NODE_ENV === "production") {
    return nodemailer.createTransport({
      host: process.env.SMTP_HOST ?? "smtp.sendgrid.net",
      port: Number(process.env.SMTP_PORT ?? 587),
      secure: false,
      auth: {
        user: process.env.SMTP_USER ?? "apikey",
        pass: process.env.SMTP_PASS,
      },
    });
  }

  // In dev, use Ethereal (auto-creates a test account the first time)
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST ?? "localhost",
    port: Number(process.env.SMTP_PORT ?? 1025),
    secure: false,
    ignoreTLS: true,
  });
}

export function createEmailWorker(connection: Redis): Worker<EmailJobData> {
  const transporter = createTransporter();

  const worker = new Worker<EmailJobData>(
    EMAIL_QUEUE_NAME,
    async (job: Job<EmailJobData>) => {
      const { to, subject, templateName, templateData } = job.data;

      const html = renderEmailTemplate(templateName, templateData);

      const info = await transporter.sendMail({
        from: `PawPath <${process.env.SMTP_FROM ?? "noreply@pawpath.app"}>`,
        to,
        subject,
        html,
      });

      logger.info(
        { to, subject, messageId: info.messageId, jobId: job.id },
        "Email sent successfully",
      );
    },
    {
      connection,
      concurrency: 5,
    },
  );

  worker.on("completed", (job) => {
    logger.info(
      { jobId: job.id, template: job.data.templateName },
      "Email job completed",
    );
  });

  worker.on("failed", (job, err) => {
    logger.error({ jobId: job?.id, err }, "Email job failed");
  });

  worker.on("error", (err) => {
    logger.error({ err }, "Email worker error");
  });

  return worker;
}
