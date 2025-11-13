// Form toggle functionality
let isLoginForm = true;

function toggleForm() {
    const loginForm = document.getElementById('loginForm');
    const signupForm = document.getElementById('signupForm');
    
    if (isLoginForm) {
        // Switch to signup
        loginForm.style.animation = 'slideOut 0.3s ease-in-out';
        setTimeout(() => {
            loginForm.classList.remove('active');
            signupForm.classList.add('active');
            signupForm.style.animation = 'slideIn 0.3s ease-in-out';
        }, 150);
        isLoginForm = false;
    } else {
        // Switch to login
        signupForm.style.animation = 'slideOut 0.3s ease-in-out';
        setTimeout(() => {
            signupForm.classList.remove('active');
            loginForm.classList.add('active');
            loginForm.style.animation = 'slideIn 0.3s ease-in-out';
        }, 150);
        isLoginForm = true;
    }
}

// Add slide animations to CSS dynamically
const style = document.createElement('style');
style.textContent = `
    @keyframes slideOut {
        from {
            opacity: 1;
            transform: translateX(0);
        }
        to {
            opacity: 0;
            transform: translateX(-30px);
        }
    }
    
    @keyframes slideIn {
        from {
            opacity: 0;
            transform: translateX(30px);
        }
        to {
            opacity: 1;
            transform: translateX(0);
        }
    }
`;
document.head.appendChild(style);

// Form validation and submission
document.addEventListener('DOMContentLoaded', function() {
    const loginForm = document.querySelector('#loginForm .auth-form');
    const signupForm = document.querySelector('#signupForm .auth-form');
    
    // Login form submission
    loginForm.addEventListener('submit', function(e) {
        e.preventDefault();
        
        const button = this.querySelector('.btn-primary');
        const username = this.querySelector('#loginUsername').value;
        const password = this.querySelector('#loginPassword').value;
        const loginType = this.querySelector('#loginType').value;
        
        if (!username || !password) {
            showNotification('Please fill in all fields', 'error');
            return;
        }
        
        // Show loading state
        button.classList.add('loading');
        button.textContent = '';
        
        // Simulate API call
        setTimeout(() => {
            button.classList.remove('loading');
            button.textContent = 'Sign In';
            showNotification(`Welcome back, ${username}! (${loginType})`, 'success');
        }, 2000);
    });
    
    // Signup form submission
    signupForm.addEventListener('submit', function(e) {
        e.preventDefault();
        
        const button = this.querySelector('.btn-primary');
        const firstName = this.querySelector('#firstName').value;
        const lastName = this.querySelector('#lastName').value;
        const email = this.querySelector('#signupEmail').value;
        const username = this.querySelector('#signupUsername').value;
        const password = this.querySelector('#signupPassword').value;
        const confirmPassword = this.querySelector('#confirmPassword').value;
        const terms = this.querySelector('input[name="terms"]').checked;
        
        // Validation
        if (!firstName || !lastName || !email || !username || !password || !confirmPassword) {
            showNotification('Please fill in all required fields', 'error');
            return;
        }
        
        if (password !== confirmPassword) {
            showNotification('Passwords do not match', 'error');
            return;
        }
        
        if (password.length < 8) {
            showNotification('Password must be at least 8 characters long', 'error');
            return;
        }
        
        if (!terms) {
            showNotification('Please agree to the Terms of Service', 'error');
            return;
        }
        
        if (!isValidEmail(email)) {
            showNotification('Please enter a valid email address', 'error');
            return;
        }
        
        // Show loading state
        button.classList.add('loading');
        button.textContent = '';
        
        // Simulate API call
        setTimeout(() => {
            button.classList.remove('loading');
            button.textContent = 'Create Account';
            showNotification(`Account created successfully! Welcome, ${firstName}!`, 'success');
        }, 2000);
    });
});

// Email validation
function isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

