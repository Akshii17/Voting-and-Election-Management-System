// Voter Registration JavaScript

let voters = [];

// Initialize page
document.addEventListener('DOMContentLoaded', function() {
    checkAuthentication();
    showSelectionScreen();
});

// Load voters from localStorage
function loadVoters() { voters = []; }

// Save voters to localStorage
function saveVoters() {}

// Show selection screen
function showSelectionScreen() {
    document.getElementById('selectionScreen').style.display = 'block';
    document.getElementById('addVoterSection').style.display = 'none';
    document.getElementById('updateVoterSection').style.display = 'none';
}

// Show Add Voter Form
function showAddVoterForm() {
    document.getElementById('selectionScreen').style.display = 'none';
    document.getElementById('addVoterSection').style.display = 'block';
    document.getElementById('updateVoterSection').style.display = 'none';
    
    // Reset the add voter form
    document.getElementById('addVoterForm').reset();
}

// Show Update Voter Form
function showUpdateVoterForm() {
    document.getElementById('selectionScreen').style.display = 'none';
    document.getElementById('addVoterSection').style.display = 'none';
    document.getElementById('updateVoterSection').style.display = 'block';
    
    // Reset the update section
    document.getElementById('searchVoterBox').style.display = 'block';
    document.getElementById('updateVoterForm').style.display = 'none';
    document.getElementById('backBtnBeforeSearch').style.display = 'block';
    document.getElementById('searchVoterId').value = '';
}

// Back to selection screen
function backToSelection() {
    showSelectionScreen();
}

// Submit Add Voter Form
function submitAddVoter(event) {
    event.preventDefault();
    
    const formData = new FormData(event.target);
    
    // Validate required fields - get and trim values
    const firstName = (formData.get('firstName') || '').toString().trim();
    const lastName = (formData.get('lastName') || '').toString().trim();
    const idNumber = (formData.get('idNumber') || '').toString().trim();
    const phoneNumber = (formData.get('phoneNumber') || '').toString().trim();
    
    if (!firstName || !lastName) {
        showNotification('First name and last name are required', 'error');
        return;
    }
    
    if (!idNumber) {
        showNotification('ID Number (Aadhaar) is required', 'error');
        return;
    }
    
    if (!phoneNumber) {
        showNotification('Phone number is required', 'error');
        return;
    }
    
    const payload = {
        name: `${firstName} ${lastName}`.trim(),
        voter_identifier: idNumber,
        password: phoneNumber
    };
    
    // Show loading state
    const submitButton = event.target.querySelector('button[type="submit"]');
    const originalButtonText = submitButton.innerHTML;
    submitButton.disabled = true;
    submitButton.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Registering...';
    
    fetch('/api/voters/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    }).then(async res => {
        const responseText = await res.text();
        let errorMessage = 'Registration failed';
        
        if (!res.ok) {
            try {
                const err = JSON.parse(responseText);
                errorMessage = err.error || `Registration failed with status ${res.status}`;
            } catch (e) {
                errorMessage = `Registration failed: ${responseText || `Status ${res.status}`}`;
            }
            throw new Error(errorMessage);
        }
        
        try {
            const data = JSON.parse(responseText);
            showNotification('Voter registered successfully! Pending approval.', 'success');
            setTimeout(() => {
                alert(`Registration Successful!\n\nYour Voter ID: ${data.voter.voter_identifier}\nStatus: ${data.voter.status}`);
                event.target.reset();
                backToSelection();
            }, 500);
        } catch (e) {
            throw new Error('Invalid response from server');
        }
    }).catch(err => {
        console.error('Registration error:', err);
        showNotification(err.message || 'Registration failed. Please try again.', 'error');
    }).finally(() => {
        // Restore button state
        submitButton.disabled = false;
        submitButton.innerHTML = originalButtonText;
    });
}
// Search Voter by ID
function searchVoter() {
    const voterId = document.getElementById('searchVoterId').value.trim().toUpperCase();
    
    if (!voterId) {
        showNotification('Please enter a Voter ID', 'error');
        return;
    }
    
    const voter = voters.find(v => v.id === voterId);
    
    if (!voter) {
        showNotification('Voter ID not found. Please check and try again.', 'error');
        return;
    }
    
    // Populate the update form
    document.getElementById('updateVoterId').value = voter.id;
    document.getElementById('updateFirstName').value = voter.firstName;
    document.getElementById('updateLastName').value = voter.lastName;
    document.getElementById('updateAge').value = voter.age;
    document.getElementById('updateGender').value = voter.gender;
    document.getElementById('updatePhone').value = voter.phoneNumber;
    document.getElementById('updateEmail').value = voter.email || '';
    document.getElementById('updateConstituency').value = voter.constituency;
    document.getElementById('updateAddress').value = voter.address;
    document.getElementById('updateState').value = voter.state;
    document.getElementById('updatePinCode').value = voter.pinCode;
    
    // Show the update form
    document.getElementById('searchVoterBox').style.display = 'none';
    document.getElementById('updateVoterForm').style.display = 'block';
    document.getElementById('backBtnBeforeSearch').style.display = 'none';
    
    showNotification('Voter found! Update the details below.', 'success');
}

// Submit Update Voter Form
function submitUpdateVoter(event) {
    event.preventDefault();
    
    const voterId = document.getElementById('updateVoterId').value;
    const voterIndex = voters.findIndex(v => v.id === voterId);
    
    if (voterIndex === -1) {
        showNotification('Voter not found!', 'error');
        return;
    }
    
    const formData = new FormData(event.target);
    
    // Update voter data
    voters[voterIndex] = {
        ...voters[voterIndex],
        firstName: formData.get('firstName'),
        lastName: formData.get('lastName'),
        age: formData.get('age'),
        gender: formData.get('gender'),
        phoneNumber: formData.get('phoneNumber'),
        email: formData.get('email') || '',
        constituency: formData.get('constituency'),
        address: formData.get('address'),
        state: formData.get('state'),
        pinCode: formData.get('pinCode')
    };
    
    saveVoters();
    
    showNotification('Voter details updated successfully!', 'success');
    
    setTimeout(() => {
        backToSelection();
    }, 1500);
}

// Generate Voter ID
function generateVoterId() { return ''; }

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
        // Create a default session for demo purposes
        const defaultSession = {
            username: 'Voter User',
            userType: 'voter',
            loginTime: new Date().toISOString()
        };
        localStorage.setItem('userSession', JSON.stringify(defaultSession));
    } else {
        const session = JSON.parse(userSession);
        document.getElementById('userName').textContent = session.username || 'Voter User';
    }
}

function showNotification(message, type = 'info') {
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.textContent = message;
    
    // Add to body
    document.body.appendChild(notification);
    
    // Show notification
    setTimeout(() => notification.classList.add('show'), 100);
    
    // Remove notification
    setTimeout(() => {
        notification.classList.remove('show');
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 300);
    }, 5000);
}

