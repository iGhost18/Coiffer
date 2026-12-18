import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import api from "../../api";

const UploadContext = createContext({
  uploading: false,
  startPostUpload: () => false,
});

export const useUploads = () => useContext(UploadContext);

const styles = {
  wrap: {
    position: "fixed",
    left: 0,
    right: 0,
    bottom: "calc(env(safe-area-inset-bottom, 0px) + 16px)",
    display: "flex",
    justifyContent: "center",
    zIndex: 3000,
    pointerEvents: "none",
  },
  card: {
    pointerEvents: "auto",
    width: "min(92vw, 360px)",
    padding: "10px 14px",
    borderRadius: 14,
    background: "#10192e",
    color: "#fff",
    boxShadow: "0 8px 24px rgba(0, 0, 0, 0.4)",
    fontFamily: '"Segoe UI", system-ui, -apple-system, sans-serif',
    fontSize: 14,
  },
  row: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  track: {
    height: 4,
    marginTop: 8,
    borderRadius: 2,
    background: "rgba(255, 255, 255, 0.2)",
    overflow: "hidden",
  },
  bar: {
    height: "100%",
    background: "#fdea1b",
    transition: "width 0.2s ease",
  },
  btn: {
    border: "none",
    borderRadius: 8,
    padding: "6px 10px",
    fontSize: 12,
    fontWeight: 700,
    cursor: "pointer",
  },
};

export function UploadProvider({ children }) {
  // { status: "uploading" | "done" | "error", index, total, percent }
  const [job, setJob] = useState(null);
  const busy = useRef(false);
  const lastArgs = useRef(null);
  const wakeLock = useRef(null);
  const dismissTimer = useRef(null);

  const uploading = job?.status === "uploading";

  // Keeps the phone from auto-locking mid-upload (a locked screen suspends the page).
  const keepAwake = useCallback(async () => {
    try {
      if ("wakeLock" in navigator) {
        wakeLock.current = await navigator.wakeLock.request("screen");
      }
    } catch (err) {
      /* not supported or denied: ignore */
    }
  }, []);

  const releaseAwake = useCallback(() => {
    try {
      wakeLock.current?.release();
    } catch (err) {
      /* ignore */
    }
    wakeLock.current = null;
  }, []);

  // Warn before closing or refreshing the tab while an upload is running.
  useEffect(() => {
    if (!uploading) return;
    const warn = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [uploading]);

  // The browser drops the wake lock when the page is hidden; take it again on return.
  useEffect(() => {
    if (!uploading) return;
    const onVisible = () => {
      if (document.visibilityState === "visible") keepAwake();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [uploading, keepAwake]);

  const run = useCallback(
    async (args) => {
      const { files, mutedFlags, post, onPostCreated } = args;

      busy.current = true;
      clearTimeout(dismissTimer.current);
      setJob({
        status: "uploading",
        index: files.length ? 1 : 0,
        total: files.length,
        percent: 0,
      });
      keepAwake();

      try {
        const media = [];

        for (let i = 0; i < files.length; i++) {
          const f = files[i];
          const isVideo = f.type.startsWith("video/");

          const formData = new FormData();
          formData.append("file", f);
          formData.append("resourceType", isVideo ? "video" : "image");
          // true = the server removes the sound before storing the video
          formData.append("muteAudio", isVideo && mutedFlags[i] ? "true" : "false");

          const res = await api.post("/api/upload", formData, {
            onUploadProgress: (ev) => {
              if (!ev.total) return;
              const pct = Math.round(((i + ev.loaded / ev.total) / files.length) * 100);
              setJob({
                status: "uploading",
                index: i + 1,
                total: files.length,
                percent: Math.min(pct, 99),
              });
            },
          });

          if (res.data.url) {
            media.push({ url: res.data.url, type: isVideo ? "video" : "image" });
          }
        }

        const saved = await api.post("/api/post", { ...post, img: media });

        lastArgs.current = null;
        onPostCreated?.(saved.data); // harmless if the Share box is no longer on screen
        window.dispatchEvent(new CustomEvent("postCreated", { detail: saved.data }));

        setJob({ status: "done" });
        dismissTimer.current = setTimeout(() => setJob(null), 3000);
      } catch (err) {
        console.error("Background upload failed:", err);
        setJob({ status: "error" });
      } finally {
        busy.current = false;
        releaseAwake();
      }
    },
    [keepAwake, releaseAwake]
  );

  // Returns right away. The upload carries on in the background.
  const startPostUpload = useCallback(
    (args) => {
      if (busy.current) return false;
      lastArgs.current = args;
      run(args);
      return true;
    },
    [run]
  );

  const retry = () => {
    if (lastArgs.current && !busy.current) run(lastArgs.current);
  };

  const dismiss = () => {
    lastArgs.current = null;
    setJob(null);
  };

  const value = useMemo(() => ({ uploading, startPostUpload }), [uploading, startPostUpload]);

  let label = "";
  if (job?.status === "uploading") {
    label = job.total > 0 ? `Uploading ${job.index} of ${job.total} · ${job.percent}%` : "Posting…";
  } else if (job?.status === "done") {
    label = "Posted ✓";
  } else if (job?.status === "error") {
    label = "Upload failed";
  }

  return (
    <UploadContext.Provider value={value}>
      {children}

      {job && (
        <div style={styles.wrap} role="status" aria-live="polite">
          <div style={styles.card}>
            <div style={styles.row}>
              <span>{label}</span>

              {job.status === "error" && (
                <span style={{ display: "flex", gap: 6 }}>
                  <button
                    type="button"
                    onClick={retry}
                    style={{ ...styles.btn, background: "#fdea1b", color: "#1a1a05" }}
                  >
                    Retry
                  </button>
                  <button
                    type="button"
                    onClick={dismiss}
                    style={{ ...styles.btn, background: "#223055", color: "#fff" }}
                  >
                    Dismiss
                  </button>
                </span>
              )}
            </div>

            {job.status === "uploading" && job.total > 0 && (
              <div style={styles.track}>
                <div style={{ ...styles.bar, width: `${job.percent}%` }} />
              </div>
            )}
          </div>
        </div>
      )}
    </UploadContext.Provider>
  );
}