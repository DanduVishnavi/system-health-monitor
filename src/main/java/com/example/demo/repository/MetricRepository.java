package com.example.demo.repository;

import com.example.demo.model.SystemMetric;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface MetricRepository extends JpaRepository<SystemMetric, Long> {

    List<SystemMetric> findByNodeIdOrderByRecordedAtDesc(Long nodeId);

    // NEW: Custom SQL query to delete old records
    @Modifying
    @Transactional
    @Query("DELETE FROM SystemMetric sm WHERE sm.recordedAt < :cutoffDate")
    void deleteMetricsOlderThan(@Param("cutoffDate") LocalDateTime cutoffDate);
}