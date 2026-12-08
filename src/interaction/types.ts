import type { Artwork, BookRef } from "../model/types";

export type InteractKind =
  | "painting"
  | "book"
  | "artifact"
  | "centerpiece"
  | "specimen" // a hallway exhibit (§9.1)
  | "exit" // a doorway — hover shows where it leads (walk through to travel)
  | "lift" // a button on the lift's console — rides to that stop (§2.6)
  | "lever" // the lever by the boiler — moves the service passage's doors (§2.8)
  | "fossil"; // a skeleton in the entrance hall (§3.3) — hover names it

/** Stamped onto a mesh's `userData` to make it raycast-interactable (§6.5).
 *  Carries the underlying asset so a click can open the right overlay (§7). */
export interface InteractableData {
  interactable: true;
  kind: InteractKind;
  id: string;
  label: string;
  artwork?: Artwork; // painting | artifact | centerpiece | specimen
  book?: BookRef; // book
  targetRoomId?: string; // exit | lift
  /** lift: the stop's level, and the level the console is on. */
  lift?: { from: number; to: number };
}

export function interactable(data: Omit<InteractableData, "interactable">): InteractableData {
  return { interactable: true, ...data };
}
