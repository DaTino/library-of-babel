import type { ExhibitCategoryId } from "../model/types";

/**
 * src/config/passage.ts — the service passage (§2.8): which two hallways a
 * steel STAFF ONLY door joins, by the exhibit category they hang (config/
 * hallways.ts). The door is on the leg nearest each hallway's ends[0] room.
 *
 * Ground floor "Teeth & Bones" (Tudor England ↔ Egypt — John Dee and the
 * Hermetic tradition) down to the boiler room and up into the Lantern Gallery's
 * "Spiders & Scorpions" (Ancient India ↔ Viking Scandinavia). The stairs only go
 * down one storey and up one storey, yet they come out two floors higher.
 */
export const PASSAGE_HALLWAYS: [ExhibitCategoryId, ExhibitCategoryId] = [
  "teeth_bones",
  "arachnids",
];
