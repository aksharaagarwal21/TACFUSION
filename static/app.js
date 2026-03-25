/**
 * TACFUSION - Military Image Fusion System
 * Advanced Frontend Application
 */

// ─── State ────────────────────────────────────────────────────────────────

const state = {
    currentPage: 'dashboard',
    currentImageId: null,
    dashboardData: null,
    threats: [],
    fusionHistory: [],
    charts: {},
};

// ─── Boot Sequence ────────────────────────────────────────────────────────

const bootMessages = [
    'Initializing TACFUSION kernel v4.2.1...',
    'Loading image fusion engine...',
    'Establishing secure sensor links...',
    'Calibrating thermal imaging array...',
    'SAR radar module: ONLINE',
    'Multispectral processor: ONLINE',
    'Infrared detector: CALIBRATED',
    'Loading threat classification models...',
    'Neural network weights loaded [512MB]',
    'Terrain analysis module initialized...',
    'GPS/INS synchronization: LOCKED',
    'Encryption layer: AES-256-GCM active',
    'Mission command interface ready...',
    'Data link established: 2.4 Gbps',
    'All subsystems nominal. Awaiting operator.',
];

function runBootSequence() {
    const bootScreen = document.getElementById('boot-screen');
    const bootBar = document.getElementById('boot-bar');
    const bootLog = document.getElementById('boot-log');
    let idx = 0;
    const interval = setInterval(() => {
        if (idx >= bootMessages.length) {
            clearInterval(interval);
            bootBar.style.width = '100%';
            setTimeout(() => {
                bootScreen.classList.add('fade-out');
                document.getElementById('app').classList.remove('hidden');
                setTimeout(() => {
                    bootScreen.style.display = 'none';
                    initApp();
                }, 800);
            }, 400);
            return;
        }
        const pct = ((idx + 1) / bootMessages.length) * 100;
        bootBar.style.width = pct + '%';
        const line = document.createElement('div');
        line.className = 'log-line';
        line.textContent = bootMessages[idx];
        bootLog.appendChild(line);
        bootLog.scrollTop = bootLog.scrollHeight;
        idx++;
    }, 180);
}

// ─── App Initialization ──────────────────────────────────────────────────

function initApp() {
    setupNavigation();
    setupClock();
    setupFusionLab();
    setupMissions();
    loadDashboard();
    loadThreats();
    populateDefaultMissions();
}

// ─── Navigation ──────────────────────────────────────────────────────────

function setupNavigation() {
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const page = btn.dataset.page;
            switchPage(page);
        });
    });
}

function switchPage(page) {
    state.currentPage = page;
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
    document.querySelector(`.nav-btn[data-page="${page}"]`).classList.add('active');
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.getElementById(`page-${page}`).classList.add('active');
    if (page === 'dashboard') loadDashboard();
    if (page === 'threats') loadThreats();
    if (page === 'sensors') loadSensors();
}

// ─── Clock ───────────────────────────────────────────────────────────────

function setupClock() {
    function updateClock() {
        const now = new Date();
        document.getElementById('header-datetime').textContent =
            now.toISOString().replace('T', ' ').substring(0, 19) + ' UTC';
    }
    updateClock();
    setInterval(updateClock, 1000);
}

// ─── Dashboard ───────────────────────────────────────────────────────────

async function loadDashboard() {
    try {
        const res = await fetch('/api/dashboard');
        const data = await res.json();
        state.dashboardData = data;
        renderDashboard(data);
    } catch (e) {
        console.error('Dashboard load error:', e);
    }
}

function renderDashboard(data) {
    // KPI Values
    animateValue('kpi-fusions-val', data.total_fusions);
    animateValue('kpi-threats-val', data.total_threats);
    animateValue('kpi-critical-val', data.critical_threats);
    document.getElementById('kpi-sensors-val').textContent =
        `${data.active_sensors}/${data.total_sensors}`;
    document.getElementById('kpi-uptime-val').textContent =
        `${Math.round(data.uptime_hours)}h`;
    document.getElementById('kpi-data-val').textContent =
        `${data.data_processed_gb} GB`;

    // Sensor Status Grid
    const sensorGrid = document.getElementById('sensor-status-grid');
    sensorGrid.innerHTML = '';
    for (const [name, info] of Object.entries(data.sensor_status)) {
        const card = document.createElement('div');
        card.className = 'sensor-card';
        card.innerHTML = `
            <div class="sensor-dot ${info.status}"></div>
            <div class="sensor-info">
                <h4>${name}</h4>
                <span>Quality: ${info.quality}% ${info.fps ? '| ' + info.fps + ' FPS' : ''}</span>
            </div>
        `;
        sensorGrid.appendChild(card);
    }

    // Timeline Chart
    renderTimelineChart(data.timeline);
    // Method Distribution Chart
    renderMethodChart(data.method_stats);

    // Recent Threats
    renderRecentThreats();

    // Refresh button
    document.getElementById('btn-refresh-dash').onclick = loadDashboard;
}

