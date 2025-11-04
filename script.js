// Create simple background
function createBackground() {
  const container = document.createElement('div');
  container.className = 'bg-3d';
  document.body.prepend(container);
}

const API_BASE = 'http://localhost:3000/api';
let currentChatId = null;
let chats = [];

// DOM Elements
const messagesContainer = document.getElementById('messagesContainer');
const messageInput = document.getElementById('messageInput');
const typingIndicator = document.getElementById('typing');
const chatHistorySidebar = document.getElementById('chatHistorySidebar');

// Initialize
function init() {
  createBackground();
  loadChatHistory();
  addWelcomeMessage();
  console.log('🚀 GoSoft AI Chat initialized!');
}

// Add welcome message
function addWelcomeMessage() {
  messagesContainer.innerHTML = '';
  const welcomeMsg = document.createElement('div');
  welcomeMsg.className = 'message ai-message';
  welcomeMsg.innerHTML = `
    <div class="message-content">
      <div class="avatar ai-avatar">AI</div>
      <div class="message-text">
        <strong>Hello! I'm GoSoft AI</strong><br><br>
        Created by Baryab Mustafa and Mustafa Nawaz. I'm here to help you with anything you need!<br><br>
        Feel free to ask me questions, get help with coding, or just have a conversation. How can I assist you today?
      </div>
    </div>
  `;
  messagesContainer.appendChild(welcomeMsg);
}

// Load chat history from server
async function loadChatHistory() {
  try {
    const response = await fetch(`${API_BASE}/chats`);
    const data = await response.json();
    
    if (response.ok) {
      chats = data.chats;
      renderChatHistory();
    }
  } catch (error) {
    console.error('Error loading chat history:', error);
  }
}

// Render chat history in sidebar
function renderChatHistory() {
  const sidebar = document.getElementById('chatHistorySidebar');
  sidebar.innerHTML = '<div class="section-title">Today</div>';
  
  if (chats.length === 0) {
    const noChats = document.createElement('div');
    noChats.className = 'chat-item';
    noChats.innerHTML = `
      <div class="chat-item-content">
        <i class="fas fa-inbox"></i>
        <span class="chat-item-title">No chats yet</span>
      </div>
    `;
    noChats.style.opacity = '0.7';
    sidebar.appendChild(noChats);
    return;
  }
  
  chats.forEach(chat => {
    createChatItem(chat, sidebar);
  });
}

// Create chat item with delete button
function createChatItem(chat, container) {
  const chatItem = document.createElement('div');
  chatItem.className = `chat-item ${chat.id === currentChatId ? 'active' : ''}`;
  chatItem.innerHTML = `
    <div class="chat-item-content">
      <i class="fas fa-message"></i>
      <span class="chat-item-title">${chat.title}</span>
    </div>
    <div class="chat-item-actions">
      <button class="delete-chat-btn" onclick="showDeleteConfirmation('${chat.id}', event)">
        <i class="fas fa-trash"></i>
      </button>
    </div>
  `;
  
  chatItem.addEventListener('click', (e) => {
    if (!e.target.closest('.delete-chat-btn')) {
      loadChat(chat.id);
    }
  });
  
  container.appendChild(chatItem);
}

// Show delete confirmation modal
function showDeleteConfirmation(chatId, event) {
  event.stopPropagation();
  
  const modal = document.createElement('div');
  modal.className = 'delete-modal';
  modal.style.display = 'flex';
  modal.innerHTML = `
    <div class="delete-modal-content">
      <h3>Delete Chat</h3>
      <p>Are you sure you want to delete this chat? This action cannot be undone.</p>
      <div class="modal-actions">
        <button class="modal-btn cancel" onclick="closeDeleteModal()">Cancel</button>
        <button class="modal-btn delete" onclick="deleteChat('${chatId}')">Delete</button>
      </div>
    </div>
  `;
  
  document.body.appendChild(modal);
  
  // Close modal when clicking outside
  modal.addEventListener('click', (e) => {
    if (e.target === modal) {
      closeDeleteModal();
    }
  });
}

// Close delete modal
function closeDeleteModal() {
  const modal = document.querySelector('.delete-modal');
  if (modal) {
    modal.remove();
  }
}

