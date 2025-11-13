// Candidate Registration JavaScript functionality

// Global variables
let candidates = [];
let filteredCandidates = [];
let currentPage = 1;
let rowsPerPage = 10;
let editingCandidateId = null;

// No hardcoded sample candidates
const sampleCandidates = [];

// Initialize page
document.addEventListener('DOMContentLoaded', async function() {
    checkAuthentication();
    await populateElectionDropdowns();
    loadCandidates();
    updateStats();
    displayCandidates();
    setupEventListeners();
});

async function populateElectionDropdowns() {
    try {
        const res = await fetch('/api/elections');
        const elections = await res.json();
        const selectIds = ['electionName', 'filterElection', 'editElection'];
        selectIds.forEach(id => {
            const el = document.getElementById(id);
            if (!el) return;
            // keep first placeholder option
            const placeholder = el.querySelector('option[value=""]');
            el.innerHTML = '';
            if (placeholder) el.appendChild(placeholder);
            elections.forEach(e => {
                const opt = document.createElement('option');
                opt.value = e.id;
                opt.textContent = e.title;
                el.appendChild(opt);
            });
        });
    } catch (e) { /* ignore */ }
}

// Load candidates from localStorage or use sample data
function loadCandidates() {
    const storedCandidates = localStorage.getItem('candidatesData');
    if (storedCandidates) {
        candidates = JSON.parse(storedCandidates);
    } else {
        candidates = [];
        saveCandidates();
    }
    filteredCandidates = [...candidates];
}

// Save candidates to localStorage
function saveCandidates() {
    localStorage.setItem('candidatesData', JSON.stringify(candidates));
}

// Update statistics
function updateStats() {
    const totalCandidates = candidates.length;
    const pendingCandidates = candidates.filter(candidate => candidate.status === 'pending').length;
    const approvedCandidates = candidates.filter(candidate => candidate.status === 'approved').length;
    const rejectedCandidates = candidates.filter(candidate => candidate.status === 'rejected').length;

    // Animate counters
    animateCounter('totalCandidates', totalCandidates);
    animateCounter('pendingCandidates', pendingCandidates);
    animateCounter('approvedCandidates', approvedCandidates);
    animateCounter('rejectedCandidates', rejectedCandidates);
}

