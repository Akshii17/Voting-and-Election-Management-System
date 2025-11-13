// Admin Approvals JavaScript

let pendingVoters = [];
let pendingCandidates = [];
let allApprovedVoters = [];
let filteredVoters = [];

// Initialize page
document.addEventListener('DOMContentLoaded', async function() {
    checkAuthentication();
    await refreshData();
    updateStats();
});

async function refreshData() {
    try {
        const pv = await fetch('/api/voters/pending');
        pendingVoters = await pv.json();
    } catch (e) { pendingVoters = []; }
    try {
        const pc = await fetch('/api/candidates/pending');
        pendingCandidates = await pc.json();
    } catch (e) { pendingCandidates = []; }
    try {
        const av = await fetch('/api/voters/approved');
        allApprovedVoters = await av.json();
        filteredVoters = [...allApprovedVoters];
    } catch (e) { allApprovedVoters = []; filteredVoters = []; }
}

// Update statistics
function updateStats() {
    document.getElementById('pendingVoters').textContent = pendingVoters.length;
    document.getElementById('pendingCandidates').textContent = pendingCandidates.length;
    const approvedTodayEl = document.getElementById('approvedToday');
    if (approvedTodayEl) approvedTodayEl.textContent = String(allApprovedVoters.length);
}

// Show voter approvals
function showVoterApprovals() {
    document.querySelector('.section-box').style.display = 'none';
    document.getElementById('voterApprovalsSection').style.display = 'block';
    
    const container = document.getElementById('voterApprovalsList');
    container.innerHTML = '';
    
    if (!pendingVoters || pendingVoters.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-check-circle"></i>
                <p>No pending voter approvals</p>
            </div>
        `;
        return;
    }
    
    pendingVoters.forEach(voter => {
        const card = document.createElement('div');
        card.className = 'approval-card';
        card.innerHTML = `
            <div class="approval-header">
                <div class="approval-info">
                    <h3>${voter.name}</h3>
                    <p>Voter Registration</p>
                </div>
                <div class="approval-id">ID: ${voter.voter_identifier}</div>
            </div>
            
            <div class="approval-details">
                <div class="detail-row">
                    <div class="detail-label">Status:</div>
                    <div class="detail-value">${voter.status}</div>
                </div>
            </div>
            
            <div class="approval-actions">
                <button class="btn-approve" onclick="approveVoter('${voter.id}')">
                    <i class="fas fa-check"></i> Approve
                </button>
                <button class="btn-reject" onclick="rejectVoter('${voter.id}')">
                    <i class="fas fa-times"></i> Reject
                </button>
                <button class="btn-view" onclick="viewVoterDetails('${voter.id}')">
                    <i class="fas fa-eye"></i> View Details
                </button>
            </div>
        `;
        container.appendChild(card);
    });
}

// Show candidate approvals
function showCandidateApprovals() {
    document.querySelector('.section-box').style.display = 'none';
    document.getElementById('candidateApprovalsSection').style.display = 'block';
    
    const container = document.getElementById('candidateApprovalsList');
    container.innerHTML = '';
    
    if (!pendingCandidates || pendingCandidates.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-check-circle"></i>
                <p>No pending candidate approvals</p>
            </div>
        `;
        return;
    }
    
    pendingCandidates.forEach(candidate => {
        const card = document.createElement('div');
        card.className = 'approval-card';
        card.innerHTML = `
            <div class="approval-header">
                <div class="approval-info">
                    <h3>${candidate.name}</h3>
                    <p>Candidate Application</p>
                </div>
                <div class="approval-id">ID: ${candidate.id}</div>
            </div>
            
            <div class="approval-details">
                <div class="detail-row">
                    <div class="detail-label">Party:</div>
                    <div class="detail-value">${candidate.party}</div>
                </div>
                <div class="detail-row">
                    <div class="detail-label">Symbol:</div>
                    <div class="detail-value">${candidate.symbol || ''}</div>
                </div>
            </div>
            
            <div class="approval-actions">
                <button class="btn-approve" onclick="approveCandidate('${candidate.id}')">
                    <i class="fas fa-check"></i> Approve
                </button>
                <button class="btn-reject" onclick="rejectCandidate('${candidate.id}')">
                    <i class="fas fa-times"></i> Reject
                </button>
                <button class="btn-view" onclick="viewCandidateDetails('${candidate.id}')">
                    <i class="fas fa-eye"></i> View Details
                </button>
            </div>
        `;
        container.appendChild(card);
    });
}
// Show voters list modal
function showVotersList() {
    document.getElementById('votersListModal').classList.add('show');
    populateVotersList();
}

