import { useEffect, useRef, useState } from "react";
import "./storyviewer.css";
import api from "../../api";
import { MdClose, MdVisibility } from "react-icons/md";

const IMAGE_DURATION_MS = 5000;

export default function StoryViewer({ groups, startIndex, currentUserId, onClose }) {
  const [authorIdx, setAuthorIdx] = useState(startIndex);
  const [storyIdx, setStoryIdx] = useState(0);
  const [progress, setProgress] = useState(0); // 0–100 for the current story's bar
  const [showViewers, setShowViewers] = useState(false);
  const [viewers, setViewers] = useState(null); // null = loading
  const [viewersError, setViewersError] = useState(false);
  const videoRef = useRef();
  const rafRef = useRef();
  const pausedRef = useRef(false);
  const PF = "/assets/";

  const author = groups[authorIdx];
  const story = author?.stories[storyIdx];
  const isOwnStory = author && String(author.authorId) === String(currentUserId);

  const markViewed = async (id) => {
    try {
      await api.put(`/api/story/${id}/view`);
    } catch (err) {
      console.error(err);
    }
  };

  const goNextStory = () => {
    if (!author) return;
    if (storyIdx < author.stories.length - 1) {
      setStoryIdx((i) => i + 1);
    } else if (authorIdx < groups.length - 1) {
      setAuthorIdx((i) => i + 1);
      setStoryIdx(0);
    } else {
      onClose();
    }
  };

  const goPrevStory = () => {
    if (storyIdx > 0) {
      setStoryIdx((i) => i - 1);
    } else if (authorIdx > 0) {
      setAuthorIdx((i) => i - 1);
      setStoryIdx(0);
    }
  };

  // Reset + mark-viewed whenever the visible story changes
  useEffect(() => {
    if (!story) return;
    setProgress(0);
    setShowViewers(false);
    markViewed(story._id);

    if (story.media.type !== "image") return; // video uses timeupdate

    let elapsed = 0;
    let last = performance.now();
    const tick = (now) => {
      if (!pausedRef.current) elapsed += Math.max(0, now - last);
      last = now;
      const pct = Math.min(100, (elapsed / IMAGE_DURATION_MS) * 100);
      setProgress(pct);
      if (pct >= 100) goNextStory();
      else rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [authorIdx, storyIdx]); // eslint-disable-line react-hooks/exhaustive-deps

  // Pause the story while the viewers list is open
  useEffect(() => {
    pausedRef.current = showViewers;
    const v = videoRef.current;
    if (!v) return;
    if (showViewers) v.pause();
    else v.play().catch(() => {});
  }, [showViewers]);

  // Load the viewers each time the list is opened
  useEffect(() => {
    if (!showViewers || !story) return;
    let cancelled = false;
    setViewers(null);
    setViewersError(false);

    api
      .get(`/api/story/${story._id}/viewers`)
      .then((res) => {
        if (!cancelled) setViewers(Array.isArray(res.data) ? res.data : []);
      })
      .catch((err) => {
        console.error(err);
        if (!cancelled) setViewersError(true);
      });

    return () => {
      cancelled = true;
    };
  }, [showViewers]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleVideoTimeUpdate = () => {
    const v = videoRef.current;
    if (!v || !v.duration) return;
    setProgress((v.currentTime / v.duration) * 100);
  };

  const getAvatar = (pic) => {
    if (!pic) return `${PF}person/noAvatar.png`;
    return pic.startsWith("http") ? pic : PF + pic;
  };

  const timeAgo = (iso) => {
    const diff = Date.now() - new Date(iso).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return "now";
    if (mins < 60) return `${mins}m`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h`;
    return `${Math.floor(hrs / 24)}d`;
  };

  const clockTime = (iso) =>
    new Date(iso).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

  if (!author || !story) return null;

  const viewCount =
    viewers?.length ?? story.viewers?.length ?? story.viewerCount ?? null;

  return (
    <div className="StoryViewerOverlay" onClick={onClose}>
      <div className="StoryViewerCard" onClick={(e) => e.stopPropagation()}>
        <div className="StoryProgressRow">
          {author.stories.map((s, i) => (
            <div className="StoryProgressTrack" key={s._id}>
              <div
                className="StoryProgressFill"
                style={{
                  width: i < storyIdx ? "100%" : i === storyIdx ? `${progress}%` : "0%",
                }}
              />
            </div>
          ))}
        </div>

        <div className="StoryViewerHeader">
          <div className="StoryViewerIdentity">
            <img src={getAvatar(author.profilePicture)} alt="" className="StoryViewerAvatar" />
            <div className="StoryViewerIdentityText">
              <span className="StoryViewerUsername">{author.username}</span>
              {story.createdAt && (
                <span className="StoryViewerTime">{timeAgo(story.createdAt)}</span>
              )}
            </div>
          </div>
          <button className="StoryViewerClose" onClick={onClose} aria-label="Close">
            <MdClose />
          </button>
        </div>

        <div className="StoryMediaWrapper">
          {story.media.type === "video" ? (
            <video
              key={story._id}
              ref={videoRef}
              src={story.media.url}
              className="StoryMedia"
              autoPlay
              playsInline
              onTimeUpdate={handleVideoTimeUpdate}
              onEnded={goNextStory}
            />
          ) : (
            <img src={story.media.url} alt="" className="StoryMedia" />
          )}

          <div className="StoryBottomScrim" />

          {story.caption && <div className="StoryCaption">{story.caption}</div>}

          <div className="StoryTapZoneLeft" onClick={goPrevStory} />
          <div className="StoryTapZoneRight" onClick={goNextStory} />

          {isOwnStory && (
            <button type="button" className="StoryViewCount" onClick={() => setShowViewers(true)}>
              <MdVisibility />
              <span>
                {viewCount === null ? "Viewers" : `${viewCount} view${viewCount === 1 ? "" : "s"}`}
              </span>
            </button>
          )}
        </div>

        {showViewers && (
          <div className="StoryViewersBackdrop" onClick={() => setShowViewers(false)}>
            <div className="StoryViewersSheet" onClick={(e) => e.stopPropagation()}>
              <div className="StoryViewersTitle">
                <span>Viewers{viewers ? ` (${viewers.length})` : ""}</span>
                <button
                  className="StoryViewerClose"
                  onClick={() => setShowViewers(false)}
                  aria-label="Close viewers"
                >
                  <MdClose />
                </button>
              </div>

              <div className="StoryViewersList">
                {viewersError && <p>Couldn't load viewers. Close this and try again.</p>}
                {!viewersError && viewers === null && <p>Loading…</p>}
                {viewers?.length === 0 && <p>No views yet.</p>}
                {viewers?.map((v) => (
                  <div className="StoryViewerRow" key={v._id}>
                    <img src={getAvatar(v.profilePicture)} alt="" className="StoryViewerAvatar" />
                    <span className="StoryViewerUsername">{v.username}</span>
                    {v.viewedAt && (
                      <span className="StoryViewerTime">
                        {clockTime(v.viewedAt)}, {timeAgo(v.viewedAt)}
                        {timeAgo(v.viewedAt) === "now" ? "" : " ago"}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}