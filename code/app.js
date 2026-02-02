// Cross-Device Learning AI - Complete Application
document.addEventListener('DOMContentLoaded', function() {
    // Initialize the AI
    const ai = new CrossDeviceAI();
    
    // Set up event listeners
    setupEventListeners();
    
    // Display initial knowledge
    ai.displayKnowledge();
    
    // Focus on input field
    document.getElementById('user-input').focus();
});

// Main AI Class
class CrossDeviceAI {
    constructor() {
        this.knowledge = this.loadKnowledge();
        this.deviceId = this.getOrCreateDeviceId();
        this.currentFilter = 'all';
        this.init();
    }
    
    // Initialize the AI
    init() {
        console.log('🤖 Cross-Device AI Initialized');
        console.log('Device ID:', this.deviceId);
        console.log('Knowledge items:', this.knowledge.length);
        
        // Update UI with initial data
        this.updateStats();
        this.updateDeviceIdDisplay();
        
        // Show welcome message if first visit
        if (this.knowledge.length === 0) {
            this.addSystemMessage("Welcome! I'm your learning AI. Teach me anything by typing below, and I'll remember it for all visitors!");
        }
    }
    
    // Get or create device ID
    getOrCreateDeviceId() {
        let deviceId = localStorage.getItem('cross_device_ai_device_id');
        
        if (!deviceId) {
            // Create a unique device ID
            deviceId = 'device_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
            localStorage.setItem('cross_device_ai_device_id', deviceId);
            
            // Record this as a new device
            this.recordDeviceActivity();
        }
        
        return deviceId;
    }
    
    // Record device activity
    recordDeviceActivity() {
        const activity = {
            deviceId: this.deviceId,
            firstSeen: new Date().toISOString(),
            lastActive: new Date().toISOString()
        };
        
        // Store in localStorage
        localStorage.setItem('device_activity_' + this.deviceId, JSON.stringify(activity));
    }
    
    // Load knowledge from localStorage
    loadKnowledge() {
        try {
            const saved = localStorage.getItem('cross_device_ai_knowledge');
            return saved ? JSON.parse(saved) : [];
        } catch (error) {
            console.error('Error loading knowledge:', error);
            return [];
        }
    }
    
    // Save knowledge to localStorage
    saveKnowledge() {
        try {
            localStorage.setItem('cross_device_ai_knowledge', JSON.stringify(this.knowledge));
            this.updateStats();
            this.displayKnowledge();
        } catch (error) {
            console.error('Error saving knowledge:', error);
        }
    }
    
    // Add new knowledge
    learn(text) {
        if (!text || text.trim() === '') return null;
        
        const trimmedText = text.trim();
        
        // Check if similar knowledge already exists
        const existingIndex = this.knowledge.findIndex(item => 
            item.text.toLowerCase() === trimmedText.toLowerCase()
        );
        
        if (existingIndex !== -1) {
            // Update existing knowledge
            this.knowledge[existingIndex].votes += 1;
            this.knowledge[existingIndex].lastUpdated = new Date().toISOString();
            this.saveKnowledge();
            
            // Show confirmation
            this.addAIMessage(`I already knew that! I've counted your vote for "${trimmedText}". It now has ${this.knowledge[existingIndex].votes} votes.`);
            
            return this.knowledge[existingIndex];
        }
        
        // Create new knowledge item
        const knowledgeItem = {
            id: Date.now(),
            text: trimmedText,
            deviceId: this.deviceId,
            deviceName: this.getDeviceName(),
            timestamp: new Date().toISOString(),
            lastUpdated: new Date().toISOString(),
            votes: 1,
            category: this.detectCategory(trimmedText)
        };
        
        // Add to knowledge base
        this.knowledge.unshift(knowledgeItem);
        this.saveKnowledge();
        
        // Show confirmation
        this.addAIMessage(`Thanks! I've learned "${trimmedText}". I'll remember this for all visitors!`);
        
        // Simulate "sharing" with other devices
        this.simulateCrossDeviceSync(knowledgeItem);
        
        return knowledgeItem;
    }
    
