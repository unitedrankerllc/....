// script.js

// Initialize the map
let map;
let markers = [];
let currentLocation = [40.7128, -74.0060]; // Default: New York
let rankData = [];
let isTrackingActive = false;
let trackingInterval;

// Sample data for different locations
const sampleData = {
    newYork: [
        {lat: 40.7128, lng: -74.0060, rank: 1, keyword: "coffee shop", location: "Downtown", volume: "12,500"},
        {lat: 40.7589, lng: -73.9851, rank: 3, keyword: "best espresso", location: "Times Square", volume: "8,200"},
        {lat: 40.7489, lng: -73.9680, rank: 2, keyword: "breakfast cafe", location: "Midtown", volume: "6,800"},
        {lat: 40.7549, lng: -73.9840, rank: 5, keyword: "coffee near me", location: "Hell's Kitchen", volume: "15,300"},
        {lat: 40.7295, lng: -73.9965, rank: 4, keyword: "artisan coffee", location: "West Village", volume: "4,500"},
        {lat: 40.7831, lng: -73.9712, rank: 7, keyword: "late night coffee", location: "Upper West Side", volume: "3,200"},
        {lat: 40.6782, lng: -73.9442, rank: 2, keyword: "coffee shop", location: "Brooklyn", volume: "9,800"},
        {lat: 40.7282, lng: -74.0776, rank: 3, keyword: "best espresso", location: "Jersey City", volume: "5,600"}
    ],
    sanFrancisco: [
        {lat: 37.7749, lng: -122.4194, rank: 1, keyword: "coffee shop", location: "Downtown SF", volume: "22,500"},
        {lat: 37.7849, lng: -122.4094, rank: 2, keyword: "best espresso", location: "Mission District", volume: "18,200"},
        {lat: 37.7649, lng: -122.4294, rank: 3, keyword: "breakfast cafe", location: "Marina District", volume: "12,800"},
        {lat: 37.7799, lng: -122.4144, rank: 5, keyword: "coffee near me", location: "Hayes Valley", volume: "9,300"},
        {lat: 37.7699, lng: -122.4344, rank: 4, keyword: "artisan coffee", location: "North Beach", volume: "7,500"},
        {lat: 37.7899, lng: -122.3944, rank: 7, keyword: "late night coffee", location: "SOMA", volume: "4,200"}
    ],
    chicago: [
        {lat: 41.8781, lng: -87.6298, rank: 1, keyword: "coffee shop", location: "Downtown Chicago", volume: "18,500"},
        {lat: 41.8881, lng: -87.6198, rank: 2, keyword: "best espresso", location: "River North", volume: "14,200"},
        {lat: 41.8681, lng: -87.6398, rank: 3, keyword: "breakfast cafe", location: "West Loop", volume: "11,800"},
        {lat: 41.8981, lng: -87.6098, rank: 5, keyword: "coffee near me", location: "Lincoln Park", volume: "8,300"},
        {lat: 41.8581, lng: -87.6498, rank: 4, keyword: "artisan coffee", location: "Wicker Park", volume: "6,500"}
    ]
};

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    initializeMap();
    initializeEventListeners();
    loadDefaultData();
    updateNextUpdateTime();
});

// Initialize the map
function initializeMap() {
    map = L.map('map').setView(currentLocation, 12);
    
    // Add tile layer (using OpenStreetMap)
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 18
    }).addTo(map);
    
    // Add zoom controls
    L.control.zoom({
        position: 'topright'
    }).addTo(map);
}

// Initialize all event listeners
function initializeEventListeners() {
    // Check ranks button
    document.getElementById('checkRanksBtn').addEventListener('click', checkRanks);
    
    // Demo button
    document.getElementById('demoBtn').addEventListener('click', activateDemoMode);
    
    // Export button
    document.getElementById('exportBtn').addEventListener('click', exportData);
    
    // Clear button
    document.getElementById('clearBtn').addEventListener('click', clearAllData);
    
    // Start tracking button
    document.getElementById('startTrackingBtn').addEventListener('click', startTracking);
    
    // Add keyword button
    document.getElementById('addKeywordBtn').addEventListener('click', addKeyword);
    document.getElementById('keywordInput').addEventListener('keypress', function(e) {
        if (e.key === 'Enter') addKeyword();
    });
    
    // Use current location checkbox
    document.getElementById('useCurrentLocation').addEventListener('change', useCurrentLocationHandler);
    
    // Map control buttons
    document.getElementById('zoomInBtn').addEventListener('click', () => map.zoomIn());
    document.getElementById('zoomOutBtn').addEventListener('click', () => map.zoomOut());
    document.getElementById('resetViewBtn').addEventListener('click', () => map.setView(currentLocation, 12));
    
    // Filter results
    document.getElementById('filterResults').addEventListener('change', filterResults);
}

