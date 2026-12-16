/**
 * Where a run happens: the practice panel's frame on wide screens, or a frame under the editor
 * when there is no panel. The panel registers itself here; the runner asks for it.
 */
import type { Stage } from "./driver";

const WIDE = "(min-width: 1181px)";

let panelStage: Stage | null = null;
let openPanel: (() => void) | null = null;

export function registerPanelStage(stage: Stage | null) {
  panelStage = stage;
}

export function registerPanelOpener(open: (() => void) | null) {
  openPanel = open;
}

function visible(stage: Stage | null): stage is Stage {
  return !!stage && stage.host.isConnected && stage.host.offsetWidth > 0;
}

/** The panel's stage, opening the panel first if the learner hid it. Null on narrow screens. */
export async function acquirePanelStage(): Promise<Stage | null> {
  if (window.self !== window.top || !window.matchMedia(WIDE).matches) return null;
  if (visible(panelStage)) return panelStage;
  if (!openPanel) return null;
  openPanel();
  for (let i = 0; i < 30; i++) {
    await new Promise((r) => requestAnimationFrame(() => r(null)));
    if (visible(panelStage)) return panelStage;
  }
  return null;
}
