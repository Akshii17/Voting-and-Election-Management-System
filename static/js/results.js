// Election Results JavaScript functionality

// Global variables
let electionResults = {};
let charts = {};
let currentElectionId = null;
let electionsCache = [];

// Initialize page
document.addEventListener('DOMContentLoaded', async function() {
    checkAuthentication();
    await populateElectionDropdown();
    await loadElectionResults();
});

// Load election data from localStorage or use sample data
async function populateElectionDropdown() {
    const select = document.getElementById('electionSelect');
    select.innerHTML = '';
    try {
        const res = await fetch('/api/elections');
        electionsCache = await res.json();
        if (!electionsCache.length) {
            const opt = document.createElement('option');
            opt.value = '';
            opt.textContent = 'No elections available';
            select.appendChild(opt);
            return;
        }
        electionsCache.forEach(e => {
            const opt = document.createElement('option');
            opt.value = e.id;
            opt.textContent = e.title;
            select.appendChild(opt);
        });
        currentElectionId = electionsCache[0].id;
        select.value = currentElectionId;
        select.onchange = loadElectionResults;
    } catch (e) {
        const opt = document.createElement('option');
        opt.value = '';
        opt.textContent = 'Failed to load elections';
        select.appendChild(opt);
    }
}

// Save results to localStorage
function saveResults() {}

// Load and display election results
async function loadElectionResults() {
    const select = document.getElementById('electionSelect');
    currentElectionId = select.value;
    if (!currentElectionId) {
        displayCandidateTable([]);
        displayPartyBars([]);
        updateCharts({ candidates: [], parties: [] });
        return;
    }
    try {
        const res = await fetch(`/api/results/${currentElectionId}`);
        const list = await res.json();
        const election = electionsCache.find(e => String(e.id) === String(currentElectionId)) || { title: 'Election', date: '-' };
        const totalVotes = list.reduce((sum, r) => sum + (r.votes || 0), 0);
        // Update election info
        document.getElementById('electionTitle').textContent = election.title;
        document.getElementById('electionDate').textContent = election.date || '-';
        document.getElementById('totalVotes').textContent = totalVotes.toLocaleString();
        document.getElementById('eligibleVoters').textContent = '0';
        document.getElementById('turnout').textContent = '-';
        document.getElementById('candidates').textContent = list.length;

        // Table
        const ranked = [...list].sort((a,b) => (b.votes||0)-(a.votes||0)).map((c, idx) => ({
            rank: idx+1,
            name: c.name,
            party: c.party || '',
            votes: c.votes || 0,
            percentage: totalVotes ? ((c.votes||0)*100/totalVotes).toFixed(1) : 0
        }));
        displayCandidateTable(ranked);

        // Party aggregation
        const partyMap = {};
        ranked.forEach(c => { const key = c.party || 'Others'; partyMap[key] = (partyMap[key]||0) + c.votes; });
        const parties = Object.entries(partyMap).map(([name, votes]) => ({ name, votes, percentage: totalVotes ? (votes*100/totalVotes).toFixed(1) : 0, color: '#D4AF37' }));
        displayPartyBars(parties);

        updateCharts({ candidates: ranked, parties });
    } catch (e) {
        displayCandidateTable([]);
        displayPartyBars([]);
        updateCharts({ candidates: [], parties: [] });
    }
}

// Display candidate performance table
function displayCandidateTable(candidates) {
    const tbody = document.getElementById('candidateTableBody');
    
    tbody.innerHTML = candidates.map(candidate => `
        <tr>
            <td class="rank-cell">
                ${candidate.rank === 1 ? '<span class="rank-icon">🥇</span>' : ''}
                ${candidate.rank === 2 ? '<span class="rank-icon">🥈</span>' : ''}
                ${candidate.rank === 3 ? '<span class="rank-icon">🥉</span>' : ''}
                ${candidate.rank}
            </td>
            <td>${candidate.name}</td>
            <td>${candidate.party}</td>
            <td>${candidate.votes.toLocaleString()}</td>
            <td class="percentage-cell">${candidate.percentage}%</td>
        </tr>
    `).join('');
}

// Display party-wise bars
function displayPartyBars(parties) {
    const container = document.getElementById('partyBars');
    
    container.innerHTML = parties.map((party, index) => {
        const colorClass = index === 0 ? 'democratic' : index === 1 ? 'progressive' : index === 2 ? 'national' : 'other';
        return `
            <div class="party-bar-item">
                <div class="party-bar-header">
                    <span class="party-name">${party.name}</span>
                    <span class="party-votes">${party.votes.toLocaleString()} votes (${party.percentage}%)</span>
                </div>
                <div class="bar-container">
                    <div class="bar-fill ${colorClass}" style="width: ${party.percentage}%"></div>
                </div>
            </div>
        `;
    }).join('');
}

// Update charts
function updateCharts(results) {
    // Destroy existing charts
    Object.values(charts).forEach(chart => {
        if (chart) chart.destroy();
    });
    
    // Create Votes by Candidate Chart (Bar)
    const votesCtx = document.getElementById('votesChart');
    if (votesCtx) {
        charts.votes = new Chart(votesCtx, {
            type: 'bar',
            data: {
                labels: results.candidates.map(c => c.name),
                datasets: [{
                    label: 'Votes',
                    data: results.candidates.map(c => c.votes),
                    backgroundColor: '#D4AF37',
                    borderColor: '#654321',
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                plugins: {
                    legend: {
                        display: false
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                return `Votes: ${context.parsed.y.toLocaleString()}`;
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            font: {
                                family: 'Tinos'
                            },
                            callback: function(value) {
                                return value.toLocaleString();
                            }
                        },
                        grid: {
                            color: '#E8DCC4'
                        }
                    },
                    x: {
                        ticks: {
                            font: {
                                family: 'Tinos'
                            },
                            maxRotation: 45,
                            minRotation: 45
                        },
                        grid: {
                            display: false
                        }
                    }
                }
            }
        });
    }
    
    // Create Party-wise Vote Share Chart (Pie)
    const pieCtx = document.getElementById('pieChart');
    if (pieCtx) {
        charts.pie = new Chart(pieCtx, {
            type: 'pie',
            data: {
                labels: results.parties.map(p => p.name),
                datasets: [{
                    data: results.parties.map(p => p.percentage),
                    backgroundColor: results.parties.map(p => p.color),
                    borderColor: '#FFFFFF',
                    borderWidth: 2
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                plugins: {
                    legend: {
                        position: 'right',
                        labels: {
                            font: {
                                family: 'Tinos',
                                size: 11
                            },
                            padding: 10,
                            boxWidth: 15
                        }
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                const label = context.label || '';
                                const value = context.parsed || 0;
                                return `${label}: ${value}%`;
                            }
                        }
                    }
                }
            }
        });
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