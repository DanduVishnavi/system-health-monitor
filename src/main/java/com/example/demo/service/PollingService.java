package com.example.demo.service;

import com.example.demo.model.MonitoredNode;
import com.example.demo.model.SystemMetric;
import com.example.demo.repository.MetricRepository;
import com.example.demo.repository.NodeRepository;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpMethod;
import org.springframework.http.ResponseEntity;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.net.InetAddress;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@Service
public class PollingService {

    private final NodeRepository nodeRepository;
    private final MetricRepository metricRepository;
    private final AlertingService alertingService;
    private final RestTemplate restTemplate;

    public PollingService(NodeRepository nodeRepository, MetricRepository metricRepository, AlertingService alertingService) {
        this.nodeRepository = nodeRepository;
        this.metricRepository = metricRepository;
        this.alertingService = alertingService;

        // Configure timeouts so offline agents don't freeze the system
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(2000);
        factory.setReadTimeout(2000);
        this.restTemplate = new RestTemplate(factory);
    }

    @Scheduled(fixedRate = 10000) // Runs every 10 seconds
    public void collectMetrics() {
        List<MonitoredNode> activeNodes = nodeRepository.findByStatus("ACTIVE");

        for (MonitoredNode node : activeNodes) {
            SystemMetric metric = new SystemMetric();
            metric.setNode(node);
            metric.setRecordedAt(LocalDateTime.now());
            metric.setActiveConnections(0);

            boolean isNetworkAlive = false;
            long latency = -1;

            // Step 1: Check Network Reachability (ICMP Ping)
            long startTime = System.currentTimeMillis();
            try {
                // Use Java's native ICMP ping. This works across the internet regardless of open ports.
                InetAddress address = InetAddress.getByName(node.getIpAddress());
                isNetworkAlive = address.isReachable(2000);

                if (isNetworkAlive) {
                    latency = System.currentTimeMillis() - startTime;
                    metric.setReachable(true);
                    metric.setLatencyMs(latency);
                } else {
                    metric.setReachable(false);
                    metric.setLatencyMs(null);
                }
            } catch (Exception e) {
                // Network completely unreachable or invalid IP
                metric.setReachable(false);
                metric.setLatencyMs(null);
            }

            // Step 2: If Network is alive, try to fetch deep metrics from the Agent
            if (isNetworkAlive) {
                String agentUrl = "http://" + node.getIpAddress() + ":9090/metrics";
                try {
                    ResponseEntity<Map<String, Double>> response = restTemplate.exchange(
                            agentUrl,
                            HttpMethod.GET,
                            null,
                            new ParameterizedTypeReference<Map<String, Double>>() {}
                    );

                    Map<String, Double> data = response.getBody();
                    if (data != null) {
                        metric.setCpuUsagePercent(data.get("cpuUsagePercent"));
                        metric.setMemoryUsageMb(data.get("memoryUsageMb"));
                    }
                    System.out.println("✅ Polled Agent: " + node.getHostname() + " | Latency: " + latency + "ms | CPU: " + metric.getCpuUsagePercent() + "%");

                } catch (Exception e) {
                    // Agent is not installed or not running on this server
                    metric.setCpuUsagePercent(null);
                    metric.setMemoryUsageMb(null);
                    System.out.println("⚠️ Network Alive but No Agent: " + node.getHostname() + " | Latency: " + latency + "ms");
                }
            } else {
                // Completely Offline
                metric.setCpuUsagePercent(null);
                metric.setMemoryUsageMb(null);
                System.out.println("❌ Polled Node: " + node.getHostname() + " | REACHABLE: FALSE");
            }

            // Step 3: TRIGGER ALERTS based on conditions
            if (metric.getReachable() != null && !metric.getReachable()) {
                alertingService.triggerOfflineAlert(node);
            } else if (metric.getCpuUsagePercent() != null && metric.getCpuUsagePercent() > 90.0) {
                alertingService.triggerHighCpuAlert(node, metric.getCpuUsagePercent());
            }

            // Step 4: SAVE TO DATABASE
            metricRepository.save(metric);
        }
    }
}