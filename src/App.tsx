import { useState } from 'react'
import { HomePage } from './components/HomePage'
import { MonitorPage } from './components/MonitorPage'
import { shows } from './data/shows'
import './App.css'

export default function App() {
  const [entered, setEntered] = useState(false)
  return entered ? (
    <MonitorPage shows={shows} onBack={() => setEntered(false)} />
  ) : (
    <HomePage onEnter={() => setEntered(true)} />
  )
}
