import { useState, useCallback, useRef, useEffect } from 'react'
import "prismjs/themes/prism-tomorrow.css"
import Editor from "react-simple-code-editor"
import prism from "prismjs"
import Markdown from "react-markdown"
import rehypeHighlight from "rehype-highlight";
import "highlight.js/styles/github-dark.css";
import axios from 'axios'
import './App.css'

function App() {
  const [code, setCode] = useState(`function sum() {
  return 1 + 1
}`)

  const [review, setReview] = useState(``)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [activeTab, setActiveTab] = useState('editor')

  const editorRef = useRef(null)
  const handleRef = useRef(null)
  const [resizing, setResizing] = useState(false)
  const [editorWidth, setEditorWidth] = useState(50)
  const codeRef = useRef(code)
  codeRef.current = code

  useEffect(() => {
    prism.highlightAll()
  }, [])

  const reviewCode = async () => {
    if (!code || !code.trim()) {
      setError('Please enter some code before requesting a review.')
      return
    }
    setError(null)
    setLoading(true)
    try {
      const response = await axios.post('http://localhost:3000/ai/get-review', { code })
      setReview(response.data || '')
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to get AI review. Is the backend server running?')
    } finally {
      setLoading(false)
    }
  }

  const handleEditorChange = useCallback((value) => {
    setCode(value)
  }, [])

  const copyToClipboard = async (text) => {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch (err) {
      return false
    }
  }

  const handleCopyCode = useCallback(async () => {
    const ok = await copyToClipboard(code)
    if (ok) {
      setError('Code copied to clipboard.')
      setTimeout(() => setError(null), 3000)
    }
  }, [code])

  const handleCopyReview = useCallback(async () => {
    const ok = await copyToClipboard(review)
    if (ok) {
      setError('Review copied to clipboard.')
      setTimeout(() => setError(null), 3000)
    }
  }, [review])

  const handleClear = useCallback(() => {
    setCode('')
    setReview('')
    setError(null)
    setLoading(false)
  }, [])

  const mouseDownHandler = useCallback((e) => {
    e.preventDefault()
    setResizing(true)
  }, [])

  useEffect(() => {
    if (!resizing) return
    const mouseMoveHandler = (e) => {
      const rect = editorRef.current.getBoundingClientRect()
      const parentRect = rect.parentElement.getBoundingClientRect()
      const percentage = ((e.clientX - parentRect.left) / parentRect.width) * 100
      setEditorWidth(Math.max(30, Math.min(70, percentage)))
    }
    const mouseUpHandler = () => {
      setResizing(false)
      window.removeEventListener('mousemove', mouseMoveHandler)
      window.removeEventListener('mouseup', mouseUpHandler)
    }
    window.addEventListener('mousemove', mouseMoveHandler)
    window.addEventListener('mouseup', mouseUpHandler)
    return () => {
      window.removeEventListener('mousemove', mouseMoveHandler)
      window.removeEventListener('mouseup', mouseUpHandler)
    }
  }, [resizing])

  const handleChangeActiveTab = (tab) => {
    setActiveTab(tab)
  }

  return (
    <main className="main">
      <nav className="navbar">
        <div className="nav-brand">
          <span className="nav-icon">&lt;/&gt;</span>
          <span className="nav-title">AI Code Reviewer</span>
        </div>
        <div className="nav-actions">
          <button className="nav-btn" onClick={handleClear}>
            Clear editor
          </button>
          <div className="nav-divider"></div>
          <button
            className={`nav-btn ${activeTab === 'editor' ? 'active' : ''}`}
            onClick={() => handleChangeActiveTab('editor')}
          >
            Editor
          </button>
          <button
            className={`nav-btn ${activeTab === 'review' ? 'active' : ''}`}
            onClick={() => handleChangeActiveTab('review')}
          >
            Review
          </button>
          <button className="nav-btn" onClick={reviewCode} disabled={loading || !code?.trim()}>
            {loading ? 'Reviewing…' : 'Review Code'}
          </button>
        </div>
      </nav>

      <div className="panels" style={{ height: 'calc(100vh - 72px)' }}>
        <div className="panel-left" style={{ flex: `1 1 ${editorWidth}%` }}>
          <div className="panel-header">
            <span className="panel-label">Your Code</span>
            <span className="panel-lang">JavaScript</span>
          </div>
          <div className="editor-wrapper" style={{ position: 'relative', width: '100%', flex: 1 }}>
            <Editor
              ref={editorRef}
              value={code}
              onValueChange={handleEditorChange}
              highlight={code => prism.highlight(code, prism.languages.javascript, "javascript")}
              padding={12}
              style={{
                fontFamily: '"JetBrains Mono", "Fira code", "Fira Mono", monospace',
                fontSize: 14,
                border: "none",
                borderRadius: "8px",
                height: "100%",
                width: "100%",
                outline: 'none'
              }}
              className="editor-input"
            />
          </div>
          <div className="editor-actions">
            <button className="action-btn" onClick={handleCopyCode} disabled={!code?.trim()}>
              Copy code
            </button>
            <button className="action-btn" onClick={handleClear}>
              Clear
            </button>
          </div>
        </div>

        <div
          className={`panel-resize-handle ${resizing ? 'resizing' : ''}`}
          ref={handleRef}
          onMouseDown={mouseDownHandler}
        />

        <div className="panel-right" style={{ flex: `1 1 ${100 - editorWidth}%` }}>
          <div className="panel-header">
            <span className="panel-label">AI Review</span>
            {loading ? (
              <span className="panel-status loading">
                <span className="loader"></span> Analyzing…
              </span>
            ) : (
              <span className={`panel-status ${review ? 'has-content' : 'empty'}`}>
                {review ? 'Ready' : 'Empty'}
              </span>
            )}
          </div>
          <div className="review-content-wrapper">
  {review ? (
    <Markdown rehypePlugins={[rehypeHighlight]}>
      {review}
    </Markdown>
  ) : (
    <div className="empty-state">
      <span className="empty-icon">⎋</span>
      <span className="empty-text">
        Paste code and click Review Code to see AI feedback here.
      </span>
    </div>
  )}
</div>
          <div className="review-actions">
            <button className="action-btn copy-review" onClick={handleCopyReview} disabled={!review || loading}>
              Copy review
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="toast error">
          {error}
        </div>
      )}
    </main>
  )
}

export default App
