import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { site } from '../site.config'
import { track } from '../lib/analytics'
import { getItem } from '../lib/storage'
import Seo from '../components/Seo'
import Reveal from '../components/Reveal'
import Disclaimer from '../components/Disclaimer'
import Brandmark from '../components/Brandmark'
import PhoneForm, { LEAD_KEY } from '../components/PhoneForm'
import { Check, Close } from '../components/Icons'

// Asks for contact details before opening a guide PDF (only the first time; returning
// visitors who already shared their details get the PDF straight away).
function GuideModal({ guide, onClose }) {
  const dialogRef = useRef(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const prevFocus = document.activeElement
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    dialogRef.current?.focus({ preventScroll: true })

    function onKey(e) {
      if (e.key === 'Escape') onClose()
      if (e.key !== 'Tab') return
      const focusables = dialogRef.current.querySelectorAll('button, input, a[href]')
      if (!focusables.length) return
      const first = focusables[0]
      const last = focusables[focusables.length - 1]
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prevOverflow
      prevFocus?.focus?.()
    }
  }, [onClose])

  const onDownload = useCallback(() => {
    track('resource_download', { title: guide.title, slug: guide.slug })
  }, [guide])

  return (
    <div className="modal" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal__dialog" role="dialog" aria-modal="true" aria-labelledby="guide-title" ref={dialogRef} tabIndex={-1}>
        <button className="modal__close" onClick={onClose} aria-label="Close">
          <Close />
        </button>
        <div className="modal__art" aria-hidden="true">
          <Brandmark animated />
          <span className="modal__guide-badge">
            <span className="modal__guide-badge__star">✦</span> Free PDF guide
          </span>
        </div>
        <div className="modal__body">
          {ready ? (
            <div className="guide-ready" role="status">
              <span className="form-success__icon">
                <Check />
              </span>
              <h2 id="guide-title">Your guide is ready.</h2>
              <p className="modal__lead">Thank you! Tap below to open “{guide.title}”. It opens in a new tab, so you can read it now or save it for later.</p>
              <a className="btn btn--primary btn--block" href={guide.file} target="_blank" rel="noreferrer" onClick={onDownload}>
                Download “{guide.title}”
              </a>
              <button className="modal__later" onClick={onClose}>
                Close
              </button>
            </div>
          ) : (
            <>
              <p className="eyebrow">Get the guide</p>
              <h2 id="guide-title">{guide.title}</h2>
              <p className="modal__lead">
                Share your details and we’ll open your free copy of “{guide.title}”. You’ll also get helpful menopause resources from us. You can opt out anytime.
              </p>
              <PhoneForm source={`learn-guide:${guide.slug}`} compact guide onDone={() => setReady(true)} />
            </>
          )}
        </div>
      </div>
    </div>
  )
}

const stages = [
  {
    number: '01',
    phase: 'The Transition',
    title: 'Perimenopause',
    description:
      'Your periods may become irregular, even years before they stop completely.',
    details:
      'Sleep problems, hot flashes and mood changes can begin during this stage, sometimes as early as your late 30s.',
  },
  {
    number: '02',
    phase: 'The Milestone',
    title: 'Menopause',
    isMilestone: true,
    description:
      'Menopause is confirmed after 12 consecutive months without a period, when there’s no other medical cause.',
    details:
      'Your periods have ended, but symptoms like hot flashes and sleep problems may continue.',
  },
  {
    number: '03',
    phase: 'The Years After',
    title: 'Postmenopause',
    description:
      'This is the stage of life after menopause, when your periods have permanently stopped.',
    details:
      'Bone strength, heart health and regular health check-ups become especially important. Ongoing symptoms can still be treated.',
  },
]