// Close voters list modal
function closeVotersListModal() {
    document.getElementById('votersListModal').classList.remove('show');
}

// Populate voters list
function populateVotersList() {
    const tbody = document.getElementById('votersListBody');
    tbody.innerHTML = '';
    
    filteredVoters.forEach(voter => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${voter.voter_identifier}</td>
            <td>${voter.name}</td>
            <td>${voter.polling_booth || '-'}</td>
        `;
        tbody.appendChild(row);
    });
}

// Filter voters list
function filterVotersList() {
    filteredVoters = [...allApprovedVoters];
    populateVotersList();
}

// Download voters list
function downloadVotersList() {
    let csv = 'Voter ID,Name,Constituency\n';
    
    filteredVoters.forEach(voter => {
        csv += `${voter.id},"${voter.name}","${voter.constituencyName}"\n`;
    });
    
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'voters-list.csv';
    a.click();
    window.URL.revokeObjectURL(url);
    
    showNotification('Voters list downloaded successfully!', 'success');
}

// Back to options
function backToOptions() {
    document.querySelector('.section-box').style.display = 'block';
    document.getElementById('voterApprovalsSection').style.display = 'none';
    document.getElementById('candidateApprovalsSection').style.display = 'none';
}

// Approve voter
async function approveVoter(id) {
    if (!confirm('Are you sure you want to approve this voter?')) return;
    try {
        await fetch(`/api/voters/approve/${id}`, { method: 'POST' });
        await refreshData();
        updateStats();
        showVoterApprovals();
        showNotification('Voter approved successfully!', 'success');
    } catch (e) { showNotification('Failed to approve voter', 'error'); }
}

// Reject voter
function rejectVoter(id) {
    showNotification('Rejection flow not implemented', 'info');
}

// Approve candidate
async function approveCandidate(id) {
    if (!confirm('Are you sure you want to approve this candidate?')) return;
    try {
        await fetch(`/api/candidates/approve/${id}`, { method: 'POST' });
        await refreshData();
        updateStats();
        showCandidateApprovals();
        showNotification('Candidate approved successfully!', 'success');
    } catch (e) { showNotification('Failed to approve candidate', 'error'); }
}

// Reject candidate
function rejectCandidate(id) {
    showNotification('Rejection flow not implemented', 'info');
}

// View details functions
function viewVoterDetails(id) {
    const voter = pendingVoters.find(v => String(v.id) === String(id));
    if (voter) {
        alert(`Voter Details\n\nName: ${voter.name}\nVoter ID: ${voter.voter_identifier}\nStatus: ${voter.status}`);
    }
}

function viewCandidateDetails(id) {
    const candidate = pendingCandidates.find(c => String(c.id) === String(id));
    if (candidate) {
        alert(`Candidate Details\n\nName: ${candidate.name}\nParty: ${candidate.party}`);
    }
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
            window.location.href = '/index';
        }, 1000);
    }
}

function checkAuthentication() {
    const userSession = localStorage.getItem('userSession');
    if (!userSession) {
        const defaultSession = {
            username: 'Admin User',
            userType: 'admin',
            loginTime: new Date().toISOString()
        };
        localStorage.setItem('userSession', JSON.stringify(defaultSession));
    } else {
        const session = JSON.parse(userSession);
        document.getElementById('adminName').textContent = session.username || 'Admin User';
    }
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
    }, 3000);
}

