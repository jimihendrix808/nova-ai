// ================= NOVA AI CORE WITH CROSS-DEVICE SYNC =================

class NovaAI {
    constructor() {
        // Generate unique session ID for this device
        this.sessionId = localStorage.getItem('nova_session_id') || 
                        'nova_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
        localStorage.setItem('nova_session_id', this.sessionId);
        
        this.connectedDevices = [this.sessionId];
        this.memory = this.loadMemory();
        this.initializeEventListeners();
        this.updateMemoryDisplay();
        this.checkForJoinSession();
        this.setupKeyboardShortcuts();
    }

    loadMemory() {
        try {
            const saved = localStorage.getItem("novaMemory");
            if (saved) {
                const parsed = JSON.parse(saved);
                console.log("✅ Loaded memory from:", parsed.devices || ['local']);
                
                // Load connected devices from memory
                if (parsed.devices) {
                    this.connectedDevices = [...new Set([...this.connectedDevices, ...parsed.devices])];
                }
                
                return parsed;
            }
        } catch (error) {
            console.error("Error loading memory:", error);
        }
        return { 
            rules: {}, 
            devices: [this.sessionId],
            sessions: {},
            lastSync: new Date().toISOString()
        };
    }

    saveMemory() {
        try {
            // Update memory with current devices
            this.memory.devices = this.connectedDevices;
            this.memory.lastSync = new Date().toISOString();
            this.memory.sessionId = this.sessionId;
            
            localStorage.setItem("novaMemory", JSON.stringify(this.memory));
            this.updateMemoryDisplay();
            this.updateSyncStatus();
            
            return true;
        } catch (error) {
            console.error("Error saving memory:", error);
            return false;
        }
    }

    // CLEAR MEMORY FUNCTION
    clearMemory() {
        const ruleCount = Object.keys(this.memory.rules).length;
        
        if (ruleCount === 0) {
            return "Memory is already empty!";
        }
        
        // Ask for confirmation
        const confirmed = confirm(`Are you sure you want to clear ${ruleCount} rules from memory?`);
        
        if (!confirmed) {
            return "Clear memory cancelled.";
        }
        
        // Clear memory
        this.memory.rules = {};
        this.memory.sessions = {};
        this.connectedDevices = [this.sessionId]; // Keep only current device
        this.memory.devices = [this.sessionId];
        
        this.saveMemory();
        
        return `🧹 Cleared ${ruleCount} rules from memory.`;
    }

    teach(text) {
        if (!text.includes('"')) return null;

        const match = text.match(/"([^"]+)"/);
        if (!match) return null;

        let content = match[1];
        content = content.replace(/"/g, '').trim();

        if (!content.includes("=")) {
            return 'Teaching format: "trigger=response"';
        }

        const parts = content.split("=");
        const trigger = parts[0].toLowerCase().trim();
        const response = parts.slice(1).join("=").trim();

        if (!trigger || !response) {
            return "I need both a trigger and a response.";
        }

        // Check if rule already exists
        const existingResponse = this.memory.rules[trigger];
        this.memory.rules[trigger] = response;
        
        // Add teaching session info
        this.memory.sessions[trigger] = {
            learned: new Date().toISOString(),
            by: this.sessionId,
            devices: this.connectedDevices
        };

        this.saveMemory();

        return existingResponse 
            ? `Updated! When you say "${trigger}", I'll now reply "${response}"`
            : `✅ Learned! When you say "${trigger}", I'll reply "${response}"`;
    }

    recall(text) {
        const cleanInput = text.toLowerCase().trim();
        
        // Check for exact matches first
        if (this.memory.rules[cleanInput]) {
            return this.memory.rules[cleanInput];
        }
        
        // Check for partial matches
        for (const [trigger, response] of Object.entries(this.memory.rules)) {
            if (cleanInput.includes(trigger)) {
                return response;
            }
        }
        
        return null;
    }

    getMemoryStats() {
        const rules = Object.entries(this.memory.rules);
        return {
            count: rules.length,
            rules: rules.map(([trigger, response]) => `${trigger} → "${response}"`),
            devices: this.connectedDevices.length,
            lastSync: this.memory.lastSync
        };
    }

    updateMemoryDisplay() {
        const stats = this.getMemoryStats();
        const memoryCount = document.getElementById('memoryCount');
        const deviceCount = document.getElementById('deviceCount');
        const memoryDisplay = document.getElementById('memoryDisplay');
        
        if (memoryCount) {
            memoryCount.textContent = stats.count;
        }
        
        if (deviceCount) {
            if (stats.devices > 1) {
                deviceCount.textContent = `${stats.devices} devices`;
                deviceCount.style.color = '#10b981';
            } else {
                deviceCount.textContent = 'This device only';
                deviceCount.style.color = '#94a3b8';
            }
        }
        
        if (memoryDisplay) {
            if (stats.count === 0) {
                memoryDisplay.textContent = "No rules learned yet";
                memoryDisplay.style.color = "#94a3b8";
            } else {
                const recentRules = stats.rules.slice(-3);
                memoryDisplay.innerHTML = `<strong>Recent:</strong> ${recentRules.map(r => r.split('→')[0].trim()).join(', ')}`;
                memoryDisplay.style.color = "#60a5fa";
            }
        }
    }

    updateSyncStatus() {
        const syncStatus = document.getElementById('syncStatus');
        if (syncStatus) {
            if (this.connectedDevices.length > 1) {
                syncStatus.textContent = `✅ Synced across ${this.connectedDevices.length} devices`;
                syncStatus.style.color = '#10b981';
            } else {
                syncStatus.textContent = 'Single device mode';
                syncStatus.style.color = '#94a3b8';
            }
        }
    }

