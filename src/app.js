/*
 * Modularized app entry (ES module)

 * - Keeps previous functionality (image upload, geolocation, simulated AI)
 * - Improves accessibility & keyboard support
 */

// Lightweight helper for storage
const storage = {
    get(key) {
        const raw = localStorage.getItem(key);
        if (raw === null) return null;
        try { return JSON.parse(raw); }
        catch (e) { return raw; }
    },
    set(key, value) { localStorage.setItem(key, JSON.stringify(value)); }
};

// ============================================
// APP INITIALIZATION
// ============================================

function initializeApp() {
    loadStats();
    initializeMap();
    setupEventListeners();

}

// ============================================
// DATA MANAGEMENT
// ============================================

function getAnalysisResults() {
    const stored = storage.get('microplasticAnalysis');
    return stored ? stored : [];
}

function saveAnalysisResults(results) {
    storage.set('microplasticAnalysis', results);
}

function addAnalysisResult(result) {
    const results = getAnalysisResults();
    results.push({ id: Date.now(), timestamp: new Date().toLocaleString(), ...result });
    saveAnalysisResults(results);
    updateStats();
}

function loadStats() {
    const results = getAnalysisResults();
    const contaminated = results.filter(r => r.detected).length;
    const clean = results.filter(r => !r.detected).length;
    document.getElementById('totalSamples').textContent = results.length;
    document.getElementById('contaminatedSamples').textContent = contaminated;
    document.getElementById('cleanSamples').textContent = clean;
}

function updateStats() {
    loadStats();
    updateSamplesList();
}

// ============================================
// NAVIGATION & UI
// ============================================

function showPage(pageName) {
    const pages = document.querySelectorAll('.page');
    pages.forEach(page => page.classList.remove('active'));
    const selectedPage = document.getElementById(pageName);
    if (selectedPage) selectedPage.classList.add('active');
    if (pageName === 'dashboard') {
        setTimeout(() => {
            if (window.microplasticMap) {
                window.microplasticMap.invalidateSize();
                updateMapMarkers();
            }
        }, 100);
    }
}

function setupEventListeners() {
    const uploadBox = document.getElementById('uploadBox');
    const imageInput = document.getElementById('imageInput');

    uploadBox.addEventListener('click', () => imageInput.click());

    // Keyboard support for uploadBox
    uploadBox.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            imageInput.click();
        }
    });

    imageInput.addEventListener('change', handleImageSelect);

    uploadBox.addEventListener('dragover', (e) => { e.preventDefault(); uploadBox.classList.add('dragover'); });
    uploadBox.addEventListener('dragleave', () => uploadBox.classList.remove('dragover'));
    uploadBox.addEventListener('drop', (e) => {
        e.preventDefault(); uploadBox.classList.remove('dragover');
        const files = e.dataTransfer.files; if (files.length > 0) { imageInput.files = files; handleImageSelect(); }
    });



    // Allow showPage links (delegation) for accessibility
    document.querySelectorAll('.nav-menu a').forEach(a => a.addEventListener('keydown', (e)=>{ if(e.key==='Enter') a.click(); }));
}

// ============================================
// IMAGE HANDLING
// ============================================

function handleImageSelect() {
    const imageInput = document.getElementById('imageInput');
    const uploadBox = document.getElementById('uploadBox');
    const imagePreview = document.getElementById('imagePreview');
    const previewImg = document.getElementById('previewImg');
    const analyzeBtn = document.getElementById('analyzeBtn');
    const file = imageInput.files[0];
    if (file) {
        if (!['image/jpeg','image/png'].includes(file.type)) { alert('Please upload a JPG or PNG image'); return; }
        if (file.size > 5*1024*1024) { alert('File size must be less than 5MB'); return; }
        const reader = new FileReader();
        reader.onload = (e) => {
            previewImg.src = e.target.result; uploadBox.style.display = 'none'; imagePreview.style.display = 'block';
            if (window.currentLocation) analyzeBtn.disabled = false;
        };
        reader.readAsDataURL(file);
    }
}