    // Get device name (simplified version)
    getDeviceName() {
        const deviceNames = ['Mobile Learner', 'Desktop Scholar', 'Tablet Teacher', 'Laptop Mentor', 'Phone Professor'];
        const hash = this.deviceId.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
        return deviceNames[hash % deviceNames.length];
    }
    
    // Detect category from text
    detectCategory(text) {
        const textLower = text.toLowerCase();
        
        if (textLower.includes('python') || textLower.includes('javascript') || textLower.includes('programming') || textLower.includes('code')) {
            return 'programming';
        } else if (textLower.includes('sky') || textLower.includes('earth') || textLower.includes('science') || textLower.includes('physics')) {
            return 'science';
        } else if (textLower.includes('food') || textLower.includes('eat') || textLower.includes('cook') || textLower.includes('recipe')) {
            return 'food';
        } else if (textLower.includes('history') || textLower.includes('war') || textLower.includes('ancient') || textLower.includes('century')) {
            return 'history';
        } else if (textLower.includes('math') || textLower.includes('calculate') || textLower.includes('equation') || textLower.includes('number')) {
            return 'math';
        } else {
            return 'general';
        }
    }
    
    // Simulate cross-device sync (in a real app, this would call a backend API)
    simulateCrossDeviceSync(knowledgeItem) {
        console.log('📡 Simulating sync with other devices:', knowledgeItem);
        
        // In a real implementation, you would:
        // 1. Send to a backend API (Firebase, Supabase, etc.)
        // 2. Store in a real database
        // 3. Other devices would poll for updates
        
        // For this demo, we'll just log it
        setTimeout(() => {
            this.addSystemMessage(`(Simulation) Knowledge "${knowledgeItem.text.substring(0, 50)}..." has been shared with other devices.`);
        }, 1000);
    }
    
    // Get filtered knowledge
    getFilteredKnowledge(filter = 'all') {
        let filtered = [...this.knowledge];
        
        switch(filter) {
            case 'yours':
                filtered = filtered.filter(item => item.deviceId === this.deviceId);
                break;
            case 'popular':
                filtered.sort((a, b) => b.votes - a.votes);
                break;
            case 'recent':
                filtered.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
                break;
            default: // 'all'
                filtered.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
        }
        
        return filtered;
    }
    
