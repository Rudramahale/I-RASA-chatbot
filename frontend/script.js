const chatBox = document.getElementById('chat-box');
const typingIndicator = document.getElementById('typing-indicator');
const categoryButtons = document.getElementById('category-buttons');

// Scroll to bottom
function scrollToBottom() {
    chatBox.scrollTop = chatBox.scrollHeight;
}

// Add a message to the chat
function addMessage(content, sender) {
    const msgDiv = document.createElement('div');
    msgDiv.classList.add('message', sender);
    
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    
    msgDiv.innerHTML = `
        <div class="message-content">${content}</div>
        <div class="message-time">${time}</div>
    `;
    
    chatBox.appendChild(msgDiv);
    scrollToBottom();
}

// Show/hide typing indicator
function setTyping(isTyping) {
    if (isTyping) {
        typingIndicator.classList.remove('hidden');
        scrollToBottom();
    } else {
        typingIndicator.classList.add('hidden');
    }
}

function escapeHtml(value) {
    return value
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

// Get bot response from FastAPI backend
async function getBotResponse(text) {
    try {
        const response = await fetch('http://localhost:8000/chat', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ message: text })
        });
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        return data.response;
    } catch (error) {
        console.error("Error fetching bot response:", error);
        return "Sorry, I am currently experiencing connection issues. Please try again later.";
    }
}

// Load the available categories from the backend
async function loadCategories() {
    try {
        const response = await fetch('http://localhost:8000/categories');
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        const data = await response.json();
        renderCategoryButtons(data.categories);
    } catch (error) {
        console.error("Error loading categories:", error);
        categoryButtons.innerHTML = '<span class="category-loading">Unable to load categories. Please refresh.</span>';
    }
}

function renderCategoryButtons(categories) {
    if (!Array.isArray(categories) || categories.length === 0) {
        categoryButtons.innerHTML = '<span class="category-loading">No categories available.</span>';
        return;
    }

    categoryButtons.innerHTML = categories
        .map(category => `
            <button class="option-btn" data-message="${escapeHtml(category)}">${escapeHtml(category)}</button>
        `)
        .join('');

    bindOptionButtons(categoryButtons);
}

function bindOptionButtons(container) {
    container.querySelectorAll('.option-btn').forEach(button => {
        button.addEventListener('click', () => {
            const message = button.getAttribute('data-message');
            handleSend(message);
        });
    });
}

// Handle sending message
async function handleSend(text) {
    // Add user message
    addMessage(text, 'user');

    // Show typing indicator
    setTyping(true);
    
    // Fetch response from backend
    const response = await getBotResponse(text);
    
    // Hide typing indicator and add bot message
    setTyping(false);
    addBotMessage(response);
}

// Add bot message, parsing for perfumes
function addBotMessage(response) {
    const msgDiv = document.createElement('div');
    msgDiv.classList.add('message', 'bot');
    
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    
    // Check if response contains perfume list
    if (response.includes('• ')) {
        const parts = response.split('<br>');
        let content = '';
        let perfumes = [];
        for (let part of parts) {
            if (part.startsWith('• ')) {
                perfumes.push(part.substring(2));
            } else {
                content += part + '<br>';
            }
        }
        content = content.replace(/<br>$/, '');
        
        msgDiv.innerHTML = `
            <div class="message-content">${content}<br>Pick the perfumes which you want to know information</div>
            <div class="option-buttons">
                ${perfumes.map(p => `<button class="option-btn" data-message="${escapeHtml(p)}">${escapeHtml(p)}</button>`).join('')}
            </div>
            <div class="message-time">${time}</div>
        `;
        
        chatBox.appendChild(msgDiv);
        scrollToBottom();
        
        msgDiv.querySelectorAll('.option-btn').forEach(button => {
            button.addEventListener('click', () => {
                const message = button.getAttribute('data-message');
                handleSend(message);
            });
        });
    } else {
        msgDiv.innerHTML = `
            <div class="message-content">${response}</div>
            <div class="message-time">${time}</div>
        `;
        
        chatBox.appendChild(msgDiv);
        scrollToBottom();
    }
}

loadCategories();
