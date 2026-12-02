import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ChevronLeft, ChevronRight, ExternalLink, Play, X } from 'lucide-react';
import './BeyondCode.css';

function getEmbedSource(media) {
  let url;
  try {
    url = new URL(media.url);
  } catch {
    return null;
  }

  if (media.provider === 'youtube') {
    let videoId = '';
    if (['youtu.be', 'www.youtu.be'].includes(url.hostname)) {
      videoId = url.pathname.split('/').filter(Boolean)[0] || '';
    } else if (['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtube-nocookie.com', 'www.youtube-nocookie.com'].includes(url.hostname)) {
      videoId = url.searchParams.get('v') || url.pathname.split('/').filter(Boolean).pop() || '';
    }
    return /^[\w-]{11}$/.test(videoId) ? `https://www.youtube-nocookie.com/embed/${videoId}?rel=0` : null;
  }

  if (media.provider === 'vimeo' && ['vimeo.com', 'www.vimeo.com', 'player.vimeo.com'].includes(url.hostname)) {
    const videoId = url.pathname.split('/').filter(Boolean).pop() || '';
    return /^\d+$/.test(videoId) ? `https://player.vimeo.com/video/${videoId}` : null;
  }

  return null;
}

function getMediaSummary(item) {
  if (item.media.every((media) => media.type === 'image')) {
    const count = item.media.length;
    return `${count} ${count === 1 ? 'photo' : 'photos'}`;
  }
  if (item.media.length === 1 && item.media[0].type !== 'image') return 'Video';
  return `${item.media.length} items`;
}

