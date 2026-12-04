import { useEffect, useRef, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faThumbsUp } from "@fortawesome/free-solid-svg-icons";
import "./App.css";

const API_BASE = "https://picsum.photos/v2/list";

export default function App() {
  const [photos, setPhotos] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [likes, setLikes] = useState({});

  const sentinelRef = useRef(null);
  const loadingRef = useRef(false);

  useEffect(() => {
    loadingRef.current = loading;
  }, [loading]);

  useEffect(() => {
    if (!hasMore) return;

    const controller = new AbortController();

    async function fetchPage() {
      setLoading(true);
      setError("");

      try {
        const url = API_BASE + "?page=" + page + "&limit=10";
        const response = await fetch(url, { signal: controller.signal });

        if (!response.ok) {
          throw new Error("Failed to fetch photos (" + response.status + ")");
        }

        const data = await response.json();

        if (!Array.isArray(data) || data.length === 0) {
          setHasMore(false);
        } else {
          setPhotos((prev) => {
            const existingIds = new Set(prev.map((item) => item.id));
            const uniqueNew = data.filter((item) => !existingIds.has(item.id));
            return [...prev, ...uniqueNew];
          });
        }
      } catch (err) {
        if (err.name === "AbortError") return;
        setError(err.message || "Something went wrong while loading photos.");
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    fetchPage();

    return () => {
      controller.abort();
    };
  }, [page, hasMore]);

  useEffect(() => {
    if (!hasMore) return;
    const node = sentinelRef.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !loadingRef.current) {
          setPage((prev) => prev + 1);
        }
      },
      { rootMargin: "200px" }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMore, photos.length]);

  const handleLike = (id) => {
    setLikes((prev) => ({
      ...prev,
      [id]: (prev[id] || 0) + 1,
    }));
  };

  return (
    <div className="page-wrapper">
      <main className="gallery-column">
        {photos.map((photo) => {
          const count = likes[photo.id] || 0;
          return (
            <article key={photo.id} className="photo-row">
              <img
                src={photo.download_url}
                alt={"Photo by " + photo.author}
                className="photo-thumb"
                loading="lazy"
              />
              <div className="photo-meta">
                <span className="author-name">Author: {photo.author}</span>
                <button
                  type="button"
                  className="like-btn"
                  onClick={() => handleLike(photo.id)}
                  aria-label={"Like photo by " + photo.author}
                >
                  <FontAwesomeIcon icon={faThumbsUp} className="like-icon" />
                  <span className="like-count">{count}</span>
                </button>
              </div>
            </article>
          );
        })}

        {error && (
          <div className="status-box error-text">
            <p>{error}</p>
            <button
              type="button"
              className="retry-btn"
              onClick={() => {
                setError("");
                setPage((prev) => prev);
              }}
            >
              Retry
            </button>
          </div>
        )}

        {loading && <p className="status-text">Loading more photos...</p>}
        {!hasMore && photos.length > 0 && (
          <p className="status-text">You have reached the end of the gallery.</p>
        )}

        <div ref={sentinelRef} className="scroll-sentinel" />
      </main>

      <aside className="gallery-header">
        <h1>Photo gallery</h1>
      </aside>
    </div>
  );
}