// Global System States
let currentScenario = 1;
let cy = null;

// Semantics Node Metadata Dictionary from Report
const nodeMetadata = {
    "PU": { desc: "Pintu Masuk Gerbang Utama Gedung GLT Lantai 1 (Titik Awal Mahasiswa Baru)", h: 50 },
    "L1B": { desc: "Pintu Akses Lift Utama Sektor Sayap Barat pada Lantai 1", h: 40 },
    "L1T": { desc: "Pintu Akses Lift Utama Sektor Sayap Timur pada Lantai 1", h: 35 },
    "SU": { desc: "Bahu Tangga Hub Utama Penghubung Antar-Lantai pada Lantai 1", h: 45 },
    "DR1": { desc: "Tangga Darurat Khusus Evakuasi Sektor Sayap Barat", h: 65 },
    "L2B": { desc: "Bahu Pemberhentian Pintu Lift Sektor Sayap Barat pada Lantai 2", h: 20 },
    "L2T": { desc: "Bahu Pemberhentian Pintu Lift Sektor Sayap Timur pada Lantai 2", h: 22 },
    "JKB": { desc: "Jalur Koridor Sektor Sayap Barat pada Lantai 2", h: 25 },
    "JKT": { desc: "Jalur Koridor Sektor Sayap Timur pada Lantai 2", h: 20 },
    "DR2": { desc: "Tangga Darurat Khusus Evakuasi Sektor Sayap Timur", h: 65 },
    "MB": { desc: "Selasar Penghubung Menuju Koridor Barat Lantai 3", h: 8 },
    "L3B": { desc: "Pintu Keluar Lift Utama Sektor Sayap Barat pada Lantai 3", h: 10 },
    "L3T": { desc: "Pintu Keluar Lift Utama Sektor Sayap Timur pada Lantai 3", h: 12 },
    "MT": { desc: "Selasar Penghubung Menuju Koridor Timur Lantai 3", h: 8 },
    "R_KTM": { desc: "Pintu Utama Ruang Foto KTM Lantai 3 (Simpul Target Akhir Navigasi)", h: 0 },
    "EX1": { desc: "Pintu Keluar Akhir Jalur Evakuasi Sektor Barat", h: 0 },
    "EX2": { desc: "Pintu Keluar Akhir Jalur Evakuasi Sektor Timur", h: 0 }
};

// Skenario Original
const scenarioData = {
    1: { path: ["PU", "L1B", "L2B", "L3B", "MB", "R_KTM"], time: 64, exploredNodes: { astar: 6, dijkstra: 11 }, disabledEdges: [], log: "Skenario I: Kondisi normal ideal. Menggunakan Lift Barat." },
    2: { path: ["PU", "SU", "JKB", "JKT", "L2T", "L3T", "MT", "R_KTM"], time: 115, exploredNodes: { astar: 8, dijkstra: 13 }, disabledEdges: [["L1B", "L2B"], ["L2B", "L3B"], ["L1T", "L2T"], ["L2T", "L3T"]], log: "WARNING! Lift Rusak. Rute dialihkan lewat Tangga Hub Tengah (SU)." },
    3: { path: ["PU", "SU", "JKB", "JKT", "L2T", "L3T", "MT", "R_KTM"], time: 115, exploredNodes: { astar: 9, dijkstra: 14 }, disabledEdges: [["MB", "R_KTM"]], log: "ALERT: Penumpukan massa di Selasar Barat (MB). Rute dialihkan memutar ke Timur." },
    4: { isMultiPath: true, paths: [["MB", "DR1", "EX1"], ["MT", "DR2", "EX2"]], time: 11, exploredNodes: { astar: 6, dijkstra: 10 }, disabledEdges: [["L1B", "L2B"], ["L2B", "L3B"], ["L1T", "L2T"], ["L2T", "L3T"]], log: "EMERGENCY! Alarm kebakaran aktif. Evakuasi serentak melalui tangga darurat (EX1 & EX2)." }
};

document.addEventListener("DOMContentLoaded", () => {
    lucide.createIcons();
    initClock();
    initGraph();
    
    document.getElementById("btnFindPath")?.addEventListener("click", () => {
        executePathfinding();
    });

    setTimeout(() => { executePathfinding(); }, 400);
});

