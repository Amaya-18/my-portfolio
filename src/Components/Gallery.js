import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import './Gallery.css';

export default function Gallery({ events }) {
  const [activeCategory, setActiveCategory] = useState('All');
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const prefersReducedMotion = useReducedMotion();
  const closeButtonRef = useRef(null);
  const touchStartX = useRef(null);

  const categories = ['All', ...new Set(events.map((event) => event.category))];
  const filteredEvents = activeCategory === 'All'
    ? events
    : events.filter((event) => event.category === activeCategory);
  const activeImage = selectedEvent?.images[activeImageIndex];

  const openEvent = (event) => {
    setActiveImageIndex(0);
    setSelectedEvent(event);
  };

  const showPreviousImage = () => {
    setActiveImageIndex((index) => (index - 1 + selectedEvent.images.length) % selectedEvent.images.length);
  };

  const showNextImage = () => {
    setActiveImageIndex((index) => (index + 1) % selectedEvent.images.length);
  };

  useEffect(() => {
    if (!selectedEvent) return undefined;

    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setSelectedEvent(null);
      } else if (event.key === 'ArrowLeft' && selectedEvent.images.length > 1) {
        event.preventDefault();
        setActiveImageIndex((index) => (index - 1 + selectedEvent.images.length) % selectedEvent.images.length);
      } else if (event.key === 'ArrowRight' && selectedEvent.images.length > 1) {
        event.preventDefault();
        setActiveImageIndex((index) => (index + 1) % selectedEvent.images.length);
      } else if (event.key === 'Tab') {
        const dialog = document.querySelector('.gallery-dialog');
        const focusableElements = dialog?.querySelectorAll('button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])');
        if (!focusableElements?.length) return;

        const firstElement = focusableElements[0];
        const lastElement = focusableElements[focusableElements.length - 1];
        if (event.shiftKey && (document.activeElement === firstElement || !dialog.contains(document.activeElement))) {
          event.preventDefault();
          lastElement.focus();
        } else if (!event.shiftKey && (document.activeElement === lastElement || !dialog.contains(document.activeElement))) {
          event.preventDefault();
          firstElement.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
      if (previousFocus instanceof HTMLElement) previousFocus.focus();
    };
  }, [selectedEvent]);

  useEffect(() => {
    if (!selectedEvent || selectedEvent.images.length < 2) return;
    const nextIndex = (activeImageIndex + 1) % selectedEvent.images.length;
    const nextImage = new Image();
    nextImage.src = selectedEvent.images[nextIndex].src;
  }, [activeImageIndex, selectedEvent]);

  const handleTouchStart = (event) => {
    touchStartX.current = event.touches[0].clientX;
  };

  const handleTouchEnd = (event) => {
    if (touchStartX.current === null) return;
    const swipeDistance = event.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(swipeDistance) < 50 || selectedEvent.images.length < 2) return;
    if (swipeDistance < 0) showNextImage();
    else showPreviousImage();
  };

  return (
    <section id="gallery" className="gallery section-shell">
      <div className="section-header">
        <span className="section-tag">Gallery</span>
        <span className="section-rule" />
      </div>
      <div className="gallery-intro">
        <p className="kicker">Moments and milestones</p>
        <h2>Out there, <em>doing things.</em></h2>
      </div>

      <div className="gallery-filters" role="group" aria-label="Filter gallery by category">
        {categories.map((category) => (
          <button
            type="button"
            className={`gallery-filter${activeCategory === category ? ' is-active' : ''}`}
            key={category}
            aria-pressed={activeCategory === category}
            onClick={() => setActiveCategory(category)}
          >
            {category}
          </button>
        ))}
      </div>

      {filteredEvents.length > 0 ? (
        <div className="gallery-grid">
          {filteredEvents.map((event, index) => (
            <motion.button
              type="button"
              className="gallery-card"
              key={event.id}
              aria-label={`View ${event.title}, ${event.images.length} ${event.images.length === 1 ? 'photo' : 'photos'}`}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.45, delay: prefersReducedMotion ? 0 : index * 0.08 }}
              whileHover={prefersReducedMotion ? undefined : { y: -5 }}
              onClick={() => openEvent(event)}
            >
              <span className="gallery-card-image">
                <img src={event.cover} alt={event.images[0]?.alt || ''} width="1200" height="900" loading="lazy" decoding="async" />
                <span className="gallery-photo-count">{event.images.length} {event.images.length === 1 ? 'photo' : 'photos'}</span>
              </span>
              <span className="gallery-card-content">
                <span className="gallery-card-meta">
                  <span className="gallery-category">{event.category}</span>
                  <time>{event.date}</time>
                </span>
                <span className="gallery-card-title">{event.title}</span>
                <span className="gallery-card-organisation">{event.organisation}</span>
              </span>
            </motion.button>
          ))}
        </div>
      ) : (
        <p className="gallery-empty">Gallery events will appear here when added.</p>
      )}

      <AnimatePresence>
        {selectedEvent && activeImage && (
          <motion.div
            className="gallery-backdrop"
            role="presentation"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
            onClick={(event) => {
              if (event.target === event.currentTarget) setSelectedEvent(null);
            }}
          >
            <motion.div
              className="gallery-dialog"
              role="dialog"
              aria-modal="true"
              aria-labelledby="gallery-dialog-title"
              initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.97, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: prefersReducedMotion ? 1 : 0.97, y: 0 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
            >
              <div className="gallery-dialog-heading">
                <div>
                  <p className="gallery-dialog-eyebrow">{selectedEvent.organisation} · {selectedEvent.date}</p>
                  <h3 id="gallery-dialog-title">{selectedEvent.title}</h3>
                </div>
                <button
                  type="button"
                  className="gallery-icon-button gallery-close"
                  ref={closeButtonRef}
                  aria-label="Close gallery"
                  onClick={() => setSelectedEvent(null)}
                >
                  <X aria-hidden="true" />
                </button>
              </div>

              <div
                className="gallery-viewer"
                onTouchStart={handleTouchStart}
                onTouchEnd={handleTouchEnd}
              >
                <AnimatePresence mode="wait">
                  <motion.img
                    key={activeImage.src}
                    className="gallery-large-image"
                    src={activeImage.src}
                    alt={activeImage.alt}
                    width="1600"
                    height="1000"
                    loading="eager"
                    decoding="async"
                    initial={{ opacity: prefersReducedMotion ? 1 : 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: prefersReducedMotion ? 1 : 0 }}
                    transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
                  />
                </AnimatePresence>
                {selectedEvent.images.length > 1 && (
                  <>
                    <button
                      type="button"
                      className="gallery-icon-button gallery-previous"
                      aria-label="Previous photo"
                      onClick={showPreviousImage}
                    >
                      <ChevronLeft aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="gallery-icon-button gallery-next"
                      aria-label="Next photo"
                      onClick={showNextImage}
                    >
                      <ChevronRight aria-hidden="true" />
                    </button>
                  </>
                )}
              </div>

              <div className="gallery-viewer-footer">
                <p className="gallery-caption">{selectedEvent.caption}</p>
                <span className="gallery-counter" aria-live="polite">
                  {activeImageIndex + 1} / {selectedEvent.images.length}
                </span>
              </div>

              {selectedEvent.images.length > 1 && (
                <div className="gallery-thumbnails" role="group" aria-label="Choose a photo">
                  {selectedEvent.images.map((image, index) => (
                    <button
                      type="button"
                      key={image.src}
                      className={`gallery-thumbnail${activeImageIndex === index ? ' is-active' : ''}`}
                      aria-label={`Show photo ${index + 1} of ${selectedEvent.title}`}
                      aria-current={activeImageIndex === index ? 'true' : undefined}
                      onClick={() => setActiveImageIndex(index)}
                    >
                      <img src={image.src} alt="" width="160" height="110" loading="lazy" decoding="async" />
                    </button>
                  ))}
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
