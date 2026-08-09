package com.example.demo.repository;

import com.example.demo.model.MonitoredNode;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface NodeRepository extends JpaRepository<MonitoredNode, Long> {
    // Spring automatically implements this method based on the name!
    List<MonitoredNode> findByStatus(String status);
}