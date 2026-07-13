import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <div className="page-layout">
      <div className="page-container">
        <div className="not-found">
          <h1>404</h1>
          <p>Page not found</p>
          <Link to="/" className="btn btn-primary">Go Home</Link>
        </div>
      </div>
    </div>
  )
}