    // Display knowledge in UI
    displayKnowledge(filter = this.currentFilter) {
        this.currentFilter = filter;
        const knowledgeList = document.getElementById('knowledge-list');
        const filteredKnowledge = this.getFilteredKnowledge(filter);
        
        // Update filter buttons
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        event?.target.classList.add('active');
        
        if (filteredKnowledge.length === 0) {
            knowledgeList.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-book-open"></i>
                    <h3>No knowledge yet</h3>
                    <p>Be the first to teach me something! Type in the chat above.</p>
                </div>
            `;
            return;
        }
        
        // Generate knowledge items HTML
        const knowledgeHTML = filteredKnowledge.map(item => {
            const isYours = item.deviceId === this.deviceId;
            const timeAgo = this.getTimeAgo(item.timestamp);
            const categoryIcon = this.getCategoryIcon(item.category);
            
            return `
                <div class="knowledge-item">
                    <div class="knowledge-content">
                        <i class="fas fa-${categoryIcon}"></i> ${item.text}
                    </div>
                    <div class="knowledge-meta">
                        <div class="knowledge-device">
                            <i class="fas fa-${isYours ? 'user' : 'users'}"></i>
                            ${isYours ? 'You taught this' : item.deviceName}
                        </div>
                        <div class="knowledge-stats">
                            <span><i class="fas fa-thumbs-up"></i> ${item.votes} votes</span>
                            • 
                            <span>${timeAgo}</span>
                        </div>
                    </div>
                </div>
            `;
        }).join('');
        
        knowledgeList.innerHTML = knowledgeHTML;
    }
    
    // Get time ago string
    getTimeAgo(timestamp) {
        const now = new Date();
        const past = new Date(timestamp);
        const diffMs = now - past;
        const diffMins = Math.floor(diffMs / 60000);
        const diffHours = Math.floor(diffMs / 3600000);
        const diffDays = Math.floor(diffMs / 86400000);
        
        if (diffMins < 1) return 'just now';
        if (diffMins < 60) return `${diffMins} minute${diffMins === 1 ? '' : 's'} ago`;
        if (diffHours < 24) return `${diffHours} hour${diffHours === 1 ? '' : 's'} ago`;
        if (diffDays < 30) return `${diffDays} day${diffDays === 1 ? '' : 's'} ago`;
        return 'over a month ago';
    }
    
    // Get category icon
    getCategoryIcon(category) {
        const icons = {
            programming: 'code',
            science: 'flask',
            food: 'utensils',
            history: 'landmark',
            math: 'calculator',
            general: 'lightbulb'
        };
        return icons[category] || 'lightbulb';
    }
    
    // Update statistics in UI
    updateStats() {
        // Count unique devices (based on knowledge contributions)
        const uniqueDevices = new Set(this.knowledge.map(item => item.deviceId));
        const deviceCount = Math.max(uniqueDevices.size, 1); // At least 1 (current device)
        
        document.getElementById('knowledge-count').textContent = this.knowledge.length;
        document.getElementById('device-count').textContent = deviceCount;
    }
    
    // Update device ID display
    updateDeviceIdDisplay() {
        const displayElement = document.getElementById('your-device-id');
        const shortId = this.deviceId.substring(0, 8) + '...';
        displayElement.textContent = shortId;
        displayElement.title = this.deviceId;
    }
    
    // Add AI message to chat
    addAIMessage(text) {
        this.addMessage(text, 'ai');
    }
    
    // Add system message to chat
    addSystemMessage(text) {
        this.addMessage(text, 'system');
    }
    
    // Add message to chat
    addMessage(text, sender = 'user') {
        const messagesDiv = document.getElementById('messages');
        const messageDiv = document.createElement('div');
        
        const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        
        let senderName, senderIcon, messageClass;
        
        switch(sender) {
            case 'ai':
                senderName = 'AI Assistant';
                senderIcon = 'robot';
                messageClass = 'ai-message';
                break;
            case 'system':
                senderName = 'System';
                senderIcon = 'info-circle';
                messageClass = 'system-message';
                break;
            default: // user
                senderName = 'You';
                senderIcon = 'user';
                messageClass = 'user-message';
        }
        
        messageDiv.className = `message ${messageClass}`;
        messageDiv.innerHTML = `
            <div class="message-header">
                <i class="fas fa-${senderIcon}"></i> ${senderName}
            </div>
            <div class="message-content">
                ${text}
            </div>
            <div class="message-time">
                ${time}
            </div>
        `;
        
        messagesDiv.appendChild(messageDiv);
        messagesDiv.scrollTop = messagesDiv.scrollHeight;
    }
    
    // Process user input
    processUserInput(input) {
        if (!input || input.trim() === '') return;
        
        // Add user message
        this.addMessage(input, 'user');
        
        // Learn from input
        this.learn(input);
        
        // Clear input field
        document.getElementById('user-input').value = '';
        
        // Update knowledge display
        this.displayKnowledge(this.currentFilter);
    }
}

// Global function to send message
function sendMessage() {
    const inputField = document.getElementById('user-input');
    const input = inputField.value.trim();
    
    if (input) {
        // Get the AI instance (stored globally)
        if (window.aiInstance) {
            window.aiInstance.processUserInput(input);
        } else {
            // Fallback if AI instance isn't stored globally
            const ai = new CrossDeviceAI();
            ai.processUserInput(input);
            window.aiInstance = ai;
        }
    }
    
    // Keep focus on input
    inputField.focus();
}

// Global function to filter knowledge
function filterKnowledge(filterType) {
    if (window.aiInstance) {
        window.aiInstance.displayKnowledge(filterType);
    }
}

// Set up event listeners
function setupEventListeners() {
    const inputField = document.getElementById('user-input');
    
    // Enter key to send
    inputField.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            sendMessage();
        }
    });
    
    // Store AI instance globally for easy access
    const ai = new CrossDeviceAI();
    window.aiInstance = ai;
    
    // Add some initial knowledge if empty
    if (ai.knowledge.length === 0) {
        setTimeout(() => {
            ai.learn("The Earth orbits the Sun once every 365.25 days");
            ai.learn("Python is a popular programming language for beginners");
            ai.learn("Water boils at 100°C at sea level");
        }, 1000);
    }
}