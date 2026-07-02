import React from 'react'
import ReactDOM from 'react-dom/client'
import BrainZoom from './components/ScrollBrain'
import './styles.css'

function App() {
  return (
    <>
      <BrainZoom />
      <div style={{
        position: 'relative',
        zIndex: 1,
        minHeight: '200vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '2rem',
        textAlign: 'center',
        pointerEvents: 'none'
      }}>
        <h1 style={{ fontSize: '4rem', margin: 0 }}>🧠</h1>
        <h1 style={{ fontSize: '3rem', margin: '0.5rem 0' }}>Brain Website</h1>
        <p style={{ color: '#9fb0c9', fontSize: '1.2rem', maxWidth: '600px' }}>
          Scroll down to explore the brain
        </p>
        <div style={{ 
          marginTop: '2rem',
          color: '#9fb0c9',
          fontSize: '0.9rem',
          opacity: 0.6
        }}>
          ↓ Scroll down ↓
        </div>
      </div>
      <div style={{ height: '200vh' }} />
    </>
  )
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)