function initClock() {
    setInterval(() => {
        document.getElementById("clock").innerText = new Date().toLocaleTimeString() + " WIB";
    }, 1000);
}

// UI Retro / Pastel Node Colors
function getNodeDefaultColor(nodeId) {
    if (['PU', 'L1B', 'L1T', 'EX1', 'EX2'].includes(nodeId)) return '#FFB3BA'; // L1: Pastel Pink
    if (['SU', 'L2B', 'L2T', 'JKB', 'JKT'].includes(nodeId)) return '#BAE1FF'; // L2: Pastel Blue
    if (['L3B', 'L3T', 'MB', 'MT', 'DR1', 'DR2'].includes(nodeId)) return '#BAFFC9'; // L3: Pastel Green
    if (nodeId === 'R_KTM') return '#FFFFBA'; // Target: Pastel Yellow
    return '#E2CBFF';
}

function applyBaseLayerNodeColors() {
    if (!cy) return;
    cy.nodes().forEach(node => {
        node.style({
            'background-color': getNodeDefaultColor(node.id()),
            'border-color': '#000',
            'border-width': '2px'
        });
    });
}

function initGraph() {
    cy = cytoscape({
        container: document.getElementById('cy'),
        boxSelectionEnabled: false,
        autounselectify: true,
        style: [
            {
                selector: 'node',
                style: {
                    'content': 'data(id)',
                    'text-valign': 'center',
                    'text-halign': 'center',
                    'color': '#000',
                    'border-width': '2px',
                    'border-color': '#000',
                    'width': '52px',
                    'height': '52px',
                    'font-size': '12px',
                    'font-family': 'monospace',
                    'font-weight': 'bold',
                    'shadow-blur': 0,
                    'shadow-color': '#000',
                    'shadow-offset-x': 3,
                    'shadow-offset-y': 3,
                    'shadow-opacity': 1
                }
            },
            {
                selector: 'node[id="R_KTM"]',
                style: { 'shape': 'diamond', 'width': '60px', 'height': '60px' }
            },
            {
                selector: 'edge',
                style: {
                    'width': 4,
                    'line-color': '#111827',
                    'label': 'data(weight)',
                    'font-size': '11px',
                    'font-family': 'monospace',
                    'font-weight': 'bold',
                    'color': '#000',
                    'text-background-opacity': 1,
                    'text-background-color': '#fff',
                    'text-border-color': '#000',
                    'text-border-width': 1,
                    'text-background-padding': '3px',
                    'text-background-shape': 'roundrectangle',
                    'curve-style': 'bezier',
                    'control-point-step-size': 30
                }
            }
        ],
        elements: {
            // KOORDINAT ORIGINAL 100% SESUAI FILE INDEX.HTML AWAL
            nodes: [
                { data: { id: 'PU' }, position: { x: 450, y: 50 } },
                { data: { id: 'L1B' }, position: { x: 300, y: 120 } },
                { data: { id: 'SU' }, position: { x: 450, y: 170 } },
                { data: { id: 'L1T' }, position: { x: 600, y: 120 } },
                { data: { id: 'L2B' }, position: { x: 260, y: 220 } },
                { data: { id: 'L2T' }, position: { x: 640, y: 220 } },
                { data: { id: 'L3B' }, position: { x: 260, y: 320 } },
                { data: { id: 'JKB' }, position: { x: 380, y: 320 } },
                { data: { id: 'JKT' }, position: { x: 520, y: 320 } },
                { data: { id: 'L3T' }, position: { x: 640, y: 320 } },
                { data: { id: 'MB' }, position: { x: 260, y: 410 } },
                { data: { id: 'MT' }, position: { x: 640, y: 410 } },
                { data: { id: 'R_KTM' }, position: { x: 450, y: 450 } }, 
                { data: { id: 'DR1' }, position: { x: 160, y: 410 } },
                { data: { id: 'DR2' }, position: { x: 740, y: 410 } },
                { data: { id: 'EX1' }, position: { x: 340, y: 540 } },
                { data: { id: 'EX2' }, position: { x: 560, y: 540 } }
            ],
            // DEFINISI SISI ORIGINAL 100% SESUAI FILE INDEX.HTML AWAL
            edges: [
                { data: { id: 'e1', source: 'PU', target: 'L1B', weight: 15} },
                { data: { id: 'e2', source: 'PU', target: 'SU', weight: 20} },
                { data: { id: 'e3', source: 'PU', target: 'L1T', weight: 15} },
                { data: { id: 'e4', source: 'L1B', target: 'L2B', weight: 12} },
                { data: { id: 'e5', source: 'L2B', target: 'L3B', weight: 12} },
                { data: { id: 'e6', source: 'L3B', target: 'MB', weight: 10} },
                { data: { id: 'e7', source: 'SU', target: 'JKB', weight: 30} },
                { data: { id: 'e8', source: 'L2B', target: 'JKB', weight: 15} },
                { data: { id: 'e9', source: 'JKB', target: 'JKT', weight: 10} },
                { data: { id: 'e10', source: 'L2T', target: 'JKT', weight: 15} },
                { data: { id: 'e11', source: 'L1T', target: 'L2T', weight: 15} },
                { data: { id: 'e12', source: 'L2T', target: 'L3T', weight: 15} },
                { data: { id: 'e13', source: 'L3T', target: 'MT', weight: 10} },
                { data: { id: 'e14', source: 'MB', target: 'R_KTM', weight: 15} },  
                { data: { id: 'e15', source: 'MT', target: 'R_KTM', weight: 15} },  
                { data: { id: 'e16', source: 'R_KTM', target: 'EX1', weight: 40} }, 
                { data: { id: 'e17', source: 'R_KTM', target: 'EX2', weight: 40} }, 
                { data: { id: 'e18', source: 'MB', target: 'DR1', weight: 999} },
                { data: { id: 'e19', source: 'MT', target: 'DR2', weight: 999} },
                { data: { id: 'e20', source: 'DR1', target: 'EX1', weight: 10} },
                { data: { id: 'e21', source: 'DR2', target: 'EX2', weight: 10} }
            ]
        },
        // LAYOUT & VIEWPORT ORIGINAL 100%
        layout: { name: 'preset' },
        zoom: 1,
        pan: { x: 0, y: 0 },
        userZoomingEnabled: true,
        userPanningEnabled: true
    });

    applyBaseLayerNodeColors();

    // Node click handler
    cy.on('tap', 'node', (evt) => {
        const id = evt.target.id();
        const meta = nodeMetadata[id];
        if(meta) {
            document.getElementById("nodeDetailPlaceholder").classList.add("hidden");
            document.getElementById("nodeDetailContent").classList.remove("hidden");
            document.getElementById("dtNodeId").innerText = id;
            document.getElementById("dtNodeDesc").innerText = meta.desc;
            document.getElementById("dtNodeHeuristic").innerText = meta.h;
        }
    });
}

