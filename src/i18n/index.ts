import { DEFAULT_LOCALE, type Locale } from "./config";
import { loadCityNames, localizedCityName } from "./cityNames";
import { formatNumber, normalizeSource, translateWithWhitespace } from "./translate";

const textSources = new WeakMap<Text, string>();
const textOutputs = new WeakMap<Text, string>();
const attributeSources = new WeakMap<Element, Map<string, string>>();
const attributeOutputs = new WeakMap<Element, Map<string, string>>();
const translatedAttributes = ["aria-label", "placeholder", "title", "content"] as const;
const skippedTrees = "script, style, noscript, template, svg, .print-card, [data-no-i18n]";

let currentLocale: Locale = DEFAULT_LOCALE;
let observer: MutationObserver | undefined;
let scheduled = false;

function shouldSkip(element: Element | null): boolean {
  if (!element) return true;
  if (element.hasAttribute("data-city-id")) return false;
  if (
    element.hasAttribute("data-i18n-source") ||
    element.hasAttribute("data-i18n-aria-label-source")
  )
    return false;
  return Boolean(
    element.closest(
      `${skippedTrees}, .link-title, .link-desc, .place-name, .place-note, .place-tags, .print-url, .print-meta`,
    ),
  );
}

function translateTextNode(node: Text): void {
  if (!node.data.trim()) return;
  const parent = node.parentElement;
  if (shouldSkip(parent)) return;
  let source = textSources.get(node);
  if (source === undefined || node.data !== textOutputs.get(node)) {
    source = parent?.dataset.i18nSource ?? node.data;
    if (parent) textSources.set(node, source);
  }
  const cityElement = parent?.closest<HTMLElement>("[data-city-id]");
  const cityId = cityElement?.dataset.cityId;
  const numberSource = parent?.dataset.i18nNumber;
  let translated: string;
  if (numberSource !== undefined) {
    const value = Number(numberSource);
    translated = Number.isFinite(value) ? formatNumber(value, currentLocale) : source;
  } else if (cityId && cityElement) {
    const leading = source.match(/^\s*/)?.[0] ?? "";
    const trailing = source.match(/\s*$/)?.[0] ?? "";
    const englishName = cityElement.dataset.cityName ?? normalizeSource(source);
    const cityName = localizedCityName(cityId, englishName, currentLocale);
    const normalized = normalizeSource(source);
    const localized =
      normalizeSource(englishName) === normalized
        ? cityName
        : normalized.replace(englishName, cityName);
    translated = `${leading}${localized}${trailing}`;
  } else {
    translated = translateWithWhitespace(source, currentLocale);
  }
  if (node.data !== translated) node.data = translated;
  textOutputs.set(node, translated);
}

function translateAttribute(
  element: Element,
  attribute: (typeof translatedAttributes)[number],
): void {
  if (shouldSkip(element)) return;
  if (attribute === "content" && !element.matches('meta[name="description"]')) return;
  const current = element.getAttribute(attribute);
  if (current === null) return;
  let sources = attributeSources.get(element);
  let outputs = attributeOutputs.get(element);
  if (!sources || !outputs) {
    sources = new Map<string, string>();
    outputs = new Map<string, string>();
    attributeSources.set(element, sources);
    attributeOutputs.set(element, outputs);
  }
  let source = sources.get(attribute);
  if (source === undefined || current !== outputs.get(attribute)) {
    source = element.getAttribute(`data-i18n-${attribute}-source`) ?? current;
    sources.set(attribute, source);
  }
  const translated = translateWithWhitespace(source, currentLocale);
  if (current !== translated) element.setAttribute(attribute, translated);
  outputs.set(attribute, translated);
}

export function translateTree(root: ParentNode): void {
  if (root instanceof Text) {
    translateTextNode(root);
    return;
  }
  if (root instanceof Element) {
    if (root.matches(skippedTrees)) return;
    for (const attribute of translatedAttributes) translateAttribute(root, attribute);
  }
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      return node instanceof Element && node.matches(skippedTrees)
        ? NodeFilter.FILTER_REJECT
        : NodeFilter.FILTER_ACCEPT;
    },
  });
  let node = walker.nextNode();
  while (node) {
    if (node instanceof Text) translateTextNode(node);
    if (node instanceof Element) {
      for (const attribute of translatedAttributes) translateAttribute(node, attribute);
    }
    node = walker.nextNode();
  }
}

function scheduleTranslation(): void {
  if (scheduled) return;
  scheduled = true;
  setTimeout(() => {
    scheduled = false;
    translateTree(document.documentElement);
  }, 0);
}

export async function applyLocale(locale: Locale): Promise<void> {
  currentLocale = locale;
  document.documentElement.lang = locale;
  await loadCityNames(locale);
  translateTree(document.documentElement);
  if (!observer) {
    observer = new MutationObserver(scheduleTranslation);
    observer.observe(document.documentElement, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: [...translatedAttributes],
    });
  }
}

export function getCurrentLocale(): Locale {
  return currentLocale;
}
