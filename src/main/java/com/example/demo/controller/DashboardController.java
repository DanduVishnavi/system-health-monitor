package com.example.demo.controller;

import com.example.demo.model.MonitoredNode;
import com.example.demo.model.SystemMetric;
import com.example.demo.repository.MetricRepository;
import com.example.demo.repository.NodeRepository;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController // Tells Spring this class handles web requests and returns data (JSON), not HTML views
@RequestMapping("/api/dashboard") // The base URL for all endpoints in this class
@CrossOrigin(origins = "http://localhost:5173") // Crucial: Allows your local React app to fetch this data without CORS errors
public class DashboardController {

    private final NodeRepository nodeRepository;
    private final MetricRepository metricRepository;

    // Constructor Injection
    public DashboardController(NodeRepository nodeRepository, MetricRepository metricRepository) {
        this.nodeRepository = nodeRepository;
        this.metricRepository = metricRepository;
    }

    /**
     * Endpoint: GET http://localhost:8080/api/dashboard/nodes
     * Purpose: Fetches the list of all active servers we are monitoring.
     */
    @Cacheable("activeNodes") // <-- NEW: Intercepts the request and checks RAM first
    @GetMapping("/nodes")
    public List<MonitoredNode> getActiveNodes() {
        System.out.println("⚠️ CACHE MISS: Fetching active nodes from the database...");
        return nodeRepository.findByStatus("ACTIVE");
    }


    /**
     * Endpoint: POST http://localhost:8080/api/dashboard/nodes
     * Purpose: Adds a new server to monitor.
     * Caching: @CacheEvict clears the "activeNodes" memory box so the next GET request fetches fresh data.
     */
    @PostMapping("/nodes")
    @CacheEvict(value = "activeNodes", allEntries = true)
    public MonitoredNode addNode(@RequestBody MonitoredNode newNode) {
        System.out.println("➕ Adding new node: " + newNode.getHostname() + " | Cache Cleared!");
        // Force the status to ACTIVE when added
        newNode.setStatus("ACTIVE");
        newNode.setCreatedAt(java.time.LocalDateTime.now());
        return nodeRepository.save(newNode);
    }

    /**
     * NEW Endpoint: DELETE http://localhost:8080/api/dashboard/nodes/{id}
     * Purpose: "Soft deletes" a server so it stops being monitored and vanishes from UI.
     * Caching: @CacheEvict clears the memory so React gets the updated list.
     */
    @DeleteMapping("/nodes/{id}")
    @CacheEvict(value = "activeNodes", allEntries = true)
    public void removeNode(@PathVariable Long id) {
        System.out.println("🗑️ Removing node ID: " + id + " | Cache Cleared!");

        // Find the node, set it to INACTIVE, and save it back to the database
        nodeRepository.findById(id).ifPresent(node -> {
            node.setStatus("INACTIVE");
            nodeRepository.save(node);
        });
    }


    /**
     * Endpoint: GET http://localhost:8080/api/dashboard/nodes/{nodeId}/metrics
     * Purpose: Fetches the historical metric data for a specific server, ordered from newest to oldest.
     * Example: /api/dashboard/nodes/1/metrics
     */
    @GetMapping("/nodes/{nodeId}/metrics")
    public List<SystemMetric> getNodeMetrics(@PathVariable Long nodeId) {
        return metricRepository.findByNodeIdOrderByRecordedAtDesc(nodeId);
    }
}