import { ReactNode, useEffect, useState } from "react";
import styles from "./WebView.module.css";

export interface WebViewProps {
  // Text shown in the address bar.
  url: string;
  // Makes the address bar a link that opens the real page in a new tab.
  href?: string;
  // A page to load in a frame. Leave out to render `children`.
  src?: string;
  // Only for our own files: lets the framed page use storage and same-origin requests.
  trusted?: boolean;
  children?: ReactNode;
}

export default function WebView({
  url,
  href,
  src,
  trusted = false,
  children,
}: WebViewProps) {
  const [mounted, setMounted] = useState(false);
  const [loadedSrc, setLoadedSrc] = useState<string>();

  // A server-rendered frame can finish loading before hydration attaches onLoad.
  useEffect(() => setMounted(true), []);

  return (
    <div className={styles.window}>
      <div className={styles.toolbar}>
        <span className={styles.dot} aria-hidden="true" />
        <span className={styles.dot} aria-hidden="true" />
        <span className={styles.dot} aria-hidden="true" />
        {href ? (
          <a
            className={styles.url}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            title="Open in a new tab"
          >
            {url} ↗
          </a>
        ) : (
          <span className={styles.url}>{url}</span>
        )}
      </div>
      <div className={styles.content}>
        {src === undefined ? (
          children
        ) : (
          <>
            {mounted && (
              <iframe
                key={src}
                className={styles.frame}
                src={src}
                title={url}
                sandbox={`allow-scripts allow-forms allow-popups allow-downloads${
                  trusted ? " allow-same-origin" : ""
                }`}
                referrerPolicy="no-referrer"
                onLoad={() => setLoadedSrc(src)}
              />
            )}
            {loadedSrc !== src && (
              <div className={styles.loading} role="status">
                {`Loading ${url}…`}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
