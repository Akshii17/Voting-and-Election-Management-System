// Admin Results JavaScript

let elections = [];

let selectedElection = null;
let candidateEntryCount = 0;
let candidateEntries = [];

// Initialize page
document.addEventListener('DOMContentLoaded', async function() {
    checkAuthentication();
    await loadElections();
    populateElections();
});

async function loadElections() {
    try {
        const res = await fetch('/api/elections');
        const data = await res.json();
        elections = data;
    } catch (e) { elections = []; }
}

// Populate elections dropdown
function populateElections() {
    const select = document.getElementById('electionSelect');
    
    elections.forEach(election => {
        const option = document.createElement('option');
        option.value = election.id;
        option.textContent = `${election.title}`;
        select.appendChild(option);
    });
}

// Load election data
function loadElectionData() {
    const electionId = document.getElementById('electionSelect').value;
    
    if (!electionId) {
        document.getElementById('resultsEntrySection').style.display = 'none';
        return;
    }
    
    selectedElection = elections.find(e => String(e.id) === String(electionId));
    if (!selectedElection) return;
    
    // Show results entry section
    document.getElementById('resultsEntrySection').style.display = 'block';
    document.getElementById('selectedElectionTitle').textContent = selectedElection.title;
    
    // Reset entries
    candidateEntries = [];
    candidateEntryCount = 0;
    document.getElementById('candidateEntries').innerHTML = '';
    
    // Load candidates for election
    loadCandidatesForElection(selectedElection.id);
    
    updateSummary();
}

async function loadCandidatesForElection(electionId) {
    try {
        const res = await fetch(`/api/candidates?election_id=${electionId}&status=approved`);
        const candidates = await res.json();
        selectedElection.candidates = candidates;
        document.getElementById('candidateEntries').innerHTML = '';
        candidateEntries = [];
        candidateEntryCount = 0;
        addCandidateEntry();
    } catch (e) {
        selectedElection.candidates = [];
    }
}

// Add candidate entry
function addCandidateEntry() {
    candidateEntryCount++;
    
    const container = document.getElementById('candidateEntries');
    const entry = document.createElement('div');
    entry.className = 'candidate-entry';
    entry.id = `entry-${candidateEntryCount}`;
    
    entry.innerHTML = `
        <div class="entry-header">
            <span class="entry-number">Candidate ${candidateEntryCount}</span>
            ${candidateEntryCount > 1 ? `<button class="remove-entry-btn" onclick="removeEntry(${candidateEntryCount})">
                <i class="fas fa-times"></i> Remove
            </button>` : ''}
        </div>
        
        <div class="form-row">
            <div class="form-group">
                <label class="form-label">Select Candidate *</label>
                <select class="form-select candidate-select" data-entry="${candidateEntryCount}" required>
                    <option value="">-- Select Candidate --</option>
                    ${ (selectedElection.candidates||[]).map(c => 
                        `<option value="${c.id}">${c.name}</option>`
                    ).join('')}
                </select>
            </div>
            <div class="form-group">
                <label class="form-label">Vote Count *</label>
                <input type="number" class="form-input vote-input" data-entry="${candidateEntryCount}" 
                       min="0" placeholder="Enter vote count" required 
                       oninput="updateSummary()">
            </div>
        </div>
    `;
    
    container.appendChild(entry);
    
    candidateEntries.push({
        id: candidateEntryCount,
        candidateId: '',
        votes: 0
    });
    
    updateSummary();
}

// Remove candidate entry
function removeEntry(entryId) {
    const entry = document.getElementById(`entry-${entryId}`);
    if (entry) {
        entry.remove();
        candidateEntries = candidateEntries.filter(e => e.id !== entryId);
        
        // Renumber remaining entries
        const remainingEntries = document.querySelectorAll('.candidate-entry');
        remainingEntries.forEach((entry, index) => {
            const number = entry.querySelector('.entry-number');
            if (number) {
                number.textContent = `Candidate ${index + 1}`;
            }
        });
        
        updateSummary();
    }
}

// Update summary
function updateSummary() {
    const voteInputs = document.querySelectorAll('.vote-input');
    let totalVotes = 0;
    
    voteInputs.forEach(input => {
        const value = parseInt(input.value) || 0;
        totalVotes += value;
    });
    
    const candidateSelects = document.querySelectorAll('.candidate-select');
    let selectedCandidates = 0;
    
    candidateSelects.forEach(select => {
        if (select.value) {
            selectedCandidates++;
        }
    });
    
    document.getElementById('totalVotesDisplay').textContent = totalVotes;
    document.getElementById('totalCandidatesDisplay').textContent = selectedCandidates;
}

// Save results
function saveResults() {
    if (!validateForm()) {
        showNotification('Please fill all required fields', 'error');
        return;
    }
    
    const results = collectResults();
    
    fetch(`/api/results/${selectedElection.id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ results: results.results.map(r => ({ candidate_id: r.candidateId, votes: r.votes })) })
    })
    .then(res => {
        if (!res.ok) throw new Error('Failed');
        showNotification('Results saved successfully!', 'success');
    })
    .catch(() => showNotification('Failed to save results', 'error'));
}

// Publish results
function publishResults() {
    if (!validateForm()) {
        showNotification('Please fill all required fields before publishing', 'error');
        return;
    }
    
    if (confirm('Are you sure you want to publish these results? This action cannot be undone.')) {
        const results = collectResults();
        fetch(`/api/results/${selectedElection.id}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ results: results.results.map(r => ({ candidate_id: r.candidateId, votes: r.votes })) })
        })
        .then(res => {
            if (!res.ok) throw new Error('Failed');
            showNotification('Results published successfully!', 'success');
        })
        .catch(() => showNotification('Failed to publish results', 'error'));
    }
}

// Reset form
function resetForm() {
    if (confirm('Are you sure you want to reset the form? All unsaved data will be lost.')) {
        loadElectionData();
    }
}

// Validate form
function validateForm() {
    const candidateSelects = document.querySelectorAll('.candidate-select');
    const voteInputs = document.querySelectorAll('.vote-input');
    
    let valid = true;
    const selectedCandidates = new Set();
    
    candidateSelects.forEach((select, index) => {
        if (!select.value) {
            valid = false;
            return;
        }
        
        // Check for duplicate candidates
        if (selectedCandidates.has(select.value)) {
            showNotification('Duplicate candidates are not allowed', 'error');
            valid = false;
            return;
        }
        
        selectedCandidates.add(select.value);
        
        const voteInput = voteInputs[index];
        if (!voteInput.value || parseInt(voteInput.value) < 0) {
            valid = false;
        }
    });
    
    return valid;
}

// Collect results
function collectResults() {
    const candidateSelects = document.querySelectorAll('.candidate-select');
    const voteInputs = document.querySelectorAll('.vote-input');
    
    const results = [];
    
    candidateSelects.forEach((select, index) => {
        if (select.value) {
            const candidate = selectedElection.candidates.find(c => c.id === select.value);
            results.push({
                candidateId: select.value,
                candidateName: candidate.name,
                votes: parseInt(voteInputs[index].value) || 0
            });
        }
    });
    
    return {
        electionId: selectedElection.id,
        electionTitle: selectedElection.title,
        results: results,
        totalVotes: results.reduce((sum, r) => sum + r.votes, 0),
        timestamp: new Date().toISOString()
    };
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
