import { atom } from "nanostores";
import { persistentAtom } from "@nanostores/persistent";

export type PlayerSourceKind = "live" | "episode";

export interface PlayerSource {
  kind: PlayerSourceKind;
  url: string;
  title: string;
  subtitle?: string;
  cover?: string | null;
  /** Only present for episodes. */
  episodeId?: number;
}

/**
 * Volume is persisted so the user preference survives across sessions.
 * Range: 0..1.
 */
export const volume = persistentAtom<number>("radio.volume", 0.85, {
  encode: String,
  decode: (v) => {
    const n = Number.parseFloat(v);
    return Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : 0.85;
  },
});

/**
 * Muted state is also persisted.
 */
export const muted = persistentAtom<boolean>("radio.muted", false, {
  encode: (v) => (v ? "1" : "0"),
  decode: (v) => v === "1",
});

/**
 * Playing state — NOT persisted, browsers block autoplay so on reload the
 * user must press play again anyway.
 */
export const isPlaying = atom<boolean>(false);

/**
 * The current audio source. Defaults to null until the RadioPlayer island
 * mounts and hydrates it from the DOM data attributes (which come from
 * Directus SSR).
 */
export const currentSource = atom<PlayerSource | null>(null);

/**
 * "Now playing" metadata refreshed from `radio_config.metadata_url`.
 * Null while unloaded or when no metadata endpoint is configured.
 */
export const nowPlaying = atom<string | null>(null);
