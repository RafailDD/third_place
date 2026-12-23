let promise: Promise<typeof import("maplibre-gl")> | null = null;

export function loadMaplibre(): Promise<typeof import("maplibre-gl")> {
  if (!promise) {
    promise = Promise.all([
      import("maplibre-gl"),
      import("maplibre-gl/dist/maplibre-gl.css?inline"),
    ])
      .then(([maplibre, css]) => {
        if (!document.querySelector("style[data-maplibre]")) {
          const style = document.createElement("style");
          style.dataset.maplibre = "";
          style.textContent = css.default;
          document.head.appendChild(style);
        }
        return maplibre;
      })
      .catch((error: unknown) => {
        promise = null;
        throw error;
      });
  }
  return promise;
}
