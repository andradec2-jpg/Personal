import { Link } from 'react-router-dom'

export default function Home() {
  return (
    <div className="home">
      <nav className="navbar">
        <h1 className="logo">CanvasGroups</h1>
        <Link to="/login" className="btn">Log In</Link>
      </nav>

      <section className="hero">
        <h2>Plan your week without the chaos</h2>
        <p>Events, availability, and scheduling in one place.</p>
        <Link to="/login" className="btn btn-big">Get Started</Link>
      </section>
    </div>
  )
}