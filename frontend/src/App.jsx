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

const API_BASE_URL = 'http://localhost:8080/api/dashboard';

export default function App() {
    const [nodes, setNodes] = useState([]);
    const [selectedNodeId, setSelectedNodeId] = useState(null);
    const [metrics, setMetrics] = useState([]);
    const [latestStatus, setLatestStatus] = useState(false);

    // State for our Add Server form
    const [newHostname, setNewHostname] = useState('');
    const [newIpAddress, setNewIpAddress] = useState('');

    const fetchNodes = () => {
        axios.get(`${API_BASE_URL}/nodes`)
            .then(response => {
                setNodes(response.data);
                // If we load servers but haven't selected one yet, select the first one
                if (response.data.length > 0 && !selectedNodeId) {
                    setSelectedNodeId(response.data[0].id);
                }
                // Handle case where selected node is deleted
                else if (response.data.length > 0 && !response.data.find(n => n.id === selectedNodeId)) {
                    setSelectedNodeId(response.data[0].id);
                }
                // Handle case where all nodes are deleted
                else if (response.data.length === 0) {
                    setSelectedNodeId(null);
                    setMetrics([]);
                }
            })
            .catch(error => console.error("Error fetching nodes:", error));
    };

    // Initial load of servers
    useEffect(() => {
        fetchNodes();
    }, []);

    // Polling for metrics
    useEffect(() => {
        if (!selectedNodeId) return;

        const fetchMetrics = () => {
            axios.get(`${API_BASE_URL}/nodes/${selectedNodeId}/metrics`)
                .then(response => {
                    const data = response.data;

                    if (data && data.length > 0) {
                        const newestRecord = data[0];
                        const isOnline = newestRecord.reachable === true || newestRecord.isReachable === true;
                        setLatestStatus(isOnline);
                    } else {
                        setLatestStatus(false);
                    }

                    const reversedData = [...data].reverse();

                    const formattedData = reversedData.map(item => ({
                        ...item,
                        timeLabel: new Date(item.recordedAt).toLocaleTimeString(),
                        cpu: item.cpuUsagePercent != null ? item.cpuUsagePercent : 0,
                        ram: item.memoryUsageMb != null ? item.memoryUsageMb : 0,
                        ping: item.latencyMs != null ? item.latencyMs : 0
                    }));

                    setMetrics(formattedData);
                })
                .catch(error => console.error("Error fetching metrics:", error));
        };

        fetchMetrics();
        const interval = setInterval(fetchMetrics, 5000);
        return () => clearInterval(interval);

    }, [selectedNodeId]);

    const handleAddServer = (e) => {
        e.preventDefault();
        if (!newHostname || !newIpAddress) return;

        axios.post(`${API_BASE_URL}/nodes`, {
            hostname: newHostname,
            ipAddress: newIpAddress
        })
            .then(() => {
                setNewHostname('');
                setNewIpAddress('');
                fetchNodes();
            })
            .catch(err => console.error("Failed to add server:", err));
    };

    const handleDeleteServer = () => {
        if (!selectedNodeId) return;

        // Quick browser confirmation dialog to prevent accidents
        if (window.confirm("Are you sure you want to stop monitoring this server?")) {
            axios.delete(`${API_BASE_URL}/nodes/${selectedNodeId}`)
                .then(() => {
                    fetchNodes();
                })
                .catch(err => console.error("Failed to delete server:", err));
        }
    };

    const activeNode = nodes.find(n => n.id === selectedNodeId);

    const styles = {
        container: {
            fontFamily: 'system-ui, -apple-system, sans-serif',
            padding: '2vw',
            width: '100vw',
            boxSizing: 'border-box',
            color: '#e5e7eb',
            backgroundColor: '#111827',
            minHeight: '100vh',
            overflowX: 'hidden'
        },
        header: {
            borderBottom: '1px solid #374151',
            paddingBottom: '10px',
            marginBottom: '20px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '15px'
        },
        nav: { display: 'flex', gap: '10px', marginBottom: '20px', flexWrap: 'wrap' },
        button: (isActive) => ({ padding: '10px 20px', border: 'none', borderRadius: '6px', cursor: 'pointer', backgroundColor: isActive ? '#3b82f6' : '#374151', color: isActive ? '#ffffff' : '#9ca3af', fontWeight: '600', transition: 'all 0.2s' }),
        chartBox: { backgroundColor: '#1f2937', padding: '20px', borderRadius: '12px', marginBottom: '20px', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' },
        chartTitle: { margin: '0 0 15px 0', fontSize: '1.1rem', color: '#f3f4f6' },
        chartGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '20px', width: '100%' },
        form: { display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' },
        input: { padding: '8px 12px', borderRadius: '4px', border: '1px solid #4b5563', backgroundColor: '#374151', color: 'white' },
        submitBtn: { padding: '8px 16px', borderRadius: '4px', border: 'none', backgroundColor: '#10b981', color: 'white', fontWeight: 'bold', cursor: 'pointer' },
        deleteBtn: { padding: '6px 12px', borderRadius: '4px', border: '1px solid #ef4444', backgroundColor: 'transparent', color: '#ef4444', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 'bold', marginLeft: 'auto' }
    };

    const axisStyle = { fill: '#9ca3af', fontSize: 12 };

    return (
        <div style={styles.container}>
            <div style={styles.header}>
                <div>
                    <h1 style={{ margin: '0 0 5px 0', color: '#f9fafb' }}>Live System Monitor</h1>
                    <p style={{ margin: 0, color: '#9ca3af' }}>Real-time data streaming from Spring Boot</p>
                </div>

                <form style={styles.form} onSubmit={handleAddServer}>
                    <input
                        style={styles.input}
                        placeholder="Hostname (e.g. Cloudflare)"
                        value={newHostname}
                        onChange={(e) => setNewHostname(e.target.value)}
                    />
                    <input
                        style={styles.input}
                        placeholder="IP Address (e.g. 1.1.1.1)"
                        value={newIpAddress}
                        onChange={(e) => setNewIpAddress(e.target.value)}
                    />
                    <button type="submit" style={styles.submitBtn}>+ Add Server</button>
                </form>
            </div>

            <div style={styles.nav}>
                {nodes.map(node => (
                    <button key={node.id} style={styles.button(selectedNodeId === node.id)} onClick={() => setSelectedNodeId(node.id)}>
                        {node.hostname}
                    </button>
                ))}
            </div>

            {selectedNodeId && metrics.length > 0 ? (
                <div>
                    <div style={{ marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div style={{
                            width: '12px', height: '12px', borderRadius: '50%',
                            backgroundColor: latestStatus ? '#10b981' : '#ef4444'
                        }} />
                        <span style={{ color: '#d1d5db', fontWeight: 'bold' }}>
                            {activeNode?.ipAddress} - {latestStatus ? 'Online' : 'Offline'}
                        </span>

                        <button style={styles.deleteBtn} onClick={handleDeleteServer}>
                            🗑️ Remove Server
                        </button>
                    </div>

                    <div style={styles.chartBox}>
                        <h3 style={styles.chartTitle}>CPU Usage (%)</h3>
                        <ResponsiveContainer width="100%" height={300}>
                            <LineChart data={metrics}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                                <XAxis dataKey="timeLabel" tick={axisStyle} stroke="#4b5563" />
                                <YAxis domain={[0, 100]} tick={axisStyle} stroke="#4b5563" />
                                <Tooltip contentStyle={{ backgroundColor: '#111827', border: 'none', color: '#f3f4f6' }} />
                                <Legend />
                                <Line type="monotone" dataKey="cpu" stroke="#f59e0b" strokeWidth={2} dot={false} name="CPU %" isAnimationActive={false} />
                            </LineChart>
                        </ResponsiveContainer>
                    </div>

                    <div style={styles.chartGrid}>
                        <div style={styles.chartBox}>
                            <h3 style={styles.chartTitle}>Memory Usage (MB)</h3>
                            <ResponsiveContainer width="100%" height={250}>
                                <LineChart data={metrics}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                                    <XAxis dataKey="timeLabel" tick={axisStyle} stroke="#4b5563" />
                                    <YAxis tick={axisStyle} stroke="#4b5563" />
                                    <Tooltip contentStyle={{ backgroundColor: '#111827', border: 'none', color: '#f3f4f6' }}/>
                                    <Line type="monotone" dataKey="ram" stroke="#3b82f6" strokeWidth={2} dot={false} name="RAM (MB)" isAnimationActive={false} />
                                </LineChart>
                            </ResponsiveContainer>
                        </div>

                        <div style={styles.chartBox}>
                            <h3 style={styles.chartTitle}>Network Latency (ms)</h3>
                            <ResponsiveContainer width="100%" height={250}>
                                <LineChart data={metrics}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                                    <XAxis dataKey="timeLabel" tick={axisStyle} stroke="#4b5563" />
                                    <YAxis tick={axisStyle} stroke="#4b5563" />
                                    <Tooltip contentStyle={{ backgroundColor: '#111827', border: 'none', color: '#f3f4f6' }}/>
                                    <Line type="stepAfter" dataKey="ping" stroke="#10b981" strokeWidth={2} dot={false} name="Ping (ms)" isAnimationActive={false} />
                                </LineChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                </div>
            ) : (
                <div style={{ textAlign: 'center', marginTop: '50px' }}>
                    <h2 style={{ color: '#6b7280' }}>No active servers selected.</h2>
                    <p style={{ color: '#4b5563' }}>Add a new server using the form above to begin monitoring.</p>
                </div>
            )}
        </div>
    );
}