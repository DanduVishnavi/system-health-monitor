package com.example.demo.service;

import com.example.demo.repository.MetricRepository;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;

@Service
public class DataCleanupService {

    private final MetricRepository metricRepository;

    public DataCleanupService(MetricRepository metricRepository) {
        this.metricRepository = metricRepository;
    }

    /**
     * This is a Cron Job.
     * It runs automatically at 2:00 AM every single day.
     * It calculates the date 7 days ago, and deletes all metrics older than that.
     */
    @Scheduled(cron = "0 0 2 * * ?") // 2:00 AM Daily
    public void purgeOldMetrics() {
        System.out.println("🧹 Running scheduled database cleanup task...");

        LocalDateTime sevenDaysAgo = LocalDateTime.now().minusDays(7);
        metricRepository.deleteMetricsOlderThan(sevenDaysAgo);

        System.out.println("✅ Database cleanup complete. Deleted metrics older than " + sevenDaysAgo);
    }
}