// Notification system
function showNotification(message, type = 'info') {
    // Remove existing notifications
    const existingNotifications = document.querySelectorAll('.notification');
    existingNotifications.forEach(notification => notification.remove());
    
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.textContent = message;
    
    // Add notification styles with the new color scheme
    notification.style.cssText = `
        position: fixed;
        top: 100px;
        right: 20px;
        background: ${type === 'success' ? '#D4AF37' : type === 'error' ? '#8B0000' : '#654321'};
        color: ${type === 'success' ? '#1C1C1C' : '#F8F6F0'};
        padding: 1rem 1.5rem;
        border: 2px solid #654321;
        border-radius: 0;
        box-shadow: 0 10px 25px rgba(0, 0, 0, 0.2);
        z-index: 10000;
        font-weight: 500;
        max-width: 300px;
        animation: slideInRight 0.3s ease-out, slideOutRight 0.3s ease-in 2.7s;
        font-family: 'Tinos', serif;
    `;
    
    document.body.appendChild(notification);
    
    // Remove notification after 3 seconds
    setTimeout(() => {
        if (notification.parentNode) {
            notification.remove();
        }
    }, 3000);
}

// Add notification animations
const notificationStyle = document.createElement('style');
notificationStyle.textContent = `
    @keyframes slideInRight {
        from {
            opacity: 0;
            transform: translateX(100px);
        }
        to {
            opacity: 1;
            transform: translateX(0);
        }
    }
    
    @keyframes slideOutRight {
        from {
            opacity: 1;
            transform: translateX(0);
        }
        to {
            opacity: 0;
            transform: translateX(100px);
        }
    }
`;
document.head.appendChild(notificationStyle);

// Input focus animations
document.addEventListener('DOMContentLoaded', function() {
    const inputs = document.querySelectorAll('.form-input');
    
    inputs.forEach(input => {
        input.addEventListener('focus', function() {
            this.parentElement.style.transform = 'scale(1.01)';
            this.parentElement.style.transition = 'transform 0.2s ease';
        });
        
        input.addEventListener('blur', function() {
            this.parentElement.style.transform = 'scale(1)';
        });
    });
});

// Navbar scroll effect (minimal since navbar is black)
window.addEventListener('scroll', function() {
    const navbar = document.querySelector('.navbar');
    if (window.scrollY > 50) {
        navbar.style.boxShadow = '0 2px 10px rgba(0, 0, 0, 0.1)';
    } else {
        navbar.style.boxShadow = 'none';
    }
});

// Password strength indicator
document.addEventListener('DOMContentLoaded', function() {
    const passwordInput = document.querySelector('#signupPassword');
    const confirmPasswordInput = document.querySelector('#confirmPassword');
    
    if (passwordInput) {
        passwordInput.addEventListener('input', function() {
            const password = this.value;
            const strength = calculatePasswordStrength(password);
            showPasswordStrength(this, strength);
        });
    }
    
    if (confirmPasswordInput) {
        confirmPasswordInput.addEventListener('input', function() {
            const password = document.querySelector('#signupPassword').value;
            const confirmPassword = this.value;
            
            if (confirmPassword && password !== confirmPassword) {
                this.style.borderColor = '#8B0000';
            } else if (confirmPassword && password === confirmPassword) {
                this.style.borderColor = '#D4AF37';
            } else {
                this.style.borderColor = '#654321';
            }
        });
    }
});

function calculatePasswordStrength(password) {
    let strength = 0;
    
    if (password.length >= 8) strength++;
    if (/[a-z]/.test(password)) strength++;
    if (/[A-Z]/.test(password)) strength++;
    if (/[0-9]/.test(password)) strength++;
    if (/[^A-Za-z0-9]/.test(password)) strength++;
    
    return strength;
}

function showPasswordStrength(input, strength) {
    // Remove existing strength indicator
    const existingIndicator = input.parentElement.querySelector('.password-strength');
    if (existingIndicator) {
        existingIndicator.remove();
    }
    
    if (input.value.length === 0) return;
    
    const indicator = document.createElement('div');
    indicator.className = 'password-strength';
    
    const colors = ['#8B0000', '#8B4513', '#654321', '#D4AF37', '#D4AF37'];
    const labels = ['Very Weak', 'Weak', 'Fair', 'Good', 'Strong'];
    
    indicator.style.cssText = `
        margin-top: 0.5rem;
        font-size: 0.75rem;
        color: ${colors[strength - 1] || '#8B0000'};
        font-weight: 500;
        font-family: 'Tinos', serif;
    `;
    
    indicator.textContent = labels[strength - 1] || 'Very Weak';
    input.parentElement.appendChild(indicator);
}

// Real-time username availability check (mock)
document.addEventListener('DOMContentLoaded', function() {
    const usernameInput = document.querySelector('#signupUsername');
    
    if (usernameInput) {
        let timeoutId;
        
        usernameInput.addEventListener('input', function() {
            clearTimeout(timeoutId);
            const username = this.value;
            
            if (username.length < 3) return;
            
            timeoutId = setTimeout(() => {
                checkUsernameAvailability(this, username);
            }, 500);
        });
    }
});