export default function BeyondCode({ items }) {
  const [activeCategory, setActiveCategory] = useState('All');
  const [selectedItem, setSelectedItem] = useState(null);
  const [activeMediaIndex, setActiveMediaIndex] = useState(0);
  const [embedLoaded, setEmbedLoaded] = useState(false);
  const [videoError, setVideoError] = useState(false);
  const prefersReducedMotion = useReducedMotion();
  const closeButtonRef = useRef(null);
  const videoRef = useRef(null);
  const touchStartX = useRef(null);

  const categories = ['All', ...new Set(items.map((item) => item.category))];
  const filteredItems = activeCategory === 'All'
    ? items
    : items.filter((item) => item.category === activeCategory);
  const activeMedia = selectedItem?.media[activeMediaIndex];
  const embedSource = activeMedia?.type === 'embed' ? getEmbedSource(activeMedia) : null;

  const openItem = (item) => {
    setActiveMediaIndex(0);
    setEmbedLoaded(false);
    setVideoError(false);
    setSelectedItem(item);
  };

  const closeItem = () => {
    videoRef.current?.pause();
    setEmbedLoaded(false);
    setVideoError(false);
    setSelectedItem(null);
  };

  const selectMedia = (index) => {
    videoRef.current?.pause();
    setEmbedLoaded(false);
    setVideoError(false);
    setActiveMediaIndex(index);
  };

  const showPreviousMedia = () => {
    if (!selectedItem || selectedItem.media.length < 2) return;
    selectMedia((activeMediaIndex - 1 + selectedItem.media.length) % selectedItem.media.length);
  };

  const showNextMedia = () => {
    if (!selectedItem || selectedItem.media.length < 2) return;
    selectMedia((activeMediaIndex + 1) % selectedItem.media.length);
  };

  useEffect(() => {
    if (!selectedItem) return undefined;

    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        videoRef.current?.pause();
        setEmbedLoaded(false);
        setVideoError(false);
        setSelectedItem(null);
      } else if (event.key === 'ArrowLeft' && selectedItem.media.length > 1) {
        event.preventDefault();
        videoRef.current?.pause();
        setEmbedLoaded(false);
        setVideoError(false);
        setActiveMediaIndex((index) => (index - 1 + selectedItem.media.length) % selectedItem.media.length);
      } else if (event.key === 'ArrowRight' && selectedItem.media.length > 1) {
        event.preventDefault();
        videoRef.current?.pause();
        setEmbedLoaded(false);
        setVideoError(false);
        setActiveMediaIndex((index) => (index + 1) % selectedItem.media.length);
      } else if (event.key === 'Tab') {
        const dialog = document.querySelector('.beyond-code-dialog');
        const focusableElements = dialog?.querySelectorAll('button:not([disabled]), a[href], iframe, video[controls], [tabindex]:not([tabindex="-1"])');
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
  }, [selectedItem]);

  useEffect(() => {
    if (!selectedItem || selectedItem.media.length < 2) return;
    const nextIndex = (activeMediaIndex + 1) % selectedItem.media.length;
    const nextMedia = selectedItem.media[nextIndex];
    if (nextMedia.type !== 'image') return;
    const nextImage = new Image();
    nextImage.src = nextMedia.src;
  }, [activeMediaIndex, selectedItem]);

  const handleTouchStart = (event) => {
    touchStartX.current = event.touches[0].clientX;
  };

  const handleTouchEnd = (event) => {
    if (touchStartX.current === null) return;
    const swipeDistance = event.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(swipeDistance) < 50 || selectedItem.media.length < 2) return;
    if (swipeDistance < 0) showNextMedia();
    else showPreviousMedia();
  };

  const firstIsVideo = (item) => item.media[0]?.type === 'video' || item.media[0]?.type === 'embed';

  return (
    <section id="beyond-code" className="beyond-code section-shell">
      <div className="section-header">
        <span className="section-tag">Beyond Code</span>
        <span className="section-rule" />
      </div>
      <p className="beyond-code-intro">Events I've represented companies at, and content I've written and produced.</p>

      <div className="beyond-code-filters" role="group" aria-label="Filter Beyond Code items by category">
        {categories.map((category) => (
          <button
            type="button"
            className={`beyond-code-filter${activeCategory === category ? ' is-active' : ''}`}
            key={category}
            aria-pressed={activeCategory === category}
            onClick={() => setActiveCategory(category)}
          >
            {category}
          </button>
        ))}
      </div>

      <div className="beyond-code-grid">
        {filteredItems.map((item, index) => (
          <motion.button
            type="button"
            className="beyond-code-card"
            key={item.id}
            aria-label={`View ${item.title}, ${getMediaSummary(item)}`}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.45, delay: prefersReducedMotion ? 0 : index * 0.08 }}
            whileHover={prefersReducedMotion ? undefined : { y: -5 }}
            onClick={() => openItem(item)}
          >
            <span className="beyond-code-card-image">
              <img src={item.cover} alt="" width="1200" height="900" loading="lazy" decoding="async" />
              {firstIsVideo(item) && <span className="beyond-code-play" aria-hidden="true"><Play fill="currentColor" /></span>}
              <span className="beyond-code-media-summary">{getMediaSummary(item)}</span>
            </span>
            <span className="beyond-code-card-content">
              <span className="beyond-code-card-meta">
                <span className="beyond-code-category">{item.category}</span>
                <time>{item.date}</time>
              </span>
              <span className="beyond-code-card-title">{item.title}</span>
              <span className="beyond-code-card-organisation">{item.organisation}</span>
            </span>
          </motion.button>
        ))}
      </div>

      <AnimatePresence>
        {selectedItem && activeMedia && (
          <motion.div
            className="beyond-code-backdrop"
            role="presentation"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
            onClick={(event) => {
              if (event.target === event.currentTarget) closeItem();
            }}
          >
            <motion.div
              className="beyond-code-dialog"
              role="dialog"
              aria-modal="true"
              aria-labelledby="beyond-code-dialog-title"
              initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.97, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: prefersReducedMotion ? 1 : 0.97, y: 0 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
            >
              <div className="beyond-code-dialog-heading">
                <div>
                  <p className="beyond-code-dialog-eyebrow">{selectedItem.organisation} · {selectedItem.date}</p>
                  <h3 id="beyond-code-dialog-title">{selectedItem.title}</h3>
                </div>
                <button
                  type="button"
                  className="beyond-code-icon-button beyond-code-close"
                  ref={closeButtonRef}
                  aria-label="Close Beyond Code item"
                  onClick={closeItem}
                >
                  <X aria-hidden="true" />
                </button>
              </div>

              <div
                className={`beyond-code-viewer${activeMedia.type !== 'image' ? ' is-video' : ''}`}
                onTouchStart={handleTouchStart}
                onTouchEnd={handleTouchEnd}
              >
                {activeMedia.type === 'image' && (
                  <AnimatePresence mode="wait">
                    <motion.img
                      key={activeMedia.src}
                      className="beyond-code-large-image"
                      src={activeMedia.src}
                      alt={activeMedia.alt}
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
                )}
                {activeMedia.type === 'video' && (
                  <video
                    ref={videoRef}
                    className="beyond-code-video"
                    controls
                    playsInline
                    preload="metadata"
                    poster={activeMedia.poster}
                    aria-label={activeMedia.alt}
                    onError={() => setVideoError(true)}
                  >
                    <source src={activeMedia.src} type="video/mp4" />
                    Your browser does not support embedded videos.
                  </video>
                )}
                {activeMedia.type === 'embed' && (
                  embedLoaded && embedSource ? (
                    <iframe
                      className="beyond-code-embed"
                      src={embedSource}
                      title={activeMedia.alt}
                      loading="lazy"
                      allow="encrypted-media; picture-in-picture; fullscreen"
                      allowFullScreen
                    />
                  ) : (
                    <div className="beyond-code-embed-facade">
                      {activeMedia.poster && <img src={activeMedia.poster} alt="" loading="lazy" />}
                      {embedSource ? (
                        <button
                          type="button"
                          className="beyond-code-load-embed"
                          aria-label={`Load video: ${activeMedia.alt}`}
                          onClick={() => setEmbedLoaded(true)}
                        >
                          <Play fill="currentColor" aria-hidden="true" />
                          <span>Load video</span>
                        </button>
                      ) : (
                        <p role="status">This video link is not a valid {activeMedia.provider} URL.</p>
                      )}
                    </div>
                  )
                )}
                {selectedItem.media.length > 1 && (
                  <>
                    <button
                      type="button"
                      className="beyond-code-icon-button beyond-code-previous"
                      aria-label="Previous media"
                      onClick={showPreviousMedia}
                    >
                      <ChevronLeft aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="beyond-code-icon-button beyond-code-next"
                      aria-label="Next media"
                      onClick={showNextMedia}
                    >
                      <ChevronRight aria-hidden="true" />
                    </button>
                  </>
                )}
              </div>
              {activeMedia.type === 'video' && videoError && (
                <p className="beyond-code-video-error" role="alert">
                  The video could not be played here. <a href={activeMedia.src} target="_blank" rel="noreferrer">Open the video directly</a>.
                </p>
              )}

              <div className="beyond-code-viewer-footer">
                <p className="beyond-code-caption">{selectedItem.caption}</p>
                <span className="beyond-code-counter" aria-live="polite">
                  {activeMediaIndex + 1} / {selectedItem.media.length}
                </span>
              </div>

              {selectedItem.media.length > 1 && (
                <div className="beyond-code-thumbnails" role="group" aria-label="Choose media">
                  {selectedItem.media.map((media, index) => (
                    <button
                      type="button"
                      key={media.src}
                      className={`beyond-code-thumbnail${activeMediaIndex === index ? ' is-active' : ''}`}
                      aria-label={`Show item ${index + 1} of ${selectedItem.title}`}
                      aria-current={activeMediaIndex === index ? 'true' : undefined}
                      onClick={() => selectMedia(index)}
                    >
                      <img src={media.type === 'image' ? media.src : media.poster || selectedItem.cover} alt="" width="160" height="110" loading="lazy" decoding="async" />
                      {media.type !== 'image' && <Play className="beyond-code-thumbnail-play" size={16} aria-hidden="true" />}
                    </button>
                  ))}
                </div>
              )}

              {(selectedItem.role?.length > 0 || selectedItem.tags?.length > 0 || selectedItem.links?.length > 0) && (
                <div className="beyond-code-details">
                  {selectedItem.role?.length > 0 && (
                    <div className="beyond-code-role">
                      <h4>My role</h4>
                      <ul>{selectedItem.role.map((role) => <li key={role}>{role}</li>)}</ul>
                    </div>
                  )}
                  {selectedItem.tags?.length > 0 && (
                    <div className="beyond-code-tags" aria-label="Tags">
                      {selectedItem.tags.map((tag) => <span key={tag}>{tag}</span>)}
                    </div>
                  )}
                  {selectedItem.links?.length > 0 && (
                    <div className="beyond-code-links">
                      {selectedItem.links.map((link) => (
                        <a key={`${link.label}-${link.href}`} href={link.href} target="_blank" rel="noreferrer">
                          {link.label} <ExternalLink size={15} aria-hidden="true" />
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
