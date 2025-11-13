// Elections JavaScript functionality

// Global variables
let elections = [];
let filteredElections = [];

// Remove hardcoded sample data; will load from backend
const sampleElections = [];

// Initialize page
document.addEventListener('DOMContentLoaded', async function() {
    checkAuthentication();
    await loadElections();
    updateStats();
    displayElections();
    setupEventListeners();
});

// Load elections from localStorage or use sample data
async function loadElections() {
    try {
        const res = await fetch('/api/elections');
        const data = await res.json();
        elections = data.map(e => ({
            id: e.id,
            name: e.title,
            type: 'general',
            location: '',
            startDate: e.date,
            registrationDeadline: e.date,
            totalSeats: 0,
            description: '',
            status: e.status,
            voterCount: 0,
            candidateCount: 0,
            constituencies: [],
            pollingBooths: [],
            createdDate: e.date
        }));
    } catch (e) {
        elections = [];
    }
    filteredElections = [...elections];
}

// Save elections to localStorage
function saveElections() {}

// Update statistics
function updateStats() {
    const totalElections = elections.length;
    const upcomingElections = elections.filter(election => election.status === 'upcoming').length;
    const ongoingElections = elections.filter(election => election.status === 'ongoing').length;
    const completedElections = elections.filter(election => election.status === 'completed').length;

    // Animate counters
    animateCounter('totalElections', totalElections);
    animateCounter('upcomingElections', upcomingElections);
    animateCounter('ongoingElections', ongoingElections);
    animateCounter('completedElections', completedElections);
}

// Animate counter
function animateCounter(elementId, targetValue) {
    const element = document.getElementById(elementId);
    const startValue = 0;
    const duration = 1000;
    const increment = targetValue / (duration / 16);
    
    let currentValue = startValue;
    
    const timer = setInterval(() => {
        currentValue += increment;
        if (currentValue >= targetValue) {
            currentValue = targetValue;
            clearInterval(timer);
        }
        element.textContent = Math.floor(currentValue);
    }, 16);
}

