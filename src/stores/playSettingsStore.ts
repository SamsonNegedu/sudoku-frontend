import { create } from 'zustand';
import { persist } from 'zustand/middleware';

/** One colour everywhere. The alternative, 'level', gives each level its own. */
export const PALETTES = ['ocean', 'plum', 'lagoon'] as const;
export const TEXT_SIZES = ['normal', 'large', 'extraLarge'] as const;
export type Tip = 'start' | 'drag';

interface PlaySettings {
  palette: (typeof PALETTES)[number] | 'level';
  textSize: (typeof TEXT_SIZES)[number];
  leftHanded: boolean;
  /** Off for players who find a running clock stressful. */
  showTime: boolean;
  /** Tips the player has used or closed. They never come back. */
  tipsDone: Tip[];
  /** Not saved: whether the settings panel is open. */
  panelOpen: boolean;
  showPanel: (open: boolean) => void;
  change: (
    settings: Partial<
      Pick<PlaySettings, 'palette' | 'textSize' | 'leftHanded' | 'showTime'>
    >
  ) => void;
  finishTip: (tip: Tip) => void;
}

export const usePlaySettings = create<PlaySettings>()(
  persist(
    set => ({
      palette: 'level',
      textSize: 'normal',
      leftHanded: false,
      showTime: true,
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
      version: 1,
      // Before version 1 every game was ocean unless the player chose otherwise
      migrate: old => {
        const saved = old as PlaySettings;
        return saved.palette === 'ocean'
          ? { ...saved, palette: 'level' as const }
          : saved;
      },
      partialize: ({ palette, textSize, leftHanded, showTime, tipsDone }) => ({
        palette,
        textSize,
        leftHanded,
        showTime,
        tipsDone,
      }),
    }
  )
);
