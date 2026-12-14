'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';

interface CareerPilotFooterProps {
  onUploadClick?: () => void;
}

export default function CareerPilotFooter({
  onUploadClick,
}: CareerPilotFooterProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const textRef = useRef<SVGTextElement | null>(null);
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  useEffect(() => {
    const fitWatermark = () => {
      const svg = svgRef.current;
      const text = textRef.current;
      if (!svg || !text) return;
      try {
        const bbox = text.getBBox();
        if (bbox.width > 0 && bbox.height > 0) {
          svg.setAttribute(
            'viewBox',
            `${bbox.x} ${bbox.y} ${bbox.width} ${bbox.height}`
          );
        }
      } catch {
        // ignore if hidden
      }
    };

    if (typeof document !== 'undefined' && document.fonts?.ready) {
      void document.fonts.ready.then(fitWatermark);
    } else {
      fitWatermark();
    }
    window.addEventListener('resize', fitWatermark);
    return () => window.removeEventListener('resize', fitWatermark);
  }, []);

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes('@')) return;
    setSubscribed(true);
    setEmail('');
  };

  return (
    <section
      className="cp-footer-section"
      style={{ fontFamily: "'DM Sans', sans-serif", color: '#2d3148' }}
    >
      <style>{`
        .cp-footer-section {
          background: #ffffff;
          padding: 64px 24px 24px;
          border-top: 1px solid #e2e8f0;
          margin-top: 32px;
        }
        .cp-footer-wrapper {
          max-width: 1150px;
          margin: 0 auto;
          display: grid;
          grid-template-columns: 350px 1fr;
          gap: 16px;
          align-items: stretch;
          position: relative;
          z-index: 1;
        }
        .cp-footer-left {
          position: relative;
          min-height: 340px;
          border-radius: 28px;
          padding: 32px;
          overflow: hidden;
          box-shadow: 0 12px 40px rgba(21, 76, 189, 0.25);
          background: #1e4fc0;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
        }
        .cp-footer-left-video {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          object-fit: cover;
          z-index: 0;
          pointer-events: none;
        }
        .cp-footer-logo {
          display: flex;
          align-items: center;
          gap: 10px;
          position: relative;
          z-index: 1;
        }
        .cp-footer-logo-mark {
          width: 32px;
          height: 32px;
          border-radius: 8px;
          background: rgba(255, 255, 255, 0.15);
          border: 1.5px solid rgba(255, 255, 255, 0.85);
          display: flex;
          align-items: center;
          justify-content: center;
          font-family: 'DM Sans', sans-serif;
          font-size: 14px;
          font-weight: 700;
          color: #ffffff;
          letter-spacing: -0.02em;
        }
        .cp-footer-logo-name {
          font-family: 'DM Sans', sans-serif;
          font-size: 22px;
          font-weight: 700;
          color: #ffffff;
          letter-spacing: -0.02em;
        }
        .cp-footer-tagline-container {
          margin-top: auto;
          margin-bottom: 28px;
          position: relative;
          z-index: 1;
        }
        .cp-footer-tagline {
          font-size: 19px;
          font-weight: 400;
          color: #ffffff;
          line-height: 1.45;
        }
        .cp-footer-tagline span {
          color: rgba(255, 255, 255, 0.7);
        }
        .cp-footer-social-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          position: relative;
          z-index: 1;
        }
        .cp-footer-social-label {
          font-family: 'Caveat', cursive;
          font-size: 18px;
          font-weight: 600;
          color: rgba(255, 255, 255, 0.92);
          letter-spacing: 0.3px;
        }
        .cp-footer-social-icons {
          display: flex;
          gap: 7px;
        }
        .cp-social-icon {
          width: 36px;
          height: 36px;
          border-radius: 9px;
          background: #0e1014;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #ffffff;
          box-shadow: 0 6px 18px rgba(0, 0, 0, 0.35), 0 2px 6px rgba(0, 0, 0, 0.2);
          transition: background 0.2s, transform 0.15s, box-shadow 0.2s;
          text-decoration: none;
        }
        .cp-social-icon:hover {
          background: #000000;
          transform: translateY(-2px);
          box-shadow: 0 10px 24px rgba(0, 0, 0, 0.45), 0 4px 10px rgba(0, 0, 0, 0.28);
        }
        .cp-social-icon svg {
          width: 15px;
          height: 15px;
          fill: currentColor;
        }
        .cp-footer-right {
          background: #f0f1f5;
          border-radius: 28px;
          padding: 40px;
          overflow: visible;
          box-shadow: 0 4px 20px rgba(0, 0, 0, 0.04);
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          position: relative;
        }
        .cp-footer-lucky-graphic {
          position: absolute;
          top: -36px;
          right: 40px;
          z-index: 10;
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          gap: 6px;
          cursor: pointer;
          border: none;
          background: transparent;
          padding: 0;
        }
        .cp-lucky-cube {
          width: 96px;
          height: 96px;
          border-radius: 22px;
          transform: rotate(-10deg);
          background: linear-gradient(135deg, #5b9ffb 0%, #1e5dd7 55%, #1448be 100%);
          box-shadow:
            inset 3px 3px 8px rgba(255, 255, 255, 0.35),
            inset -3px -3px 12px rgba(0, 0, 0, 0.18),
            8px 14px 28px rgba(20, 72, 200, 0.35);
          display: flex;
          align-items: center;
          justify-content: center;
          transition: transform 0.2s ease;
        }
        .cp-footer-lucky-graphic:hover .cp-lucky-cube {
          transform: rotate(-6deg) translateY(-2px);
        }
        .cp-lucky-cube-mark {
          font-family: 'DM Sans', sans-serif;
          font-size: 34px;
          font-weight: 700;
          color: #ffffff;
          letter-spacing: -0.04em;
          transform: rotate(10deg);
          text-shadow: 0 3px 6px rgba(0, 0, 0, 0.25);
          line-height: 1;
        }
        .cp-lucky-text-row {
          display: flex;
          gap: 6px;
          align-items: center;
          transform: rotate(-4deg);
          margin-top: 4px;
        }
        .cp-lucky-arrow {
          width: 22px;
          height: 22px;
          color: #9ca3af;
        }
        .cp-lucky-arrow path {
          stroke: currentColor;
          fill: none;
          stroke-width: 2;
          stroke-linecap: round;
          stroke-linejoin: round;
        }
        .cp-lucky-text {
          font-family: 'Caveat', cursive;
          font-size: 20px;
          font-weight: 600;
          color: #9ca3af;
          white-space: nowrap;
        }
        .cp-footer-nav-cols {
          display: flex;
          gap: 72px;
          padding-top: 8px;
        }
        .cp-footer-col-title {
          font-family: 'Caveat', cursive;
          font-size: 24px;
          font-weight: 600;
          font-style: italic;
          color: #9ca3af;
          margin-bottom: 18px;
        }
        .cp-footer-col a,
        .cp-footer-col button {
          display: block;
          font-family: 'DM Sans', sans-serif;
          font-size: 14px;
          font-weight: 600;
          color: #111827;
          margin-bottom: 14px;
          text-decoration: none;
          transition: color 0.2s;
          background: transparent;
          border: none;
          padding: 0;
          cursor: pointer;
          text-align: left;
        }
        .cp-footer-col a:hover,
        .cp-footer-col button:hover {
          color: #1f65d6;
        }
        .cp-footer-bottom {
          display: flex;
          align-items: flex-end;
          justify-content: space-between;
          gap: 20px;
          margin-top: 48px;
        }
        .cp-footer-copyright {
          font-family: 'DM Sans', sans-serif;
          font-size: 12.5px;
          font-weight: 500;
          color: #9ca3af;
        }
        .cp-footer-cta-mini {
          display: flex;
          flex-direction: column;
          gap: 14px;
        }
        .cp-footer-cta-mini h4 {
          font-size: 15px;
          font-weight: 400;
          color: #6b7280;
          line-height: 1.45;
        }
        .cp-footer-cta-mini h4 strong {
          display: block;
          font-size: 19px;
          font-weight: 700;
          color: #111827;
        }
        .cp-footer-subscribe-row {
          display: flex;
          width: 310px;
          background: #ffffff;
          border: 1px solid #e5e7eb;
          border-radius: 12px;
          padding: 5px;
          box-shadow: 0 2px 10px rgba(0, 0, 0, 0.04);
        }
        .cp-footer-subscribe-row input {
          flex: 1;
          min-width: 0;
          padding: 11px 14px;
          background: transparent;
          border: none;
          outline: none;
          font-family: 'DM Sans', sans-serif;
          font-size: 13.5px;
          color: #111827;
        }
        .cp-footer-subscribe-row input::placeholder {
          color: #9ca3af;
        }
        .cp-footer-subscribe-row button {
          padding: 11px 22px;
          background: #111214;
          color: #ffffff;
          font-family: 'DM Sans', sans-serif;
          font-size: 13.5px;
          font-weight: 600;
          border: none;
          border-radius: 8px;
          cursor: pointer;
          box-shadow: 0 6px 20px rgba(0, 0, 0, 0.28), 0 2px 8px rgba(0, 0, 0, 0.15);
          transition: background 0.2s, box-shadow 0.2s, transform 0.15s;
          white-space: nowrap;
        }
        .cp-footer-subscribe-row button:hover {
          background: #000000;
          transform: translateY(-1px);
          box-shadow: 0 10px 26px rgba(0, 0, 0, 0.36), 0 4px 10px rgba(0, 0, 0, 0.2);
        }
        .cp-footer-watermark {
          max-width: 1150px;
          margin: -48px auto 0;
          pointer-events: none;
          user-select: none;
          position: relative;
          z-index: 0;
          line-height: 0;
        }
        .cp-footer-watermark svg {
          display: block;
          width: 100%;
          height: auto;
          overflow: visible;
        }
        .cp-footer-watermark text {
          font-family: 'DM Sans', sans-serif;
          font-weight: 700;
          letter-spacing: -0.03em;
          fill: rgba(0, 0, 0, 0.04);
        }
        @media (max-width: 860px) {
          .cp-footer-wrapper {
            grid-template-columns: 1fr;
          }
          .cp-footer-left {
            min-height: auto;
            gap: 40px;
          }
        }
        @media (max-width: 560px) {
          .cp-footer-right {
            padding: 24px;
          }
          .cp-footer-nav-cols {
            gap: 40px;
          }
          .cp-footer-bottom {
            flex-direction: column;
            align-items: flex-start;
            gap: 24px;
          }
          .cp-footer-subscribe-row {
            width: 100%;
          }
          .cp-footer-lucky-graphic {
            right: 12px;
            top: -28px;
          }
          .cp-lucky-cube {
            width: 72px;
            height: 72px;
          }
          .cp-lucky-cube-mark {
            font-size: 26px;
          }
        }
      `}</style>

      <div className="cp-footer-wrapper">
        {/* Left Card */}
        <div className="cp-footer-left">
          <video
            className="cp-footer-left-video"
            autoPlay
            muted
            loop
            playsInline
            preload="auto"
          >
            <source
              src="https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260503_104800_bc43ae09-f494-43e3-97d7-2f8c1692cfd7.mp4"
              type="video/mp4"
            />
          </video>

          <div className="cp-footer-logo">
            <div className="cp-footer-logo-mark">CP</div>
            <span className="cp-footer-logo-name">CareerPilot</span>
          </div>

          <div className="cp-footer-tagline-container">
            <p className="cp-footer-tagline">
              Smarter CV diagnostics,
              <br />
              <span>powered by AI across Pakistan.</span>
            </p>
          </div>

          <div className="cp-footer-social-row">
            <span className="cp-footer-social-label">Stay in touch!</span>
            <div className="cp-footer-social-icons">
              <a
                href="https://github.com/Ubaid-dev-tech/Careerpilot-ai"
                target="_blank"
                rel="noreferrer"
                className="cp-social-icon"
                aria-label="GitHub"
              >
                <svg viewBox="0 0 24 24">
                  <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
                </svg>
              </a>
              <a
                href="https://www.linkedin.com"
                target="_blank"
                rel="noreferrer"
                className="cp-social-icon"
                aria-label="LinkedIn"
              >
                <svg viewBox="0 0 24 24">
                  <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
                </svg>
              </a>
              <a
                href="https://x.com"
                target="_blank"
                rel="noreferrer"
                className="cp-social-icon"
                aria-label="X"
              >
                <svg viewBox="0 0 24 24">
                  <path d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z" />
                </svg>
              </a>
            </div>
          </div>
        </div>

        {/* Right Card */}
        <div className="cp-footer-right">
          <button
            type="button"
            onClick={onUploadClick}
            className="cp-footer-lucky-graphic"
            aria-label="Upload CV for ATS Audit"
          >
            <div className="cp-lucky-cube">
              <span className="cp-lucky-cube-mark">CP</span>
            </div>
            <div className="cp-lucky-text-row">
              <svg
                className="cp-lucky-arrow"
                viewBox="0 0 24 24"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path d="M3 20 C 6 14, 10 9, 18 5" />
                <path d="M18 5 L 12 5" />
                <path d="M18 5 L 18 11" />
              </svg>
              <span className="cp-lucky-text">Ready to audit?</span>
            </div>
          </button>

          <div className="cp-footer-right-top">
            <div className="cp-footer-nav-cols">
              <div className="cp-footer-col">
                <h3 className="cp-footer-col-title">Navigation</h3>
                <button type="button" onClick={onUploadClick}>
                  Upload CV
                </button>
                <Link href="/profile">Profile &amp; Insights</Link>
                <a href="#upload">ATS Readiness</a>
                <a href="#jobs">Pakistani Jobs</a>
              </div>
              <div className="cp-footer-col">
                <h3 className="cp-footer-col-title">Platform</h3>
                <Link href="/privacy">Privacy Policy</Link>
                <Link href="/admin">Admin Portal</Link>
                <a
                  href="https://github.com/Ubaid-dev-tech/Careerpilot-ai"
                  target="_blank"
                  rel="noreferrer"
                >
                  GitHub Source
                </a>
              </div>
            </div>
          </div>

          <div className="cp-footer-bottom">
            <span className="cp-footer-copyright">
              © 2026 CareerPilot AI. All rights reserved. Across Pakistan.
            </span>

            <div className="cp-footer-cta-mini">
              <h4>
                Hiring moves fast.
                <strong>Stay ahead with CareerPilot.</strong>
              </h4>
              {subscribed ? (
                <div className="text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3">
                  Subscribed! You&apos;ll receive Pakistani job &amp; ATS updates.
                </div>
              ) : (
                <form
                  onSubmit={handleSubscribe}
                  className="cp-footer-subscribe-row"
                >
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter email address"
                    aria-label="Email address for job updates"
                  />
                  <button type="submit">Subscribe</button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Giant Faded SVG Watermark */}
      <div className="cp-footer-watermark" aria-hidden="true">
        <svg
          ref={svgRef}
          id="watermarkSvg"
          viewBox="62 95 876 175"
          preserveAspectRatio="xMidYMid meet"
          xmlns="http://www.w3.org/2000/svg"
        >
          <text
            ref={textRef}
            id="watermarkText"
            x="500"
            y="240"
            textAnchor="middle"
            fontSize="240"
          >
            CareerPilot
          </text>
        </svg>
      </div>
    </section>
  );
}
