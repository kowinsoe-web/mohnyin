import { minutesOf } from "@/lib/mm";
export function myanmarMinutes(date = new Date()): number {
  return (date.getUTCHours() * 60 + date.getUTCMinutes() + 390) % 1440;
}
export function inNoticeWindow(start: string | null, end: string | null, current: number): boolean {
  const s = minutesOf(start);
  const e = minutesOf(end);
  if (s < 0 && e < 0) return true;
  if (s >= 0 && e >= 0) return s <= e ? current >= s && current <= e : current >= s || current <= e;
  return s >= 0 ? current >= s : current <= e;
}
/** sessionStorage key marking that the live board already played its sound this app launch. */
export const BOARD_SOUND_KEY = "live-board-sound-played";

type SessionLike = Pick<Storage, "getItem" | "setItem" | "removeItem">;

/**
 * Claims the single live-board sound allowed per app launch. Returns true only the
 * first time in a session; route changes and remounts get false. If playback is
 * then blocked, call releaseBoardSound so a later attempt can still sound once.
 */
export function claimBoardSound(storage: SessionLike | null | undefined): boolean {
  if (!storage) return false;
  try {
    if (storage.getItem(BOARD_SOUND_KEY)) return false;
    storage.setItem(BOARD_SOUND_KEY, "1");
    return true;
  } catch {
    return false;
  }
}

export function releaseBoardSound(storage: SessionLike | null | undefined): void {
  try {
    storage?.removeItem(BOARD_SOUND_KEY);
  } catch {
    /* storage unavailable */
  }
}
