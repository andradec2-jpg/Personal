import { Link, useNavigate } from 'react-router-dom'
import {FaUserCircle} from "react-icons/fa";
import { useState } from "react";

const API = "/auth";

export default function Login() {

    const navigate = useNavigate();
    const [mode, setMode] = useState("Login"); 
    const [username, setUsername] = useState(""); 
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");

    const isSignup = mode === "signup";

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
          // Sign up first, if on the Sign Up tab
          if (isSignup) {
              const reg = await fetch(`${API}/register`, {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ email, password, username, pronouns: "" }),
              });
              if (!reg.ok) {
                  const err = await reg.json();
                  alert(err.msg || err.error || "Registration failed");
                  return;
              }
          }
  
          // Log in 
          const res = await fetch(`${API}/login`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ email, password }),
          });
  
          if (!res.ok) {
              const err = await res.json();
              alert(err.msg || err.error || "Login failed");
              return;
          }
  
          const data = await res.json();
          console.log("Login respone:", data);
          localStorage.setItem("token", data.token);
          localStorage.setItem("username", data.user?.username || data.username || username); 
          navigate("/calendar");
      } catch (err) {
          console.error(err);
          alert("Can't reach the server. Is it running?");
      }
  };

  return (
    <div className="home">
      <nav className="navbar">
        <h1 className="logo">CanvasGroups</h1>
        <FaUserCircle 
            className="profile-icon" 
            size={32} />
      </nav>

      <div className='login-container'>
        <form className='login-box' onSubmit={handleSubmit}>
        
        <div className="auth-tabs">
          <button
            type="button"
            className={!isSignup ? "tab active" : "tab"}
            onClick={() => setMode("login")}
          >
            Log In
          </button>

          <button
            type="button"
            className={isSignup ? "tab active" : "tab"}
            onClick={() => setMode("signup")}
          >

            Sign Up

          </button>
        </div>

        <h2>{isSignup ? "Sign Up" : "Login"}</h2>

        {isSignup && (
          <>
            <label htmlFor="username">Username</label>
            <input
              id="username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Choose a username"
            />
          </>
        )}

        <label htmlFor='email'>Email</label>
        <input
            id='email'
            type='email'
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Enter your email"
        />
    
        <label htmlFor="password">Password</label>
        <input
          id="password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="***************"
        />

        <button type='submit'>Log in </button>

      </form>
    </div>
</div>
  )
}
