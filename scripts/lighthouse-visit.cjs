let homeVisits = 0;

module.exports = async (browser, { url }) => {
  if (new URL(url).pathname !== "/third_place/") return;
  homeVisits += 1;
  const page = await browser.newPage();
  try {
    await page.goto(url, { waitUntil: "domcontentloaded" });
    await page.evaluate((returning) => {
      if (returning) localStorage.setItem("third-places:welcome-seen", "1");
      else localStorage.removeItem("third-places:welcome-seen");
    }, homeVisits > 1);
  } finally {
    await page.close();
  }
};
