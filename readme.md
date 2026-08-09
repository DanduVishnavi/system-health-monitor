# Distributed Network & Systems Health Monitor


An enterprise grade full stack telemetry network monitoring ecosystem.This system tracks real time harware performance (CPU , memory)  and network reachability (ICMP Latency) across distributed remote servers, provided a centralised real-time dashboard.

🎯What You Can Learn From This Project
If you are reviewing this architecture or building something similar, this project serves as a practical
masterclass in solving complex real-world backend and full-stack challenges:

* Decoupled System Design: How to build lightweight, zero-dependency metric collectors
(Node.js agents) that stream structured telemetry over HTTP to a central orchestrator.

* Hybrid Network Monitoring: Combining low-level native network checks (ICMP Ping via
Java's InetAddress ) with high-level application endpoints ( RestTemplate ) to handle
offline scenarios gracefully without thread freezes.
* Concurrency & Performance Engineering: Using Spring Boot's asynchronous processing
( @Async ) to offload I/O-heavy operations like email dispatching, ensuring zero lag in core
polling loops.
* Database & Memory Optimization: Implementing write-through caching
( @Cacheable / @CacheEvict ), sliding-window time-series query limiting ( Top100 ), and
automated daily cron purging to prevent unbounded table growth and memory leaks.


🏗️Architecture Overview

The platform uses a decoupled, agent-based architecture:
1. Node.js Agent: A zero-dependency script running on remote target servers that calculates
   exact CPU delta ticks and memory usage, exposing it via a lightweight REST endpoint.
2. Spring Boot Orchestrator: The central backend that coordinates scheduled polling. It
   performs hybrid checks (native ICMP Ping for latency, followed by HTTP data fetching),
   caches active nodes to reduce DB load, and triggers asynchronous alerts.
3. React Dashboard: A responsive, real-time UI utilizing Recharts to visualize time-series
   metrics. Features dynamic CRUD operations for server management.


✨Key Features & Technical Implementations

* Hybrid Network Polling: Utilizes Java's InetAddress.isReachable for raw ICMP latency
metrics regardless of port availability, combined with Spring's RestTemplate for deep
hardware metrics.


* Spring Cache Management: Implements @Cacheable and @CacheEvict to store the
active server inventory in RAM, reducing database read load to near 0ms for the frontend.


* Asynchronous Event-Driven Alerts: Utilizes Spring's @Async thread pools to trigger
background notifications (e.g., SMTP emails) for offline servers or high CPU loads without
blocking the main telemetry polling loop.


* Time-Series Query Optimization: Limits SQL data fetching to the Top100 recent records
per node, preventing memory leaks and frontend browser crashing while maintaining realtime accuracy.


* Automated Data Purging: Uses Spring's @Scheduled cron jobs to automatically delete
historical metrics older than 7 days, maintaining optimal database performance.


💻Tech Stack
* Backend: Java 23, Spring Boot 3.x, Spring Data JPA, Spring Cache, Spring Async
* Frontend: React, Vite, Axios, Recharts
* Database: MySQL
* Agent: Node.js (Native os and http modules)


🚀How to Run Locally

1. Database Setup
   Ensure MySQL is running and execute the following:
    * CREATE DATABASE IF NOT EXISTS health_monitor_db;
    * Note: Make sure to set your MySQL and Mail credentials as Environment Variables ( DB_USERNAME ,
   DB_PASSWORD , MAIL_USERNAME , MAIL_PASSWORD ) before running.
    *  CREATE TWO TABLES WHOSE SYNTAX IS GIVEN BELOW:
    * THE monitored_node TABLE WILL STORE THE SERVERS LIST AND THE system_metric TABLE WILL STOROE THE METRICS OF EACH SERVER!!!


      * CREATE TABLE monitored_node(
    id BIGINT AUTO_INCREMENT PRIMARY KEY ,
    hostname VARCHAR(255) NOT NULL ,
    ip_address VARCHAR(45) NOT NULL ,
    status VARCHAR(55) DEFAULT 'ACTIVE',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );

    * CREATE TABLE system_metric(
              id BIGINT AUTO_INCREMENT PRIMARY KEY , 
              node_id BIGINT NOT NULL , 
              cpu_usage_percent DOUBLE , 
              memory_usage_db DOUBLE  , 
              active_connections INT , 
              recorded_at TIMESTAMP  DEFAULT CURRENT_TIMESTAMP , 
              FOREIGN KEY (node_id) REFERENCES monitored_node(id) ON DELETE CASCADE 
              ) ;

Security Note: Make sure to set your MySQL and Mail credentials as Local Environment
Variables ( DB_USERNAME , DB_PASSWORD , MAIL_USERNAME , MAIL_PASSWORD ) in your
IDE (like IntelliJ Run Configuration) before launching the application.

2. Start the Agent
   Navigate to the root directory where agent.js is located and run:
   node agent.js
   (The agent will start listening on port 9090).

3. Start the Spring Boot Backend
   Open the project in your IDE and run the DemoApplication class. It will start the orchestrator on
   port 8080.

4. Start the React Frontend
   Open a new terminal, navigate to the frontend folder and run.

    npm install

    npm  run dev




Navigate to http://localhost:5173 in your browser. Use the UI to add 127.0.0.1 as your first
server to begin streaming local metrics!    



🌍Monitoring Remote Cloud Servers
To monitor a remote server (AWS, GCP, DigitalOcean):
1. SSH into your remote server.
2. Install Node.js and run agent.js in the background (e.g., using pm2 or nohup ).
3. Open inbound TCP Port 9090 in your cloud provider's firewall.
4. Add the server's public IP address via the React Dashboard.
