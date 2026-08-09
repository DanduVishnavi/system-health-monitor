const http = require('http');
const os = require('os');

// Helper function to get raw CPU timing from the motherboard
function getCpuTimes() {
    const cpus = os.cpus();
    let active = 0, total = 0;
    for (let cpu of cpus) {
        for (let type in cpu.times) total += cpu.times[type];
        active += cpu.times.user + cpu.times.sys + cpu.times.nice + cpu.times.irq;
    }
    return { active, total };
}

// Keep track of the last snapshot to calculate live percentage
let lastCpu = getCpuTimes();
let liveCpuPercent = 0;

// Recalculate CPU % every 1 second
setInterval(() => {
    let currentCpu = getCpuTimes();
    let activeDiff = currentCpu.active - lastCpu.active;
    let totalDiff = currentCpu.total - lastCpu.total;
    liveCpuPercent = (activeDiff / totalDiff) * 100;
    lastCpu = currentCpu;
}, 1000);

// Create the HTTP Server (The "REST API" for the agent)
const server = http.createServer((req, res) => {
    if (req.url === '/metrics' && req.method === 'GET') {
        const totalMem = os.totalmem();
        const freeMem = os.freemem();
        const usedMemMb = (totalMem - freeMem) / (1024 * 1024);

        const payload = {
            cpuUsagePercent: parseFloat(liveCpuPercent.toFixed(2)),
            memoryUsageMb: parseFloat(usedMemMb.toFixed(2))
        };

        // Send the JSON response to Spring Boot
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(payload));
    } else {
        res.writeHead(404);
        res.end('Not Found');
    }
});

const PORT = 9090;
server.listen(PORT, () => {
    console.log(`[AGENT] Running on port ${PORT}`);
    console.log(`[AGENT] Listening for Spring Boot requests at http://localhost:${PORT}/metrics`);
});