function clearImage() {
    const imageInput = document.getElementById('imageInput');
    const uploadBox = document.getElementById('uploadBox');
    const imagePreview = document.getElementById('imagePreview');
    imageInput.value = ''; uploadBox.style.display = 'block'; imagePreview.style.display = 'none';
    document.getElementById('analyzeBtn').disabled = true;
}

// ============================================
// GEOLOCATION
// ============================================

function getLocation() {
    const getLocationBtn = document.getElementById('getLocationBtn');
    const locationDisplay = document.getElementById('locationDisplay');
    const locationError = document.getElementById('locationError');
    const analyzeBtn = document.getElementById('analyzeBtn');
    getLocationBtn.disabled = true; getLocationBtn.textContent='📍 Getting location...'; locationError.style.display='none';
    if (!navigator.geolocation) { showLocationError('Geolocation not supported'); getLocationBtn.disabled=false; getLocationBtn.textContent='📍 Get Current Location'; return; }
    navigator.geolocation.getCurrentPosition((position)=>{
        const {latitude, longitude} = position.coords; window.currentLocation = {latitude, longitude};
        document.getElementById('latDisplay').textContent = latitude.toFixed(6);
        document.getElementById('lonDisplay').textContent = longitude.toFixed(6);
        locationDisplay.style.display='block'; getLocationBtn.disabled=false; getLocationBtn.textContent='✅ Location captured'; getLocationBtn.style.backgroundColor='#00a86b';
        const imageInput = document.getElementById('imageInput'); if (imageInput.files.length>0) analyzeBtn.disabled=false;
    }, (error)=>{ let err='Unable to get location. Please enable location services.'; if (error.code===error.PERMISSION_DENIED) err='Location permission denied.'; showLocationError(err); getLocationBtn.disabled=false; getLocationBtn.textContent='📍 Get Current Location'; });
}

function showLocationError(message) { const locationError = document.getElementById('locationError'); locationError.textContent = message; locationError.style.display = 'block'; }

// ============================================
// AI ANALYSIS (SIMULATED)
// ============================================

function analyzeImage() {
    const imageInput = document.getElementById('imageInput');
    const analyzeBtn = document.getElementById('analyzeBtn');
    const loadingIndicator = document.getElementById('loadingIndicator');
    const resultsSection = document.getElementById('resultsSection');
    if (!imageInput.files[0] || !window.currentLocation) { alert('Please upload an image and enable location services'); return; }
    analyzeBtn.disabled = true; loadingIndicator.style.display='block'; resultsSection.style.display='none';
    setTimeout(()=>{ const analysis = simulateAIDetection(imageInput.files[0].name); displayAnalysisResults(analysis); loadingIndicator.style.display='none'; resultsSection.style.display='block'; analyzeBtn.disabled=false; }, 1800);
}

function simulateAIDetection(fileName) {
    let base = Math.random()*35+60; let confidence = base;
    if (fileName.toLowerCase().includes('clear')) confidence = Math.random()*15+50; else if (fileName.toLowerCase().includes('dirty')||fileName.toLowerCase().includes('contaminated')) confidence = Math.random()*15+85;
    confidence = Math.max(60, Math.min(95, confidence)); const detected = confidence>75;
    return { detected, confidence: Math.round(confidence), fileName, latitude: window.currentLocation.latitude, longitude: window.currentLocation.longitude, timestamp: new Date().toLocaleString() };
}

