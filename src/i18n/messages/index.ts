import type { Locale } from "../config";
import { landingMessages } from "../landing";
import { de } from "./de";
import { el } from "./el";
import { es } from "./es";
import { fr } from "./fr";
import { it } from "./it";
import { pt } from "./pt";
import type { Messages } from "./types";

export const messages = {
  fr: { ...fr, ...landingMessages.fr },
  es: { ...es, ...landingMessages.es },
  de: { ...de, ...landingMessages.de },
  it: { ...it, ...landingMessages.it },
  pt: { ...pt, ...landingMessages.pt },
  el: { ...el, ...landingMessages.el },
} as Record<Exclude<Locale, "en">, Messages>;
