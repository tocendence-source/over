import assert from "node:assert/strict";
import { chromium } from "playwright";
import { AxeBuilder } from "@axe-core/playwright";
import { preview } from "vite";

const browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
const server = await preview({ preview: { host: "127.0.0.1", port: 0, open: false } });
const origin = "http://127.0.0.1:" + server.httpServer.address().port;

async function check(width, height) {
  const mobile = width < 760;
  const context = await browser.newContext({
    viewport: { width, height },
    hasTouch: mobile,
    reducedMotion: mobile ? "reduce" : "no-preference",
  });
  const errors = [];
  const page = await context.newPage();
  page.setDefaultTimeout(5000);
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  page.on("response", (res) => {
    if (!res.ok() && res.status() !== 304) errors.push(res.url());
  });
  page.on("request", (req) => {
    if (new URL(req.url()).origin !== origin) errors.push(req.url());
  });

  async function inspect() {
    await page.evaluate(() => document.fonts.ready);
    assert(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      "Horizontal overflow on " + page.url(),
    );
    const violations = (await new AxeBuilder({ page }).analyze()).violations;
    assert.deepEqual(
      violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
      [],
    );
    assert(
      await page
        .locator("a[target]")
        .evaluateAll((links) =>
          links.every(
            (a) =>
              a.origin === "https://t.me" &&
              a.relList.contains("noopener") &&
              a.relList.contains("noreferrer"),
          ),
        ),
    );
  }

  await page.goto(origin);
  await page.waitForSelector(".wordmark");
  await inspect();
  if (mobile) {
    assert.equal(await page.locator("canvas").count(), 0);
    await page.locator(".menu-button").tap();
    await page.keyboard.press("Escape");
    assert.equal(await page.locator(".menu-button").getAttribute("aria-expanded"), "false");
    await page.locator(".menu-button").tap();
    await page.getByText("Projects", { exact: true }).tap();
  } else {
    await page.locator(".motion:not(.tilt-control)").click();
    await page.reload();
    await page.waitForSelector(".motion");
    assert.equal(await page.locator("canvas").count(), 0);
    await page.getByText("View projects").click();
  }
  await page.waitForURL("**/#/systems");
  await page.waitForFunction(() => document.activeElement?.id === "systems");
  assert.equal(await page.locator(".decoding").count(), 0);
  assert.equal(await page.locator("#systems a[href='https://t.me/cislog']").count(), 0);
  for (const id of ["overnetting", "shkolodrive", "over-adapter", "cislog"]) {
    await page.locator('.project-title[href="#/systems/' + id + '"]').click();
    await page.waitForSelector("article");
    if (id === "overnetting" || id === "cislog") await inspect();
    if (id === "cislog") assert.match(await page.locator(".notice").innerText(), /VPN/);
    await page.goBack();
    await page.waitForSelector("#systems");
  }
  const postsPath = "/systems/shkolodrive/posts";
  await page.getByRole("link", { name: "Read posts" }).click();
  await page.waitForURL("**/#" + postsPath);
  await page.waitForSelector(".channel-stream");
  assert.equal(await page.locator(".dispatch").count(), 2);
  await inspect();
  if (!mobile) {
    await page.locator(".channel-toc button").last().click();
    await page.waitForSelector(".channel-toc button:last-child[aria-current]");
    assert(
      await page
        .locator(".dispatch")
        .last()
        .evaluate((node) => document.activeElement === node),
    );
  }
  for (const article of await page.locator(".dispatch").all()) {
    await article.locator("summary").click();
    await article.locator(".dispatch-answer").waitFor();
    await article.locator(".dispatch-image").evaluate((img) => img.decode());
  }
  const activate = (locator) => (mobile ? locator.tap() : locator.press("Enter"));
  const days = page.locator(".week-row");
  await activate(days.first());
  assert.match(await page.locator(".week [role=status]").innerText(), /23:00/);
  await activate(days.last());
  await page.waitForSelector(".week .lost-hours");
  await activate(page.locator(".polar-expand"));
  const panorama = page.getByRole("dialog", { name: "Обсерватория POLAR" });
  await panorama.waitFor();
  await activate(panorama.getByRole("button", { name: "2023" }));
  const construction = panorama.locator("img");
  await construction.evaluate((image) => image.decode());
  assert.equal(await construction.getAttribute("src"), "/images/shkolodrive/polar-2023.webp");
  await inspect();
  if (mobile) await panorama.getByRole("button", { name: "Закрыть" }).tap();
  else await page.keyboard.press("Escape");
  await panorama.waitFor({ state: "hidden" });
  assert.equal(await page.getByRole("slider").getAttribute("aria-valuetext"), "2023");
  await activate(page.locator(".snapshots .try-again"));
  const year = page.getByRole("slider", { name: "Год снимка" });
  assert.equal(await year.getAttribute("aria-valuetext"), "2025");
  if (mobile) {
    await page.getByRole("button", { name: "2023" }).tap();
    await page.getByRole("button", { name: "2024" }).tap();
  } else {
    await year.press("Home");
    assert.equal(await year.getAttribute("aria-valuetext"), "2023");
    await year.press("ArrowRight");
  }
  await activate(page.locator(".report-link"));
  await page.getByText("Персеиды", { exact: true }).waitFor();
  await inspect();
  await page.getByRole("button", { name: "EN — English" }).click();
  await page.getByText("A message at 3 a.m.", { exact: true }).last().waitFor();
  assert.equal(await page.locator(".dispatch details[open]").count(), 2);
  await page.getByText("Perseids", { exact: true }).waitFor();
  assert.equal(await page.locator(".exercise .discovered").count(), 2);
  await activate(page.locator(".week .try-again"));
  await activate(page.locator(".snapshots .try-again"));
  assert.equal(await page.locator(".exercise .discovered, .report-sheet, .lost-hours").count(), 0);
  assert.equal(await page.getByRole("slider").getAttribute("aria-valuetext"), "2025");
  assert.equal(await page.locator(".channel-end a").getAttribute("href"), "https://t.me/+OI5UGXchMRg1NDY6");
  await inspect();
  await page.getByRole("link", { name: "Project details" }).click();
  await page.getByRole("link", { name: "Read selected posts" }).click();
  await page.waitForURL("**/#" + postsPath);
  await page.reload();
  await page.getByRole("heading", { name: "Сообщение в три ночи" }).waitFor();
  await page.getByRole("link", { name: "О проекте" }).click();
  await page.locator(".detail > .plain").click();
  await page.waitForSelector("#systems");
  await page.getByText("How I rate confidence").click();
  await page.waitForSelector("dt");
  assert.equal(await page.locator("dt").count(), 4);
  await page.goto(origin + "/#/access");
  await page.waitForFunction(() => document.activeElement?.id === "contact");
  await page.locator(".copy-button").first().click();
  await page.waitForSelector(".copy-feedback:not(:empty)");
  await page.goto(origin + "/#/systems/missing");
  await page.waitForSelector(".fallback");
  await page.locator(".fallback a").click();
  await page.waitForSelector("#systems");
  assert.deepEqual(errors, []);
  await context.close();
  console.log("Navigation and accessibility passed at " + width + "×" + height);
}