function displayAnalysisResults(analysis) {
    const detectionStatus = document.getElementById('detectionStatus');
    const confidenceValue = document.getElementById('confidenceValue');
    const confidenceBar = document.getElementById('confidenceBar');
    const resultTimestamp = document.getElementById('resultTimestamp');
    const resultLocation = document.getElementById('resultLocation');
    if (analysis.detected) { detectionStatus.textContent = '🔴 Microplastics Detected'; detectionStatus.className='status-value detected'; }
    else { detectionStatus.textContent = '🟢 No Microplastics Detected'; detectionStatus.className='status-value not-detected'; }
    confidenceValue.textContent = `${analysis.confidence}% Confidence`; confidenceBar.style.width = `${analysis.confidence}%`; confidenceBar.textContent = `${analysis.confidence}%`;
    resultTimestamp.textContent = analysis.timestamp; resultLocation.textContent = `${analysis.latitude.toFixed(4)}°, ${analysis.longitude.toFixed(4)}°`;
    addAnalysisResult({ detected: analysis.detected, confidence: analysis.confidence, latitude: analysis.latitude, longitude: analysis.longitude });
    window.lastAnalysis = analysis;
}

function saveAndViewDashboard() { showPage('dashboard'); }

// ============================================
// MAP (Leaflet)
// ============================================

function initializeMap() {
    const mapContainer = document.getElementById('map'); if (!mapContainer) return;
    window.microplasticMap = L.map('map').setView([37.7749, -122.4194], 12);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '© OpenStreetMap contributors', maxZoom: 19 }).addTo(window.microplasticMap);
    updateMapMarkers();
}

function updateMapMarkers() {
    if (!window.microplasticMap) return;
    window.microplasticMap.eachLayer((layer)=>{ if (layer instanceof L.Marker) window.microplasticMap.removeLayer(layer); });
    const results = getAnalysisResults(); if (results.length===0) return;
    results.forEach(result=>{
        const markerColor = result.detected ? '#dc143c' : '#00a86b';
        const markerIcon = L.divIcon({ html: `<div style="background-color: ${markerColor}; width: 30px; height: 30px; border-radius: 50%; border: 3px solid white;"></div>`, iconSize: [30,30], className:'custom-marker' });
        const marker = L.marker([result.latitude, result.longitude], { icon: markerIcon }).addTo(window.microplasticMap);
        const popupContent = `<div style="font-family: Arial; font-size: 12px;"><strong>${result.detected ? '🔴 Detected' : '🟢 Not Detected'}</strong><br>Confidence: ${result.confidence}%<br>Lat: ${result.latitude.toFixed(4)}°<br>Lon: ${result.longitude.toFixed(4)}°<br><small>${result.timestamp}</small></div>`;
        marker.bindPopup(popupContent);
    });
    if (results.length>0) { const group = new L.featureGroup(window.microplasticMap.getLayers().filter(l => l instanceof L.Marker)); if (group.getLayers().length>0) window.microplasticMap.fitBounds(group.getBounds().pad(0.1)); }
}

function updateSamplesList() {
    const samplesList = document.getElementById('samplesList'); const results = getAnalysisResults();
    if (results.length===0) { samplesList.innerHTML = '<p class="empty-message">No samples analyzed yet. Go to Analyze page to start!</p>'; return; }
    const recentResults = results.slice().reverse().slice(0,10);
    samplesList.innerHTML = recentResults.map(result => `
        <div class="sample-item ${result.detected ? 'detected' : 'not-detected'}">
            <p><strong>${result.detected ? '🔴 Detected' : '🟢 Not Detected'}</strong></p>
            <p>Confidence: ${result.confidence}%</p>
            <p>Location: ${result.latitude.toFixed(4)}°, ${result.longitude.toFixed(4)}°</p>
            <p><small>${result.timestamp}</small></p>
        </div>
    `).join('');
}

// ============================================
// ============================================
// BOOT
// ============================================

document.addEventListener('DOMContentLoaded', () => {
    initializeApp();
    // expose small API for inline HTML handlers
    window.getLocation = getLocation;
    window.analyzeImage = analyzeImage;
    window.clearImage = clearImage;
    window.saveAndViewDashboard = saveAndViewDashboard;
    window.showPage = showPage;
});

document.addEventListener('visibilitychange', () => { if (!document.hidden && window.microplasticMap) window.microplasticMap.invalidateSize(); });
