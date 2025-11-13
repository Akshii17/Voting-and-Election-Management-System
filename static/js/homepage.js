// Homepage JavaScript functionality

// Sidebar toggle
function toggleSidebar() {
    const sidebar = document.getElementById('sidebar');
    sidebar.classList.toggle('open');
}

// Close sidebar when clicking outside on mobile
document.addEventListener('click', function(event) {
    const sidebar = document.getElementById('sidebar');
    const menuToggle = document.querySelector('.menu-toggle');
    
    if (window.innerWidth <= 768 && 
        sidebar.classList.contains('open') && 
        !sidebar.contains(event.target) && 
        !menuToggle.contains(event.target)) {
        sidebar.classList.remove('open');
    }
});

// Logout functionality
function logout() {
    if (confirm('Are you sure you want to logout?')) {
        localStorage.removeItem('userSession');
        showNotification('Logged out successfully!', 'success');
        setTimeout(() => {
            window.location.href = '/index';
        }, 1000);
    }
}

// Load dashboard data
function loadDashboardData() {
    // Load data from backend APIs and update counters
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

// Animate counter numbers
function animateCounter(elementId, targetValue) {
    const element = document.getElementById(elementId);
    const startValue = 0;
    const duration = 2000; // 2 seconds
    const increment = targetValue / (duration / 16); // 60 FPS
    
    let currentValue = startValue;
    
    const timer = setInterval(() => {
        currentValue += increment;
        if (currentValue >= targetValue) {
            currentValue = targetValue;
            clearInterval(timer);
        }
        element.textContent = Math.floor(currentValue).toLocaleString();
    }, 16);
}

// Load recent activity
function loadRecentActivity() {
    const activities = [
        {
            type: 'approved',
            icon: 'fas fa-check',
            title: 'Voter Registration Approved',
            description: 'Rajesh Kumar\'s voter registration has been approved for Constituency 12',
            time: '2 hours ago'
        },
        {
            type: 'pending',
            icon: 'fas fa-clock',
            title: 'Candidate Registration Pending',
            description: 'Priya Sharma\'s candidate registration for MLA election is under review',
            time: '5 hours ago'
        },
        {
            type: 'info',
            icon: 'fas fa-calendar',
            title: 'Election Scheduled',
            description: 'Municipal Corporation Election scheduled for March 15, 2025',
            time: '1 day ago'
        },
        {
            type: 'approved',
            icon: 'fas fa-user-check',
            title: 'Candidate Approved',
            description: 'Amit Singh\'s candidacy for Ward 5 Councillor has been approved',
            time: '2 days ago'
        },
        {
            type: 'info',
            icon: 'fas fa-bullhorn',
            title: 'Election Notice Published',
            description: 'Official notification for State Assembly Election 2025 published',
            time: '3 days ago'
        }
    ];
    
    const activityList = document.getElementById('activityList');
    activityList.innerHTML = '';
    
    activities.forEach(activity => {
        const activityItem = createActivityItem(activity);
        activityList.appendChild(activityItem);
    });
}

// Create activity item element
function createActivityItem(activity) {
    const item = document.createElement('div');
    item.className = 'activity-item';
    
    item.innerHTML = `
        <div class="activity-icon ${activity.type}">
            <i class="${activity.icon}"></i>
        </div>
        <div class="activity-content">
            <h4>${activity.title}</h4>
            <p>${activity.description}</p>
            <span class="activity-time">${activity.time}</span>
        </div>
    `;
    
    return item;
}

// Check user authentication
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
    
    try {
        const session = JSON.parse(userSession);
        const userName = document.getElementById('userName');
        if (userName && session.username) {
            userName.textContent = session.username;
        }
        return true;
    } catch (error) {
        console.error('Invalid session data');
        localStorage.removeItem('userSession');
        // Create a default session for demo purposes
        const defaultSession = {
            username: 'Admin User',
            userType: 'admin',
            loginTime: new Date().toISOString()
        };
        localStorage.setItem('userSession', JSON.stringify(defaultSession));
        return true;
    }
}

// Auto-refresh dashboard data
function startAutoRefresh() {
    // Refresh stats every 5 minutes
    setInterval(() => {
        loadDashboardData();
        loadRecentActivity();
    }, 300000);
}

// Show notification
function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.textContent = message;
    
    document.body.appendChild(notification);
    
    // Show notification
    setTimeout(() => {
        notification.classList.add('show');
    }, 100);
    
    // Hide notification after 5 seconds
    setTimeout(() => {
        notification.classList.remove('show');
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 300);
    }, 5000);
}

// Handle keyboard shortcuts
document.addEventListener('keydown', function(event) {
    // Ctrl/Cmd + M to toggle sidebar
    if ((event.ctrlKey || event.metaKey) && event.key === 'm') {
        event.preventDefault();
        toggleSidebar();
    }
    
    // Escape to close sidebar
    if (event.key === 'Escape') {
        const sidebar = document.getElementById('sidebar');
        if (sidebar.classList.contains('open')) {
            sidebar.classList.remove('open');
        }
    }
});

// Responsive menu handling
function handleResponsiveMenu() {
    const sidebar = document.getElementById('sidebar');
    
    window.addEventListener('resize', function() {
        if (window.innerWidth > 768) {
            // Desktop view - sidebar behavior
            sidebar.classList.remove('open');
        }
    });
}

// Update real-time clock
function updateClock() {
    const clockElement = document.createElement('div');
    clockElement.className = 'dashboard-clock';
    clockElement.style.cssText = `
        position: fixed;
        bottom: 20px;
        right: 20px;
        background: #654321;
        color: #F8F6F0;
        padding: 0.5rem 1rem;
        font-family: 'Tinos', serif;
        font-weight: 600;
        border: 2px solid #D4AF37;
        z-index: 1000;
    `;
    
    function updateTime() {
        const now = new Date();
        const timeString = now.toLocaleTimeString('en-IN', {
            hour12: true,
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        });
        const dateString = now.toLocaleDateString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric'
        });
        
        clockElement.innerHTML = `${timeString}<br><small>${dateString}</small>`;
    }
    
    updateTime();
    setInterval(updateTime, 1000);
    
    document.body.appendChild(clockElement);
}

// Initialize dashboard
document.addEventListener('DOMContentLoaded', function() {
    // Check authentication first
    if (!checkAuthentication()) {
        return;
    }
    
    // Load dashboard components
    loadDashboardData();
    loadRecentActivity();
    handleResponsiveMenu();
    updateClock();
    
    // Start auto-refresh
    startAutoRefresh();
    
    // Show welcome notification
    setTimeout(() => {
        showNotification('Welcome to VoteSecure Dashboard!', 'success');
    }, 1000);
    
    // Add smooth scrolling to internal links
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function(e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                target.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });
});

// Export functions for other modules
window.VoteSecure = {
    toggleSidebar,
    logout,
    showNotification,
    checkAuthentication
};