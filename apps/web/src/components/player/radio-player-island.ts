/**
 * RadioPlayer island — client-side controller.
 *
 * Design notes:
 * - The <aside id="radio-player"> is marked with `transition:persist` so the
 *   DOM subtree survives view transitions. This script runs ONCE per full
 *   page load and continues to work through client-side navigations.
 * - We listen for `astro:page-load` so we can rebind any per-page CTA buttons
 *   that push new episode sources (e.g. play buttons inside a program page).
 * - Volume/muted are persisted via nanostores; playing state is not (browsers
 *   block autoplay across sessions anyway).
 */

import {
  currentSource,
  isPlaying,
  muted,
  nowPlaying,
  volume,
  type PlayerSource,
} from "~/lib/player-store";

interface PlayerDOM {
  root: HTMLElement;
  audio: HTMLAudioElement;
  playBtn: HTMLButtonElement;
  muteBtn: HTMLButtonElement;
  volumeInput: HTMLInputElement;
  liveBtn: HTMLButtonElement;
  cover: HTMLImageElement;
  title: HTMLElement;
  station: HTMLElement;
  liveBadge: HTMLElement;
  iconPlay: SVGElement;
  iconPause: SVGElement;
  iconLoading: SVGElement;
  iconVol: SVGElement;
  iconMute: SVGElement;
}

interface LiveConfig {
  streamUrl: string;
  fallbackUrl: string | null;
  metadataUrl: string | null;
  stationName: string;
  defaultCover: string;
  defaultTitle: string;
}

const MOUNT_FLAG = "__radioPlayerMounted";

