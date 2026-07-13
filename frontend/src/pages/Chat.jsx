import { useState, useRef, useEffect } from 'react'
import ChatMessage from '../components/ChatMessage'
import MessageInput from '../components/MessageInput'
import TypingIndicator from '../components/TypingIndicator'
import WelcomeScreen from '../components/WelcomeScreen'
import { api } from '../api'

const SYSTEM_RESPONSES = {
  'List all users': 'I\'ll fetch the user list for you.',
  'System status': 'Let me check the health endpoints.',
  'Create a user': 'To create a user, navigate to Users > New User or I can guide you through the form.',
  'Architecture overview': 'This is a microservices architecture with:\n- User Service (CRUD)\n- Gateway (API routing)\n- gRPC communication\n- React frontend',
}

function getResponse(input) {
  const lower = input.toLowerCase()

  if (lower.includes('user') && (lower.includes('list') || lower.includes('all') || lower.includes('show'))) {
    return 'Fetching user list from the User Service...'
  }
  if (lower.includes('health') || lower.includes('status') || lower.includes('check')) {
    return 'Checking health endpoints for all services...'
  }
  if (lower.includes('create') && lower.includes('user')) {
    return 'To create a new user:\n1. Click "New User" in the sidebar\n2. Fill in name and email\n3. Click Create\n\nThe user will be stored in the database via the User Service.'
  }
  if (lower.includes('architecture') || lower.includes('microservice') || lower.includes('overview')) {
    return 'This system uses a microservices architecture:\n\n- **Gateway**: FastAPI reverse proxy on port 8000\n- **User Service**: CRUD operations for user management\n- **gRPC**: Inter-service communication via Protocol Buffers\n- **Frontend**: React + Vite SPA on port 3000\n\nEach service runs independently and communicates through gRPC.'
  }
  if (lower.includes('delete') || lower.includes('remove')) {
    return 'To delete a user:\n1. Go to Users list\n2. Click Delete on the target user\n3. Confirm in the dialog\n\nThis action cannot be undone.'
  }
  if (lower.includes('hello') || lower.includes('hi') || lower.includes('hey')) {
    return 'Hello! I\'m your microservices assistant. I can help you manage users, check system health, or explain the architecture. What would you like to do?'
  }

  return `I received your message: "${input}"\n\nI can help with:\n- User management (list, create, edit, delete)\n- System health checks\n- Architecture questions\n- Service status\n\nTry asking something specific!`
}

export default function Chat() {
  const [messages, setMessages] = useState([])
  const [loading, setLoading] = useState(false)
  const messagesEndRef = useRef(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages, loading])

  const handleSend = async (text) => {
    const userMsg = { role: 'user', content: text }
    setMessages((prev) => [...prev, userMsg])
    setLoading(true)

    await new Promise((r) => setTimeout(r, 800 + Math.random() * 1200))

    const response = getResponse(text)
    const assistantMsg = { role: 'assistant', content: response }
    setMessages((prev) => [...prev, assistantMsg])
    setLoading(false)
  }

  return (
    <div className="chat-layout">
      <div className="chat-messages">
        {messages.length === 0 && !loading ? (
          <WelcomeScreen onSuggestion={handleSend} />
        ) : (
          <>
            {messages.map((msg, i) => (
              <ChatMessage key={i} role={msg.role} content={msg.content} />
            ))}
            {loading && <TypingIndicator />}
            <div ref={messagesEndRef} />
          </>
        )}
      </div>
      <MessageInput onSend={handleSend} disabled={loading} />
    </div>
  )
}
