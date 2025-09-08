import sgMail from '@sendgrid/mail';

if (!process.env.SENDGRID_API_KEY) {
  throw new Error('SENDGRID_API_KEY environment variable must be set');
}

sgMail.setApiKey(process.env.SENDGRID_API_KEY!);

export interface EmailParams {
  to: string;
  from: string;
  subject: string;
  text?: string;
  html?: string;
}

export async function sendEmail(params: EmailParams): Promise<boolean> {
  try {
    await sgMail.send({
      to: params.to,
      from: params.from,
      subject: params.subject,
      text: params.text,
      html: params.html,
    });
    console.log(`Email sent successfully to ${params.to}`);
    return true;
  } catch (error) {
    console.error('SendGrid email error:', error);
    return false;
  }
}

export async function sendQuizResultEmail(
  studentEmail: string,
  fromEmail: string,
  studentName: string,
  quizTitle: string,
  score: number,
  totalQuestions: number
): Promise<boolean> {
  const subject = `Quiz Results: ${quizTitle}`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #333;">Quiz Results</h2>
      <p>Dear ${studentName},</p>
      <p>Your quiz results for <strong>${quizTitle}</strong> are ready:</p>
      <div style="background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
        <h3 style="margin: 0; color: #2563eb;">Score: ${score}/${totalQuestions}</h3>
        <p style="margin: 10px 0 0 0; color: #666;">Percentage: ${Math.round((score / totalQuestions) * 100)}%</p>
      </div>
      <p>Keep up the great work!</p>
      <p>Best regards,<br>Your Teacher</p>
    </div>
  `;
  
  return sendEmail({
    to: studentEmail,
    from: fromEmail,
    subject,
    html,
    text: `Quiz Results: ${quizTitle}\n\nDear ${studentName},\n\nYour score: ${score}/${totalQuestions} (${Math.round((score / totalQuestions) * 100)}%)\n\nKeep up the great work!\n\nBest regards,\nYour Teacher`
  });
}

export async function sendReportEmail(
  recipientEmail: string,
  fromEmail: string,
  recipientName: string,
  reportType: string,
  reportContent: string
): Promise<boolean> {
  const subject = `${reportType} Report`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #333;">${reportType} Report</h2>
      <p>Dear ${recipientName},</p>
      <div style="background: #f9f9f9; padding: 20px; border-radius: 8px; margin: 20px 0;">
        ${reportContent}
      </div>
      <p>Best regards,<br>EduAssess Pro</p>
    </div>
  `;
  
  return sendEmail({
    to: recipientEmail,
    from: fromEmail,
    subject,
    html,
    text: `${reportType} Report\n\nDear ${recipientName},\n\n${reportContent.replace(/<[^>]*>/g, '')}\n\nBest regards,\nEduAssess Pro`
  });
}

export async function sendQuizInvitationEmail(
  studentEmail: string,
  fromEmail: string,
  studentName: string,
  quizTitle: string,
  quizUrl: string,
  className: string
): Promise<boolean> {
  const subject = `Quiz Assignment: ${quizTitle}`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #333;">Quiz Assignment</h2>
      <p>Dear ${studentName},</p>
      <p>You have been assigned a new quiz: <strong>${quizTitle}</strong></p>
      <p>Class: <strong>${className}</strong></p>
      
      <div style="background: #f0f9ff; padding: 20px; border-radius: 8px; margin: 20px 0; text-align: center;">
        <h3 style="margin: 0 0 15px 0; color: #2563eb;">Ready to take your quiz?</h3>
        <a href="${quizUrl}" style="display: inline-block; background: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold;">
          Start Quiz
        </a>
      </div>
      
      <p><strong>How to access your quiz:</strong></p>
      <ol style="color: #666;">
        <li>Click the "Start Quiz" button above or visit: <a href="${quizUrl}">${quizUrl}</a></li>
        <li>Enter your email address: <strong>${studentEmail}</strong></li>
        <li>Complete the quiz within the time limit</li>
      </ol>
      
      <p style="color: #666; font-size: 14px;">Make sure you have a stable internet connection and complete the quiz in one session. Good luck!</p>
      
      <p>Best regards,<br>Your Teacher</p>
    </div>
  `;
  
  const text = `Quiz Assignment: ${quizTitle}

Dear ${studentName},

You have been assigned a new quiz: ${quizTitle}
Class: ${className}

To access your quiz:
1. Visit: ${quizUrl}
2. Enter your email address: ${studentEmail}
3. Complete the quiz within the time limit

Make sure you have a stable internet connection and complete the quiz in one session. Good luck!

Best regards,
Your Teacher`;
  
  return sendEmail({
    to: studentEmail,
    from: fromEmail,
    subject,
    html,
    text
  });
}