// Load default data
function loadDefaultData() {
    rankData = [...sampleData.newYork];
    addKeywords(['coffee shop', 'best espresso', 'breakfast cafe']);
    updateMap();
    updateResultsTable();
    updateSummary();
}

// Add keywords to the keyword tags
function addKeywords(keywords) {
    const keywordTags = document.getElementById('keywordTags');
    keywordTags.innerHTML = '';
    
    keywords.forEach(keyword => {
        const tag = createKeywordTag(keyword);
        keywordTags.appendChild(tag);
    });
}

// Create a keyword tag element
function createKeywordTag(keyword) {
    const tag = document.createElement('div');
    tag.className = 'keyword-tag';
    tag.innerHTML = `${keyword} <i class="fas fa-times"></i>`;
    
    tag.querySelector('i').addEventListener('click', function() {
        tag.remove();
        updateSummary();
    });
    
    return tag;
}

// Add a new keyword
function addKeyword() {
    const keywordInput = document.getElementById('keywordInput');
    const keyword = keywordInput.value.trim();
    
    if (keyword) {
        const keywordTags = document.getElementById('keywordTags');
        if (keywordTags.children.length >= 10) {
            alert('Maximum 10 keywords allowed');
            return;
        }
        
        const tag = createKeywordTag(keyword);
        keywordTags.appendChild(tag);
        keywordInput.value = '';
        keywordInput.focus();
    }
}

// Get all current keywords
function getCurrentKeywords() {
    const keywordTags = document.querySelectorAll('.keyword-tag');
    return Array.from(keywordTags).map(tag => 
        tag.textContent.replace('×', '').trim()
    );
}

