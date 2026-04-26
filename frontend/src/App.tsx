import React from 'react'
import { Routes, Route } from 'react-router-dom'
import Navbar from './components/Navbar'
import SteampunkBackground from './components/SteampunkBackground'
import HomePage from './pages/HomePage'
import AssistantsPage from './pages/AssistantsPage'
import AssistantDetailPage from './pages/AssistantDetailPage'

const App: React.FC = () => {
  return (
    <>
      <SteampunkBackground />
      <div style={{ position: 'relative', zIndex: 1 }}>
        <Navbar />
        <main>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/assistants" element={<AssistantsPage />} />
            <Route path="/assistants/:id" element={<AssistantDetailPage />} />
          </Routes>
        </main>
      </div>
    </>
  )
}

export default App