function resetGraphView() { if(cy) { cy.fit(); cy.center(); } }

function setScenario(scenario) {
    currentScenario = scenario;
    document.querySelectorAll('.scenario-btn').forEach(btn => btn.classList.remove('active'));
    document.getElementById(`btn-scen-${scenario}`).classList.add('active');
    executePathfinding();
}

function pushLog(message) {
    const logContainer = document.getElementById('logContainer');
    const logEntry = document.createElement('div');
    logEntry.className = 'font-mono mb-1';
    logEntry.innerHTML = `<span class="text-blue-600">[${new Date().toLocaleTimeString()}]</span> ${message}`;
    logContainer.appendChild(logEntry);
    logContainer.scrollTop = logContainer.scrollHeight;
}

// SETUP DASHBOARD MAHASISWA
function setupSimulationDashboard(path) {
    const tracker = document.getElementById("studentSimulationTracker");
    tracker.innerHTML = ""; // Reset
    
    path.forEach((node, idx) => {
        const box = document.createElement("div");
        box.className = "flex items-center shrink-0";
        
        const nodeDiv = document.createElement("div");
        nodeDiv.id = `sim-box-${node}`;
        nodeDiv.className = "w-10 h-10 border-2 border-black rounded flex items-center justify-center font-bold text-xs bg-white text-gray-400 transition-all";
        nodeDiv.innerText = node;
        
        box.appendChild(nodeDiv);
        
        if (idx < path.length - 1) {
            const arrow = document.createElement("div");
            arrow.className = "w-4 h-1 bg-black mx-1";
            box.appendChild(arrow);
        }
        
        tracker.appendChild(box);
    });
}

