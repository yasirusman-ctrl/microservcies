export default function ChatMessage({ role, content }) {
  return (
    <div className={`message ${role}`}>
      <div className="message-avatar">
        {role === 'user' ? 'U' : 'AI'}
      </div>
      <div className="message-content">
        <div className="message-role">{role === 'user' ? 'You' : 'Assistant'}</div>
        <div className="message-body">
          {content.split('\n').map((line, i) => (
            <p key={i}>{line || '\u00A0'}</p>
          ))}
        </div>
      </div>
    </div>
  )
}
