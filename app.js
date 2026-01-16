import { 
    wishesCollection, 
    addDoc, 
    serverTimestamp, 
    getCountFromServer,
    query,
    orderBy,
    getDocs
} from './firebase.js';

// DOM Elements
const wishForm = document.getElementById('wishForm');
const wishInput = document.getElementById('wishInput');
const submitBtn = document.getElementById('submitBtn');
const charCount = document.getElementById('charCount');
const message = document.getElementById('message');
const totalWishes = document.getElementById('totalWishes');
const todayWishes = document.getElementById('todayWishes');
const lastUpdated = document.getElementById('lastUpdated');
const refreshLink = document.getElementById('refreshLink');

// Character counter
wishInput.addEventListener('input', function() {
    const length = this.value.length;
    charCount.textContent = `${length}/500 characters`;
    
    // Color coding
    if (length > 400) {
        charCount.style.color = '#ff7675';
    } else if (length > 300) {
        charCount.style.color = '#fdcb6e';
    } else {
        charCount.style.color = '#636e72';
    }
});

// Get today's date in YYYY-MM-DD format
function getTodayDate() {
    const now = new Date();
    return now.toISOString().split('T')[0];
}

// Format timestamp
function formatTime(date) {
    return date.toLocaleTimeString([], { 
        hour: '2-digit', 
        minute: '2-digit' 
    });
}

// Update stats
async function updateStats() {
    try {
        // Get total count
        const totalSnapshot = await getCountFromServer(wishesCollection);
        totalWishes.textContent = totalSnapshot.data().count;
        
        // Get today's wishes count
        const today = getTodayDate();
        const allWishes = await getDocs(query(wishesCollection, orderBy('timestamp', 'desc')));
        let todayCount = 0;
        
        allWishes.forEach(doc => {
            const wish = doc.data();
            if (wish.timestamp) {
                const wishDate = wish.timestamp.toDate().toISOString().split('T')[0];
                if (wishDate === today) {
                    todayCount++;
                }
            }
        });
        
        todayWishes.textContent = todayCount;
        lastUpdated.textContent = `Updated at ${formatTime(new Date())}`;
        
    } catch (error) {
        console.error('Error updating stats:', error);
    }
}

// Show message
function showMessage(text, type) {
    message.textContent = text;
    message.className = `message ${type}`;
    message.style.display = 'block';
    
    // Auto-hide success messages after 5 seconds
    if (type === 'success') {
        setTimeout(() => {
            message.style.display = 'none';
        }, 5000);
    }
}

// Submit wish
wishForm.addEventListener('submit', async function(e) {
    e.preventDefault();
    
    const wishText = wishInput.value.trim();
    
    // Validation
    if (!wishText) {
        showMessage('Please write your wish before submitting!', 'error');
        wishInput.focus();
        return;
    }
    
    if (wishText.length < 3) {
        showMessage('Your wish should be at least 3 characters long.', 'error');
        wishInput.focus();
        return;
    }
    
    if (wishText.length > 500) {
        showMessage('Your wish is too long (max 500 characters).', 'error');
        wishInput.focus();
        return;
    }
    
    // Disable button and show loading
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<div class="loading"></div> Sending...';
    
    try {
        // Add wish to Firestore
        await addDoc(wishesCollection, {
            text: wishText,
            timestamp: serverTimestamp()
        });
        
        // Success
        showMessage('✨ Your wish has been sent to the universe!', 'success');
        wishInput.value = '';
        charCount.textContent = '0/500 characters';
        charCount.style.color = '#636e72';
        
        // Update stats
        await updateStats();
        
    } catch (error) {
        console.error('Error adding wish:', error);
        showMessage('Something went wrong. Please try again.', 'error');
    } finally {
        // Re-enable button
        submitBtn.disabled = false;
        submitBtn.innerHTML = '<i class="fas fa-paper-plane"></i> Send Wish to the Universe';
    }
});

// Refresh stats link
refreshLink.addEventListener('click', function(e) {
    e.preventDefault();
    updateStats();
    showMessage('Stats refreshed!', 'info');
    
    // Auto-hide info message
    setTimeout(() => {
        message.style.display = 'none';
    }, 3000);
});

// Initialize on page load
document.addEventListener('DOMContentLoaded', function() {
    updateStats();
    
    // Check if there's a success message in URL (from redirect)
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('success') === 'true') {
        showMessage('✨ Your wish has been sent to the universe!', 'success');
    }
});
