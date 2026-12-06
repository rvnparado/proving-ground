import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const alt = "Proving Ground: turn the test cases you already write into Playwright tests.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Our own font file from node_modules: no outside URLs (determinism rule).
const FONT = join(process.cwd(), "node_modules/@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-600-normal.woff");

export default async function OpengraphImage() {
  const font = await readFile(FONT);
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 80px",
          background: "#0a1128",
          color: "#e7ecfa",
          fontFamily: "Plex",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 20, fontSize: 36 }}>
          <svg width="56" height="56" viewBox="0 0 32 32">
            <path d="M8 3h13l8 8v13a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5V8a5 5 0 0 1 5-5z" fill="none" stroke="#3ee6a8" strokeWidth="2.5" strokeLinejoin="round" />
            <path d="M10 16.5l4.2 4.2L22.5 12" fill="none" stroke="#3ee6a8" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Proving Ground
        </div>
        <div style={{ display: "flex", fontSize: 72, lineHeight: 1.08, letterSpacing: -1.5, maxWidth: 980 }}>
          Turn the test cases you already write into Playwright tests.
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 28, color: "#9aa6cb" }}>
          <span>A free course for manual QA testers</span>
          <span style={{ color: "#3ee6a8" }}>Python · Playwright</span>
        </div>
      </div>
    ),
    { ...size, fonts: [{ name: "Plex", data: font, weight: 600, style: "normal" }] },
  );
}
