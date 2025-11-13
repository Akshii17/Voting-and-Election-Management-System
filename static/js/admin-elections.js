// Admin Elections JavaScript

let elections = [];

let voters = [];

let selectedElectionId = null;

// Initialize page
document.addEventListener('DOMContentLoaded', async function() {
    checkAuthentication();
    await loadElections();
    displayElections();
});

async function loadElections() {
    try {
        const res = await fetch('/api/elections');
        elections = await res.json();
    } catch (e) { elections = []; }
}

// Display elections sorted by date
function displayElections() {
    const container = document.getElementById('electionsList');
    container.innerHTML = '';
    
    // Sort elections by date (earliest first)
    const sortedElections = [...elections].sort((a, b) => new Date(a.date) - new Date(b.date));
    
    sortedElections.forEach(election => {
        const card = document.createElement('div');
        card.className = 'election-card';
        
        const statusClass = election.status === 'upcoming' ? 'status-upcoming' : 
                           election.status === 'ongoing' ? 'status-ongoing' : 'status-completed';
        
        card.innerHTML = `
            <div class="election-header">
                <div class="election-info">
                    <h3>${election.title}</h3>
                    <p>${election.type || 'General'} Election</p>
                </div>
                <span class="election-status ${statusClass}">${election.status}</span>
            </div>
            
            <div class="election-details">
                <div class="detail-row">
                    <div class="detail-label">Date:</div>
                    <div class="detail-value">${formatDate(election.date)}</div>
                </div>
                
            </div>
            
            <div class="election-actions">
                <button class="btn-edit" onclick="editElection('${election.id}')">
                    <i class="fas fa-edit"></i> Edit
                </button>
                <button class="btn-edit" onclick="assignPollBooth('${election.id}')">
                    <i class="fas fa-map-marker-alt"></i> Assign Poll Booth
                </button>
                <button class="btn-delete" onclick="deleteElection('${election.id}')">
                    <i class="fas fa-trash"></i> Delete
                </button>
            </div>
        `;
        
        container.appendChild(card);
    });
}

// Format date
function formatDate(dateString) {
    const date = new Date(dateString);
    const options = { year: 'numeric', month: 'long', day: 'numeric' };
    return date.toLocaleDateString('en-IN', options);
}

// Show add election form
function showAddElectionForm() {
    document.getElementById('addElectionModal').classList.add('show');
}

// Close add election modal
function closeAddElectionModal() {
    document.getElementById('addElectionModal').classList.remove('show');
    document.getElementById('addElectionForm').reset();
}

// Submit add election
function submitAddElection(event) {
    event.preventDefault();
    const title = document.getElementById('electionTitle').value;
    const date = document.getElementById('electionDate').value;
    fetch('/api/elections', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, date })
    })
    .then(async res => { if (!res.ok) throw new Error('Failed'); return res.json(); })
    .then(async () => { await loadElections(); displayElections(); closeAddElectionModal(); showNotification('Election created successfully!', 'success'); })
    .catch(() => showNotification('Failed to create election', 'error'));
}

// Edit election
function editElection(id) {
    const election = elections.find(e => String(e.id) === String(id));
    if (election) {
        alert(`Edit Election:\n\nTitle: ${election.title}\nType: ${election.type}\nDate: ${election.date}\n\nEdit functionality would open a form to modify these details.`);
    }
}

// Assign poll booth
function assignPollBooth(id) {
    const election = elections.find(e => String(e.id) === String(id));
    if (!election) return;
    
    selectedElectionId = election.id;
    document.getElementById('selectedElectionName').textContent = election.title;
    
    const tbody = document.getElementById('boothAssignmentBody');
    tbody.innerHTML = '';
    
    fetch('/api/voters/approved')
      .then(res => res.json())
      .then(list => {
        voters = list;
        list.forEach(voter => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${voter.voter_identifier}</td>
                <td>${voter.name}</td>
                <td>
                    <input type="text" value="${voter.polling_booth || ''}" 
                           data-voter-id="${voter.voter_identifier}" 
                           placeholder="Enter poll booth location">
                </td>
            `;
            tbody.appendChild(row);
        });
      })
      .catch(() => { tbody.innerHTML = '<tr><td colspan="3">Failed to load voters</td></tr>'; });
    
    document.getElementById('assignBoothModal').classList.add('show');
}

// Close assign booth modal
function closeAssignBoothModal() {
    document.getElementById('assignBoothModal').classList.remove('show');
    selectedElectionId = null;
}

// Save booth assignments
function saveBoothAssignments() {
    const inputs = document.querySelectorAll('#boothAssignmentBody input[type="text"]');
    const requests = [];
    inputs.forEach(input => {
        const voterId = input.getAttribute('data-voter-id');
        const boothValue = input.value.trim();
        if (boothValue) {
            requests.push(fetch('/api/voters/assign-booth', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ voter_identifier: voterId, polling_booth: boothValue })
            }));
        }
    });
    Promise.allSettled(requests).then(() => {
        showNotification('Poll booth assignments saved successfully!', 'success');
        closeAssignBoothModal();
    });
}

// Delete election
function deleteElection(id) {
    const electionId = Number(id);
    if (!confirm('Are you sure you want to delete this election?')) {
        return;
    }

    fetch(`/api/elections/${electionId}`, {
        method: 'DELETE'
    })
    .then(async res => {
        let data = {};
        try { data = await res.json(); } catch (_) {}
        if (!res.ok) {
            throw new Error(data.error || 'Failed to delete election');
        }
        await loadElections();
        displayElections();
        showNotification('Election deleted successfully!', 'success');
    })
    .catch((error) => {
        const errorMsg = error.message || 'Failed to delete election';
        showNotification(errorMsg, 'error');
        console.error('Delete election error:', error);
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
