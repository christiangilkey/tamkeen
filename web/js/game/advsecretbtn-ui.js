// The words of the button at a secret, and what "Look closer" says (advsecretbtn.js; switch secret_buttons).
import { t } from "../i18n.js";

const ACTS = {
  look: () => t("Look closer"), search: () => t("Search the wreck"), dig_up: () => t("Dig it up"), open_kiln: () => t("Open the kiln"), open_door: () => t("Open the door"),
  look_down: () => t("Look down the shaft"), look_inside: () => t("Look inside"), lift_grate: () => t("Lift the grate"), open_drawer: () => t("Open the drawer"), wash: () => t("Wash here"),
  search_camp: () => t("Search the camp"), step_in: () => t("Step into the ring"), light_cairn: () => t("Light the cairn"), touch_stone: () => t("Touch the stone"), turn_wheel: () => t("Turn the wheel"),
  ring_bell: () => t("Ring the bell"), touch_crystal: () => t("Touch the crystal"), raise_flag: () => t("Raise the flag"), touch_arrow: () => t("Touch the arrow"), touch_seal: () => t("Touch the seal stone"),
  hang_lamp: () => t("Hang the lamp"), hang_bell: () => t("Hang the bell"), put_hat: () => t("Put on the hat"), fit_horn: () => t("Fit the horn"), mend_drum: () => t("Mend the drum"), plug_hole: () => t("Plug the hole"),
  locked: () => t("Locked: needs the double key"), open: () => t("Open"), fit_feather: () => t("Fit the feather"), search_here: () => t("Search here"), behind_falls: () => t("Go behind the falls"), go_down: () => t("Go down the steps"),
  read_sign: () => t("Read the sign"), dig_here: () => t("Dig here"), push_stone: () => t("Push the stone"),
};
export const actText = (near) => (ACTS[near.act] ? ACTS[near.act]() : t("Look closer"));
const SAYS = {
  dig: () => t("Buried treasure! Dig by the thing on the sign."), guards: () => t("Beat its guards first."), heal: () => t("Stand in the ring to heal."), noswap: () => t("Come back with an item to swap."),
  gaze: () => t("Walk to where the statue is looking."), ring: () => t("Walk round the stone three times."), bud: () => t("Answer flashcards in this area, and it opens."),
};
/** What "Look closer" (or the sign) says. `lines`: the hint lines by kind (advsecrets.js SECRET_LINES and its like). */
export const lookText = (e, lines) => (SAYS[e.say] ? SAYS[e.say]() : lines[e.what] && lines[e.what].near ? t(lines[e.what].near) : "");
/** ms the line stays, with the button aside so that it is read in its place. */
export const LOOK_MS = 3600;
/** ms before a button that has just come up takes a press: a tap meant for the fight isn't the button's. */
export const GRACE_MS = 250;