async function checkDecoding() {
  const page = await browser.newPage({ viewport: { width: 360, height: 780 } });
  page.setDefaultTimeout(5000);
  await page.goto(origin + "/#/systems");
  await page.evaluate(() => document.fonts.ready);
  const title = page.getByRole("heading", { name: "Selected projects", exact: true });
  await title.waitFor();
  const before = await title.boundingBox();
  await page.waitForSelector("#systems h2:not(.decoding)");
  assert.deepEqual(await title.boundingBox(), before);

  for (const id of ["methodology", "operator", "contact"]) {
    const heading = page.locator("#" + id + " h2");
    const text = await heading.textContent();
    await heading.evaluate((el) => el.scrollIntoView({ behavior: "instant", block: "center" }));
    await heading.locator("[data-glyph]").first().waitFor();
    assert.equal(await heading.textContent(), text);
    assert.equal(await heading.getAttribute("aria-label"), text);
    await heading.locator("[data-lock]").first().waitFor();
    await page.waitForSelector("#" + id + " h2:not(.decoding)");
    assert.equal(await heading.locator("[data-glyph], [data-lock]").count(), 0);
  }
  await page.close();
  console.log("Heading decryption, stable wrapping and accessible labels passed.");
}

async function checkArtwork(mobile) {
  const page = await browser.newPage({
    viewport: mobile ? { width: 375, height: 812 } : { width: 1240, height: 840 },
    hasTouch: mobile,
  });
  page.setDefaultTimeout(10000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await page.goto(origin + "/#/systems");
  for (const id of ["overnetting", "shkolodrive", "over-adapter", "cislog"]) {
    const row = page.locator('.project-title[href="#/systems/' + id + '"]');
    const art = page.locator((mobile ? ".project-thumb" : ".plates") + '[data-project="' + id + '"]');
    if (mobile) {
      await art.scrollIntoViewIfNeeded();
    } else {
      await row.evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
      await row.hover();
    }
    await art.locator("canvas").waitFor();
    await page.waitForFunction((button) => button.classList.contains("ready"), await art.elementHandle());
    if (mobile) await art.tap();
    else await art.press("Enter");
    await page.waitForFunction((button) => button.classList.contains("playing"), await art.elementHandle());
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  }
  const artwork = mobile ? ".project-thumb" : ".plates";
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.waitForSelector(".artwork canvas", { state: "detached" });
  assert.equal(
    await page
      .locator(artwork + " img")
      .first()
      .isVisible(),
    true,
  );
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto(origin + "/#/systems/over-adapter");
  const links = page.locator(".detail-art.ready");
  await links.waitFor();
  await links.press("ArrowRight");
  await page.waitForSelector(".detail-art.playing");
  await links.evaluate((el) => el.querySelector("canvas").dispatchEvent(new Event("webglcontextlost")));
  await page.waitForSelector(".detail-art canvas", { state: "detached" });
  assert(await page.locator(".detail-art img").isVisible());
  assert.deepEqual(errors, []);
  await page.close();
  console.log("All project artwork passed on " + (mobile ? "touch" : "desktop") + ".");
}

async function checkScene() {
  const page = await browser.newPage({ viewport: { width: 320, height: 640 }, hasTouch: true });
  page.setDefaultTimeout(10000);
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  // Count actual indexed WebGL draws, including the first frame after returning.
  await page.addInitScript(() => {
    window.draws = 0;
    const original = WebGL2RenderingContext.prototype.drawElements;
    WebGL2RenderingContext.prototype.drawElements = function (...args) {
      if (this.canvas.closest(".eclipse")) window.draws++;
      return original.apply(this, args);
    };
  });
  await page.goto(origin);
  const control = page.locator(".live .ignite");
  await page.waitForFunction(() => window.draws > 0);
  for (const selector of [".ignite span", ".cover .motion:not(.tilt-control)", ".cover .tilt-control"]) {
    const bounds = await page.locator(selector).boundingBox();
    assert(bounds.y + bounds.height <= 640 && bounds.x + bounds.width <= 320);
  }
  const tiltButton = page.locator(".cover .tilt-control");
  // Headless Chromium cannot present the device permission prompt.
  await page.evaluate(() => {
    let granted = false;
    Object.defineProperty(DeviceOrientationEvent, "requestPermission", {
      value: async () => {
        if (granted) return "granted";
        granted = true;
        return "denied";
      },
    });
  });
  await tiltButton.tap();
  await tiltButton.getByText("Tilt blocked").waitFor();
  await tiltButton.tap();
  await page.waitForFunction(() => {
    window.dispatchEvent(new DeviceOrientationEvent("deviceorientation", { alpha: 0, beta: 40, gamma: 0 }));
    return document.querySelector(".cover .tilt-control")?.textContent.includes("Tilt on");
  });
  await page.evaluate(() => {
    window.dispatchEvent(new DeviceOrientationEvent("deviceorientation", { alpha: 5, beta: 30, gamma: 15 }));
  });
  assert.equal(await page.locator("#systems .tilt-control").getAttribute("aria-pressed"), "true");
  await tiltButton.tap();
  await page.touchscreen.tap(168, 427);
  await page.waitForSelector(".ignite.lit");
  await page.waitForSelector(".ignite.lit", { state: "detached" });
  await control.focus();
  await page.keyboard.down("Space");
  await page.waitForSelector(".ignite.lit");
  await page.keyboard.up("Space");
  await page.keyboard.press("ArrowRight");
  await page.evaluate(() => window.scrollTo({ top: 235, behavior: "instant" }));
  await page.waitForSelector(".cover.close-up");
  await page.evaluate(() => document.getElementById("systems").scrollIntoView({ behavior: "instant" }));
  await page.waitForFunction(
    () =>
      document.querySelector(".cover").getBoundingClientRect().bottom <=
      document.querySelector("header").offsetHeight + 1,
  );
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  );
  const paused = await page.evaluate(() => window.draws);
  await page.waitForTimeout(180);
  assert.equal(await page.evaluate(() => window.draws), paused);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await page.waitForFunction((last) => window.draws > last, paused);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.waitForSelector("canvas", { state: "detached" });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await control.waitFor();
  await page.evaluate(() =>
    document.querySelector(".eclipse canvas").dispatchEvent(new Event("webglcontextlost")),
  );
  await page.waitForSelector(".eclipse canvas", { state: "detached" });
  assert(await page.locator(".eclipse img").isVisible());
  assert.deepEqual(errors, []);
  await page.close();
  console.log("3D drawing, touch, keyboard, scroll, offscreen pause, motion preference and fallback passed.");
}

try {
  await checkArtwork(false);
  await checkArtwork(true);
  await checkDecoding();
  await checkScene();
  await check(1440, 900);
  await check(390, 844);
} finally {
  await browser.close();
  server.httpServer.close();
}
