import { useState, useEffect, useRef } from 'react'
import { io } from "socket.io-client";
import './App.css'

function App() {
  const [socket, setSocket] = useState(null)
  const [messages, setMessages] = useState([])
  const [inputText, setInputText] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isTyping, setIsTyping] = useState(false)
  const [copiedId, setCopiedId] = useState(null)
  const messagesEndRef = useRef(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const handleSendMessage = () => {
    if (inputText.trim() === '') return

    const userMessage = {
      id: Date.now(),
      text: inputText,
      timestamp: new Date().toLocaleTimeString(),
      sender: 'user',
      reactions: []
    }

    setMessages(prevMessages => [...prevMessages, userMessage])
    setIsLoading(true)
    
    socket.emit('ai-message', inputText)
    setInputText('')
  }

  const handleInputChange = (e) => {
    setInputText(e.target.value)
  }

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSendMessage()
    }
  }

  const handleCopyMessage = (messageId, text) => {
    navigator.clipboard.writeText(text)
    setCopiedId(messageId)
    setTimeout(() => setCopiedId(null), 2000)
  }

  const handleClearChat = () => {
    if (window.confirm('Are you sure you want to clear all messages?')) {
      setMessages([])
    }
  }

  const handleAddReaction = (messageId, emoji) => {
    setMessages(prevMessages => 
      prevMessages.map(msg => 
        msg.id === messageId 
          ? { ...msg, reactions: [...(msg.reactions || []), emoji] }
          : msg
      )
    )
  }

  useEffect(() => {
    let socketInstance = io("http://localhost:3000"); 
    setSocket(socketInstance)

    socketInstance.on('ai-message-response', (response) => {
      setIsLoading(false)
      setIsTyping(false)

      const botMessage = {
        id: Date.now() + 1,
        text: response,
        timestamp: new Date().toLocaleTimeString(),
        sender: 'bot',
        reactions: []
      }

      setMessages(prevMessages => [...prevMessages, botMessage])
    })

    return () => {
      socketInstance.disconnect()
    }
  }, []);

  return (
    <div className="chat-container">
      <div className="chat-header">
        <div className="header-content">
          <h1>💬 Chat Interface</h1>
          <button 
            onClick={handleClearChat}
            className="clear-btn"
            title="Clear all messages"
          >
            🗑️ Clear
          </button>
        </div>
      </div>
      
      <div className="chat-messages">
        {messages.length === 0 ? (
          <div className="no-messages">
            <p>✨ Start a conversation...</p>
          </div>
        ) : (
          <>
            {messages.map((message) => (
              <div 
                key={message.id} 
                className={`message-wrapper ${message.sender === 'user' ? 'user-wrapper' : 'bot-wrapper'}`}
              >
                <div className={`message ${message.sender === 'user' ? 'user-message' : 'bot-message'}`}>
                  <div className="message-content">
                    <span className="message-text">{message.text}</span>
                    <span className="message-timestamp">{message.timestamp}</span>
                  </div>
                  <div className="message-actions">
                    <button
                      className="action-btn copy-btn"
                      onClick={() => handleCopyMessage(message.id, message.text)}
                      title="Copy message"
                    >
                      {copiedId === message.id ? '✓ Copied' : '📋'}
                    </button>
                    <div className="emoji-reactions">
                      {['👍', '❤️', '😂', '🎉'].map((emoji) => (
                        <button
                          key={emoji}
                          className="emoji-btn"
                          onClick={() => handleAddReaction(message.id, emoji)}
                          title="Add reaction"
                        >
                          {emoji}
                        </button>
                      ))}
                    </div>
                    {message.reactions && message.reactions.length > 0 && (
                      <div className="reactions-display">
                        {message.reactions.map((emoji, idx) => (
                          <span key={idx} className="reaction-emoji">{emoji}</span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
            {isTyping && (
              <div className="message-wrapper bot-wrapper">
                <div className="message bot-message typing-indicator">
                  <div className="typing-dot"></div>
                  <div className="typing-dot"></div>
                  <div className="typing-dot"></div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </>
        )}
      </div>

      <div className="chat-input">
        <textarea
          value={inputText}
          onChange={handleInputChange}
          onKeyPress={handleKeyPress}
          placeholder="Type your message... (Shift+Enter for new line)"
          className="input-field"
          rows="1"
        />
        <button 
          onClick={handleSendMessage}
          className={`send-button ${isLoading ? 'loading' : ''}`}
          disabled={inputText.trim() === '' || isLoading}
        >
          {isLoading ? '⏳' : '📤'} Send
        </button>
      </div>
    </div>
  )
}

export default App