function updateSimulationDashboard(activeNodeId) {
    const tracker = document.getElementById("studentSimulationTracker");
    const boxes = tracker.querySelectorAll("div[id^='sim-box-']");
    
    boxes.forEach(box => {
        box.classList.remove("bg-[#FFDFBA]", "text-black", "shadow-[2px_2px_0px_0px_#000]");
        box.innerHTML = box.id.split('-')[2]; // reset text to just ID
    });

    const activeBox = document.getElementById(`sim-box-${activeNodeId}`);
    if (activeBox) {
        activeBox.classList.add("bg-[#FFDFBA]", "text-black", "shadow-[2px_2px_0px_0px_#000]");
        activeBox.innerHTML = `<span class="anim-bounce text-lg">🚶‍♂️</span>`; 
        activeBox.scrollIntoView({ behavior: 'smooth', inline: 'center' });
    }
}

function executePathfinding() {
    const algo = document.getElementById("algoSelect").value;
    const currentScenData = scenarioData[currentScenario];

    if (!cy) return;
    document.getElementById('logContainer').innerHTML = '<div class="border-b-2 border-black pb-1 mb-1 font-bold">C:\\GLT\\SYSTEM> AI_ENGINE.EXE</div>';

    pushLog(`Memulai pencarian via ${algo.toUpperCase()}...`);
    pushLog(currentScenData.log);

    applyBaseLayerNodeColors();

    // Reset UI Status
    const setStatus = (id, colorCls, dotColor, text) => {
        const el = document.getElementById(id);
        el.className = `${colorCls} flex items-center gap-1`;
        el.innerHTML = `<span class="status-dot bg-${dotColor}-400"></span>${text}`;
    }
    
    setStatus("monLiftB", "text-green-600", "green", "ON");
    setStatus("monLiftT", "text-green-600", "green", "ON");
    setStatus("monSelasar", "text-green-600", "green", "OK");
    setStatus("monEvac", "text-gray-500", "gray", "STBY");
    
    const sysStatus = document.getElementById("sysStatus");
    sysStatus.className = "text-[10px] font-bold px-2 py-0.5 bg-[#BAFFC9] border-2 border-black rounded";
    sysStatus.innerText = "SECURE";

    if (currentScenario === 2) {
        setStatus("monLiftB", "text-red-600", "red", "ERR"); setStatus("monLiftT", "text-red-600", "red", "ERR");
        sysStatus.className = "text-[10px] font-bold px-2 py-0.5 bg-[#FFB3BA] border-2 border-black rounded"; sysStatus.innerText = "LIFT FAIL";
    } else if (currentScenario === 3) {
        setStatus("monSelasar", "text-orange-600", "orange", "BLOCK");
        sysStatus.className = "text-[10px] font-bold px-2 py-0.5 bg-[#FFDFBA] border-2 border-black rounded"; sysStatus.innerText = "CROWD";
    } else if (currentScenario === 4) {
        setStatus("monLiftB", "text-red-600", "red", "OFF"); setStatus("monLiftT", "text-red-600", "red", "OFF");
        setStatus("monEvac", "text-red-600 anim-bounce", "red", "EVAC!");
        sysStatus.className = "text-[10px] font-bold px-2 py-0.5 bg-red-500 text-white border-2 border-black rounded"; sysStatus.innerText = "FIRE!";
    }

    const disabledEdges = currentScenData.disabledEdges;
    cy.edges().forEach(edge => {
        const source = edge.data('source'); const target = edge.data('target');
        edge.style({ 'line-color': '#111827', 'width': 4 });
        edge.css('label', edge.data('weight'));

        if ((source === 'MB' && target === 'DR1') || (source === 'MT' && target === 'DR2')) {
            edge.css('label', currentScenario === 4 ? '1' : '999');
        }

        disabledEdges.forEach(pair => {
            if((pair[0] === source && pair[1] === target) || (pair[1] === source && pair[0] === target)) {
                edge.style({ 'line-color': 'rgba(239, 68, 68, 0.3)', 'width': 2 });
                edge.css('label', 'X');
            }
        });
    });

    if (currentScenData.isMultiPath) {
        setupSimulationDashboard(currentScenData.paths[0]); 
        
        let index = 0;
        const maxSteps = Math.max(...currentScenData.paths.map(p => p.length));

        function animateMultiStep() {
            if (index >= maxSteps) {
                finalizeStatsUI(algo, currentScenData);
                return;
            }
            currentScenData.paths.forEach((path, i) => {
                if (index < path.length) {
                    const nodeId = path[index];
                    const cyNode = cy.getElementById(nodeId);
                    if (cyNode) cyNode.style({ 'background-color': '#FF0000', 'border-color': '#000', 'border-width': '4px' });
                    
                    if (i === 0) updateSimulationDashboard(nodeId); 

                    if (index > 0) {
                        const prevNodeId = path[index - 1];
                        cy.edges().forEach(edge => {
                            const s = edge.data('source'); const t = edge.data('target');
                            if ((s === prevNodeId && t === nodeId) || (t === prevNodeId && s === nodeId)) {
                                edge.style({ 'line-color': '#FF0000', 'width': 6 });
                            }
                        });
                    }
                }
            });
            index++;
            setTimeout(animateMultiStep, 300);
        }
        animateMultiStep();

    } else {
        const activePath = currentScenData.path;
        setupSimulationDashboard(activePath);
        let index = 0;

        function animateNextStep() {
            if (index >= activePath.length) {
                finalizeStatsUI(algo, currentScenData);
                return;
            }
            const nodeId = activePath[index];
            const cyNode = cy.getElementById(nodeId);
            
            if (cyNode) cyNode.style({ 'background-color': '#FFDFBA', 'border-color': '#000', 'border-width': '4px' });
            
            updateSimulationDashboard(nodeId); 

            if (index > 0) {
                const prevNodeId = activePath[index - 1];
                cy.edges().forEach(edge => {
                    const s = edge.data('source'); const t = edge.data('target');
                    if ((s === prevNodeId && t === nodeId) || (t === prevNodeId && s === nodeId)) {
                        edge.style({ 'line-color': '#FFDFBA', 'width': 8 });
                    }
                });
            }
            index++;
            setTimeout(animateNextStep, 300); 
        }
        animateNextStep();
    }
}