// Display elections
function displayElections() {
    const electionsGrid = document.getElementById('electionsGrid');
    
    if (filteredElections.length === 0) {
        electionsGrid.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-vote-yea"></i>
                <h3>No elections found</h3>
                <p>No elections match your current filters</p>
            </div>
        `;
        return;
    }
    
    electionsGrid.innerHTML = filteredElections.map(election => `
        <div class="election-card">
            <div class="election-header">
                <div>
                    <h3 class="election-title">${election.name}</h3>
                    <div class="election-type">${getElectionTypeName(election.type)}</div>
                </div>
                <div class="election-status status-${election.status}">
                    ${election.status.toUpperCase()}
                </div>
            </div>
            
            <div class="election-info">
                <div class="info-item">
                    <i class="fas fa-map-marker-alt"></i>
                    <span class="label">Location:</span>
                    <span class="value">${election.location || '-'}</span>
                </div>
                <div class="info-item">
                    <i class="fas fa-calendar"></i>
                    <span class="label">Date:</span>
                    <span class="value">${formatDate(election.startDate)}</span>
                </div>
                <div class="info-item">
                    <i class="fas fa-users"></i>
                    <span class="label">Voters:</span>
                    <span class="value">${(election.voterCount||0).toLocaleString()}</span>
                </div>
                <div class="info-item">
                    <i class="fas fa-user-tie"></i>
                    <span class="label">Candidates:</span>
                    <span class="value">${election.candidateCount||0}</span>
                </div>
                <div class="info-item">
                    <i class="fas fa-chair"></i>
                    <span class="label">Seats:</span>
                    <span class="value">${election.totalSeats||0}</span>
                </div>
            </div>
            
            ${election.status === 'upcoming' ? generateProgressBar(election) : ''}
            ${election.status === 'completed' && election.results ? generateResultSummary(election.results) : ''}
            
            <div class="election-actions">
                <button class="btn btn-primary" onclick="viewElectionDetails('${election.id}')">
                    <i class="fas fa-eye"></i> View Details
                </button>
                ${election.status === 'upcoming' ? `
                    <button class="btn btn-outline" onclick="openLocationModal('${election.id}')">
                        <i class="fas fa-map-marker-alt"></i> View Location
                    </button>
                ` : ''}
                ${election.status === 'completed' ? `
                    <button class="btn btn-secondary" onclick="viewResults('${election.id}')">
                        <i class="fas fa-chart-bar"></i> Results
                    </button>
                ` : ''}
            </div>
        </div>
    `).join('');
}

// Generate progress bar for upcoming elections
function generateProgressBar(election) {
    const today = new Date();
    const startDate = new Date(election.startDate);
    const regDeadline = new Date(election.registrationDeadline || election.startDate);
    const createdDate = new Date(election.createdDate || election.startDate);
    
    let progress = 0;
    let progressText = 'Registration Open';
    
    if (today < regDeadline) {
        // Registration phase
        const totalRegPeriod = regDeadline.getTime() - createdDate.getTime();
        const elapsedRegPeriod = today.getTime() - createdDate.getTime();
        progress = Math.max(0, Math.min(50, (elapsedRegPeriod / totalRegPeriod) * 50));
        progressText = 'Registration Open';
    } else if (today < startDate) {
        // Pre-election phase
        const totalPrePeriod = startDate.getTime() - regDeadline.getTime();
        const elapsedPrePeriod = today.getTime() - regDeadline.getTime();
        progress = 50 + Math.max(0, Math.min(50, (elapsedPrePeriod / totalPrePeriod) * 50));
        progressText = 'Preparing for Election';
    } else {
        progress = 100;
        progressText = 'Election Day';
    }
    
    return `
        <div class="election-progress">
            <div class="progress-label">
                <span class="progress-text">${progressText}</span>
                <span class="progress-percentage">${Math.round(progress)}%</span>
            </div>
            <div class="progress-bar">
                <div class="progress-fill" style="width: ${progress}%"></div>
            </div>
        </div>
    `;
}

// Generate result summary for completed elections
function generateResultSummary(results) {
    return `
        <div class="election-info">
            <div class="info-item">
                <i class="fas fa-trophy"></i>
                <span class="label">Winner:</span>
                <span class="value">${results.winner}</span>
            </div>
            <div class="info-item">
                <i class="fas fa-percentage"></i>
                <span class="label">Turnout:</span>
                <span class="value">${results.turnout}%</span>
            </div>
        </div>
    `;
}

// Helper functions
function getElectionTypeName(type) {
    const types = {
        'municipal': 'Municipal Corporation',
        'state': 'State Assembly',
        'national': 'Lok Sabha',
        'local': 'Local Body',
        'general': 'General'
    };
    return types[type] || type;
}

function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
    });
}

// Filter elections
function filterElections() {
    const statusFilter = document.getElementById('statusFilter').value;
    const typeFilter = document.getElementById('typeFilter').value;
    const searchTerm = document.getElementById('searchElection').value.toLowerCase();
    
    filteredElections = elections.filter(election => {
        const matchesStatus = !statusFilter || election.status === statusFilter;
        const matchesType = !typeFilter || election.type === typeFilter;
        const matchesSearch = !searchTerm || 
            election.name.toLowerCase().includes(searchTerm) ||
            election.location.toLowerCase().includes(searchTerm) ||
            election.description.toLowerCase().includes(searchTerm);
        
        return matchesStatus && matchesType && matchesSearch;
    });
    
    displayElections();
}

// Show create election form
function showCreateElectionForm() {
    document.getElementById('createElectionModal').classList.add('show');
}

// Close create modal
function closeCreateModal() {
    document.getElementById('createElectionModal').classList.remove('show');
    document.getElementById('createElectionForm').reset();
}

// Create new election
async function createElection(event) {
    event.preventDefault();
    const formData = new FormData(event.target);
    const payload = { title: formData.get('electionName'), date: formData.get('startDate'), status: 'upcoming' };
    try {
        const res = await fetch('/api/elections', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
        if (!res.ok) throw new Error('Failed');
        await loadElections();
        updateStats();
        displayElections();
        closeCreateModal();
        showNotification(`Election "${payload.title}" created successfully!`, 'success');
    } catch (e) { showNotification('Failed to create election', 'error'); }
}

// Generate unique election ID
function generateElectionId() { return ''; }

// View election details
function viewElectionDetails(electionId) {
    const election = elections.find(e => String(e.id) === String(electionId));
    if (!election) return;
    
    document.getElementById('detailsModalTitle').textContent = election.name;
    
    const content = `
        <div class="details-tabs">
            <button class="tab-button active" onclick="showTab(event, 'overview')">Overview</button>
            <button class="tab-button" onclick="showTab(event, 'voters')">Voters</button>
            <button class="tab-button" onclick="showTab(event, 'booths')">Polling Booths</button>
            <button class="tab-button" onclick="showTab(event, 'candidates')">Candidates</button>
            ${election.status === 'completed' ? '<button class="tab-button" onclick="showTab(event, \'results\')">Results</button>' : ''}
        </div>
        
        <div id="overview" class="tab-content active">
            ${generateOverviewTab(election)}
        </div>
        
        <div id="voters" class="tab-content">
            ${generateVotersTab(election)}
        </div>
        
        <div id="booths" class="tab-content">
            ${generateBoothsTab(election)}
        </div>
        
        <div id="candidates" class="tab-content">
            ${generateCandidatesTab(election)}
        </div>
        
        ${election.status === 'completed' ? `
            <div id="results" class="tab-content">
                ${generateResultsTab(election)}
            </div>
        ` : ''}
    `;
    
    document.getElementById('electionDetailsContent').innerHTML = content;
    document.getElementById('electionDetailsModal').classList.add('show');
}

// Generate overview tab content
function generateOverviewTab(election) {
    return `
        <div class="details-section">
            <h3 class="section-title">
                <i class="fas fa-info-circle"></i>
                Basic Information
            </h3>
            <div class="info-grid">
                <div class="info-item">
                    <div class="info-label">Election Type</div>
                    <div class="info-value">${getElectionTypeName(election.type)}</div>
                </div>
                <div class="info-item">
                    <div class="info-label">Location</div>
                    <div class="info-value">${election.location}</div>
                </div>
                <div class="info-item">
                    <div class="info-label">Election Date</div>
                    <div class="info-value">${formatDate(election.startDate)}</div>
                </div>
                <div class="info-item">
                    <div class="info-label">Registration Deadline</div>
                    <div class="info-value">${formatDate(election.registrationDeadline)}</div>
                </div>
                <div class="info-item">
                    <div class="info-label">Total Seats</div>
                    <div class="info-value">${election.totalSeats}</div>
                </div>
                <div class="info-item">
                    <div class="info-label">Status</div>
                    <div class="info-value">
                        <span class="election-status status-${election.status}">
                            ${election.status.toUpperCase()}
                        </span>
                    </div>
                </div>
            </div>
            ${election.description ? `
                <div style="margin-top: 1rem;">
                    <div class="info-label">Description</div>
                    <div class="info-value">${election.description}</div>
                </div>
            ` : ''}
        </div>
    `;
}

// Generate voters tab content
function generateVotersTab(election) {
    return `
        <div class="details-section">
            <h3 class="section-title">
                <i class="fas fa-users"></i>
                Voter Distribution
            </h3>
            <div class="voter-summary">
                ${election.constituencies.map(constituency => `
                    <div class="constituency-summary">
                        <div class="constituency-name">${constituency.name}</div>
                        <div class="voter-count">${constituency.voters.toLocaleString()}</div>
                        <div style="color: #654321; font-size: 0.9rem;">Registered Voters</div>
                    </div>
                `).join('')}
            </div>
            <div style="text-align: center; margin-top: 1rem; padding: 1rem; background: rgba(212, 175, 55, 0.1); border: 1px solid #D4AF37;">
                <div style="font-size: 1.5rem; font-weight: 700; color: #D4AF37;">
                    ${election.voterCount.toLocaleString()}
                </div>
                <div style="color: #654321;">Total Registered Voters</div>
            </div>
        </div>
    `;
}

// Generate booths tab content
function generateBoothsTab(election) {
    return `
        <div class="details-section">
            <h3 class="section-title">
                <i class="fas fa-building"></i>
                Polling Booths
            </h3>
            <div class="booth-grid">
                ${election.pollingBooths.map(booth => `
                    <div class="booth-card">
                        <div class="booth-name">${booth.name}</div>
                        <div class="booth-address">${booth.address}</div>
                        <div class="booth-capacity">Capacity: ${booth.capacity} voters</div>
                    </div>
                `).join('')}
            </div>
        </div>
    `;
}

// Generate candidates tab content
function generateCandidatesTab(election) {
    const containerId = `cand-list-${election.id}`;
    // Kick off async load (non-blocking)
    setTimeout(async () => {
        try {
            const res = await fetch(`/api/candidates?status=approved&election_id=${encodeURIComponent(election.id)}`);
            const list = res.ok ? await res.json() : [];
            const container = document.getElementById(containerId);
            if (!container) return;
            if (list.length === 0) {
                container.innerHTML = '<div class="empty-state"><p>No candidates found</p></div>';
                return;
            }
            container.innerHTML = list.map(c => `
                <div class="candidate-item">
                    <div class="candidate-photo" style="width: 50px; height: 50px; background: #D4AF37; border-radius: 50%; display: flex; align-items: center; justify-content: center; color: #1C1C1C; font-weight: 700;">
                        ${String(c.name).split(' ').map(n => n[0]).join('').substring(0,2)}
                    </div>
                    <div class="candidate-info">
                        <div class="candidate-name">${c.name}</div>
                        <div class="candidate-party">${c.party}</div>
                    </div>
                </div>
            `).join('');
        } catch (e) {
            const container = document.getElementById(containerId);
            if (container) container.innerHTML = '<div class="empty-state"><p>Failed to load candidates</p></div>';
        }
    }, 0);
    
    return `
        <div class="details-section">
            <h3 class="section-title">
                <i class="fas fa-user-tie"></i>
                Candidates
            </h3>
            <div id="${containerId}" class="candidate-list">
                <div class="empty-state"><p>Loading...</p></div>
            </div>
        </div>
    `;
}

// Generate results tab content
function generateResultsTab(election) {
    if (!election.results) {
        return '<div class="empty-state"><p>Results not available</p></div>';
    }
    
    return `
        <div class="details-section">
            <h3 class="section-title">
                <i class="fas fa-chart-bar"></i>
                Election Results
            </h3>
            <div class="info-grid">
                <div class="info-item">
                    <div class="info-label">Winner</div>
                    <div class="info-value">${election.results.winner}</div>
                </div>
                <div class="info-item">
                    <div class="info-label">Total Votes</div>
                    <div class="info-value">${election.results.totalVotes.toLocaleString()}</div>
                </div>
                <div class="info-item">
                    <div class="info-label">Voter Turnout</div>
                    <div class="info-value">${election.results.turnout}%</div>
                </div>
            </div>
            
            <h4 style="margin: 1.5rem 0 1rem 0; color: #1C1C1C;">Seat Distribution</h4>
            <div class="party-results">
                ${Object.entries(election.results.seatsWon).map(([party, seats]) => `
                    <div style="display: flex; justify-content: space-between; padding: 0.5rem 1rem; background: rgba(212, 175, 55, 0.05); margin-bottom: 0.5rem; border: 1px solid #D4AF37;">
                        <span style="font-weight: 600; color: #1C1C1C;">${party}</span>
                        <span style="color: #D4AF37; font-weight: 700;">${seats} seats</span>
                    </div>
                `).join('')}
            </div>
        </div>
    `;
}

// Show tab content
function showTab(event, tabName) {
    // Hide all tab contents
    const tabContents = document.querySelectorAll('.tab-content');
    tabContents.forEach(content => content.classList.remove('active'));
    
    // Remove active class from all tab buttons
    const tabButtons = document.querySelectorAll('.tab-button');
    tabButtons.forEach(button => button.classList.remove('active'));
    
    // Show selected tab content
    document.getElementById(tabName).classList.add('active');
    
    // Add active class to clicked button
    event.target.classList.add('active');
}

// Close details modal
function closeDetailsModal() {
    document.getElementById('electionDetailsModal').classList.remove('show');
}

// Edit election
function editElection(electionId) {
    showNotification('Edit functionality would open election editing form', 'info');
}

// View results
function viewResults(electionId) {
    window.open('results.html', '_blank');
}

// Export election data
function exportElectionData() {
    const csvContent = convertElectionsToCSV(elections);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    
    if (link.download !== undefined) {
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', 'elections_data.csv');
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }
    
    showNotification('Elections data exported successfully!', 'success');
}

// Convert elections to CSV
function convertElectionsToCSV(data) {
    const headers = ['ID', 'Name', 'Type', 'Location', 'Start Date', 'Total Seats', 'Voters', 'Candidates', 'Status'];
    const csvRows = [headers.join(',')];
    
    data.forEach(election => {
        const row = [
            election.id,
            `"${election.name}"`,
            election.type,
            `"${election.location}"`,
            election.startDate,
            election.totalSeats,
            election.voterCount,
            election.candidateCount,
            election.status
        ];
        csvRows.push(row.join(','));
    });
    
    return csvRows.join('\n');
}

// Show archive
function showArchive() {
    showNotification('Archive functionality would show historical elections', 'info');
}

// Setup event listeners
function setupEventListeners() {
    // Modal close on outside click
    document.getElementById('createElectionModal').addEventListener('click', function(e) {
        if (e.target === this) {
            closeCreateModal();
        }
    });
    
    document.getElementById('electionDetailsModal').addEventListener('click', function(e) {
        if (e.target === this) {
            closeDetailsModal();
        }
    });
    
    // Form validation
    const form = document.getElementById('createElectionForm');
    const inputs = form.querySelectorAll('input[required], select[required]');
    
    inputs.forEach(input => {
        input.addEventListener('blur', function() {
            if (!this.value.trim()) {
                this.style.borderColor = '#dc3545';
            } else {
                this.style.borderColor = '#28a745';
            }
        });
    });
}

// Shared functions
function toggleSidebar() {
    document.getElementById('sidebar').classList.toggle('open');
}

function logout() {
    if (confirm('Are you sure you want to logout?')) {
        localStorage.removeItem('userSession');
        showNotification('Logged out successfully!', 'success');
        setTimeout(() => {
            window.location.href = '/';  // Redirect to Flask login page
        }, 1000);
    }
}

function checkAuthentication() {
    const userSession = localStorage.getItem('userSession');
    if (!userSession) {
        // Create a default session for demo purposes
        const defaultSession = {
            username: 'Admin User',
            userType: 'admin',
            loginTime: new Date().toISOString()
        };
        localStorage.setItem('userSession', JSON.stringify(defaultSession));
        return true;
    }
    return true;
}

function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.textContent = message;
    
    document.body.appendChild(notification);
    
    setTimeout(() => notification.classList.add('show'), 100);
    
    setTimeout(() => {
        notification.classList.remove('show');
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 300);
    }, 5000);
}

// Polling booth is fetched from backend

let selectedElectionForLocation = null;

// Open location modal
function openLocationModal(electionId) {
    selectedElectionForLocation = electionId;
    document.getElementById('locationModal').classList.add('show');
    
    // Reset the form
    document.getElementById('voterIdInput').value = '';
    document.getElementById('locationResult').style.display = 'none';
    document.getElementById('locationError').style.display = 'none';
}

// Close location modal
function closeLocationModal() {
    document.getElementById('locationModal').classList.remove('show');
    selectedElectionForLocation = null;
}

// Search for polling booth
async function searchPollingBooth() {
    const voterId = document.getElementById('voterIdInput').value.trim().toUpperCase();
    
    if (!voterId) {
        showNotification('Please enter your Voter ID', 'error');
        return;
    }
    
    try {
        const res = await fetch(`/api/voters/${encodeURIComponent(voterId)}/booth`);
        if (!res.ok) throw new Error('not found');
        const voter = await res.json();
        document.getElementById('displayVoterId').textContent = voter.voter_identifier || voterId;
        document.getElementById('displayVoterName').textContent = voter.name || '';
        document.getElementById('displayPollingBooth').textContent = voter.polling_booth || 'Not assigned';
        document.getElementById('locationResult').style.display = 'block';
        document.getElementById('locationError').style.display = 'none';
    } catch (e) {
        document.getElementById('locationResult').style.display = 'none';
        document.getElementById('locationError').style.display = 'block';
    }
}

// Setup location modal event listeners
document.addEventListener('DOMContentLoaded', function() {
    // Close modal on outside click
    const locationModal = document.getElementById('locationModal');
    if (locationModal) {
        locationModal.addEventListener('click', function(e) {
            if (e.target === this) {
                closeLocationModal();
            }
        });
    }
    
    // Allow Enter key to search
    const voterIdInput = document.getElementById('voterIdInput');
    if (voterIdInput) {
        voterIdInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                searchPollingBooth();
            }
        });
    }
});