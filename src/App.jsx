import { memo, useEffect, useState } from 'react'
import ChatPanel from './components/ChatPanel.jsx'
import MainBar from './components/MainBar.jsx'
import Overlays from './components/Overlays.jsx'
import { loadPlatformModules } from './lib/loadPlatformModules.js'
import { getMode, setMode } from './milton/chatMode.js'

/*
 * The shell is rendered once by React and never re-rendered. The platform
 * modules (public/legacy) render page content into these stable containers
 * by id, so React must not reconcile over their DOM.
 */
const Shell = memo(function Shell() {
  return (
    <>
      <div className="wrap">
        <div className="frame">
          <ChatPanel />
          <main className="main">
            <MainBar />
            <div className="minner" id="app" />
          </main>
        </div>
      </div>
      <Overlays />
    </>
  )
})

export default function App() {
  const [error, setError] = useState(null)

  useEffect(() => {
    loadPlatformModules()
      .then(() => {
        const M = window.M
        // Suggestion chips: a screen can still claim a chip for its own UI; anything else goes to Milton.
        M.acts.ask = (q) => {
          const pg = M.pages[M.route.page]
          if (pg?.ask?.(q)) return
          setMode('open')
          window.dispatchEvent(new CustomEvent('milton:ask', { detail: q }))
        }
        M.acts.chatup = () => setMode(getMode() === 'open' ? 'closed' : 'open')
        /* The pop-up reads worker state from the platform, so it refreshes whenever a screen renders. */
        const renderChat = M.renderChat
        M.renderChat = (...args) => {
          renderChat(...args)
          window.dispatchEvent(new Event('milton:screen'))
        }
        window.dispatchEvent(new Event('milton:screen'))
      })
      .catch(setError)
  }, [])

  return (
    <>
      <Shell />
      {error && (
        <p role="alert" className="load-error">
          {'Milton could not start: '}
          {error.message}
        </p>
      )}
    </>
  )
}