// Animate counter
function animateCounter(elementId, targetValue) {
    const element = document.getElementById(elementId);
    if (!element) return; // element not present on this page/section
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

// Show registration form
function showRegistrationForm() {
    const form = document.getElementById('registrationForm');
    form.style.display = 'block';
    form.scrollIntoView({ behavior: 'smooth' });
    resetForm();
}

// Hide registration form
function hideRegistrationForm() {
    const form = document.getElementById('registrationForm');
    form.style.display = 'none';
}

// Show candidate list
function showCandidateList() {
    const section = document.getElementById('candidateListSection');
    section.scrollIntoView({ behavior: 'smooth' });
}

// Reset form
function resetForm() {
    document.getElementById('candidateForm').reset();
    document.getElementById('criminalDetailsGroup').style.display = 'none';
    clearValidationMessages();
}

// Submit candidate form
function submitCandidateForm(event) {
    event.preventDefault();
    
    if (!validateForm()) {
        return;
    }
    
    const formData = new FormData(event.target);
    const candidate = {
        id: generateCandidateId(),
        firstName: formData.get('firstName'),
        lastName: formData.get('lastName'),
        age: parseInt(formData.get('age')),
        gender: formData.get('gender'),
        phone: formData.get('phoneNumber'),
        email: formData.get('email'),
        address: formData.get('address'),
        electionName: formData.get('electionName'),
        constituency: formData.get('constituency'),
        party: formData.get('party'),
        position: formData.get('position'),
        description: formData.get('description'),
        education: formData.get('education'),
        profession: formData.get('profession'),
        experience: parseInt(formData.get('experience')) || 0,
        criminalCases: formData.get('criminalCases'),
        criminalDetails: formData.get('criminalDetails') || '',
        status: 'pending',
        registrationDate: new Date().toISOString().split('T')[0]
    };
    
    // Check for duplicate registration locally
    const existingCandidate = candidates.find(c => 
        c.email === candidate.email || 
        (c.electionName === candidate.electionName && 
         c.constituency === candidate.constituency && 
         c.firstName === candidate.firstName && 
         c.lastName === candidate.lastName)
    );
    
    if (existingCandidate) {
        showNotification('Candidate with same details already registered for this election!', 'error');
        return;
    }

    // Persist to backend (minimal required fields)
    const payload = {
        name: `${candidate.firstName} ${candidate.lastName}`.trim(),
        party: candidate.party,
        symbol: null,
        election_id: parseInt(candidate.electionName, 10)
    };

    const submitBtn = event.target.querySelector('button[type="submit"]');
    const originalText = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Submitting...';

    fetch('/api/candidates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    })
    .then(async res => {
        const text = await res.text();
        if (!res.ok) {
            let msg = 'Failed to register candidate';
            try { msg = (JSON.parse(text).error) || msg; } catch(_) { if (text) msg = text; }
            throw new Error(msg);
        }
        // Optionally keep local copy for UI display
        candidates.push(candidate);
        saveCandidates();
        updateStats();
        displayCandidates();
        resetForm();
        hideRegistrationForm();
        showNotification(`Candidate ${candidate.firstName} ${candidate.lastName} registered successfully!`, 'success');
    })
    .catch(err => {
        showNotification(err.message || 'Failed to register candidate', 'error');
        console.error('Candidate registration error:', err);
    })
    .finally(() => {
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalText;
    });
}

// Generate unique candidate ID
function generateCandidateId() {
    const prefix = 'CND';
    const number = (candidates.length + 1).toString().padStart(3, '0');
    return prefix + number;
}

// Validate form
function validateForm() {
    let isValid = true;
    const form = document.getElementById('candidateForm');
    const inputs = form.querySelectorAll('input[required], select[required], textarea[required]');
    
    clearValidationMessages();
    
    inputs.forEach(input => {
        if (!input.value.trim()) {
            showFieldError(input, 'This field is required');
            isValid = false;
        } else {
            // Specific validations
            if (input.type === 'email' && !isValidEmail(input.value)) {
                showFieldError(input, 'Please enter a valid email address');
                isValid = false;
            } else if (input.name === 'phoneNumber' && !isValidPhone(input.value)) {
                showFieldError(input, 'Please enter a valid 10-digit phone number');
                isValid = false;
            } else if (input.name === 'age' && (input.value < 25 || input.value > 120)) {
                showFieldError(input, 'Age must be between 25 and 120 for candidacy');
                isValid = false;
            } else {
                showFieldSuccess(input, 'Valid');
            }
        }
    });
    
    // Check required checkboxes
    const termsAccepted = document.getElementById('termsAccepted').checked;
    const consentGiven = document.getElementById('consentGiven').checked;
    
    if (!termsAccepted) {
        showNotification('Please accept the terms and conditions', 'error');
        isValid = false;
    }
    
    if (!consentGiven) {
        showNotification('Please provide consent for information publication', 'error');
        isValid = false;
    }
    
    return isValid;
}

// Validation helper functions
function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function isValidPhone(phone) {
    return /^[0-9]{10}$/.test(phone);
}

// Show field error
function showFieldError(input, message) {
    input.classList.add('invalid');
    input.classList.remove('valid');
    
    const existingMessage = input.parentNode.querySelector('.validation-message');
    if (existingMessage) {
        existingMessage.remove();
    }
    
    const messageElement = document.createElement('div');
    messageElement.className = 'validation-message error';
    messageElement.textContent = message;
    input.parentNode.appendChild(messageElement);
}

// Show field success
function showFieldSuccess(input, message) {
    input.classList.add('valid');
    input.classList.remove('invalid');
    
    const existingMessage = input.parentNode.querySelector('.validation-message');
    if (existingMessage) {
        existingMessage.remove();
    }
    
    const messageElement = document.createElement('div');
    messageElement.className = 'validation-message success';
    messageElement.textContent = message;
    input.parentNode.appendChild(messageElement);
}

// Clear validation messages
function clearValidationMessages() {
    const messages = document.querySelectorAll('.validation-message');
    messages.forEach(message => message.remove());
    
    const inputs = document.querySelectorAll('.form-input, .form-select, .form-textarea');
    inputs.forEach(input => {
        input.classList.remove('valid', 'invalid');
    });
}

// Display candidates in table
function displayCandidates() {
    const tableBody = document.getElementById('candidateTableBody');
    if (!tableBody) return; // No table present on this page
    const startIndex = (currentPage - 1) * rowsPerPage;
    const endIndex = startIndex + rowsPerPage;
    const candidatesToShow = filteredCandidates.slice(startIndex, endIndex);
    
    if (candidatesToShow.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="7" class="empty-state">
                    <i class="fas fa-user-tie"></i>
                    <h3>No candidates found</h3>
                    <p>No candidates match your current filters</p>
                </td>
            </tr>
        `;
        return;
    }
    
    tableBody.innerHTML = candidatesToShow.map(candidate => `
        <tr class="candidate-table-row">
            <td>${candidate.id}</td>
            <td>${candidate.firstName} ${candidate.lastName}</td>
            <td><span class="party-badge ${candidate.party}">${getPartyName(candidate.party)}</span></td>
            <td>${getElectionName(candidate.electionName)}</td>
            <td>${getConstituencyName(candidate.constituency)}</td>
            <td><span class="badge badge-${candidate.status}">${candidate.status.toUpperCase()}</span></td>
            <td>
                <button class="btn btn-primary" onclick="editCandidate('${candidate.id}')" title="Edit">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="btn btn-secondary" onclick="viewCandidate('${candidate.id}')" title="View">
                    <i class="fas fa-eye"></i>
                </button>
                <button class="btn btn-danger" onclick="deleteCandidate('${candidate.id}')" title="Delete">
                    <i class="fas fa-trash"></i>
                </button>
            </td>
        </tr>
    `).join('');
    
    updatePagination();
}

// Helper functions for display names
function getPartyName(partyCode) {
    const parties = {
        'independent': 'IND',
        'bjp': 'BJP',
        'inc': 'INC',
        'aap': 'AAP',
        'sp': 'SP',
        'bsp': 'BSP',
        'aitc': 'AITC',
        'dmk': 'DMK',
        'aiadmk': 'AIADMK',
        'shiv-sena': 'SS',
        'ncp': 'NCP'
    };
    return parties[partyCode] || partyCode.toUpperCase();
}

function getElectionName(electionCode) {
    const elections = {
        'municipal-2025': 'Municipal 2025',
        'state-assembly-2025': 'Assembly 2025',
        'lok-sabha-2025': 'Lok Sabha 2025',
        'zilla-panchayat-2025': 'Zilla Panchayat 2025',
        'ward-committee-2025': 'Ward Committee 2025'
    };
    return elections[electionCode] || electionCode;
}

function getConstituencyName(constituencyCode) {
    const constituencies = {
        'constituency1': 'Mumbai North - 1',
        'constituency2': 'Mumbai South - 2',
        'constituency3': 'Delhi Central - 3',
        'constituency4': 'Bangalore East - 4',
        'constituency5': 'Chennai South - 5',
        'constituency6': 'Kolkata North - 6',
        'constituency7': 'Hyderabad West - 7',
        'constituency8': 'Pune Central - 8',
        'constituency9': 'Ahmedabad East - 9',
        'constituency10': 'Jaipur North - 10'
    };
    return constituencies[constituencyCode] || constituencyCode;
}

// Filter candidates
function filterCandidates() {
    const searchTerm = document.getElementById('searchCandidate').value.toLowerCase();
    const electionFilter = document.getElementById('filterElection').value;
    const statusFilter = document.getElementById('filterStatus').value;
    
    filteredCandidates = candidates.filter(candidate => {
        const matchesSearch = !searchTerm || 
            candidate.firstName.toLowerCase().includes(searchTerm) ||
            candidate.lastName.toLowerCase().includes(searchTerm) ||
            candidate.id.toLowerCase().includes(searchTerm) ||
            getPartyName(candidate.party).toLowerCase().includes(searchTerm) ||
            getElectionName(candidate.electionName).toLowerCase().includes(searchTerm);
        
        const matchesElection = !electionFilter || candidate.electionName === electionFilter;
        const matchesStatus = !statusFilter || candidate.status === statusFilter;
        
        return matchesSearch && matchesElection && matchesStatus;
    });
    
    currentPage = 1;
    displayCandidates();
}

// Update pagination
function updatePagination() {
    const pageInfo = document.getElementById('paginationInfo');
    const pageNumbers = document.getElementById('pageNumbers');
    if (!pageInfo || !pageNumbers) return; // pagination controls not present
    const totalPages = Math.ceil(filteredCandidates.length / rowsPerPage);
    const startIndex = (currentPage - 1) * rowsPerPage + 1;
    const endIndex = Math.min(currentPage * rowsPerPage, filteredCandidates.length);
    
    pageInfo.textContent = 
        `Showing ${startIndex}-${endIndex} of ${filteredCandidates.length} candidates`;
    
    pageNumbers.innerHTML = '';
    
    for (let i = 1; i <= totalPages; i++) {
        if (i === 1 || i === totalPages || (i >= currentPage - 2 && i <= currentPage + 2)) {
            const pageLink = document.createElement('a');
            pageLink.href = '#';
            pageLink.className = `page-number ${i === currentPage ? 'active' : ''}`;
            pageLink.textContent = i;
            pageLink.onclick = (e) => {
                e.preventDefault();
                currentPage = i;
                displayCandidates();
            };
            pageNumbers.appendChild(pageLink);
        } else if (i === currentPage - 3 || i === currentPage + 3) {
            const ellipsis = document.createElement('span');
            ellipsis.textContent = '...';
            ellipsis.style.padding = '0.5rem';
            pageNumbers.appendChild(ellipsis);
        }
    }
    
    const prevBtn = document.getElementById('prevBtn');
    const nextBtn = document.getElementById('nextBtn');
    if (prevBtn) prevBtn.disabled = currentPage === 1;
    if (nextBtn) nextBtn.disabled = currentPage === totalPages;
}

// Previous page
function previousPage() {
    if (currentPage > 1) {
        currentPage--;
        displayCandidates();
    }
}

// Next page
function nextPage() {
    const totalPages = Math.ceil(filteredCandidates.length / rowsPerPage);
    if (currentPage < totalPages) {
        currentPage++;
        displayCandidates();
    }
}

// Edit candidate
function editCandidate(candidateId) {
    const candidate = candidates.find(c => c.id === candidateId);
    if (!candidate) return;
    
    editingCandidateId = candidateId;
    
    document.getElementById('editCandidateId').value = candidate.id;
    document.getElementById('editFirstName').value = candidate.firstName;
    document.getElementById('editLastName').value = candidate.lastName;
    document.getElementById('editParty').value = candidate.party;
    document.getElementById('editElection').value = candidate.electionName;
    document.getElementById('editStatus').value = candidate.status;
    
    document.getElementById('editCandidateModal').classList.add('show');
}

// Update candidate
function updateCandidate(event) {
    event.preventDefault();
    
    const formData = new FormData(event.target);
    const candidateId = editingCandidateId;
    const candidateIndex = candidates.findIndex(c => c.id === candidateId);
    
    if (candidateIndex === -1) return;
    
    candidates[candidateIndex] = {
        ...candidates[candidateIndex],
        firstName: formData.get('firstName'),
        lastName: formData.get('lastName'),
        party: formData.get('party'),
        electionName: formData.get('electionName'),
        status: formData.get('status')
    };
    
    saveCandidates();
    updateStats();
    displayCandidates();
    closeEditModal();
    
    showNotification('Candidate information updated successfully!', 'success');
}

// Close edit modal
function closeEditModal() {
    document.getElementById('editCandidateModal').classList.remove('show');
    editingCandidateId = null;
}

// View candidate details
function viewCandidate(candidateId) {
    const candidate = candidates.find(c => c.id === candidateId);
    if (!candidate) return;
    
    const details = `
        <strong>Candidate ID:</strong> ${candidate.id}<br>
        <strong>Name:</strong> ${candidate.firstName} ${candidate.lastName}<br>
        <strong>Age:</strong> ${candidate.age}<br>
        <strong>Party:</strong> ${getPartyName(candidate.party)}<br>
        <strong>Election:</strong> ${getElectionName(candidate.electionName)}<br>
        <strong>Constituency:</strong> ${getConstituencyName(candidate.constituency)}<br>
        <strong>Position:</strong> ${candidate.position}<br>
        <strong>Education:</strong> ${candidate.education}<br>
        <strong>Profession:</strong> ${candidate.profession}<br>
        <strong>Experience:</strong> ${candidate.experience} years<br>
        <strong>Criminal Cases:</strong> ${candidate.criminalCases}<br>
        <strong>Status:</strong> ${candidate.status}<br>
        <strong>Registration Date:</strong> ${candidate.registrationDate}
    `;
    
    showNotification(details, 'info');
}

// Delete candidate
function deleteCandidate(candidateId) {
    if (confirm('Are you sure you want to delete this candidate? This action cannot be undone.')) {
        const candidateIndex = candidates.findIndex(c => c.id === candidateId);
        if (candidateIndex !== -1) {
            const candidate = candidates[candidateIndex];
            candidates.splice(candidateIndex, 1);
            saveCandidates();
            updateStats();
            displayCandidates();
            
            showNotification(`Candidate ${candidate.firstName} ${candidate.lastName} deleted successfully!`, 'success');
        }
    }
}

// Export candidates data
function exportCandidates() {
    const csvContent = convertToCSV(candidates);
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

// Convert data to CSV
function convertToCSV(data) {
    const headers = ['ID', 'First Name', 'Last Name', 'Age', 'Party', 'Election', 'Constituency', 'Position', 'Education', 'Profession', 'Experience', 'Status', 'Registration Date'];
    const csvRows = [headers.join(',')];
    
    data.forEach(candidate => {
        const row = [
            candidate.id,
            candidate.firstName,
            candidate.lastName,
            candidate.age,
            getPartyName(candidate.party),
            getElectionName(candidate.electionName),
            getConstituencyName(candidate.constituency),
            candidate.position,
            `"${candidate.education}"`,
            `"${candidate.profession}"`,
            candidate.experience,
            candidate.status,
            candidate.registrationDate
        ];
        csvRows.push(row.join(','));
    });
    
    return csvRows.join('\n');
}

// Setup event listeners
function setupEventListeners() {
    // Criminal cases conditional display
    document.getElementById('criminalCases').addEventListener('change', function() {
        const criminalDetailsGroup = document.getElementById('criminalDetailsGroup');
        if (this.value === 'yes') {
            criminalDetailsGroup.style.display = 'block';
        } else {
            criminalDetailsGroup.style.display = 'none';
        }
    });
    
    // Real-time validation
    const form = document.getElementById('candidateForm');
    const inputs = form.querySelectorAll('input, select, textarea');
    
    inputs.forEach(input => {
        input.addEventListener('blur', function() {
            if (this.hasAttribute('required') && !this.value.trim()) {
                showFieldError(this, 'This field is required');
            } else if (this.value.trim()) {
                if (this.type === 'email' && !isValidEmail(this.value)) {
                    showFieldError(this, 'Please enter a valid email address');
                } else if (this.name === 'phoneNumber' && !isValidPhone(this.value)) {
                    showFieldError(this, 'Please enter a valid 10-digit phone number');
                } else if (this.name === 'age' && (this.value < 25 || this.value > 120)) {
                    showFieldError(this, 'Age must be between 25 and 120 for candidacy');
                } else {
                    showFieldSuccess(this, 'Valid');
                }
            }
        });
    });
    
    // Modal close on outside click
    document.getElementById('editCandidateModal').addEventListener('click', function(e) {
        if (e.target === this) {
            closeEditModal();
        }
    });
}

// Shared functions
function toggleSidebar() {
    document.getElementById('sidebar').classList.toggle('open');
}

function logout() {
    if (confirm('Are you sure you want to logout?')) {
        localStorage.removeItem('userSession');
        window.location.href = '/index';
    }
}

function checkAuthentication() {
    const userSession = localStorage.getItem('userSession');
    if (!userSession) {
        window.location.href = '/index';
        return false;
    }
    return true;
}

function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    
    if (type === 'info' && message.includes('<br>')) {
        notification.innerHTML = message;
    } else {
        notification.textContent = message;
    }
    
    document.body.appendChild(notification);
    
    setTimeout(() => notification.classList.add('show'), 100);
    
    setTimeout(() => {
        notification.classList.remove('show');
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 300);
    }, type === 'info' ? 8000 : 5000);
}