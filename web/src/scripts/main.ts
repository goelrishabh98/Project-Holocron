// Entry point for the page scripts. Plain TypeScript, no framework: each module
// finds its own elements and does nothing on pages that do not have them.
import { initScene } from "./scene";
import { initDroid } from "./droid";
import { initHolocron } from "./holocron";

initScene();
initDroid();
initHolocron();