// Handle current location selection
function useCurrentLocationHandler() {
    const useCurrentLocation = document.getElementById('useCurrentLocation');
    const centerLocation = document.getElementById('centerLocation');
    
    if (useCurrentLocation.checked) {
        if (navigator.geolocation) {
            showLoading('Getting your location...');
            
            navigator.geolocation.getCurrentPosition(
                function(position) {
                    const lat = position.coords.latitude;
                    const lng = position.coords.longitude;
                    currentLocation = [lat, lng];
                    
                    // Reverse geocoding to get address
                    getAddressFromCoordinates(lat, lng)
                        .then(address => {
                            centerLocation.value = address;
                            hideLoading();
                            map.setView(currentLocation, 13);
                            alert('Location set to your current position!');
                        })
                        .catch(error => {
                            console.error('Geocoding error:', error);
                            centerLocation.value = `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
                            hideLoading();
                            map.setView(currentLocation, 13);
                        });
                },
                function(error) {
                    hideLoading();
                    alert('Unable to retrieve your location. Please enable location services or enter manually.');
                    useCurrentLocation.checked = false;
                }
            );
        } else {
            alert('Geolocation is not supported by your browser.');
            useCurrentLocation.checked = false;
        }
    }
}

// Get address from coordinates using OpenStreetMap Nominatim
async function getAddressFromCoordinates(lat, lng) {
    try {
        const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`
        );
        
        if (!response.ok) {
            throw new Error('Geocoding failed');
        }
        
        const data = await response.json();
        
        if (data.display_name) {
            // Extract city and state/country
            const parts = data.display_name.split(',');
            return parts.slice(0, 3).join(','); // First 3 parts usually give enough info
        } else {
            return `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
        }
    } catch (error) {
        console.error('Geocoding error:', error);
        return `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
    }
}

// Check ranks function
function checkRanks() {
    const businessName = document.getElementById('businessName').value.trim();
    const centerLocation = document.getElementById('centerLocation').value.trim();
    const keywords = getCurrentKeywords();
    
    if (!businessName) {
        alert('Please enter your business name');
        return;
    }
    
    if (!keywords.length) {
        alert('Please add at least one keyword');
        return;
    }
    
    if (!centerLocation) {
        alert('Please enter a location or use current location');
        return;
    }
    
    // Show loading animation
    showLoading('Checking local rankings...');
    
    // Simulate API call with progress
    let progress = 0;
    const progressInterval = setInterval(() => {
        progress += 10;
        document.getElementById('progressFill').style.width = `${progress}%`;
        
        if (progress >= 100) {
            clearInterval(progressInterval);
            processRankCheck(businessName, centerLocation, keywords);
        }
    }, 200);
}

// Process rank check results
function processRankCheck(businessName, location, keywords) {
    // Determine which dataset to use based on location
    let dataset = sampleData.newYork;
    
    if (location.toLowerCase().includes('san francisco') || location.toLowerCase().includes('sf')) {
        dataset = sampleData.sanFrancisco;
        currentLocation = [37.7749, -122.4194];
    } else if (location.toLowerCase().includes('chicago')) {
        dataset = sampleData.chicago;
        currentLocation = [41.8781, -87.6298];
    } else {
        currentLocation = [40.7128, -74.0060];
    }
    
    // Filter data based on keywords (simulated)
    rankData = dataset.filter(item => 
        keywords.some(keyword => 
            item.keyword.toLowerCase().includes(keyword.toLowerCase()) ||
            keyword.toLowerCase().includes(item.keyword.toLowerCase())
        )
    );
    
    // If no data matches, add some random data
    if (rankData.length === 0) {
        rankData = generateRandomRankData(keywords);
    }
    
    // Update the map and table
    updateMap();
    updateResultsTable();
    updateSummary();
    
    // Hide loading
    setTimeout(() => {
        hideLoading();
        alert(`Rank check completed for ${businessName} in ${location}! Found ${rankData.length} ranking positions.`);
    }, 500);
}

// Generate random rank data for keywords
function generateRandomRankData(keywords) {
    const data = [];
    const locations = ['Downtown', 'Midtown', 'Uptown', 'East Side', 'West Side', 'North End', 'South End'];
    
    keywords.forEach(keyword => {
        for (let i = 0; i < 3; i++) {
            const lat = currentLocation[0] + (Math.random() - 0.5) * 0.1;
            const lng = currentLocation[1] + (Math.random() - 0.5) * 0.1;
            const rank = Math.floor(Math.random() * 10) + 1;
            const location = locations[Math.floor(Math.random() * locations.length)];
            const volume = Math.floor(Math.random() * 20000) + 1000;
            
            data.push({
                lat,
                lng,
                rank,
                keyword,
                location,
                volume: volume.toLocaleString()
            });
        }
    });
    
    return data;
}

// Update the map with markers
function updateMap() {
    // Clear existing markers
    markers.forEach(marker => map.removeLayer(marker));
    markers = [];
    
    // Add new markers
    rankData.forEach(point => {
        const color = getRankColor(point.rank);
        const marker = L.circleMarker([point.lat, point.lng], {
            color: color,
            fillColor: color,
            fillOpacity: 0.7,
            radius: 15 + (11 - Math.min(point.rank, 10)) // Larger for better ranks
        }).addTo(map);
        
        marker.bindPopup(`
            <div class="map-popup">
                <h4>Rank: #${point.rank}</h4>
                <p><strong>Keyword:</strong> ${point.keyword}</p>
                <p><strong>Location:</strong> ${point.location}</p>
                <p><strong>Search Volume:</strong> ${point.volume}/month</p>
            </div>
        `);
        
        markers.push(marker);
    });
    
    // Adjust map view to show all markers
    if (rankData.length > 0) {
        const group = new L.featureGroup(markers);
        map.fitBounds(group.getBounds().pad(0.1));
    }
}

// Get color based on rank
function getRankColor(rank) {
    if (rank === 1) return '#ffd700';
    if (rank === 2) return '#c0c0c0';
    if (rank === 3) return '#cd7f32';
    if (rank <= 10) return '#4a6ee0';
    return '#e0e0e0';
}

// Update results table
function updateResultsTable() {
    const resultsBody = document.getElementById('resultsBody');
    resultsBody.innerHTML = '';
    
    rankData.forEach((result, index) => {
        const row = document.createElement('tr');
        
        // Determine rank change (simulated)
        const changes = ['up', 'down', 'same'];
        const change = changes[Math.floor(Math.random() * changes.length)];
        const changeValue = change === 'same' ? '0' : (Math.floor(Math.random() * 3) + 1);
        
        // Determine competitor
        const competitors = ['Starbucks', 'Dunkin\'', 'Local Coffee House', 'Cafe Express', 'Blue Bottle', 'Philz Coffee'];
        const competitor = competitors[Math.floor(Math.random() * competitors.length)];
        
        // Rank badge class
        let rankClass = 'rank-other';
        if (result.rank === 1) rankClass = 'rank-1';
        else if (result.rank === 2) rankClass = 'rank-2';
        else if (result.rank === 3) rankClass = 'rank-3';
        
        // Change icon and class
        let changeIcon = 'fa-minus';
        let changeClass = 'same';
        let changeText = 'No change';
        
        if (change === 'up') {
            changeIcon = 'fa-arrow-up';
            changeClass = 'up';
            changeText = `+${changeValue}`;
        } else if (change === 'down') {
            changeIcon = 'fa-arrow-down';
            changeClass = 'down';
            changeText = `-${changeValue}`;
        }
        
        row.innerHTML = `
            <td><strong>${result.keyword}</strong></td>
            <td>${result.location}</td>
            <td><span class="rank-badge ${rankClass}">#${result.rank}</span></td>
            <td class="rank-change ${changeClass}">
                <i class="fas ${changeIcon}"></i> ${changeText}
            </td>
            <td>${competitor}</td>
            <td>${result.volume}/month</td>
            <td>
                <button class="btn-small" onclick="viewDetails(${index})">
                    <i class="fas fa-eye"></i>
                </button>
            </td>
        `;
        
        resultsBody.appendChild(row);
    });
}

// Update summary statistics
function updateSummary() {
    if (rankData.length === 0) {
        document.getElementById('avgRank').textContent = '0.0';
        document.getElementById('totalKeywords').textContent = '0';
        document.getElementById('locationsTracked').textContent = '0';
        document.getElementById('improvements').textContent = '0';
        return;
    }
    
    // Calculate average rank
    const avgRank = (rankData.reduce((sum, item) => sum + item.rank, 0) / rankData.length).toFixed(1);
    document.getElementById('avgRank').textContent = avgRank;
    
    // Count unique keywords
    const uniqueKeywords = [...new Set(rankData.map(item => item.keyword))];
    document.getElementById('totalKeywords').textContent = uniqueKeywords.length;
    
    // Count locations
    const uniqueLocations = [...new Set(rankData.map(item => item.location))];
    document.getElementById('locationsTracked').textContent = uniqueLocations.length;
    
    // Simulate improvements
    const improvements = Math.floor(Math.random() * 5) + 1;
    document.getElementById('improvements').textContent = `+${improvements}`;
}

// Filter results
function filterResults() {
    const filter = document.getElementById('filterResults').value;
    const rows = document.querySelectorAll('#resultsBody tr');
    
    rows.forEach(row => {
        let showRow = true;
        
        if (filter === 'Top 3 Only') {
            const rankBadge = row.querySelector('.rank-badge');
            if (rankBadge) {
                const rank = parseInt(rankBadge.textContent.replace('#', ''));
                showRow = rank <= 3;
            }
        } else if (filter === 'Rank Improved') {
            const changeClass = row.querySelector('.rank-change').className;
            showRow = changeClass.includes('up');
        } else if (filter === 'Rank Declined') {
            const changeClass = row.querySelector('.rank-change').className;
            showRow = changeClass.includes('down');
        }
        
        row.style.display = showRow ? '' : 'none';
    });
}

// View details for a specific result
function viewDetails(index) {
    const result = rankData[index];
    alert(
        `Ranking Details:\n\n` +
        `Keyword: ${result.keyword}\n` +
        `Location: ${result.location}\n` +
        `Your Rank: #${result.rank}\n` +
        `Search Volume: ${result.volume}/month\n` +
        `Coordinates: ${result.lat.toFixed(4)}, ${result.lng.toFixed(4)}`
    );
}

// Activate demo mode
function activateDemoMode() {
    // Fill with demo data
    document.getElementById('businessName').value = "City Bistro & Coffee";
    document.getElementById('businessType').value = "Cafe & Coffee Shop";
    document.getElementById('centerLocation').value = "San Francisco, CA";
    document.getElementById('radius').value = "10";
    document.getElementById('competitors').value = "Blue Bottle Coffee\nPhilz Coffee\nSightglass Coffee\nRitual Coffee Roasters";
    
    // Clear and add demo keywords
    const keywordTags = document.getElementById('keywordTags');
    keywordTags.innerHTML = '';
    
    const demoKeywords = ['coffee shop', 'best espresso', 'breakfast cafe', 'brunch spot', 'artisan coffee'];
    demoKeywords.forEach(keyword => {
        const tag = createKeywordTag(keyword);
        keywordTags.appendChild(tag);
    });
    
    // Update map and data for San Francisco
    rankData = [...sampleData.sanFrancisco];
    currentLocation = [37.7749, -122.4194];
    
    updateMap();
    updateResultsTable();
    updateSummary();
    
    // Center map on San Francisco
    map.setView(currentLocation, 12);
    
    alert('Demo mode activated! Data updated with San Francisco example.');
}

// Export data
function exportData() {
    const data = {
        business: document.getElementById('businessName').value,
        location: document.getElementById('centerLocation').value,
        keywords: getCurrentKeywords(),
        rankData: rankData,
        exportDate: new Date().toISOString()
    };
    
    const dataStr = JSON.stringify(data, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,' + encodeURIComponent(dataStr);
    
    const exportFileDefaultName = `local-rank-data-${new Date().toISOString().slice(0,10)}.json`;
    
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    document.body.appendChild(linkElement);
    linkElement.click();
    document.body.removeChild(linkElement);
    
    alert('Data exported successfully!');
}

// Clear all data
function clearAllData() {
    if (confirm('Are you sure you want to clear all data? This cannot be undone.')) {
        document.getElementById('keywordTags').innerHTML = '';
        document.getElementById('businessName').value = '';
        document.getElementById('centerLocation').value = '';
        document.getElementById('competitors').value = '';
        
        // Clear map markers
        markers.forEach(marker => map.removeLayer(marker));
        markers = [];
        rankData = [];
        
        // Update table and summary
        updateResultsTable();
        updateSummary();
        
        alert('All data cleared.');
    }
}

// Start tracking
function startTracking() {
    if (isTrackingActive) {
        stopTracking();
        return;
    }
    
    const emailNotifications = document.getElementById('emailNotifications').checked;
    const smsNotifications = document.getElementById('smsNotifications').checked;
    const frequency = document.getElementById('trackingFrequency').value;
    
    isTrackingActive = true;
    
    // Update button
    const button = document.getElementById('startTrackingBtn');
    button.innerHTML = '<i class="fas fa-stop"></i> Stop Tracking';
    button.classList.add('btn-danger');
    button.classList.remove('btn-primary');
    
    // Start tracking interval
    trackingInterval = setInterval(() => {
        simulateRankUpdate();
    }, parseInt(frequency) * 24 * 60 * 60 * 1000 / 100); // Simulated: 100x faster for demo
    
    alert(`Tracking started!\n\nFrequency: Every ${frequency} day(s)\nEmail notifications: ${emailNotifications ? 'Enabled' : 'Disabled'}\nSMS alerts: ${smsNotifications ? 'Enabled' : 'Disabled'}`);
}

// Stop tracking
function stopTracking() {
    isTrackingActive = false;
    
    // Update button
    const button = document.getElementById('startTrackingBtn');
    button.innerHTML = '<i class="fas fa-play"></i> Start Tracking';
    button.classList.remove('btn-danger');
    button.classList.add('btn-primary');
    
    // Clear interval
    if (trackingInterval) {
        clearInterval(trackingInterval);
    }
    
    alert('Tracking stopped.');
}

// Simulate rank update (for demo purposes)
function simulateRankUpdate() {
    // Randomly update some ranks
    rankData = rankData.map(item => {
        if (Math.random() > 0.7) { // 30% chance of change
            const change = Math.random() > 0.5 ? 1 : -1;
            const newRank = Math.max(1, Math.min(10, item.rank + change));
            return { ...item, rank: newRank };
        }
        return item;
    });
    
    updateMap();
    updateResultsTable();
    updateSummary();
    
    // Show notification
    if (document.getElementById('emailNotifications').checked) {
        console.log('Email notification sent: Rankings updated');
    }
    
    alert('Rankings have been updated! Some positions may have changed.');
}

// Show loading overlay
function showLoading(message) {
    const overlay = document.getElementById('loadingOverlay');
    const messageElement = overlay.querySelector('h3');
    
    if (message) {
        messageElement.textContent = message;
    }
    
    overlay.style.display = 'flex';
    document.getElementById('progressFill').style.width = '0%';
}

// Hide loading overlay
function hideLoading() {
    const overlay = document.getElementById('loadingOverlay');
    overlay.style.display = 'none';
}

// Update next update time
function updateNextUpdateTime() {
    const nextUpdateElement = document.getElementById('nextUpdate');
    
    function updateTime() {
        const now = new Date();
        const nextUpdate = new Date(now);
        nextUpdate.setDate(nextUpdate.getDate() + 3);
        nextUpdate.setHours(9, 0, 0, 0); // Next update at 9 AM in 3 days
        
        const diff = nextUpdate - now;
        const days = Math.floor(diff / (1000 * 60 * 60 * 24));
        const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        
        nextUpdateElement.textContent = `${days} days, ${hours} hours`;
    }
    
    updateTime();
    setInterval(updateTime, 60000); // Update every minute
}

// Make functions available globally
window.viewDetails = viewDetails;