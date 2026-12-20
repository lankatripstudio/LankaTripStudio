"use client";

/** Last-resort page if the whole site layout fails. Plain styles, because the app's CSS may not have loaded. */
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: "system-ui, sans-serif", background: "#f4f6f3", color: "#163a38", display: "grid", minHeight: "100vh", placeItems: "center", textAlign: "center", padding: 24 }}>
        <div style={{ maxWidth: 420 }}>
          <h1 style={{ fontSize: 28, margin: "0 0 12px" }}>Something went wrong</h1>
          <p style={{ color: "#4d6664", lineHeight: 1.6 }}>Lanka Trip Studio couldn&apos;t load right now. Please try again in a moment.</p>
          <button onClick={reset} style={{ marginTop: 20, background: "#135955", color: "#fff", border: 0, borderRadius: 999, padding: "12px 24px", fontWeight: 600, cursor: "pointer" }}>Try again</button>
        </div>
      </body>
    </html>
  );
}
