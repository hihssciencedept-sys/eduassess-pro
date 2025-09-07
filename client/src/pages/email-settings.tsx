import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { Mail, Settings, Send, TestTube } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";

const emailConfigSchema = z.object({
  systemEmail: z.string().email("Please enter a valid email address"),
});

const testEmailSchema = z.object({
  to: z.string().email("Please enter a valid email address"),
  subject: z.string().min(1, "Subject is required"),
  message: z.string().min(1, "Message is required"),
});

type EmailConfig = z.infer<typeof emailConfigSchema>;
type TestEmail = z.infer<typeof testEmailSchema>;

export default function EmailSettings() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch system email setting
  const { data: systemEmailSetting, isLoading: isLoadingSettings } = useQuery({
    queryKey: ['/api/settings/system_email'],
    queryFn: async () => {
      try {
        const response = await fetch('/api/settings/system_email');
        if (response.status === 404) {
          return null; // Setting doesn't exist yet
        }
        if (!response.ok) {
          throw new Error('Failed to fetch system email setting');
        }
        return response.json();
      } catch (error) {
        console.log('System email setting not found, will create new one');
        return null;
      }
    },
  });

  // Form for email configuration
  const configForm = useForm<EmailConfig>({
    resolver: zodResolver(emailConfigSchema),
    defaultValues: {
      systemEmail: "",
    },
  });

  // Form for test email
  const testForm = useForm<TestEmail>({
    resolver: zodResolver(testEmailSchema),
    defaultValues: {
      to: "",
      subject: "Test Email from EduAssess Pro",
      message: "This is a test email to verify your email configuration is working correctly.",
    },
  });

  // Update form when setting is loaded
  useEffect(() => {
    if (systemEmailSetting && systemEmailSetting.value) {
      configForm.setValue("systemEmail", systemEmailSetting.value);
    }
  }, [systemEmailSetting, configForm]);

  // Mutation to save email configuration
  const saveConfigMutation = useMutation({
    mutationFn: async (data: EmailConfig) => {
      if (systemEmailSetting) {
        // Update existing setting
        return apiRequest("PUT", `/api/settings/system_email`, { value: data.systemEmail });
      } else {
        // Create new setting
        return apiRequest("POST", "/api/settings", {
          key: "system_email",
          value: data.systemEmail,
          description: "System email address for sending emails",
        });
      }
    },
    onSuccess: () => {
      toast({
        title: "Email Configuration Saved",
        description: "Your system email address has been updated successfully.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/settings/system_email'] });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to save email configuration",
        variant: "destructive",
      });
    },
  });

  // Mutation to send test email
  const sendTestEmailMutation = useMutation({
    mutationFn: async (data: TestEmail) => {
      return apiRequest("POST", "/api/email/send", {
        to: data.to,
        subject: data.subject,
        text: data.message,
        html: `<p>${data.message.replace(/\n/g, '<br>')}</p>`,
      });
    },
    onSuccess: () => {
      toast({
        title: "Test Email Sent",
        description: "Test email has been sent successfully!",
      });
      testForm.reset();
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to send test email",
        variant: "destructive",
      });
    },
  });

  const onSaveConfig = (data: EmailConfig) => {
    saveConfigMutation.mutate(data);
  };

  const onSendTestEmail = (data: TestEmail) => {
    const currentEmail = configForm.getValues("systemEmail");
    if (!currentEmail) {
      toast({
        title: "Error",
        description: "Please configure your system email address first",
        variant: "destructive",
      });
      return;
    }
    sendTestEmailMutation.mutate(data);
  };

  if (isLoadingSettings) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <Settings className="h-8 w-8 animate-spin mx-auto mb-2" />
          <p>Loading email settings...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="email-settings-page">
      <div className="flex items-center gap-2">
        <Mail className="h-6 w-6" />
        <h1 className="text-2xl font-bold">Email Settings</h1>
      </div>

      <div className="grid gap-6">
        {/* Email Configuration */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings className="h-5 w-5" />
              Email Configuration
            </CardTitle>
            <CardDescription>
              Configure the email address that will be used to send emails from the system
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...configForm}>
              <form onSubmit={configForm.handleSubmit(onSaveConfig)} className="space-y-4">
                <FormField
                  control={configForm.control}
                  name="systemEmail"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>System Email Address</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          type="email"
                          placeholder="noreply@example.com"
                          data-testid="input-system-email"
                        />
                      </FormControl>
                      <FormMessage />
                      <p className="text-sm text-muted-foreground">
                        This email address will appear as the sender when the system sends emails to students and parents.
                        Make sure this is a verified email address in your SendGrid account.
                      </p>
                    </FormItem>
                  )}
                />
                <Button 
                  type="submit" 
                  disabled={saveConfigMutation.isPending}
                  data-testid="button-save-config"
                >
                  {saveConfigMutation.isPending ? "Saving..." : "Save Configuration"}
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>

        {/* Test Email */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TestTube className="h-5 w-5" />
              Test Email Functionality
            </CardTitle>
            <CardDescription>
              Send a test email to verify your email configuration is working correctly
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...testForm}>
              <form onSubmit={testForm.handleSubmit(onSendTestEmail)} className="space-y-4">
                <FormField
                  control={testForm.control}
                  name="to"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Send To</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          type="email"
                          placeholder="test@example.com"
                          data-testid="input-test-email-to"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={testForm.control}
                  name="subject"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Subject</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          placeholder="Test Subject"
                          data-testid="input-test-email-subject"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={testForm.control}
                  name="message"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Message</FormLabel>
                      <FormControl>
                        <Textarea
                          {...field}
                          placeholder="Enter your test message..."
                          rows={4}
                          data-testid="textarea-test-email-message"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button 
                  type="submit" 
                  disabled={sendTestEmailMutation.isPending}
                  data-testid="button-send-test-email"
                >
                  <Send className="h-4 w-4 mr-2" />
                  {sendTestEmailMutation.isPending ? "Sending..." : "Send Test Email"}
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>

        {/* Email Integration Info */}
        <Card>
          <CardHeader>
            <CardTitle>Email Integration Information</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 text-sm">
              <div>
                <strong>Email Service:</strong> SendGrid
              </div>
              <div>
                <strong>Features Available:</strong>
                <ul className="list-disc list-inside mt-2 space-y-1">
                  <li>Send quiz results directly to students</li>
                  <li>Email performance reports to parents</li>
                  <li>Send custom messages to individual recipients</li>
                  <li>Automated notifications for quiz completions</li>
                </ul>
              </div>
              <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-950 rounded-md">
                <p className="text-blue-800 dark:text-blue-200">
                  <strong>Note:</strong> Make sure your SendGrid account is properly configured and your sending email 
                  address is verified to ensure reliable email delivery.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}