// Admin Dashboard JavaScript

// Sample data
const sampleActivities = [
    {
        icon: 'fa-user-check',
        title: 'New Voter Registration',
        description: 'Ramesh Kumar submitted voter registration',
        time: '2 minutes ago'
    },
    {
        icon: 'fa-user-tie',
        title: 'Candidate Application',
        description: 'Priya Sharma applied for candidate registration',
        time: '15 minutes ago'
    },
    {
        icon: 'fa-calendar-plus',
        title: 'Election Created',
        description: 'Karnataka Municipal Elections 2025 was created',
        time: '1 hour ago'
    },
    {
        icon: 'fa-check-circle',
        title: 'Approval Completed',
        description: 'Approved 15 voter registrations',
        time: '2 hours ago'
    },
    {
        icon: 'fa-chart-line',
        title: 'Results Updated',
        description: 'Mumbai Municipal results finalized',
        time: '3 hours ago'
    }
];

const sampleApprovals = [
    {
        id: 'AP001',
        name: 'Vikram Singh Rajput',
        type: 'Voter Registration',
        date: '2025-01-08',
        status: 'pending'
    },
    {
        id: 'AP002',
        name: 'Kavita Nair',
        type: 'Candidate Registration',
        date: '2025-01-08',
        status: 'pending'
    },
    {
        id: 'AP003',
        name: 'Mohammed Aamir Khan',
        type: 'Voter Registration',
        date: '2025-01-07',
        status: 'pending'
    }
];

const sampleElections = [
    {
        id: 'ELE001',
        title: 'Karnataka Municipal Elections 2025',
        date: '2025-01-15',
        location: 'Bangalore',
        status: 'upcoming',
        seats: 50
    },
    {
        id: 'ELE002',
        title: 'Maharashtra State Assembly',
        date: '2025-02-20',
        location: 'Mumbai',
        status: 'upcoming',
        seats: 288
    }
];

// Initialize dashboard
document.addEventListener('DOMContentLoaded', function() {
    checkAuthentication();
    initializeDashboard();
    displayCurrentDate();
    displayActivities();
    displayApprovals();
    displayElections();
    updateStats();
});

// Initialize dashboard
function initializeDashboard() {
    // Set admin name
    const userSession = JSON.parse(localStorage.getItem('userSession') || '{}');
    if (userSession.username) {
        document.getElementById('adminName').textContent = userSession.username;
    }
}

// Display current date
function displayCurrentDate() {
    const dateElement = document.getElementById('currentDate');
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    const today = new Date();
    dateElement.textContent = today.toLocaleDateString('en-IN', options);
}

// Display recent activities
function displayActivities() {
    const activityList = document.getElementById('activityList');
    
    activityList.innerHTML = sampleActivities.map(activity => `
        <div class="activity-item">
            <div class="activity-icon">
                <i class="fas ${activity.icon}"></i>
            </div>
            <div class="activity-content">
                <div class="activity-title">${activity.title}</div>
                <div class="activity-description">${activity.description}</div>
            </div>
            <div class="activity-time">${activity.time}</div>
        </div>
    `).join('');
}

