export default function WelcomeScreen({ onSuggestion }) {
  const suggestions = [
    { title: 'List all users', desc: 'Show me all registered users' },
    { title: 'System status', desc: 'Check the health of all services' },
    { title: 'Create a user', desc: 'Guide me through user creation' },
    { title: 'Architecture overview', desc: 'Explain the microservices setup' },
  ]

  return (
    <div className="welcome-screen">
      <div className="welcome-icon">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
      </div>
      <h2 className="welcome-title">How can I help you?</h2>
      <p className="welcome-subtitle">
        I can help you manage users, check system health, or answer questions about your microservices.
      </p>
      <div className="suggestion-grid">
        {suggestions.map((s) => (
          <button
            key={s.title}
            className="suggestion-card"
            onClick={() => onSuggestion(s.title)}
          >
            <div className="suggestion-card-title">{s.title}</div>
            <div className="suggestion-card-desc">{s.desc}</div>
          </button>
        ))}
      </div>
    </div>
  )
}