function bootstrap(): void {
  const root = document.getElementById("radio-player") as HTMLElement | null;
  if (!root) return;

  // Guard against double-init if the module is re-imported by a route change.
  const w = window as unknown as Record<string, boolean>;
  if (w[MOUNT_FLAG]) return;
  w[MOUNT_FLAG] = true;

  const dom: PlayerDOM = {
    root,
    audio: root.querySelector("[data-audio]") as HTMLAudioElement,
    playBtn: root.querySelector("[data-play]") as HTMLButtonElement,
    muteBtn: root.querySelector("[data-mute]") as HTMLButtonElement,
    volumeInput: root.querySelector("[data-volume]") as HTMLInputElement,
    liveBtn: root.querySelector("[data-live-btn]") as HTMLButtonElement,
    cover: root.querySelector("[data-cover]") as HTMLImageElement,
    title: root.querySelector("[data-title]") as HTMLElement,
    station: root.querySelector("[data-station]") as HTMLElement,
    liveBadge: root.querySelector("[data-live-badge]") as HTMLElement,
    iconPlay: root.querySelector("[data-icon-play]") as SVGElement,
    iconPause: root.querySelector("[data-icon-pause]") as SVGElement,
    iconLoading: root.querySelector("[data-icon-loading]") as SVGElement,
    iconVol: root.querySelector("[data-icon-vol]") as SVGElement,
    iconMute: root.querySelector("[data-icon-mute]") as SVGElement,
  };

  const config: LiveConfig = {
    streamUrl: root.dataset.streamUrl ?? "",
    fallbackUrl: root.dataset.fallbackUrl || null,
    metadataUrl: root.dataset.metadataUrl || null,
    stationName: root.dataset.stationName ?? "Radio",
    defaultCover: root.dataset.defaultCover ?? "",
    defaultTitle: root.dataset.defaultTitle ?? "En vivo",
  };

  if (!config.streamUrl) {
    console.warn("RadioPlayer: no stream URL configured in Directus radio_config.stream_url");
  }

  // ---------- state → DOM sync ----------
  volume.subscribe((v) => {
    dom.audio.volume = v;
    dom.volumeInput.value = String(v);
  });

  muted.subscribe((m) => {
    dom.audio.muted = m;
    dom.iconVol.classList.toggle("hidden", m);
    dom.iconMute.classList.toggle("hidden", !m);
    dom.muteBtn.setAttribute("aria-label", m ? "Reactivar sonido" : "Silenciar");
  });

  isPlaying.subscribe((playing) => {
    dom.iconPlay.classList.toggle("hidden", playing);
    dom.iconPause.classList.toggle("hidden", !playing);
    dom.playBtn.setAttribute("aria-label", playing ? "Pausar" : "Reproducir");
  });

  currentSource.subscribe((source) => {
    if (!source) return;
    dom.title.textContent = source.title;
    dom.station.textContent = source.subtitle ?? config.stationName;
    dom.cover.src = source.cover ?? config.defaultCover;
    dom.cover.alt = source.title;

    const isLive = source.kind === "live";
    dom.liveBadge.classList.toggle("hidden", !isLive);
    dom.liveBadge.classList.toggle("inline-flex", isLive);
    dom.liveBtn.classList.toggle("hidden", isLive);
    dom.liveBtn.classList.toggle("inline-flex", !isLive);

    if (dom.audio.src !== source.url) {
      dom.audio.src = source.url;
    }
  });

  nowPlaying.subscribe((title) => {
    const source = currentSource.get();
    if (source?.kind !== "live") return;
    if (title) dom.title.textContent = title;
  });

  // Seed initial source (live).
  currentSource.set({
    kind: "live",
    url: config.streamUrl,
    title: config.defaultTitle,
    subtitle: config.stationName,
    cover: config.defaultCover,
  });

  // Apply initial volume/muted from persisted stores.
  dom.audio.volume = volume.get();
  dom.audio.muted = muted.get();
  dom.volumeInput.value = String(volume.get());

  // ---------- user input handlers ----------
  dom.playBtn.addEventListener("click", async () => {
    if (dom.audio.paused) {
      showLoading(true);
      try {
        // For a live stream, re-set the src to avoid stale buffers.
        const source = currentSource.get();
        if (source?.kind === "live") {
          dom.audio.src = source.url;
        }
        await dom.audio.play();
      } catch (err) {
        console.warn("Playback failed, trying fallback…", err);
        if (config.fallbackUrl) {
          try {
            dom.audio.src = config.fallbackUrl;
            await dom.audio.play();
          } catch (err2) {
            console.error("Fallback stream also failed", err2);
          }
        }
      } finally {
        showLoading(false);
      }
    } else {
      dom.audio.pause();
    }
  });

  dom.muteBtn.addEventListener("click", () => muted.set(!muted.get()));

  dom.volumeInput.addEventListener("input", () => {
    const v = Number.parseFloat(dom.volumeInput.value);
    if (Number.isFinite(v)) {
      volume.set(v);
      if (v > 0 && muted.get()) muted.set(false);
    }
  });

  dom.liveBtn.addEventListener("click", () => {
    currentSource.set({
      kind: "live",
      url: config.streamUrl,
      title: config.defaultTitle,
      subtitle: config.stationName,
      cover: config.defaultCover,
    });
    void dom.audio.play().catch(() => {});
  });

  // ---------- audio element events ----------
  dom.audio.addEventListener("play", () => isPlaying.set(true));
  dom.audio.addEventListener("pause", () => isPlaying.set(false));
  dom.audio.addEventListener("ended", () => isPlaying.set(false));
  dom.audio.addEventListener("waiting", () => showLoading(true));
  dom.audio.addEventListener("playing", () => showLoading(false));
  dom.audio.addEventListener("error", () => {
    showLoading(false);
    isPlaying.set(false);
  });

  function showLoading(show: boolean) {
    dom.iconLoading.classList.toggle("hidden", !show);
    if (show) {
      dom.iconPlay.classList.add("hidden");
      dom.iconPause.classList.add("hidden");
    } else {
      const playing = isPlaying.get();
      dom.iconPlay.classList.toggle("hidden", playing);
      dom.iconPause.classList.toggle("hidden", !playing);
    }
  }

  // ---------- now-playing metadata polling ----------
  let metadataTimer: number | null = null;
  async function pollMetadata() {
    if (!config.metadataUrl) return;
    if (currentSource.get()?.kind !== "live") return;
    try {
      const res = await fetch(config.metadataUrl, { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as { now_playing?: string; title?: string; artist?: string };
      const label =
        data.now_playing ??
        [data.artist, data.title].filter(Boolean).join(" — ") ??
        null;
      if (label) nowPlaying.set(label);
    } catch {
      // silent fail — metadata is best-effort
    }
  }
  if (config.metadataUrl) {
    void pollMetadata();
    metadataTimer = window.setInterval(pollMetadata, 15000);
  }

  // ---------- expose global helper for episode play buttons ----------
  // Pages render `<button data-play-episode data-source='{...}'>Play</button>`.
  // We bind them on every page load.
  function bindEpisodeButtons() {
    const buttons = document.querySelectorAll<HTMLButtonElement>(
      "[data-play-episode]:not([data-bound])",
    );
    buttons.forEach((btn) => {
      btn.dataset.bound = "1";
      btn.addEventListener("click", () => {
        const raw = btn.dataset.source;
        if (!raw) return;
        try {
          const source = JSON.parse(raw) as PlayerSource;
          currentSource.set(source);
          void dom.audio.play().catch(() => {});
        } catch (err) {
          console.error("Invalid data-source on episode button", err);
        }
      });
    });
  }

  bindEpisodeButtons();
  document.addEventListener("astro:page-load", bindEpisodeButtons);

  // Clean up interval when the whole document goes away (rare in SPA nav).
  window.addEventListener("beforeunload", () => {
    if (metadataTimer !== null) window.clearInterval(metadataTimer);
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", bootstrap, { once: true });
} else {
  bootstrap();
}