    // ================= CROSS-DEVICE SYNC METHODS =================
    
    createShareLink() {
        // Create shareable data
        const shareData = {
            sessionId: this.sessionId,
            memory: this.memory.rules,
            timestamp: new Date().toISOString()
        };
        
        // Encode to base64 for URL
        const encodedData = btoa(JSON.stringify(shareData));
        const shareUrl = `${window.location.origin}${window.location.pathname}?join=${encodedData}`;
        
        // Display the link
        const container = document.getElementById('shareLinkContainer');
        const link = document.getElementById('shareLink');
        
        if (container && link) {
            link.textContent = shareUrl;
            container.style.display = 'block';
        }
        
        this.showNotification("Share this link with your other device!");
        
        return shareUrl;
    }

    joinSession(encodedData) {
        try {
            const shareData = JSON.parse(atob(encodedData));
            
            // Merge memory from other device
            const newRuleCount = Object.keys(shareData.memory).length;
            const oldRuleCount = Object.keys(this.memory.rules).length;
            
            Object.assign(this.memory.rules, shareData.memory);
            
            // Add to connected devices
            if (!this.connectedDevices.includes(shareData.sessionId)) {
                this.connectedDevices.push(shareData.sessionId);
            }
            
            // Save updated memory
            this.saveMemory();
            
            // Show message
            const addedCount = Object.keys(this.memory.rules).length - oldRuleCount;
            this.showNotification(`✅ Joined! Added ${addedCount} new rules from other device.`);
            
            return true;
        } catch (error) {
            console.error("Join session error:", error);
            this.showNotification("❌ Could not join session. Invalid link.");
            return false;
        }
    }

    checkForJoinSession() {
        const urlParams = new URLSearchParams(window.location.search);
        const joinParam = urlParams.get('join');
        
        if (joinParam) {
            this.joinSession(joinParam);
            // Clear the URL parameter
            window.history.replaceState({}, document.title, window.location.pathname);
        }
    }

    // ================= KEYBOARD SHORTCUTS (FOR COMPUTERS) =================
    setupKeyboardShortcuts() {
        document.addEventListener('keydown', (e) => {
            // Ctrl/Cmd + K to focus input
            if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
                e.preventDefault();
                document.getElementById('input').focus();
            }
            
            // Ctrl/Cmd + L to create share link
            if ((e.ctrlKey || e.metaKey) && e.key === 'l') {
                e.preventDefault();
                this.createShareLink();
            }
            
            // Ctrl/Cmd + Delete to clear memory (with confirmation)
            if ((e.ctrlKey || e.metaKey) && e.key === 'Delete') {
                e.preventDefault();
                const result = this.clearMemory();
                if (window.chat) {
                    window.chat.addMessage(result, 'ai');
                }
            }
            
            // Escape to clear input
            if (e.key === 'Escape') {
                document.getElementById('input').value = '';
            }
        });
    }

    initializeEventListeners() {
        // Share link button
        const shareBtn = document.getElementById('shareLinkBtn');
        if (shareBtn) {
            shareBtn.addEventListener('click', () => {
                const link = this.createShareLink();
                if (window.chat) {
                    window.chat.addMessage(`Share this link with your other device: ${link}`, 'ai');
                }
            });
        }

        // Join session button
        const joinBtn = document.getElementById('joinSessionBtn');
        if (joinBtn) {
            joinBtn.addEventListener('click', () => {
                const sessionCode = prompt("Enter the share code from another device:");
                if (sessionCode) {
                    this.joinSession(sessionCode);
                }
            });
        }

        // Clear memory button
        const clearBtn = document.getElementById('clearMemoryBtn');
        if (clearBtn) {
            clearBtn.addEventListener('click', () => {
                const result = this.clearMemory();
                if (window.chat) {
                    window.chat.addMessage(result, 'ai');
                }
            });
        }
    }

    showNotification(message) {
        // Create a simple notification
        const notification = document.createElement('div');
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: #10b981;
            color: white;
            padding: 10px 20px;
            border-radius: 8px;
            z-index: 1000;
            animation: slideIn 0.3s ease;
            box-shadow: 0 5px 15px rgba(0,0,0,0.3);
        `;
        notification.textContent = message;
        document.body.appendChild(notification);
        
        setTimeout(() => {
            notification.style.animation = 'slideOut 0.3s ease';
            setTimeout(() => notification.remove(), 300);
        }, 3000);
        
        // Add animation styles
        const style = document.createElement('style');
        style.textContent = `
            @keyframes slideIn {
                from { transform: translateX(100%); opacity: 0; }
                to { transform: translateX(0); opacity: 1; }
            }
            @keyframes slideOut {
                from { transform: translateX(0); opacity: 1; }
                to { transform: translateX(100%); opacity: 0; }
            }
        `;
        document.head.appendChild(style);
    }
}

// Create global Nova instance
window.Nova = new NovaAI();

// Utility function for copying to clipboard
window.copyToClipboard = function() {
    const link = document.getElementById('shareLink');
    if (link && link.textContent) {
        navigator.clipboard.writeText(link.textContent).then(() => {
            alert('Link copied to clipboard! Send this to your other device.');
        });
    }
};

// Detect if running on computer (not mobile)
window.isComputer = !/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);

if (window.isComputer) {
    console.log("✅ Running on computer - keyboard shortcuts enabled");
}