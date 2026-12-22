import type { Locale } from "../config";
import { de } from "./de";
import { el } from "./el";
import { es } from "./es";
import { fr } from "./fr";
import { it } from "./it";
import { pt } from "./pt";
import type { Messages } from "./types";

export const messages: Record<Exclude<Locale, "en">, Messages> = { fr, es, de, it, pt, el };