// Display pending approvals
function displayApprovals() {
    const approvalsPreview = document.getElementById('approvalsPreview');
    
    if (sampleApprovals.length === 0) {
        approvalsPreview.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-check-circle"></i>
                <h3>No Pending Approvals</h3>
                <p>All approvals have been processed</p>
            </div>
        `;
        return;
    }
    
    approvalsPreview.innerHTML = sampleApprovals.map(approval => `
        <div class="approval-item">
            <div class="approval-info">
                <div class="approval-name">${approval.name}</div>
                <div class="approval-type">${approval.type}</div>
                <div class="approval-date">Submitted: ${formatDate(approval.date)}</div>
            </div>
            <div class="approval-actions">
                <button class="view-btn" onclick="viewApproval('${approval.id}')">
                    <i class="fas fa-eye"></i> View
                </button>
                <button class="approve-btn" onclick="quickApprove('${approval.id}')">
                    <i class="fas fa-check"></i> Approve
                </button>
                <button class="reject-btn" onclick="quickReject('${approval.id}')">
                    <i class="fas fa-times"></i> Reject
                </button>
            </div>
        </div>
    `).join('');
}

// Display upcoming elections
function displayElections() {
    const electionsPreview = document.getElementById('electionsPreview');
    
    if (sampleElections.length === 0) {
        electionsPreview.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-calendar-alt"></i>
                <h3>No Upcoming Elections</h3>
                <p>Create a new election to get started</p>
            </div>
        `;
        return;
    }
    
    electionsPreview.innerHTML = sampleElections.map(election => `
        <div class="election-item">
            <div class="election-title">${election.title}</div>
            <div class="election-details">
                <div class="election-detail">
                    <i class="fas fa-calendar"></i>
                    <span>${formatDate(election.date)}</span>
                </div>
                <div class="election-detail">
                    <i class="fas fa-map-marker-alt"></i>
                    <span>${election.location}</span>
                </div>
                <div class="election-detail">
                    <i class="fas fa-chair"></i>
                    <span>${election.seats} seats</span>
                </div>
            </div>
            <span class="election-status status-${election.status}">${election.status}</span>
        </div>
    `).join('');
}

// Update statistics
function updateStats() {
    Promise.all([
        fetch('/api/voters/pending').then(r => r.ok ? r.json() : []),
        fetch('/api/voters/approved').then(r => r.ok ? r.json() : []),
        fetch('/api/candidates').then(r => r.ok ? r.json() : []),
        fetch('/api/elections').then(r => r.ok ? r.json() : [])
    ]).then(([pendingVoters, approvedVoters, candidates, elections]) => {
        const totalVoters = (pendingVoters?.length || 0) + (approvedVoters?.length || 0);
        const totalCandidates = candidates?.length || 0;
        const upcomingElections = (elections || []).filter(e => e.status === 'upcoming').length;
        const completedElections = (elections || []).filter(e => e.status === 'completed').length;

        animateCounter('totalVoters', totalVoters);
        animateCounter('totalCandidates', totalCandidates);
        animateCounter('upcomingElections', upcomingElections);
        animateCounter('completedElections', completedElections);
    }).catch(() => {
        // Silent fail - keep existing numbers
    });
}

// Animate counter
function animateCounter(elementId, targetValue) {
    const element = document.getElementById(elementId);
    const target = parseInt(targetValue);
    const duration = 1000;
    const increment = target / (duration / 16);
    
    let currentValue = 0;
    
    const timer = setInterval(() => {
        currentValue += increment;
        if (currentValue >= target) {
            currentValue = target;
            clearInterval(timer);
        }
        element.textContent = Math.floor(currentValue).toLocaleString();
    }, 16);
}

// Format date
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
    });
}

// View approval details
function viewApproval(id) {
    window.location.href = `/admin-approvals?id=${id}`;  // Flask route
}

// Quick approve
function quickApprove(id) {
    if (confirm('Are you sure you want to approve this request?')) {
        showNotification('Request approved successfully!', 'success');
        // In real app, would make API call here
        setTimeout(() => {
            displayApprovals();
            updateStats();
        }, 500);
    }
}

// Quick reject
function quickReject(id) {
    if (confirm('Are you sure you want to reject this request?')) {
        showNotification('Request rejected', 'info');
        // In real app, would make API call here
        setTimeout(() => {
            displayApprovals();
            updateStats();
        }, 500);
    }
}

// Navigate to page
function navigateTo(page) {
    window.location.href = `/${page}`;  // Flask dynamic route
}

// Generate report
function generateReport() {
    showNotification('Generating comprehensive report...', 'info');
    setTimeout(() => {
        showNotification('Report generated successfully!', 'success');
    }, 2000);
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
        // Create a default admin session for demo purposes
        const defaultSession = {
            username: 'Administrator',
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