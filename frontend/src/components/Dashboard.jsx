import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
    LineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    ResponsiveContainer
} from 'recharts';

// The base URL must match your running Spring Boot server
const API_BASE_URL = 'http://localhost:8080/api/dashboard';

export default function Dashboard() {
    // State to hold the list of servers from the database
    const [nodes, setNodes] = useState([]);

    // State to hold the specific server the user clicks on
    const [selectedNodeId, setSelectedNodeId] = useState(null);

    // State to hold the time-series data for the charts
    const [metrics, setMetrics] = useState([]);

    /**
     * 1. INITIAL LOAD
     * Fetch the list of active servers exactly once when the component mounts.
     */
    useEffect(() => {
        axios.get(`${API_BASE_URL}/nodes`)
            .then(response => {
                setNodes(response.data);
                // Automatically select the first server if any exist
                if (response.data.length > 0) {
                    setSelectedNodeId(response.data[0].id);
                }
            })
            .catch(error => console.error("Error fetching nodes:", error));
    }, []);

    /**
     * 2. LIVE POLLING
     * Every time the selected server changes, set up an interval to fetch its latest data.
     */
    useEffect(() => {
        if (!selectedNodeId) return;

        const fetchMetrics = () => {
            axios.get(`${API_BASE_URL}/nodes/${selectedNodeId}/metrics`)
                .then(response => {
                    // Our Spring Boot API returns newest-first, but standard charts
                    // read left-to-right (oldest-first). We reverse it here.
                    const reversedData = response.data.reverse();

                    // Format the timestamp so it looks nice on the X-axis
                    const formattedData = reversedData.map(item => ({
                        ...item,
                        timeLabel: new Date(item.recordedAt).toLocaleTimeString()
                    }));

                    setMetrics(formattedData);
                })
                .catch(error => console.error("Error fetching metrics:", error));
        };

        // Fetch immediately on load...
        fetchMetrics();

        // ...then poll every 5 seconds for new data from the Java backend
        const interval = setInterval(fetchMetrics, 5000);
        return () => clearInterval(interval);

    }, [selectedNodeId]);

    // Simple inline styles (we avoid complex CSS files for this prototype)
    const styles = {
        container: { fontFamily: 'sans-serif', padding: '20px', maxWidth: '1200px', margin: '0 auto' },
        header: { borderBottom: '2px solid #eee', paddingBottom: '10px' },
        nav: { display: 'flex', gap: '10px', marginBottom: '20px' },
        button: (isActive) => ({
            padding: '10px 20px',
            border: 'none',
            borderRadius: '5px',
            cursor: 'pointer',
            backgroundColor: isActive ? '#0b57d0' : '#e9ebf0',
            color: isActive ? 'white' : 'black',
            fontWeight: 'bold'
        }),
        chartBox: { backgroundColor: '#f9f9f9', padding: '20px', borderRadius: '8px', marginBottom: '20px' }
    };

    return (
        <div style={styles.container}>
            <div style={styles.header}>
                <h1>Live System Monitor</h1>
                <p>Real-time data streaming from Spring Boot</p>
            </div>

            {/* Server Selection Navigation */}
            <div style={styles.nav}>
                {nodes.map(node => (
                    <button
                        key={node.id}
                        style={styles.button(selectedNodeId === node.id)}
                        onClick={() => setSelectedNodeId(node.id)}
                    >
                        {node.hostname} ({node.ipAddress})
                    </button>
                ))}
            </div>

            {/* If a node is selected, render the charts */}
            {selectedNodeId && metrics.length > 0 ? (
                <div>
                    {/* CHART 1: CPU Usage */}
                    <div style={styles.chartBox}>
                        <h3>CPU Usage (%)</h3>
                        <ResponsiveContainer width="100%" height={300}>
                            <LineChart data={metrics}>
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis dataKey="timeLabel" />
                                <YAxis domain={[0, 100]} />
                                <Tooltip />
                                <Legend />
                                <Line
                                    type="monotone"
                                    dataKey="cpuUsagePercent"
                                    stroke="#d85900"
                                    strokeWidth={2}
                                    dot={false}
                                    name="CPU %"
                                />
                            </LineChart>
                        </ResponsiveContainer>
                    </div>

                    {/* CHART 2: Memory & Network Latency */}
                    <div style={{ display: 'flex', gap: '20px' }}>

                        <div style={{ ...styles.chartBox, flex: 1 }}>
                            <h3>Memory Usage (MB)</h3>
                            <ResponsiveContainer width="100%" height={250}>
                                <LineChart data={metrics}>
                                    <CartesianGrid strokeDasharray="3 3" />
                                    <XAxis dataKey="timeLabel" />
                                    <YAxis />
                                    <Tooltip />
                                    <Line
                                        type="monotone"
                                        dataKey="memoryUsageMb"
                                        stroke="#1558d6"
                                        strokeWidth={2}
                                        dot={false}
                                        name="RAM (MB)"
                                    />
                                </LineChart>
                            </ResponsiveContainer>
                        </div>

                        <div style={{ ...styles.chartBox, flex: 1 }}>
                            <h3>Network Latency (ms)</h3>
                            <ResponsiveContainer width="100%" height={250}>
                                <LineChart data={metrics}>
                                    <CartesianGrid strokeDasharray="3 3" />
                                    <XAxis dataKey="timeLabel" />
                                    <YAxis />
                                    <Tooltip />
                                    <Line
                                        type="step"
                                        dataKey="latencyMs"
                                        stroke="#146c2e"
                                        strokeWidth={2}
                                        name="Ping (ms)"
                                    />
                                </LineChart>
                            </ResponsiveContainer>
                        </div>

                    </div>
                </div>
            ) : (
                <p>Loading metrics or waiting for server data...</p>
            )}
        </div>
    );
}