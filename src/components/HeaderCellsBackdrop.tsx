import React from "react";

/**
 * Subtle spreadsheet-cell gridlines with a few faint emerald "mapped cells"
 * designed for dark slate-950 headers on both / and /home.
 */
export function HeaderCellsBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
    >
      {/* Fine rectangular A1 cell grid */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(148, 163, 184, 0.09) 1px, transparent 1px), linear-gradient(to bottom, rgba(148, 163, 184, 0.09) 1px, transparent 1px)",
          backgroundSize: "36px 20px",
          maskImage:
            "linear-gradient(to right, rgba(0,0,0,0.45) 0%, rgba(0,0,0,1) 24%, rgba(0,0,0,1) 76%, rgba(0,0,0,0.45) 100%)",
          WebkitMaskImage:
            "linear-gradient(to right, rgba(0,0,0,0.45) 0%, rgba(0,0,0,1) 24%, rgba(0,0,0,1) 76%, rgba(0,0,0,0.45) 100%)",
        }}
      />
    </div>
  );
}
