package com.example.demo.service;

import com.example.demo.model.MonitoredNode;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

@Service
public class AlertingService {

    private final JavaMailSender mailSender;
    private final String ADMIN_EMAIL = "krishnagopi9459@gmail.com";

    public AlertingService(JavaMailSender mailSender) {
        this.mailSender = mailSender;
    }

    /**
     * @Async tells Spring to run this method on a completely separate background thread.
     * The PollingService will instantly move on to the next server without waiting for the email to send!
     */
    @Async
    public void triggerOfflineAlert(MonitoredNode node) {
        System.err.println("🚨 ALERT: Node " + node.getHostname() + " is OFFLINE! Dispatching email asynchronously...");

        SimpleMailMessage message = new SimpleMailMessage();
        message.setTo(ADMIN_EMAIL);
        message.setSubject("URGENT: Server Offline - " + node.getHostname());
        message.setText("The monitoring system has detected that the following server is unreachable:\n\n" +
                "Hostname: " + node.getHostname() + "\n" +
                "IP Address: " + node.getIpAddress() + "\n\n" +
                "Please investigate immediately.");

        sendEmail(message);
    }

    @Async
    public void triggerHighCpuAlert(MonitoredNode node, Double cpuUsage) {
        System.err.println("🚨 ALERT: Node " + node.getHostname() + " CPU at " + cpuUsage + "%! Dispatching email asynchronously...");

        SimpleMailMessage message = new SimpleMailMessage();
        message.setTo(ADMIN_EMAIL);
        message.setSubject("WARNING: High CPU Load - " + node.getHostname());
        message.setText("The monitoring system has detected a critical CPU spike:\n\n" +
                "Hostname: " + node.getHostname() + "\n" +
                "IP Address: " + node.getIpAddress() + "\n" +
                "Current CPU Load: " + String.format("%.2f", cpuUsage) + "%\n\n" +
                "Please investigate immediately.");

        sendEmail(message);
    }

    private void sendEmail(SimpleMailMessage message) {
        try {
            mailSender.send(message);
            System.out.println("✅ Async Email alert successfully dispatched.");
        } catch (Exception e) {
            System.err.println("❌ Failed to send email alert: " + e.getMessage());
        }
    }
}