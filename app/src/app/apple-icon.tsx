import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#0a1128" }}>
        <svg width="120" height="120" viewBox="0 0 32 32">
          <path d="M8 3h13l8 8v13a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5V8a5 5 0 0 1 5-5z" fill="none" stroke="#3ee6a8" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M10 16.5l4.2 4.2L22.5 12" fill="none" stroke="#3ee6a8" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
    ),
    size,
  );
}