const resources = [
  {
    slug: 'menopause-101-starter-guide',
    title: 'Menopause 101: Starter Guide',
    description: 'A simple guide for Indian women. Understand the changes, know your options and feel more prepared.',
    file: '/guides/menopause-101-starter-guide.pdf',
  },
  {
    slug: 'skin-and-hair-after-40',
    title: 'Skin & Hair After 40',
    description: 'A simple guide to looking after your skin and hair, with questions to take to your doctor.',
    file: '/guides/skin-and-hair-after-40.pdf',
  },
  {
    slug: 'hair-care-pyramid',
    title: 'The Hair Care Pyramid',
    description: 'A take-home guide for women 40+. Build a stronger hair routine from the foundations, not another bottle.',
    file: '/guides/hair-care-pyramid.pdf',
  },
]

function StageVisual({ type }) {
  if (type === 0) {
    return (
      <svg viewBox="0 0 200 48" fill="none" className="stage-svg" aria-hidden="true">
        <path d="M10 24 Q 55 8, 100 24 T 190 24" stroke="var(--rose)" strokeWidth="2.8" strokeLinecap="round" opacity="0.65" />
        <path d="M10 32 Q 55 16, 100 32 T 190 32" stroke="var(--blush)" strokeWidth="2" strokeLinecap="round" opacity="0.55" strokeDasharray="4 4" />
        <circle cx="55" cy="15" r="4.5" fill="var(--rose)" opacity="0.8" />
        <circle cx="145" cy="33" r="4" fill="var(--blush)" />
      </svg>
    )
  }
  if (type === 1) {
    return (
      <svg viewBox="0 0 200 48" fill="none" className="stage-svg" aria-hidden="true">
        <circle cx="100" cy="24" r="20" fill="var(--petal)" stroke="var(--rose)" strokeWidth="2" opacity="0.85" />
        <circle cx="100" cy="24" r="12" fill="var(--rose)" opacity="0.25" />
        <circle cx="100" cy="24" r="5" fill="var(--rose)" />
        <line x1="24" y1="24" x2="72" y2="24" stroke="var(--blush)" strokeWidth="2" strokeDasharray="4 4" opacity="0.6" />
        <line x1="128" y1="24" x2="176" y2="24" stroke="var(--blush)" strokeWidth="2" strokeDasharray="4 4" opacity="0.6" />
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 200 48" fill="none" className="stage-svg" aria-hidden="true">
      <path d="M44 38 A 56 56 0 0 1 156 38" stroke="var(--rose)" strokeWidth="2.8" strokeLinecap="round" opacity="0.65" />
      <path d="M62 38 A 38 38 0 0 1 138 38" stroke="var(--blush)" strokeWidth="2.2" strokeLinecap="round" opacity="0.75" />
      <path d="M80 38 A 20 20 0 0 1 120 38" stroke="var(--rose-deep)" strokeWidth="2" strokeLinecap="round" opacity="0.8" />
      <circle cx="100" cy="14" r="3.5" fill="var(--rose)" />
    </svg>
  )
}

export default function Learn() {
  const [guide, setGuide] = useState(null)
  const scrollToResources = () => {
    const el = document.getElementById('resources')
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }
  const openGuide = (resource) => {
    if (getItem(LEAD_KEY) === 'submitted') {
      track('resource_download', { title: resource.title, slug: resource.slug })
      window.open(resource.file, '_blank', 'noopener')
      return
    }
    track('resource_gate_open', { title: resource.title, slug: resource.slug })
    setGuide(resource)
  }

  return (
    <>
      <Seo
        title="Learn about menopause"
        path="/learn"
        description="Explore the menopause journey and find helpful PDF resources."
      />

      <section className="section learn-journey">
        <div className="learn-journey__bg" aria-hidden="true">
          <span className="blob learn-journey__blob learn-journey__blob--1" />
          <span className="blob learn-journey__blob learn-journey__blob--2" />
          <span className="blob learn-journey__blob learn-journey__blob--3" />
          <div className="learn-journey__mesh" />
          <div className="learn-journey__ring" />
        </div>

        <div className="container">
          <div className="learn-journey__header">
            <div className="learn-journey__copy">
              <p className="eyebrow">YOUR JOURNEY, YOUR PACE</p>
              <h1 className="section__title">
                Every journey is <em>different.</em>
              </h1>
              <p className="learn-intro">
                Understand the stages of menopause and explore simple resources
                to help you feel more informed at every milestone.
              </p>
            </div>

            <div className="scroll-explore-wrap">
              <button
                type="button"
                className="scroll-explore"
                onClick={scrollToResources}
                aria-label="Scroll to Resource Library"
              >
                <span className="scroll-explore__track">
                  <span className="scroll-explore__dot" />
                </span>
                <span className="scroll-explore__label">
                  <span className="scroll-explore__eyebrow">RESOURCE LIBRARY</span>
                  <span className="scroll-explore__title">Scroll to explore</span>
                </span>
                <span className="scroll-explore__arrow" aria-hidden="true">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 5v14M19 12l-7 7-7-7" />
                  </svg>
                </span>
              </button>
            </div>
          </div>

          <div className="journey-grid" id="journey-stages">
            <div className="journey-track-rail" aria-hidden="true">
              <div className="journey-track-line" />
              <div className="journey-track-spark" />
            </div>

            {stages.map((stage, idx) => (
              <div
                key={stage.number}
                className={`journey-card-col ${stage.isMilestone ? 'is-milestone' : ''}`}
                style={{ '--i': idx }}
              >
                <div className="journey-card">
                  <div className="journey-card__header">
                    <div className="journey-card__marker">
                      <span className="journey-number">{stage.number}</span>
                      <span className="journey-marker-ring" />
                      {stage.isMilestone && <span className="journey-milestone-pulse" />}
                    </div>
                    <span className="journey-phase-tag">{stage.phase}</span>
                  </div>

                  <div className="journey-card__art" aria-hidden="true">
                    <StageVisual type={idx} />
                  </div>

                  <div className="journey-card__body">
                    <h2>{stage.title}</h2>
                    <p className="journey-card__desc">{stage.description}</p>
                    <p className="journey-card__details">{stage.details}</p>
                  </div>

                  <div className="journey-card__footer">
                    <span className="journey-card__step-info">
                      <span className="journey-card__step-dot" />
                      <span>Phase {stage.number} of 03</span>
                    </span>
                    {stage.isMilestone && (
                      <span className="journey-card__badge">12 months milestone</span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section learn-resources" id="resources">
        <div className="container">
          <Reveal>
            <p className="eyebrow">THE RESOURCE LIBRARY</p>
            <h2 className="section__title">Helpful guides, in one place.</h2>
            <p className="learn-intro">
              Explore our downloadable guides, designed to make
              menopause information easier to understand.
            </p>
          </Reveal>

          <div className="resource-grid">
            {resources.map((resource) => (
              <Reveal key={resource.title} className="resource-card">
                <span className="resource-label">PDF GUIDE</span>
                <h3>{resource.title}</h3>
                <p>{resource.description}</p>
                <button type="button" className="resource-download" onClick={() => openGuide(resource)}>
                  <span>Get the guide</span>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M12 3v12M7 10l5 5 5-5M5 21h14" />
                  </svg>
                </button>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="section section--tight">
        <div className="container">
          <Reveal className="cta-band">
            <div className="cta-band__copy">
              <h2>Have a question?</h2>
              <p>
                We would love to hear what information would help you.
              </p>
            </div>
            <div className="cta-band__actions">
              <a
                href={site.social.instagram}
                target="_blank"
                rel="noreferrer"
                className="btn btn--light btn--lg"
              >
                Ask on Instagram
              </a>
              <Link
                to="/contact"
                className="btn btn--outline-light btn--lg"
              >
                Contact us
              </Link>
            </div>
          </Reveal>

          <Disclaimer className="disclaimer--boxed" />
        </div>
      </section>
      {guide && <GuideModal guide={guide} onClose={() => setGuide(null)} />}
    </>
  )
}