// Delete chat
async function deleteChat(chatId) {
  try {
    const response = await fetch(`${API_BASE}/chats/${chatId}`, {
      method: 'DELETE'
    });
    
    if (response.ok) {
      // Remove from local array
      chats = chats.filter(chat => chat.id !== chatId);
      
      // If deleted chat was current, clear messages
      if (currentChatId === chatId) {
        currentChatId = null;
        addWelcomeMessage();
      }
      
      // Re-render sidebar
      renderChatHistory();
      
      // Close modal
      closeDeleteModal();
    } else {
      alert('Failed to delete chat');
    }
  } catch (error) {
    console.error('Error deleting chat:', error);
    alert('Error deleting chat');
  }
}

// Load specific chat
function loadChat(chatId) {
  currentChatId = chatId;
  const chat = chats.find(c => c.id === chatId);
  
  if (chat) {
    // Clear messages and load this chat
    messagesContainer.innerHTML = '';
    
    // Add the Q&A from this chat
    addMessageToUI(chat.question, true);
    addMessageToUI(chat.answer, false);
    
    // Update chat history highlighting
    renderChatHistory();
  }
}

// New chat
function newChat() {
  // Remove active class from all chat items
  document.querySelectorAll('.chat-item').forEach(item => {
    item.classList.remove('active');
  });
  
  currentChatId = null;
  addWelcomeMessage();
}

// Handle input
function autoResize(textarea) {
  textarea.style.height = 'auto';
  textarea.style.height = Math.min(textarea.scrollHeight, 200) + 'px';
}

function handleKeyPress(event) {
  if (event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault();
    sendMessage();
  }
}

// Send message to API
async function sendMessage() {
  const message = messageInput.value.trim();
  
  if (!message) return;

  // Add user message to UI
  addMessageToUI(message, true);
  messageInput.value = '';
  autoResize(messageInput);

  // Show typing indicator
  typingIndicator.style.display = 'block';
  scrollToBottom();

  try {
    const response = await fetch(`${API_BASE}/ask`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ question: message }),
    });

    const data = await response.json();
    
    // Hide typing indicator
    typingIndicator.style.display = 'none';
    
    if (response.ok) {
      addMessageToUI(data.answer, false);
      
      // Reload chat history to show new chat
      await loadChatHistory();
    } else {
      addMessageToUI('Error: ' + (data.error || 'Failed to get response'), false);
    }
  } catch (error) {
    typingIndicator.style.display = 'none';
    addMessageToUI('Network error. Please check if server is running.', false);
  }
}

// Add message to UI
function addMessageToUI(content, isUser) {
  const messageDiv = document.createElement('div');
  messageDiv.className = `message ${isUser ? 'user-message' : 'ai-message'}`;
  
  const avatar = isUser ? 'U' : 'AI';
  const avatarClass = isUser ? 'user-avatar' : 'ai-avatar';
  
  // Use marked.js to parse markdown in AI responses
  const formattedContent = isUser ? content : marked.parse(content);
  
  messageDiv.innerHTML = `
    <div class="message-content">
      <div class="avatar ${avatarClass}">${avatar}</div>
      <div class="message-text">${formattedContent}</div>
    </div>
  `;
  
  messagesContainer.appendChild(messageDiv);
  scrollToBottom();
}

// Scroll to bottom of messages
function scrollToBottom() {
  messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

// Clear all chats
async function clearAllChats() {
  if (confirm('Are you sure you want to clear all chat history?')) {
    try {
      const response = await fetch(`${API_BASE}/chats`, {
        method: 'DELETE'
      });
      
      if (response.ok) {
        chats = [];
        renderChatHistory();
        newChat();
      }
    } catch (error) {
      console.error('Error clearing chats:', error);
    }
  }
}

// Initialize when page loads
window.addEventListener('load', init);

// Make functions globally available
window.newChat = newChat;
window.clearAllChats = clearAllChats;
window.showDeleteConfirmation = showDeleteConfirmation;
window.closeDeleteModal = closeDeleteModal;
window.deleteChat = deleteChat;