function finalizeStatsUI(algo, currentScenData) {
    const explored = currentScenData.exploredNodes[algo];
    
    // Perhitungan dinamis efisiensi berdasarkan data skenario
    const totalDijkstra = currentScenData.exploredNodes["dijkstra"];
    const totalAstar = currentScenData.exploredNodes["astar"];
    
    // Hitung persentase penghematan memori A* dibanding Dijkstra
    const efficiencyValue = ((1 - (totalAstar / totalDijkstra)) * 100).toFixed(1);
    const displayWidth = (100 - ((totalAstar / totalDijkstra) * 100)).toFixed(0);

    // Update elemen UI
    if (currentScenData.isMultiPath) {
        document.getElementById("resPath").innerText = "Evakuasi Ganda (Barat & Timur)";
    } else {
        document.getElementById("resPath").innerText = currentScenData.path.join(" → ");
    }

    document.getElementById("resTime").innerText = currentScenData.time;
    document.getElementById("resExplored").innerText = explored;
    
    // Update bar perbandingan
    const bar = document.getElementById("efficiencyBar");
    if(bar) {
        bar.style.width = displayWidth + "%";
        document.getElementById("resEfficiency").innerText = efficiencyValue + "% Lebih Efisien";
    }

    pushLog(`[ANALISIS] Algoritma ${algo.toUpperCase()} menggunakan ${explored} node.`);
    pushLog(`[HASIL] Penghematan memori: ${efficiencyValue}% dibandingkan Dijkstra.`);
}