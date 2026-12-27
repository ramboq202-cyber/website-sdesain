import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { MotionConfig } from 'framer-motion'
import App from './App'
import { ShopProvider } from './store'
import './styles.css'
import './storefront-reference.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <MotionConfig reducedMotion="user">
        <ShopProvider><App /></ShopProvider>
      </MotionConfig>
    </BrowserRouter>
  </React.StrictMode>,
)