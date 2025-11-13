// Know Your Candidate JavaScript functionality

// Global variables
let candidates = [];
let filteredCandidates = [];
let currentView = 'grid';

// Initialize page
document.addEventListener('DOMContentLoaded', async function() {
    checkAuthentication();
    loadElectionsDropdown();
    await loadCandidates();
    updateStats();
    displayCandidates();
});

// Load candidates from backend
async function loadCandidates() {
    try {
        const electionFilterValue = document.getElementById('electionFilter')?.value || '';
        let url = '/api/candidates?status=approved';
        if (electionFilterValue && electionFilterValue.startsWith('id:')) {
            const id = electionFilterValue.split(':')[1];
            url += `&election_id=${encodeURIComponent(id)}`;
        }
        const res = await fetch(url);
        const data = await res.json();
        // Normalize to expected minimal fields
        candidates = data.map(c => ({
            id: c.id,
            name: c.name,
            party: c.party,
            symbol: c.symbol || '-',
            election_id: c.election_id,
            status: c.status || 'approved'
        }));
    } catch (e) {
        candidates = [];
    }
    filteredCandidates = [...candidates];
}

// Update statistics
function updateStats() {
    const totalCandidates = candidates.length;
    const approvedCandidates = candidates.filter(c => c.status === 'approved').length;
    const pendingCandidates = candidates.filter(c => c.status === 'pending').length;
    const constituencies = 0;

    animateCounter('totalCandidates', totalCandidates);
    animateCounter('approvedCandidates', approvedCandidates);
    animateCounter('pendingCandidates', pendingCandidates);
    animateCounter('constituencies', constituencies);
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

// Display candidates
function displayCandidates() {
    const grid = document.getElementById('candidatesGrid');
    
    if (filteredCandidates.length === 0) {
        grid.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-user-slash"></i>
                <h3>No candidates found</h3>
                <p>No candidates match your current filters</p>
            </div>
        `;
        return;
    }
    
    grid.className = `candidates-grid ${currentView === 'list' ? 'list-view' : ''}`;
    
    grid.innerHTML = filteredCandidates.map(candidate => `
        <div class="candidate-card">
            <div class="status-badge status-${candidate.status}">
                ${candidate.status.toUpperCase()}
            </div>
            
            <div class="candidate-header">
                <div class="candidate-photo">
                    ${getInitials(candidate.name)}
                </div>
                <div class="candidate-basic-info">
                    <h3 class="candidate-name">${candidate.name}</h3>
                    <div class="candidate-party">${getPartyFullName(candidate.party)}</div>
                    <div class="candidate-constituency" style="visibility:hidden;height:0"></div>
                </div>
            </div>
            
            <div class="candidate-info-section">
                <div class="info-row">
                    <i class="fas fa-flag"></i>
                    <span class="info-label">Symbol:</span>
                    <span class="info-value">${candidate.symbol || '-'}</span>
                </div>
            </div>
            
            <div class="candidate-quick-stats"></div>
            
            <div class="candidate-actions">
                <button class="btn btn-primary" onclick="viewCandidateDetails('${candidate.id}')">
                    <i class="fas fa-eye"></i> View Details
                </button>
                <button class="btn btn-outline" onclick="compareCandidate('${candidate.id}')">
                    <i class="fas fa-balance-scale"></i> Compare
                </button>
            </div>
        </div>
    `).join('');
}

// Get initials from name
function getInitials(name) {
    return name.split(' ').map(n => n[0]).join('').substring(0, 2);
}

// Get full party name
function getPartyFullName(abbreviation) {
    const parties = {
        'BJP': 'Bharatiya Janata Party (BJP)',
        'INC': 'Indian National Congress (INC)',
        'AAP': 'Aam Aadmi Party (AAP)',
        'SS': 'Shiv Sena',
        'NCP': 'Nationalist Congress Party (NCP)',
        'IND': 'Independent'
    };
    return parties[abbreviation] || abbreviation;
}

// Format currency
function formatCurrency(amount) { return amount; }

// Filter candidates
async function filterCandidates() {
    const electionFilter = document.getElementById('electionFilter').value;
    const partyFilter = document.getElementById('partyFilter').value;
    const searchTerm = document.getElementById('searchCandidate').value.toLowerCase();
    
    await loadCandidates();
    
    filteredCandidates = candidates.filter(candidate => {
        const matchesParty = !partyFilter || candidate.party === partyFilter;
        const matchesSearch = !searchTerm || candidate.name.toLowerCase().includes(searchTerm);
        return matchesParty && matchesSearch;
    });
    
    displayCandidates();
}

// Reset filters
function resetFilters() {
    document.getElementById('electionFilter').value = '';
    document.getElementById('constituencyFilter').value = '';
    document.getElementById('partyFilter').value = '';
    document.getElementById('searchCandidate').value = '';
    loadCandidates().then(() => { filteredCandidates = [...candidates]; displayCandidates(); });
    showNotification('Filters reset successfully', 'success');
}

// Load elections from backend and populate dropdown
async function loadElectionsDropdown() {
    const select = document.getElementById('electionFilter');
    if (!select) return;
    try {
        const res = await fetch('/api/elections');
        if (!res.ok) throw new Error('Failed to load elections');
        const elections = await res.json();
        // Remove previously injected dynamic options to avoid duplicates
        [...select.querySelectorAll('option[data-dynamic="1"]').values()].forEach(o => o.remove());
        elections.forEach(e => {
            const opt = document.createElement('option');
            opt.value = `id:${e.id}`; // prefix to avoid clashing with legacy sample values
            opt.textContent = e.title;
            opt.setAttribute('data-dynamic', '1');
            select.appendChild(opt);
        });
    } catch (err) {
        console.error(err);
    }
}

// Set view mode
function setView(view) {
    currentView = view;
    
    document.getElementById('gridViewBtn').classList.toggle('active', view === 'grid');
    document.getElementById('listViewBtn').classList.toggle('active', view === 'list');
    
    displayCandidates();
}

// View candidate details
function viewCandidateDetails(candidateId) {
    const candidate = candidates.find(c => String(c.id) === String(candidateId));
    if (!candidate) return;
    
    const modalContent = `
        <div class="candidate-details-container">
            <div class="details-header">
                <div class="details-photo">${getInitials(candidate.name)}</div>
                <div class="details-basic">
                    <h2 class="details-name">${candidate.name}</h2>
                    <div class="details-party">${getPartyFullName(candidate.party)}</div>
                    <div style="margin-top: 1rem;">
                        <span class="status-badge status-${candidate.status}">${candidate.status.toUpperCase()}</span>
                    </div>
                </div>
            </div>
            <div class="details-section">
                <h3 class="section-title"><i class="fas fa-user"></i> Candidate Information</h3>
                <div class="details-grid">
                    <div class="detail-item">
                        <div class="detail-label">Party</div>
                        <div class="detail-value">${getPartyFullName(candidate.party)}</div>
                    </div>
                    <div class="detail-item">
                        <div class="detail-label">Symbol</div>
                        <div class="detail-value">${candidate.symbol || '-'}</div>
                    </div>
                    <div class="detail-item">
                        <div class="detail-label">Election ID</div>
                        <div class="detail-value">${candidate.election_id}</div>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    document.getElementById('candidateDetailsContent').innerHTML = modalContent;
    document.getElementById('candidateModal').classList.add('show');
}

// Close modal
function closeModal() {
    document.getElementById('candidateModal').classList.remove('show');
}

// Compare candidate
function compareCandidate(candidateId) {
    showNotification('Candidate comparison feature coming soon!', 'info');
}

// Export candidates
function exportCandidates() {
    const csvContent = convertCandidatesToCSV(filteredCandidates);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    
    if (link.download !== undefined) {
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', 'candidates_data.csv');
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }
    
    showNotification('Candidates data exported successfully!', 'success');
}

// Convert candidates to CSV
function convertCandidatesToCSV(data) {
    const headers = ['ID', 'Name', 'Party', 'Constituency', 'Age', 'Education', 'Occupation', 'Total Assets', 'Criminal Records', 'Status'];
    const csvRows = [headers.join(',')];
    
    data.forEach(candidate => {
        const row = [
            candidate.id,
            `"${candidate.name}"`,
            candidate.party,
            `"${candidate.constituency}"`,
            candidate.age,
            `"${candidate.education[0].degree}"`,
            `"${candidate.occupation}"`,
            candidate.assets.total,
            candidate.criminalRecords.length,
            candidate.status
        ];
        csvRows.push(row.join(','));
    });
    
    return csvRows.join('\n');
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

// Close modal on outside click
document.addEventListener('click', function(e) {
    const modal = document.getElementById('candidateModal');
    if (e.target === modal) {
        closeModal();
    }
});