function renderTimelineChart(timeline) {
    const ctx = document.getElementById('chart-timeline');
    if (state.charts.timeline) state.charts.timeline.destroy();
    state.charts.timeline = new Chart(ctx, {
        type: 'line',
        data: {
            labels: timeline.map(t => t.hour),
            datasets: [
                {
                    label: 'Fusions',
                    data: timeline.map(t => t.fusions),
                    borderColor: '#00f0ff',
                    backgroundColor: 'rgba(0, 240, 255, 0.1)',
                    fill: true,
                    tension: 0.4,
                    borderWidth: 2,
                    pointRadius: 0,
                    pointHoverRadius: 6,
                    pointHoverBackgroundColor: '#00f0ff',
                },
                {
                    label: 'Threats',
                    data: timeline.map(t => t.threats),
                    borderColor: '#ff3a3a',
                    backgroundColor: 'rgba(255, 58, 58, 0.08)',
                    fill: true,
                    tension: 0.4,
                    borderWidth: 2,
                    pointRadius: 0,
                    pointHoverRadius: 6,
                    pointHoverBackgroundColor: '#ff3a3a',
                },
                {
                    label: 'Alerts',
                    data: timeline.map(t => t.alerts),
                    borderColor: '#ffb800',
                    backgroundColor: 'rgba(255, 184, 0, 0.06)',
                    fill: true,
                    tension: 0.4,
                    borderWidth: 2,
                    pointRadius: 0,
                    pointHoverRadius: 6,
                    pointHoverBackgroundColor: '#ffb800',
                },
            ],
        },
        options: chartOptions(''),
    });
}

function renderMethodChart(methodStats) {
    const ctx = document.getElementById('chart-methods');
    if (state.charts.methods) state.charts.methods.destroy();
    const labels = Object.keys(methodStats).map(m => m.replace('_', ' ').toUpperCase());
    const values = Object.values(methodStats);
    const colors = ['#00f0ff', '#00d4aa', '#a855f7', '#ffb800', '#ff3a3a'];
    state.charts.methods = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: labels,
            datasets: [{
                data: values,
                backgroundColor: colors.map(c => c + '33'),
                borderColor: colors,
                borderWidth: 2,
                hoverBackgroundColor: colors.map(c => c + '66'),
            }],
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: '65%',
            plugins: {
                legend: {
                    position: 'right',
                    labels: {
                        color: '#8b949e',
                        font: { family: "'JetBrains Mono'", size: 10 },
                        boxWidth: 12,
                        padding: 10,
                    },
                },
            },
        },
    });
}

function renderRecentThreats() {
    const container = document.getElementById('recent-threats');
    if (state.threats.length === 0) {
        container.innerHTML = `
            <div style="text-align:center;padding:2rem;color:var(--text-dim);">
                <i class="fas fa-shield-alt" style="font-size:1.5rem;display:block;margin-bottom:0.5rem;opacity:0.3;"></i>
                No threats detected yet. Run a fusion to detect threats.
            </div>`;
        return;
    }
    container.innerHTML = '';
    const recent = state.threats.slice(-10).reverse();
    recent.forEach(t => {
        const item = document.createElement('div');
        item.className = `threat-item ${t.level}`;
        item.innerHTML = `
            <span class="threat-icon">${t.icon}</span>
            <span class="threat-type">${t.type}</span>
            <span class="threat-level-badge ${t.level}">${t.level.toUpperCase()}</span>
            <span class="threat-conf">${(t.confidence * 100).toFixed(0)}%</span>
        `;
        container.appendChild(item);
    });
}

// ─── Threats Page ────────────────────────────────────────────────────────