function checkUsernameAvailability(input, username) {
    // Remove existing indicator
    const existingIndicator = input.parentElement.querySelector('.username-availability');
    if (existingIndicator) {
        existingIndicator.remove();
    }
    
    // Simulate API call
    const isAvailable = !['admin', 'user', 'test', 'demo'].includes(username.toLowerCase());
    
    const indicator = document.createElement('div');
    indicator.className = 'username-availability';
    indicator.style.cssText = `
        margin-top: 0.5rem;
        font-size: 0.75rem;
        font-weight: 500;
        color: ${isAvailable ? '#D4AF37' : '#8B0000'};
        font-family: 'Tinos', serif;
    `;
    
    indicator.textContent = isAvailable ? '✓ Username available' : '✗ Username taken';
    input.parentElement.appendChild(indicator);
    
    input.style.borderColor = isAvailable ? '#D4AF37' : '#8B0000';
}

// Add ripple effect to buttons
document.addEventListener('DOMContentLoaded', function() {
    const buttons = document.querySelectorAll('.btn-primary');
    
    buttons.forEach(button => {
        button.addEventListener('click', function(e) {
            const ripple = document.createElement('span');
            const rect = this.getBoundingClientRect();
            const size = Math.max(rect.width, rect.height);
            const x = e.clientX - rect.left - size / 2;
            const y = e.clientY - rect.top - size / 2;
            
            ripple.style.cssText = `
                position: absolute;
                width: ${size}px;
                height: ${size}px;
                left: ${x}px;
                top: ${y}px;
                background: rgba(28, 28, 28, 0.3);
                border-radius: 50%;
                transform: scale(0);
                animation: ripple 0.6s linear;
                pointer-events: none;
            `;
            
            this.appendChild(ripple);
            
            setTimeout(() => {
                ripple.remove();
            }, 600);
        });
    });
});

// Add ripple animation
const rippleStyle = document.createElement('style');
rippleStyle.textContent = `
    @keyframes ripple {
        to {
            transform: scale(4);
            opacity: 0;
        }
    }
    
    .btn-primary {
        position: relative;
        overflow: hidden;
    }
`;
document.head.appendChild(rippleStyle);

// Enhanced form validation feedback
document.addEventListener('DOMContentLoaded', function() {
    const inputs = document.querySelectorAll('.form-input[required]');
    
    inputs.forEach(input => {
        input.addEventListener('blur', function() {
            if (this.value.trim() === '') {
                this.style.borderColor = '#8B0000';
                showFieldError(this, 'This field is required');
            } else {
                this.style.borderColor = '#D4AF37';
                removeFieldError(this);
            }
        });
        
        input.addEventListener('input', function() {
            if (this.value.trim() !== '') {
                this.style.borderColor = '#654321';
                removeFieldError(this);
            }
        });
    });
});

function showFieldError(input, message) {
    removeFieldError(input);
    
    const error = document.createElement('div');
    error.className = 'field-error';
    error.style.cssText = `
        margin-top: 0.25rem;
        font-size: 0.75rem;
        color: #8B0000;
        font-family: 'Tinos', serif;
    `;
    error.textContent = message;
    
    input.parentElement.appendChild(error);
}

function removeFieldError(input) {
    const existingError = input.parentElement.querySelector('.field-error');
    if (existingError) {
        existingError.remove();
    }
}

document.addEventListener("DOMContentLoaded", function() {
    const signinBtn = document.getElementById("signinBtn");
    if (signinBtn) {
        signinBtn.addEventListener("click", function(event) {
            event.preventDefault();
            
            const role = document.getElementById("loginType").value;
            const username = document.getElementById("loginUsername").value.trim();
            const password = document.getElementById("loginPassword").value.trim();

            if (!role) {
                showNotification("Please select a login type", "error");
                return;
            }
            if (!username || !password) {
                showNotification("Please enter username and password", "error");
                return;
            }

            // Simulated login redirects (for frontend demo)
            if (role === "admin") {
                window.location.href = "/admin-dashboard";
            } 
            else if (role === "voter") {
                window.location.href = "/homepage";
            }
            else {
                showNotification("Invalid role selected", "error");
            }
        });
    }
});

