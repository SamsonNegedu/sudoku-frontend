import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export const PALETTES = ['ocean', 'plum', 'lagoon'] as const;
export const TEXT_SIZES = ['normal', 'large', 'extraLarge'] as const;
export type Tip = 'start' | 'drag';

interface PlaySettings {
  palette: (typeof PALETTES)[number];
  textSize: (typeof TEXT_SIZES)[number];
  leftHanded: boolean;
  /** Tips the player has used or closed. They never come back. */
  tipsDone: Tip[];
  /** Not saved: whether the settings panel is open. */
  panelOpen: boolean;
  showPanel: (open: boolean) => void;
  change: (
    settings: Partial<Pick<PlaySettings, 'palette' | 'textSize' | 'leftHanded'>>
  ) => void;
  finishTip: (tip: Tip) => void;
}

export const usePlaySettings = create<PlaySettings>()(
  persist(
    set => ({
      palette: 'ocean',
      textSize: 'normal',
      leftHanded: false,
      tipsDone: [],
      panelOpen: false,
      showPanel: panelOpen => set({ panelOpen }),
      change: settings => set(settings),
      finishTip: tip =>
        set(s =>
          s.tipsDone.includes(tip) ? s : { tipsDone: [...s.tipsDone, tip] }
        ),
    }),
    {
      name: 'sudoku-play-settings',
      partialize: ({ palette, textSize, leftHanded, tipsDone }) => ({
        palette,
        textSize,
        leftHanded,
        tipsDone,
      }),
    }
  )
);