async function loadThreats() {
    try {
        const res = await fetch('/api/threats');
        state.threats = await res.json();
        renderThreatsPage();
    } catch (e) {
        console.error('Threats load error:', e);
    }
}

function renderThreatsPage() {
    const threats = state.threats;
    const counts = { critical: 0, high: 0, medium: 0, low: 0 };
    threats.forEach(t => { if (counts[t.level] !== undefined) counts[t.level]++; });

    document.getElementById('threat-critical-count').textContent = counts.critical;
    document.getElementById('threat-high-count').textContent = counts.high;
    document.getElementById('threat-medium-count').textContent = counts.medium;
    document.getElementById('threat-low-count').textContent = counts.low;

    // Table
    const tbody = document.getElementById('threat-table-body');
    tbody.innerHTML = '';
    threats.slice().reverse().forEach(t => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td style="font-family:var(--font-mono);font-size:0.7rem;">${t.id}</td>
            <td>${t.icon} ${t.type}</td>
            <td><span class="threat-level-badge ${t.level}">${t.level.toUpperCase()}</span></td>
            <td style="font-family:var(--font-mono);">${(t.confidence * 100).toFixed(1)}%</td>
            <td style="font-family:var(--font-mono);font-size:0.7rem;">(${t.x}, ${t.y})</td>
            <td style="font-family:var(--font-mono);font-size:0.7rem;">${new Date(t.timestamp).toLocaleTimeString()}</td>
        `;
        tbody.appendChild(tr);
    });

    // Charts
    renderThreatDistChart(threats);
    renderThreatLevelChart(counts);

    document.getElementById('btn-refresh-threats').onclick = loadThreats;
}

function renderThreatDistChart(threats) {
    const ctx = document.getElementById('chart-threat-dist');
    if (state.charts.threatDist) state.charts.threatDist.destroy();
    const typeCounts = {};
    threats.forEach(t => { typeCounts[t.type] = (typeCounts[t.type] || 0) + 1; });
    const labels = Object.keys(typeCounts);
    const values = Object.values(typeCounts);
    const colors = ['#00f0ff', '#00d4aa', '#a855f7', '#ffb800', '#ff3a3a', '#60a5fa', '#f472b6', '#34d399'];
    state.charts.threatDist = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels,
            datasets: [{
                data: values,
                backgroundColor: colors.slice(0, labels.length).map(c => c + '33'),
                borderColor: colors.slice(0, labels.length),
                borderWidth: 2,
            }],
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: '60%',
            plugins: {
                legend: {
                    position: 'right',
                    labels: { color: '#8b949e', font: { family: "'JetBrains Mono'", size: 10 }, boxWidth: 12 },
                },
            },
        },
    });
}

function renderThreatLevelChart(counts) {
    const ctx = document.getElementById('chart-threat-level');
    if (state.charts.threatLevel) state.charts.threatLevel.destroy();
    state.charts.threatLevel = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'],
            datasets: [{
                data: [counts.critical, counts.high, counts.medium, counts.low],
                backgroundColor: ['rgba(255,0,64,0.3)', 'rgba(255,58,58,0.3)', 'rgba(255,184,0,0.3)', 'rgba(0,212,170,0.3)'],
                borderColor: ['#ff0040', '#ff3a3a', '#ffb800', '#00d4aa'],
                borderWidth: 2,
                borderRadius: 4,
            }],
        },
        options: {
            ...chartOptions(''),
            plugins: { ...chartOptions('').plugins, legend: { display: false } },
        },
    });
}

// ─── Sensors Page ────────────────────────────────────────────────────────

async function loadSensors() {
    if (!state.dashboardData) {
        try {
            const res = await fetch('/api/dashboard');
            state.dashboardData = await res.json();
        } catch (e) { return; }
    }
    renderSensorsPage(state.dashboardData.sensor_status);
}

function renderSensorsPage(sensors) {
    const grid = document.getElementById('sensor-detail-grid');
    grid.innerHTML = '';
    for (const [name, info] of Object.entries(sensors)) {
        const card = document.createElement('div');
        card.className = `sensor-detail-card ${info.status}`;
        card.innerHTML = `
            <div class="sdc-header">
                <h4>${name}</h4>
                <span class="sdc-status ${info.status}">${info.status.toUpperCase()}</span>
            </div>
            <div class="sdc-stats">
                <div class="sdc-stat">
                    <div class="sdc-stat-value">${info.quality}%</div>
                    <div class="sdc-stat-label">SIGNAL QUALITY</div>
                </div>
                <div class="sdc-stat">
                    <div class="sdc-stat-value">${info.fps ? info.fps : 'N/A'}</div>
                    <div class="sdc-stat-label">FRAME RATE</div>
                </div>
            </div>
        `;
        grid.appendChild(card);
    }
    renderSensorPerfChart();
}

function renderSensorPerfChart() {
    const ctx = document.getElementById('chart-sensor-perf');
    if (state.charts.sensorPerf) state.charts.sensorPerf.destroy();
    const hours = Array.from({ length: 24 }, (_, i) => `${String(i).padStart(2, '0')}:00`);
    state.charts.sensorPerf = new Chart(ctx, {
        type: 'line',
        data: {
            labels: hours,
            datasets: [
                {
                    label: 'EO/IR Camera',
                    data: hours.map(() => 85 + Math.random() * 15),
                    borderColor: '#00f0ff',
                    tension: 0.4,
                    borderWidth: 2,
                    pointRadius: 0,
                },
                {
                    label: 'Thermal Imager',
                    data: hours.map(() => 80 + Math.random() * 15),
                    borderColor: '#ff3a3a',
                    tension: 0.4,
                    borderWidth: 2,
                    pointRadius: 0,
                },
                {
                    label: 'SAR Radar',
                    data: hours.map(() => 70 + Math.random() * 25),
                    borderColor: '#ffb800',
                    tension: 0.4,
                    borderWidth: 2,
                    pointRadius: 0,
                },
                {
                    label: 'Multispectral',
                    data: hours.map(() => 75 + Math.random() * 20),
                    borderColor: '#a855f7',
                    tension: 0.4,
                    borderWidth: 2,
                    pointRadius: 0,
                },
            ],
        },
        options: chartOptions('Signal Quality (%)'),
    });
}

// ─── Fusion Lab ──────────────────────────────────────────────────────────

function setupFusionLab() {
    const uploadZone = document.getElementById('upload-zone');
    const fileInput = document.getElementById('file-input');

    uploadZone.addEventListener('click', () => fileInput.click());
    uploadZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        uploadZone.classList.add('dragover');
    });
    uploadZone.addEventListener('dragleave', () => {
        uploadZone.classList.remove('dragover');
    });
    uploadZone.addEventListener('drop', (e) => {
        e.preventDefault();
        uploadZone.classList.remove('dragover');
        if (e.dataTransfer.files.length) {
            handleFileUpload(e.dataTransfer.files[0]);
        }
    });
    fileInput.addEventListener('change', () => {
        if (fileInput.files.length) {
            handleFileUpload(fileInput.files[0]);
        }
    });

    document.getElementById('btn-fuse').addEventListener('click', executeFusion);
    document.getElementById('btn-gen-demo').addEventListener('click', generateDemo);
}

async function handleFileUpload(file) {
    const formData = new FormData();
    formData.append('image', file);
    try {
        const res = await fetch('/api/upload', { method: 'POST', body: formData });
        const data = await res.json();
        if (data.error) { alert(data.error); return; }
        state.currentImageId = data.id;
        showSourceImage(data);
        showSensorViews(data.id, data.sensors);
        document.getElementById('btn-fuse').disabled = false;
    } catch (e) {
        console.error('Upload error:', e);
        alert('Upload failed');
    }
}

async function generateDemo() {
    const btn = document.getElementById('btn-gen-demo');
    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> GENERATING...';
    try {
        const res = await fetch('/api/generate-demo', { method: 'POST' });
        const data = await res.json();
        state.currentImageId = data.id;
        showSourceImage(data);
        showSensorViews(data.id, data.sensors);
        document.getElementById('btn-fuse').disabled = false;
    } catch (e) {
        console.error('Demo error:', e);
        alert('Demo generation failed');
    } finally {
        btn.disabled = false;
        btn.innerHTML = '<i class="fas fa-magic"></i> GENERATE DEMO';
    }
}

function showSourceImage(data) {
    document.getElementById('upload-zone').classList.add('hidden');
    const preview = document.getElementById('source-preview');
    preview.classList.remove('hidden');
    document.getElementById('source-img').src = `/api/image/uploads/${data.filename}`;
    document.getElementById('source-info-text').textContent =
        `${data.width}×${data.height}px | ID: ${data.id}`;
}

function showSensorViews(imgId, sensors) {
    const grid = document.getElementById('sensor-views-grid');
    grid.innerHTML = '';
    const sensorLabels = {
        'thermal': 'THERMAL (FLIR)',
        'infrared': 'INFRARED (NIR)',
        'sar': 'SAR RADAR',
        'multispectral': 'MULTISPECTRAL',
    };
    // Show original first
    const origCard = document.createElement('div');
    origCard.className = 'sensor-view-card';
    origCard.innerHTML = `
        <img src="/api/sensor/${imgId}/original" alt="Original">
        <div class="sensor-view-label">ORIGINAL (EO)</div>
    `;
    grid.appendChild(origCard);

    sensors.forEach(sensor => {
        const card = document.createElement('div');
        card.className = 'sensor-view-card';
        card.innerHTML = `
            <img src="/api/sensor/${imgId}/${sensor}" alt="${sensor}">
            <div class="sensor-view-label">${sensorLabels[sensor] || sensor.toUpperCase()}</div>
        `;
        grid.appendChild(card);
    });
}

async function executeFusion() {
    if (!state.currentImageId) return;
    const btn = document.getElementById('btn-fuse');
    btn.disabled = true;
    btn.classList.add('processing');
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> PROCESSING...';

    const method = document.getElementById('fusion-method').value;
    const sensors = Array.from(document.querySelectorAll('.sensor-checkboxes input:checked'))
        .map(cb => cb.value);
    const enhance = document.getElementById('enhance-toggle').checked;

    try {
        const res = await fetch('/api/fuse', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                image_id: state.currentImageId,
                method,
                sensors,
                enhance,
            }),
        });
        const data = await res.json();
        if (data.error) { alert(data.error); return; }
        renderFusionResult(data);
        // Update threat data
        state.threats = state.threats.concat(data.threats);
    } catch (e) {
        console.error('Fusion error:', e);
        alert('Fusion failed');
    } finally {
        btn.disabled = false;
        btn.classList.remove('processing');
        btn.innerHTML = '<i class="fas fa-bolt"></i> EXECUTE FUSION';
    }
}

function renderFusionResult(data) {
    // Fused image
    const resultDiv = document.getElementById('fusion-result');
    resultDiv.innerHTML = `
        <img src="/api/image/fused/${data.filename}" alt="Fused result">
        <div style="padding:0.5rem;font-family:var(--font-mono);font-size:0.7rem;color:var(--text-dim);">
            Method: ${data.method.replace('_', ' ').toUpperCase()} | 
            Sensors: ${data.sensors.join(', ')} | 
            Time: ${data.metrics.processing_time_ms}ms
        </div>
    `;

    // Metrics
    renderMetrics(data.metrics);
    // Threats
    renderFusionThreats(data.threats);
    // Terrain
    renderTerrain(data.terrain);
}

function renderMetrics(metrics) {
    const container = document.getElementById('metrics-content');
    const maxEntropy = 100;
    const maxContrast = 255;
    const maxSharpness = 50;

    container.innerHTML = '';
    const bars = [
        { label: 'ENTROPY', value: metrics.entropy, max: maxEntropy, pct: Math.min(100, (metrics.entropy / maxEntropy) * 100) },
        { label: 'CONTRAST', value: metrics.contrast, max: maxContrast, pct: Math.min(100, (metrics.contrast / maxContrast) * 100) },
        { label: 'SHARPNESS', value: metrics.sharpness, max: maxSharpness, pct: Math.min(100, (metrics.sharpness / maxSharpness) * 100) },
        { label: 'SNR (dB)', value: metrics.snr, max: 40, pct: (metrics.snr / 40) * 100 },
        { label: 'QUALITY', value: (metrics.fusion_quality * 100).toFixed(1) + '%', max: 100, pct: metrics.fusion_quality * 100 },
    ];

    bars.forEach(b => {
        const bar = document.createElement('div');
        bar.className = 'metric-bar';
        bar.innerHTML = `
            <span class="metric-label">${b.label}</span>
            <div class="metric-bar-track">
                <div class="metric-bar-fill" style="width:0%"></div>
            </div>
            <span class="metric-value">${b.value}</span>
        `;
        container.appendChild(bar);
        // Animate
        setTimeout(() => {
            bar.querySelector('.metric-bar-fill').style.width = b.pct + '%';
        }, 100);
    });

    // Add processing time
    const timeDiv = document.createElement('div');
    timeDiv.style.cssText = 'text-align:center;margin-top:0.5rem;font-family:var(--font-mono);font-size:0.7rem;color:var(--accent-primary);';
    timeDiv.textContent = `Processing Time: ${metrics.processing_time_ms}ms`;
    container.appendChild(timeDiv);
}

function renderFusionThreats(threats) {
    const container = document.getElementById('threat-content');
    if (!threats.length) {
        container.innerHTML = '<div class="threat-placeholder"><p>No threats detected</p></div>';
        return;
    }
    container.innerHTML = '<div class="threat-detected"></div>';
    const list = container.querySelector('.threat-detected');
    threats.forEach(t => {
        const item = document.createElement('div');
        item.className = `threat-item ${t.level}`;
        item.innerHTML = `
            <span class="threat-icon">${t.icon}</span>
            <span class="threat-type">${t.type}</span>
            <span class="threat-level-badge ${t.level}">${t.level.toUpperCase()}</span>
            <span class="threat-conf">${(t.confidence * 100).toFixed(0)}% @ (${t.x},${t.y})</span>
        `;
        list.appendChild(item);
    });
}

function renderTerrain(terrain) {
    const container = document.getElementById('terrain-content');
    container.innerHTML = '';

    // Stats
    const stats = [
        { label: 'ELEVATION EST.', value: terrain.avg_elevation_estimate + 'm' },
        { label: 'ROUGHNESS', value: terrain.roughness_index },
        { label: 'VISIBILITY', value: (terrain.visibility_score * 100).toFixed(0) + '%' },
        { label: 'COVER RATING', value: terrain.cover_rating },
        { label: 'TRAVERSABILITY', value: terrain.traversability },
    ];

    stats.forEach(s => {
        const stat = document.createElement('div');
        stat.className = 'terrain-stat';
        stat.innerHTML = `
            <span class="ts-value">${s.value}</span>
            <span class="ts-label">${s.label}</span>
        `;
        container.appendChild(stat);
    });

    // Terrain composition bars
    const barsDiv = document.createElement('div');
    barsDiv.className = 'terrain-bar-container';
    for (const [type, pct] of Object.entries(terrain.terrain_composition)) {
        const row = document.createElement('div');
        row.className = 'terrain-bar-row';
        row.innerHTML = `
            <span class="terrain-bar-label">${type.replace('_', ' ')}</span>
            <div class="terrain-bar-track">
                <div class="terrain-bar-fill ${type}" style="width:0%"></div>
            </div>
            <span class="terrain-bar-pct">${pct}%</span>
        `;
        barsDiv.appendChild(row);
        setTimeout(() => {
            row.querySelector('.terrain-bar-fill').style.width = pct + '%';
        }, 200);
    }
    container.appendChild(barsDiv);
}

// ─── Missions ────────────────────────────────────────────────────────────

function setupMissions() {
    document.getElementById('btn-new-mission').addEventListener('click', () => {
        document.getElementById('mission-modal').classList.remove('hidden');
    });
    document.getElementById('btn-cancel-mission').addEventListener('click', () => {
        document.getElementById('mission-modal').classList.add('hidden');
    });
    document.getElementById('btn-create-mission').addEventListener('click', createMission);
}

async function createMission() {
    const name = document.getElementById('mission-name').value || 'Unnamed Mission';
    const priority = document.getElementById('mission-priority').value;
    const area = document.getElementById('mission-area').value || 'Sector Unknown';
    try {
        const res = await fetch('/api/missions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, priority, area }),
        });
        const data = await res.json();
        addMissionCard(data);
        document.getElementById('mission-modal').classList.add('hidden');
        // Clear inputs
        document.getElementById('mission-name').value = '';
        document.getElementById('mission-area').value = '';
    } catch (e) {
        console.error('Create mission error:', e);
    }
}

function populateDefaultMissions() {
    const defaults = [
        { id: 'OP-ALPHA', name: 'Operation Nighthawk', status: 'active', priority: 'critical', area: 'Sector Delta-7', created: new Date().toISOString(), fusions: 47, threats_detected: 12 },
        { id: 'OP-BRAVO', name: 'Operation Iron Shield', status: 'active', priority: 'high', area: 'Grid Reference NW-42', created: new Date().toISOString(), fusions: 23, threats_detected: 5 },
        { id: 'OP-CHARLIE', name: 'Operation Silent Watch', status: 'active', priority: 'medium', area: 'Coastal Zone Echo', created: new Date().toISOString(), fusions: 89, threats_detected: 31 },
        { id: 'OP-DELTA', name: 'Operation Falcon Eye', status: 'completed', priority: 'high', area: 'Mountain Range Sierra', created: new Date().toISOString(), fusions: 156, threats_detected: 42 },
        { id: 'OP-ECHO', name: 'Operation Sandstorm', status: 'pending', priority: 'medium', area: 'Desert Zone Foxtrot', created: new Date().toISOString(), fusions: 0, threats_detected: 0 },
        { id: 'OP-FOXTROT', name: 'Operation Arctic Lens', status: 'active', priority: 'low', area: 'Northern Perimeter', created: new Date().toISOString(), fusions: 34, threats_detected: 8 },
    ];
    const grid = document.getElementById('missions-grid');
    grid.innerHTML = '';
    defaults.forEach(m => addMissionCard(m));
}

function addMissionCard(mission) {
    const grid = document.getElementById('missions-grid');
    const statusClass = mission.status === 'active' ? 'active-mission' :
        mission.status === 'completed' ? 'completed-mission' : 'pending-mission';

    const card = document.createElement('div');
    card.className = `mission-card ${statusClass}`;
    card.innerHTML = `
        <div class="mc-header">
            <h4>${mission.name}</h4>
            <span class="mc-priority ${mission.priority}">${mission.priority.toUpperCase()}</span>
        </div>
        <div class="mc-info">
            <span><i class="fas fa-map-marker-alt"></i> ${mission.area}</span>
            <span><i class="fas fa-hashtag"></i> ${mission.id}</span>
            <span><i class="fas fa-signal"></i> Status: ${mission.status.toUpperCase()}</span>
        </div>
        <div class="mc-stats">
            <div class="mc-stat">
                <div class="mc-stat-value">${mission.fusions}</div>
                <div class="mc-stat-label">FUSIONS</div>
            </div>
            <div class="mc-stat">
                <div class="mc-stat-value">${mission.threats_detected}</div>
                <div class="mc-stat-label">THREATS</div>
            </div>
        </div>
    `;
    grid.appendChild(card);
}

// ─── Helpers ─────────────────────────────────────────────────────────────

function chartOptions(yLabel) {
    return {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        scales: {
            x: {
                grid: { color: 'rgba(0, 240, 255, 0.05)' },
                ticks: { color: '#484f58', font: { family: "'JetBrains Mono'", size: 9 } },
            },
            y: {
                grid: { color: 'rgba(0, 240, 255, 0.05)' },
                ticks: { color: '#484f58', font: { family: "'JetBrains Mono'", size: 9 } },
                title: yLabel ? { display: true, text: yLabel, color: '#8b949e', font: { family: "'JetBrains Mono'", size: 10 } } : {},
                beginAtZero: true,
            },
        },
        plugins: {
            legend: {
                labels: {
                    color: '#8b949e',
                    font: { family: "'JetBrains Mono'", size: 10 },
                    boxWidth: 12,
                    padding: 10,
                },
            },
            tooltip: {
                backgroundColor: 'rgba(13, 17, 23, 0.95)',
                titleColor: '#00f0ff',
                bodyColor: '#e6edf3',
                borderColor: 'rgba(0, 240, 255, 0.3)',
                borderWidth: 1,
                titleFont: { family: "'JetBrains Mono'" },
                bodyFont: { family: "'Rajdhani'" },
                padding: 10,
                cornerRadius: 8,
            },
        },
    };
}

function animateValue(elementId, target) {
    const el = document.getElementById(elementId);
    const start = parseInt(el.textContent) || 0;
    const duration = 1000;
    const startTime = performance.now();
    function update(currentTime) {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        el.textContent = Math.round(start + (target - start) * eased);
        if (progress < 1) requestAnimationFrame(update);
    }
    requestAnimationFrame(update);
}

// ─── Start ───────────────────────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', runBootSequence);
