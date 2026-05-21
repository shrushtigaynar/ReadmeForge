import { useEffect, useRef, useMemo } from 'react';
import { useReadmeState } from '../../hooks/useReadmeState';
import { useToast } from '../../components/ui/Toast';
import { generateMarkdown } from '../../utils/markdownUtils';
import { SECTIONS } from '../../utils/constants';
import Sidebar from './Sidebar';
import EditorPanel from './EditorPanel';
import PreviewPanel from './PreviewPanel';
import Navbar from '../../components/layout/Navbar';
import SEOHead from '../../components/shared/SEOHead';
import { useState } from 'react';

export default function ReadmeMaker() {
  const toast = useToast();

  const {
    formData, updateField,
    sectionState, toggleSection,
    sectionOrder, updateSectionOrder,
    selectedTechs, toggleTech,
    selectedBadges, toggleBadge,
    screenshots, addScreenshots, removeScreenshot,
    applyTemplate, resetAll, clearSaved,
    autoSaved,
  } = useReadmeState();

  const [activeTemplate, setActiveTemplate] = useState(null);
  const [focusMode, setFocusMode] = useState(false);
  const [editorState, setEditorState] = useState('normal'); // 'normal', 'expanded', 'collapsed'
  const [previewState, setPreviewState] = useState('normal'); // 'normal', 'expanded', 'collapsed'
  const [mobileActiveTab, setMobileActiveTab] = useState('edit'); // 'edit', 'preview'
  const [splitPercent, setSplitPercent] = useState(50);
  const [dragActive, setDragActive] = useState(false);

  const isDragging = useRef(false);
  const workspaceRef = useRef(null);

  const currentMd = useMemo(() =>
    generateMarkdown({ formData, sectionState, selectedTechs, selectedBadges, screenshots, sectionOrder }),
    [formData, sectionState, selectedTechs, selectedBadges, screenshots, sectionOrder]
  );

  const activeSectionCount = Object.values(sectionState).filter(Boolean).length;

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setFocusMode(false);
      }
    };
    if (focusMode) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [focusMode]);

  // Dragging event handlers
  useEffect(() => {
    const handleMouseMove = (e) => {
      if (!isDragging.current || !workspaceRef.current) return;
      const rect = workspaceRef.current.getBoundingClientRect();
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const relativeX = clientX - rect.left;
      const percent = (relativeX / rect.width) * 100;
      const clamped = Math.max(20, Math.min(80, percent));
      setSplitPercent(clamped);
    };

    const handleMouseUp = () => {
      if (isDragging.current) {
        isDragging.current = false;
        setDragActive(false);
      }
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    window.addEventListener('touchmove', handleMouseMove, { passive: true });
    window.addEventListener('touchend', handleMouseUp);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('touchmove', handleMouseMove);
      window.removeEventListener('touchend', handleMouseUp);
    };
  }, []);

  const handleDragStart = (e) => {
    if (editorState !== 'normal' || previewState !== 'normal') return;
    isDragging.current = true;
    setDragActive(true);
  };

  // Reset splitPercent on panel layout changes or exiting focus mode
  useEffect(() => {
    if (editorState === 'normal' && previewState === 'normal') {
      setSplitPercent(50);
    }
  }, [editorState, previewState]);

  useEffect(() => {
    if (!focusMode) {
      setSplitPercent(50);
    }
  }, [focusMode]);

  const toggleEditorExpand = () => {
    if (editorState === 'expanded') {
      setEditorState('normal');
      setPreviewState('normal');
    } else {
      setEditorState('expanded');
      setPreviewState('collapsed');
    }
  };

  const togglePreviewExpand = () => {
    if (previewState === 'expanded') {
      setPreviewState('normal');
      setEditorState('normal');
    } else {
      setPreviewState('expanded');
      setEditorState('collapsed');
    }
  };

  function handleApplyTemplate(template, key) {
    applyTemplate(template);
    setActiveTemplate(key);
    toast('✓ Template applied!');
  }

  function handleCopyMarkdown() {
    if (!currentMd) { toast('Generate content first!'); return; }
    navigator.clipboard.writeText(currentMd)
      .then(() => toast('✓ Copied to clipboard!'))
      .catch(() => toast('Copy failed'));
  }

  function handleResetAll() {
    resetAll();
    setActiveTemplate(null);
    toast('✓ Reset complete!');
  }

  function handleClearSaved() {
    clearSaved();
    toast('✓ Saved data cleared!');
  }

  return (
    <div className={focusMode ? 'focus-mode-wrapper' : ''}>
      <SEOHead
        title="README Maker — READMEForge"
        description="Generate a professional GitHub README in seconds with live preview, templates, and one-click export."
        path="/readme-maker"
        keywords="README maker, GitHub README builder, Markdown generator, README template editor, developer documentation"
        structuredData={{
          '@context': 'https://schema.org',
          '@type': 'SoftwareApplication',
          name: 'READMEForge README Maker',
          url: 'https://makeareadme.netlify.app/readme-maker',
          applicationCategory: 'DeveloperApplication',
          operatingSystem: 'Web',
          description: 'Browser-based README maker with live Markdown preview, templates, badges, and export tools.',
          offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
        }}
      />
      <Navbar />
      <div id="app-builder" className={focusMode ? 'focus-mode' : ''} style={{ paddingTop: focusMode ? 0 : 64 }}>
        <header className="header">
          <div className="header-center">
            <span style={{ fontSize: 11, color: 'var(--muted)', fontFamily: '"JetBrains Mono", monospace', marginRight: 4 }}>sections:</span>
            <span id="sectionCount" style={{ fontSize: 12, fontWeight: 700, color: 'var(--accent)' }}>{activeSectionCount}</span>
            <span style={{ fontSize: 11, color: 'var(--muted)', fontFamily: '"JetBrains Mono", monospace' }}> active</span>
            <span className={`autosave-status${autoSaved ? ' visible' : ''}`}>✓ Auto-saved</span>
          </div>
          <div className="header-right">
            <button
              className={`hbtn focus-btn${focusMode ? ' active' : ''}`}
              onClick={() => setFocusMode(f => !f)}
              title="Toggle Focus Mode (Esc)"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="3" width="18" height="18" rx="2" />
                <path d="M9 3v18M15 3v18M3 9h18M3 15h18" />
              </svg>
              {focusMode ? 'Exit Focus' : 'Focus Mode'}
            </button>
            <a href="https://github.com/Mohit-368/ReadmeForge" target="_blank" rel="noreferrer"
              className="hbtn" style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="16 18 22 12 16 6" /><polyline points="8 6 2 12 8 18" />
              </svg>
              Source
            </a>
            <button className="hbtn" onClick={handleClearSaved}>🗑 Clear Saved</button>
            <button className="hbtn" onClick={handleResetAll}>↺ Reset All Fields</button>
            <button className="hbtn" onClick={handleCopyMarkdown}>Copy Markdown</button>
          </div>
        </header>

        {/* Mobile Tab Switcher */}
        <div className="mobile-tab-switcher">
          <button
            className={`mobile-tab-btn ${mobileActiveTab === 'edit' ? 'active' : ''}`}
            onClick={() => setMobileActiveTab('edit')}
          >
            ✏️ Edit
          </button>
          <button
            className={`mobile-tab-btn ${mobileActiveTab === 'preview' ? 'active' : ''}`}
            onClick={() => setMobileActiveTab('preview')}
          >
            👁️ Preview
          </button>
        </div>

        <div 
          ref={workspaceRef}
          className={`main mobile-view-${mobileActiveTab} ${dragActive ? 'is-dragging' : ''}`} 
          style={{ height: focusMode ? 'calc(100vh - 64px)' : 'calc(100vh - 128px)' }}
        >
          <Sidebar
            sectionState={sectionState}
            toggleSection={toggleSection}
            sectionOrder={sectionOrder}
            updateSectionOrder={updateSectionOrder}
            selectedTechs={selectedTechs}
            toggleTech={toggleTech}
            applyTemplate={handleApplyTemplate}
            activeTemplate={activeTemplate}
          />
          <EditorPanel
            formData={formData}
            updateField={updateField}
            sectionState={sectionState}
            selectedTechs={selectedTechs}
            toggleTech={toggleTech}
            selectedBadges={selectedBadges}
            toggleBadge={toggleBadge}
            screenshots={screenshots}
            addScreenshots={addScreenshots}
            removeScreenshot={removeScreenshot}
            editorState={editorState}
            onToggleExpand={toggleEditorExpand}
            style={editorState === 'normal' && previewState === 'normal' ? { flexBasis: `${splitPercent}%` } : undefined}
          />
          {editorState === 'normal' && previewState === 'normal' && (
            <div 
              className={`panel-divider ${dragActive ? 'is-dragging' : ''}`}
              onMouseDown={handleDragStart}
              onTouchStart={handleDragStart}
            >
              <div className="panel-divider-line" />
            </div>
          )}
          <PreviewPanel
            currentMd={currentMd}
            formData={formData}
            sectionState={sectionState}
            selectedTechs={selectedTechs}
            screenshots={screenshots}
            previewState={previewState}
            onToggleExpand={togglePreviewExpand}
            style={editorState === 'normal' && previewState === 'normal' ? { flexBasis: `${100 - splitPercent}%` } : undefined}
          />
        </div>
      </div>
    </div>
  );
}
