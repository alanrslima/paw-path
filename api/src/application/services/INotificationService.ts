export interface EmailPayload {
  to: string;
  subject: string;
  templateName: string;
  templateData: Record<string, unknown>;
}

export interface InAppNotificationPayload {
  userId: string;
  type: string;
  title: string;
  body: string;
}

export interface INotificationService {
  sendEmail(payload: EmailPayload): Promise<void>;
  sendInApp(payload: InAppNotificationPayload): Promise<void>;
}
