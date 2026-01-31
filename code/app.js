// ================= CHAT INTERFACE =================

class ChatInterface {
    constructor() {
        this.messagesContainer = document.getElementById("messages");
        this.input = document.getElementById("input");
        this.sendBtn = document.getElementById("sendBtn");
        this.voices = [];
        this.initialize();
    }

    initialize() {
        this.initializeSpeechSynthesis();
        this.initializeEventListeners();
        this.showWelcomeMessage();
        this.addKeyboardShortcutsHint();
    }

    initializeSpeechSynthesis() {
        speechSynthesis.onvoiceschanged = () => {
            this.voices = speechSynthesis.getVoices();
        };
    }

    initializeEventListeners() {
        // Send message on Enter
        this.input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                this.sendMessage();
            }
        });

        // Send button click
        this.sendBtn.addEventListener('click', () => this.sendMessage());

        // Special commands
        this.input.addEventListener('input', (e) => {
            const text = e.target.value.toLowerCase().trim();
            if (text === '/clear') {
                this.handleClearCommand();
            } else if (text === '/sync') {
                this.handleSyncCommand();
            } else if (text === '/devices') {
                this.handleDevicesCommand();
            } else if (text === '/help' || text === '/?') {
                this.handleHelpCommand();
            }
        });

        // Auto-focus input when clicking anywhere (for computers)
        if (window.isComputer) {
            document.addEventListener('click', (e) => {
                // Don't focus if clicking on input or buttons
                if (!e.target.matches('#input, button, .btn, .sync-btn, .clear-btn')) {
                    this.input.focus();
                }
            });
        }
    }

    async sendMessage() {
        const text = this.input.value.trim();
        if (!text) return;

        // Clear input
        this.input.value = '';
        
        // Add user message
        this.addMessage(text, 'user');

        // Process after delay
        setTimeout(() => {
            // Check for teaching
            const taught = window.Nova.teach(text);
            if (taught) {
                this.addMessage(taught, 'ai');
                this.speak(taught);
                return;
            }

            // Check for recall
            const recalled = window.Nova.recall(text);
            if (recalled) {
                this.addMessage(recalled, 'ai');
                this.speak(recalled);
                return;
            }

            // Default response
            const responses = [
                "I'm still learning! Teach me with \"trigger=response\"",
                "I don't know that yet. Want to teach me?",
                "That's new to me! Use quotes to teach me something new.",
                "I'm not sure about that. You can teach me using: \"word=response\""
            ];
            
            const response = responses[Math.floor(Math.random() * responses.length)];
            this.addMessage(response, 'ai');
            this.speak(response);
        }, 300);
    }

    addMessage(text, sender) {
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${sender}`;
        
        // Format the text
        let displayText = text;
        if (sender === 'user') {
            displayText = 'You: ' + text;
        } else {
            displayText = 'Nova: ' + text;
        }
        
        messageDiv.textContent = displayText;
        this.messagesContainer.appendChild(messageDiv);
        this.messagesContainer.scrollTop = this.messagesContainer.scrollHeight;
    }

    speak(text) {
        if ('speechSynthesis' in window && this.voices.length > 0) {
            const utterance = new SpeechSynthesisUtterance(text);
            utterance.voice = this.voices.find(v => v.lang.startsWith('en')) || this.voices[0];
            utterance.rate = 1.0;
            utterance.pitch = 1.0;
            utterance.volume = 0.8;
            speechSynthesis.speak(utterance);
        }
    }

    showWelcomeMessage() {
        let welcomeMessage = "Hi! I'm Nova. Teach me with \"hello=Hi there!\". ";
        
        if (window.isComputer) {
            welcomeMessage += "Press Ctrl+K to focus input, Ctrl+L to share, Ctrl+Delete to clear memory.";
        } else {
            welcomeMessage += "Use the buttons above to share with other devices!";
        }
        
        this.addMessage(welcomeMessage, 'ai');
        this.speak("Hi! I'm Nova. Teach me using quotes.");
        
        // Auto-focus input on computers
        if (window.isComputer) {
            setTimeout(() => this.input.focus(), 500);
        }
    }

    addKeyboardShortcutsHint() {
        if (window.isComputer) {
            const hint = document.createElement('div');
            hint.className = 'shortcut-hint';
            hint.innerHTML = 'Shortcuts: <kbd>Ctrl+K</kbd> Focus • <kbd>Ctrl+L</kbd> Share • <kbd>Ctrl+Delete</kbd> Clear • <kbd>Esc</kbd> Clear input';
            
            // Insert after input area
            const inputArea = document.querySelector('.input-area');
            if (inputArea) {
                inputArea.parentNode.insertBefore(hint, inputArea.nextSibling);
            }
        }
    }

    handleClearCommand() {
        this.input.value = '';
        const result = window.Nova.clearMemory();
        this.addMessage(result, 'ai');
    }

    handleSyncCommand() {
        this.input.value = '';
        const link = window.Nova.createShareLink();
        this.addMessage(`Share this link with your other device: ${link}`, 'ai');
    }

    handleDevicesCommand() {
        this.input.value = '';
        const stats = window.Nova.getMemoryStats();
        const message = stats.devices > 1 
            ? `✅ Connected to ${stats.devices} devices`
            : "Single device mode. Use /sync to share with other devices.";
        this.addMessage(message, 'ai');
    }

    handleHelpCommand() {
        this.input.value = '';
        const helpText = `
Available commands:
• /clear - Clear all memory
• /sync - Create share link for other devices
• /devices - Show connected devices
• /help - Show this help

Teaching format: "trigger=response"
Example: "hello=Hi there!"
        `.trim();
        
        this.addMessage(helpText, 'ai');
    }
}

// Initialize chat interface when page loads
document.addEventListener('DOMContentLoaded', () => {
    window.chat = new ChatInterface();
});

// Export memory function (for debugging)
window.exportMemory = function() {
    const memory = JSON.parse(localStorage.getItem("novaMemory") || "{}");
    const dataStr = JSON.stringify(memory, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
    const exportFileDefaultName = 'nova-memory.json';
    
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
};

// Import memory function (for debugging)
window.importMemory = function() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    
    input.onchange = e => { 
        const file = e.target.files[0];
        const reader = new FileReader();
        
        reader.onload = function(e) {
            const contents = e.target.result;
            localStorage.setItem("novaMemory", contents);
            location.reload();
        };
        
        reader.readAsText(file); 
    };
    
    input.click();
};