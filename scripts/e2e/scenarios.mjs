import assert from "node:assert/strict";
import { delay } from "../marionette.mjs";
import { pageStateScript, readFixtureData } from "./page.mjs";

const near = (actual, expected, tolerance = 0.12) => Math.abs(actual - expected) <= tolerance;

function verticalLayoutScript(selector) {
  return `
    const container = document.querySelector(${JSON.stringify(selector)});
    if (!container) return null;
    const rubies = [...container.querySelectorAll("ruby.ygana-ruby")];
    if (rubies.length === 0) return null;
    const ruby = rubies[0];
    const rt = ruby.querySelector("rt");
    if (!rt) return null;
    const baseNode = [...ruby.childNodes].find(
      (node) => node.nodeType === Node.TEXT_NODE && node.data.length > 0,
    );
    const range = document.createRange();
    if (baseNode) range.selectNodeContents(baseNode);
    const baseRect = baseNode ? range.getBoundingClientRect() : ruby.getBoundingClientRect();
    const rtRect = rt.getBoundingClientRect();
    const containerRect = container.getBoundingClientRect();
    const style = getComputedStyle(rt);
    const rubyStyle = getComputedStyle(ruby);
    const clone = container.cloneNode(true);
    clone.querySelectorAll(".ygana-ruby rt").forEach((node) => node.remove());
    return {
      writingMode: getComputedStyle(container).writingMode,
      rubyWritingMode: getComputedStyle(ruby).writingMode,
      rtWritingMode: style.writingMode,
      rubyCount: rubies.length,
      baseText: clone.textContent,
      fontSize: parseFloat(style.fontSize),
      fontWeight: style.fontWeight,
      borderRadius: style.borderRadius,
      marginLeft: parseFloat(style.marginLeft),
      marginRight: parseFloat(style.marginRight),
      marginTop: parseFloat(style.marginTop),
      marginBottom: parseFloat(style.marginBottom),
      paddingLeft: parseFloat(style.paddingLeft),
      paddingRight: parseFloat(style.paddingRight),
      paddingTop: parseFloat(style.paddingTop),
      paddingBottom: parseFloat(style.paddingBottom),
      visibility: style.visibility,
      decorationLine: rubyStyle.textDecorationLine,
      decorationStyle: rubyStyle.textDecorationStyle,
      baseFontSize: parseFloat(rubyStyle.fontSize),
      color: style.color,
      background: style.backgroundColor,
      base: {
        left: baseRect.left,
        right: baseRect.right,
        top: baseRect.top,
        bottom: baseRect.bottom,
      },
      rt: {
        left: rtRect.left,
        right: rtRect.right,
        top: rtRect.top,
        bottom: rtRect.bottom,
      },
      container: {
        left: containerRect.left,
        right: containerRect.right,
        top: containerRect.top,
        bottom: containerRect.bottom,
        scrollWidth: container.scrollWidth,
        clientWidth: container.clientWidth,
        scrollHeight: container.scrollHeight,
        clientHeight: container.clientHeight,
      },
      rubyRects: rubies.map((item) => {
        const box = item.getBoundingClientRect();
        const reading = item.querySelector("rt")?.getBoundingClientRect();
        return {
          ruby: { left: box.left, right: box.right, top: box.top, bottom: box.bottom },
          rt: reading
            ? { left: reading.left, right: reading.right, top: reading.top, bottom: reading.bottom }
            : null,
        };
      }),
    };
  `;
}

export async function runScenarios({ client, page, urls, fixtureHandle }) {
  const { fixtureUrl, spaUrl, optionsUrl } = urls;

  await client.navigate(fixtureUrl);
  const fixture = await readFixtureData(client);
  const {
    staticText,
    staticExpected,
    staticKatakanaExpected,
    kanaStaticText,
    kanaSuruCompoundText,
    kanaSuruCompoundExpected,
    kanaYouNiNaruText,
    kanaYouNiNaruExpected,
    kanaKamoShirenaiText,
    kanaKamoShirenaiExpected,
    kanaKudasaiText,
    kanaKudasaiExpected,
    kanaNoEntryText,
    kanaCodeText,
    dynamicKanaText,
    inlineBoundaryText,
    inlineBoundaryExpected,
    flexNoticeText,
    tightLinesText,
    tightPlainText,
    initialTitle,
    siteRubyHtml,
    verticalRlText,
    verticalLrText,
    verticalHostText,
    verticalSiteRubyHtml,
    verticalBusyText,
    verticalMixedText,
    excluded: excludedFixture,
    dynamicText,
    dynamicExpected,
    dynamicInlineText,
    dynamicInlineExpected,
    updatedTitle,
    titleStatus,
    dynamicExcluded,
    spacedText,
    spaExpected,
    spaKatakanaExpected,
    spaCodeText,
    spaTranslateText,
  } = fixture;

  const staticState = await page.waitForState("static annotations", "#static", staticExpected);
  assert.deepEqual(staticState.pairs, staticExpected, "static paragraph readings");
  assert.equal(staticState.baseText, staticText, "static paragraph base text");
  assert.equal(staticState.rubyCount, staticExpected.length, "static paragraph ruby count");
  assert.equal(staticState.nestedRubyCount, 0, "static paragraph nested ruby");
  assert.equal(staticState.rubyDisplay, "ruby", "ruby display");
  assert.equal(staticState.rubyPosition, "over", "ruby position");
  assert.equal(staticState.rtDisplay, "ruby-text", "reading display");
  assert.equal(staticState.rtPosition, "static", "reading position");
  assert.ok(
    parseFloat(staticState.rtMarginBottom) > 2.5,
    `reading base gap: ${staticState.rtMarginBottom}`,
  );
  assert.ok(
    parseFloat(staticState.rtPaddingLeft) > 1.5,
    `reading horizontal padding: ${staticState.rtPaddingLeft}`,
  );
  assert.equal(staticState.rtBorderRadius, "3px", "reading border radius");
  assert.ok(
    parseFloat(staticState.rtFontSize) > 9.5,
    `reading font size: ${staticState.rtFontSize}`,
  );
  assert.equal(staticState.rtFontWeight, "600", "reading font weight");
  assert.equal(staticState.rtColor, "rgb(0, 82, 163)", "default light reading color");
  assert.equal(staticState.rtBackground, "rgb(255, 255, 255)", "reading background");
  assert.equal(staticState.rtWhiteSpace, "nowrap", "reading white-space");
  const inlineBoundaryState = await page.waitForState(
    "inline boundary annotations",
    "#inline-boundary",
    inlineBoundaryExpected,
  );
  assert.deepEqual(inlineBoundaryState.pairs, inlineBoundaryExpected, "inline boundary readings");
  assert.equal(inlineBoundaryState.baseText, inlineBoundaryText, "inline boundary base text");
  assert.equal(
    inlineBoundaryState.rubyCount,
    inlineBoundaryExpected.length,
    "inline boundary ruby count",
  );
  const inlineBoundaryLink = await client.execute(`
    const link = document.querySelector("#inline-boundary a");
    return {
      text: link?.textContent ?? null,
      href: link?.getAttribute("href") ?? null,
      rubyCount: link?.querySelectorAll("ruby.ygana-ruby").length ?? 0,
      hasPunctuationSpan: [...document.querySelectorAll("#inline-boundary span")].some(
        (node) => node.textContent === "、",
      ),
    };
  `);
  assert.deepEqual(
    inlineBoundaryLink,
    { text: "天気てんき", href: "#inline-boundary", rubyCount: 1, hasPunctuationSpan: true },
    "inline boundary punctuation and link",
  );

  const defaultHoverState = await client.execute(`
    const ruby = document.querySelector("#static ruby.ygana-ruby");
    const rt = ruby?.querySelector("rt");
    return {
      hoverOnly: document.documentElement.classList.contains("ygana-hover-only"),
      visibility: rt ? getComputedStyle(rt).visibility : null,
      tabindex: ruby?.getAttribute("tabindex") ?? null,
    };
  `);
  assert.deepEqual(
    defaultHoverState,
    { hoverOnly: true, visibility: "hidden", tabindex: "0" },
    "default hover-only readings",
  );
  const comfortableHorizontal = await client.execute(`
    const ruby = document.querySelector("#static ruby.ygana-ruby");
    const rt = ruby?.querySelector("rt");
    if (!ruby || !rt) return null;
    const rubyStyle = getComputedStyle(ruby);
    const style = getComputedStyle(rt);
    return {
      rubyWritingMode: rubyStyle.writingMode,
      writingMode: style.writingMode,
      fontSize: parseFloat(style.fontSize),
      fontWeight: style.fontWeight,
      borderRadius: style.borderRadius,
      marginBottom: parseFloat(style.marginBottom),
      marginLeft: parseFloat(style.marginLeft),
      marginRight: parseFloat(style.marginRight),
      marginTop: parseFloat(style.marginTop),
      paddingLeft: parseFloat(style.paddingLeft),
      paddingRight: parseFloat(style.paddingRight),
      paddingTop: parseFloat(style.paddingTop),
      paddingBottom: parseFloat(style.paddingBottom),
    };
  `);
  assert.ok(comfortableHorizontal, "comfortable horizontal reading style target");
  assert.equal(comfortableHorizontal.rubyWritingMode, "horizontal-tb", "comfortable ruby mode");
  assert.equal(comfortableHorizontal.writingMode, "horizontal-tb", "comfortable reading mode");
  assert.ok(near(comfortableHorizontal.fontSize, 9.92), "comfortable reading size");
  assert.equal(comfortableHorizontal.fontWeight, "600", "comfortable reading weight");
  assert.equal(comfortableHorizontal.borderRadius, "3px", "comfortable reading radius");
  assert.ok(near(comfortableHorizontal.marginBottom, 5.952), "comfortable reading clearance");
  assert.ok(near(comfortableHorizontal.paddingLeft, 2.1824), "comfortable reading padding");
  assert.ok(near(comfortableHorizontal.paddingBottom, 0), "comfortable padding bottom");
  assert.ok(near(comfortableHorizontal.paddingTop, 0), "comfortable padding top");
  assert.ok(near(comfortableHorizontal.paddingRight, 2.1824), "comfortable padding right");
  assert.ok(near(comfortableHorizontal.marginLeft, 0), "comfortable margin left");
  assert.ok(near(comfortableHorizontal.marginRight, 0), "comfortable margin right");
  assert.ok(near(comfortableHorizontal.marginTop, 0), "comfortable margin top");

  const flexState = await page.waitFor(
    "flex notice annotations",
    `
      const text = document.getElementById("flex-notice-text");
      if (!text) return null;
      const wrapper = text.querySelector("span.ygana-run");
      const p = text.closest("p");
      const rect = text.getBoundingClientRect();
      const pRect = p?.getBoundingClientRect();
      const clone = wrapper?.cloneNode(true);
      clone?.querySelectorAll("rt").forEach((rt) => rt.remove());
      return {
        hasRun: Boolean(wrapper),
        baseText: clone?.textContent ?? null,
        rubyCount: text.querySelectorAll("ruby.ygana-ruby").length,
        height: rect.height,
        overflow: pRect ? rect.right > pRect.right + 1 || rect.left < pRect.left - 1 : false,
      };
    `,
    (state) => state !== null && state.rubyCount > 0,
  );
  assert.equal(flexState.hasRun, true, "flex text run wrapper");
  assert.equal(flexState.baseText, flexNoticeText, "flex notice base text");
  assert.equal(flexState.overflow, false, "flex notice horizontal overflow");
  assert.ok(flexState.height < 80, `flex notice height: ${flexState.height}`);

  const tightState = await page.waitFor(
    "tight line annotations",
    `
      const paragraph = document.getElementById("tight-lines");
      const firstLine = document.getElementById("tight-first-line");
      const secondLine = document.getElementById("tight-second-line");
      const plain = document.getElementById("tight-plain");
      if (!paragraph || !firstLine || !secondLine || !plain) return null;
      const rubies = [...secondLine.querySelectorAll("ruby.ygana-ruby")];
      if (rubies.length === 0) return null;
      const rect = (element) => {
        const box = element.getBoundingClientRect();
        return { top: box.top, bottom: box.bottom, height: box.height };
      };
      const clone = paragraph.cloneNode(true);
      clone.querySelectorAll("rt").forEach((rt) => rt.remove());
      const readings = rubies.map((ruby) => {
        const rt = ruby.querySelector("rt");
        return rt ? { visibility: getComputedStyle(rt).visibility, ...rect(rt) } : null;
      });
      return {
        baseText: clone.textContent,
        firstLineBottom: rect(firstLine).bottom,
        lineHeight: parseFloat(getComputedStyle(paragraph).lineHeight),
        paragraphHeight: rect(paragraph).height,
        plainHeight: rect(plain).height,
        plainRubyCount: plain.querySelectorAll("ruby").length,
        plainText: plain.textContent,
        readings,
      };
    `,
    (state) => state !== null && state.readings.every((reading) => reading !== null),
  );
  assert.equal(tightState.baseText, tightLinesText, "tight lines base text");
  assert.equal(tightState.lineHeight, 17.5, "tight lines line height");
  assert.equal(tightState.plainText, tightPlainText, "tight plain text");
  assert.equal(tightState.plainRubyCount, 0, "tight plain ruby count");
  assert.ok(
    Math.abs(tightState.plainHeight - tightState.lineHeight * 2) <= 1,
    `unannotated tight block height: ${tightState.plainHeight}`,
  );
  assert.ok(
    tightState.paragraphHeight > tightState.lineHeight * 2 + 1,
    `annotated tight block did not expand: ${tightState.paragraphHeight}`,
  );
  for (const reading of tightState.readings) {
    assert.ok(reading, "tight reading present");
    assert.equal(reading.visibility, "hidden", "tight reading hidden by default");
    assert.ok(
      reading.top >= tightState.firstLineBottom - 0.5,
      `tight reading intersects line above: reading top ${reading.top}, line above bottom ${tightState.firstLineBottom}`,
    );
  }

  const excluded = await client.execute(`
    const siteRuby = document.querySelector("ruby:not(.ygana-ruby)");
    const siteRubies = [...document.querySelectorAll("ruby:not(.ygana-ruby)")];
    const title = document.querySelector("title");
    const input = document.querySelector("input");
    const textarea = document.getElementById("textarea-sample");
    const code = document.getElementById("code-sample");
    const editable = document.getElementById("editable-sample");
    const translate = document.getElementById("translate-sample");
    const verticalCode = document.getElementById("vertical-code-sample");
    const verticalTranslate = document.getElementById("vertical-translate-sample");
    return {
      title: document.title,
      titleText: title?.textContent ?? null,
      titleChildren: title?.childElementCount ?? null,
      titleRubyCount: document.querySelectorAll("title ruby").length,
      siteRubyHtml: siteRuby?.outerHTML ?? null,
      siteRubyCount: siteRubies.length,
      verticalSiteRubyHtml:
        document.getElementById("vertical-site-ruby")?.querySelector("ruby:not(.ygana-ruby)")
          ?.outerHTML ?? null,
      inputValue: input?.value ?? null,
      inputAttribute: input?.getAttribute("value") ?? null,
      codeText: code?.textContent ?? null,
      codeRubyCount: code?.querySelectorAll("ruby").length ?? null,
      textareaValue: textarea?.value ?? null,
      textareaText: textarea?.textContent ?? null,
      textareaRubyCount: textarea?.querySelectorAll("ruby").length ?? null,
      editableText: editable?.textContent ?? null,
      editableRubyCount: editable?.querySelectorAll("ruby").length ?? null,
      translateText: translate?.textContent ?? null,
      translateRubyCount: translate?.querySelectorAll("ruby").length ?? null,
      verticalCodeText: verticalCode?.textContent ?? null,
      verticalCodeRubyCount: verticalCode?.querySelectorAll("ruby").length ?? null,
      verticalTranslateText: verticalTranslate?.textContent ?? null,
      verticalTranslateRubyCount: verticalTranslate?.querySelectorAll("ruby").length ?? null,
    };
  `);
  assert.equal(excluded.title, initialTitle, "page title");
  assert.equal(excluded.titleText, initialTitle, "title text");
  assert.equal(excluded.titleChildren, 0, "title child elements");
  assert.equal(excluded.titleRubyCount, 0, "title ruby");
  assert.equal(excluded.siteRubyCount, 2, "existing site ruby count");
  assert.equal(excluded.siteRubyHtml, siteRubyHtml, "existing site ruby markup");
  assert.equal(
    excluded.verticalSiteRubyHtml,
    verticalSiteRubyHtml,
    "vertical site ruby markup untouched",
  );
  assert.equal(excluded.inputValue, excludedFixture.inputValue, "input value");
  assert.equal(excluded.inputAttribute, excludedFixture.inputValue, "input value attribute");
  assert.equal(excluded.codeText, excludedFixture.codeText, "code text");
  assert.equal(excluded.codeRubyCount, 0, "code ruby");
  assert.equal(excluded.textareaValue, excludedFixture.textareaText, "textarea value");
  assert.equal(excluded.textareaText, excludedFixture.textareaText, "textarea text");
  assert.equal(excluded.textareaRubyCount, 0, "textarea ruby");
  assert.equal(excluded.editableText, excludedFixture.editableText, "editable text");
  assert.equal(excluded.editableRubyCount, 0, "editable ruby");
  assert.equal(excluded.translateText, excludedFixture.translateText, "translate text");
  assert.equal(excluded.translateRubyCount, 0, "translate ruby");
  assert.equal(excluded.verticalCodeText, excludedFixture.verticalCodeText, "vertical code text");
  assert.equal(excluded.verticalCodeRubyCount, 0, "vertical code ruby");
  assert.equal(
    excluded.verticalTranslateText,
    excludedFixture.verticalTranslateText,
    "vertical translate text",
  );
  assert.equal(excluded.verticalTranslateRubyCount, 0, "vertical translate ruby");

  const hoverStarted = await client.execute(`
    const ruby = document.querySelector("#static ruby.ygana-ruby");
    if (!ruby) return false;
    ruby.dispatchEvent(new PointerEvent("pointerover", { bubbles: true }));
    return true;
  `);
  assert.equal(hoverStarted, true, "hovered ruby exists");
  const tooltip = await page.waitFor(
    "hover dictionary tooltip",
    `
      const tooltip = document.querySelector(".ygana-dictionary-tooltip");
      if (!tooltip || tooltip.hidden) return null;
      const entries = [...tooltip.querySelectorAll(".ygana-dictionary-entry")].map((entry) => ({
        kanji: entry.getAttribute("data-kanji"),
        text: entry.textContent ?? "",
      }));
      const style = getComputedStyle(tooltip);
      const rect = tooltip.getBoundingClientRect();
      return {
        entries,
        text: tooltip.textContent ?? "",
        position: style.position,
        pointerEvents: style.pointerEvents,
        left: parseFloat(style.left),
        top: parseFloat(style.top),
        rect: { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom },
        viewport: { width: innerWidth, height: innerHeight },
      };
    `,
    (value) => value !== null,
  );
  assert.deepEqual(
    tooltip.entries.map((entry) => entry.kanji),
    ["今", "日"],
    "tooltip entries in base-text order",
  );
  for (const expected of ["今", "日", "こん", "いま", "にち", "ひ", "now", "day"]) {
    assert.ok(tooltip.text.includes(expected), `tooltip includes ${expected}`);
  }
  assert.equal(tooltip.position, "fixed", "tooltip position");
  assert.equal(tooltip.pointerEvents, "none", "tooltip pointer events");
  assert.ok(
    Number.isFinite(tooltip.left) && Number.isFinite(tooltip.top),
    "tooltip position values",
  );
  assert.ok(
    tooltip.left >= 0 && tooltip.left <= tooltip.viewport.width,
    "tooltip left in viewport",
  );
  assert.ok(tooltip.top >= 0 && tooltip.top <= tooltip.viewport.height, "tooltip top in viewport");
  assert.ok(tooltip.rect.left >= -1, "tooltip rect left in viewport");
  assert.ok(tooltip.rect.top >= -1, "tooltip rect top in viewport");
  assert.ok(tooltip.rect.right <= tooltip.viewport.width + 1, "tooltip rect right in viewport");
  assert.ok(tooltip.rect.bottom <= tooltip.viewport.height + 1, "tooltip rect bottom in viewport");

  await delay(400);
  const tooltipAfterObserver = await client.execute(`
    const tooltip = document.querySelector(".ygana-dictionary-tooltip");
    return tooltip
      ? {
          rubyCount: tooltip.querySelectorAll("ruby").length,
          entryCount: tooltip.querySelectorAll(".ygana-dictionary-entry").length,
          entries: [...tooltip.querySelectorAll(".ygana-dictionary-entry")].map((entry) => entry.getAttribute("data-kanji")),
          staticRubyCount: document.querySelectorAll("#static ruby.ygana-ruby").length,
        }
      : null;
  `);
  assert.deepEqual(
    tooltipAfterObserver,
    { rubyCount: 0, entryCount: 2, entries: ["今", "日"], staticRubyCount: staticExpected.length },
    "tooltip excluded from annotation processing",
  );

  await client.execute(`
    const ruby = document.querySelector("#static ruby.ygana-ruby");
    ruby?.dispatchEvent(new PointerEvent("pointerout", { bubbles: true }));
    return true;
  `);
  await page.waitFor(
    "tooltip hidden after pointerout",
    `const tooltip = document.querySelector(".ygana-dictionary-tooltip"); return tooltip ? tooltip.hidden : null;`,
    (value) => value === true,
  );

  const focusedRuby = await client.execute(`
    const ruby = document.querySelector("#static ruby.ygana-ruby");
    if (!ruby) return false;
    ruby.focus();
    return document.activeElement === ruby;
  `);
  assert.equal(focusedRuby, true, "ruby receives keyboard focus");
  await page.waitFor(
    "focus dictionary tooltip",
    `const tooltip = document.querySelector(".ygana-dictionary-tooltip"); return tooltip ? !tooltip.hidden : false;`,
    (value) => value === true,
  );
  await client.execute(`
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    return true;
  `);
  await page.waitFor(
    "tooltip hidden after Escape",
    `const tooltip = document.querySelector(".ygana-dictionary-tooltip"); return tooltip ? tooltip.hidden : null;`,
    (value) => value === true,
  );
  await client.execute(`document.querySelector("#static ruby.ygana-ruby")?.blur(); return true;`);

  await client.execute(`
    const siteRuby = document.querySelector("ruby:not(.ygana-ruby)");
    siteRuby?.dispatchEvent(new PointerEvent("pointerover", { bubbles: true }));
    return true;
  `);
  await delay(300);
  const siteRubyAfterHover = await client.execute(`
    const tooltip = document.querySelector(".ygana-dictionary-tooltip");
    const siteRuby = document.querySelector("ruby:not(.ygana-ruby)");
    return {
      tooltipHidden: tooltip ? tooltip.hidden : null,
      siteRubyHtml: siteRuby?.outerHTML ?? null,
    };
  `);
  assert.equal(siteRubyAfterHover.tooltipHidden, true, "site ruby does not show tooltip");
  assert.equal(
    siteRubyAfterHover.siteRubyHtml,
    siteRubyHtml,
    "site ruby untouched by tooltip hover",
  );

  const kanaState = await page.waitFor(
    "kana-only annotations",
    `
      const root = document.querySelector("#kana-static");
      const wrapper = root?.querySelector("span.ygana-kana");
      if (!root || !wrapper) return null;
      const clone = root.cloneNode(true);
      clone.querySelectorAll("rt").forEach((rt) => rt.remove());
      const noEntry = document.getElementById("kana-no-entry");
      const code = document.getElementById("kana-code");
      return {
        baseText: clone.textContent,
        wrapperText: wrapper.textContent,
        word: wrapper.getAttribute("data-ygana-word"),
        tabindex: wrapper.getAttribute("tabindex"),
        kanaCount: root.querySelectorAll("span.ygana-kana").length,
        rubyCount: root.querySelectorAll("ruby.ygana-ruby").length,
        wrapperRubyCount: wrapper.querySelectorAll("ruby").length,
        noEntryText: noEntry?.textContent ?? null,
        noEntryKanaCount: noEntry?.querySelectorAll("span.ygana-kana").length ?? null,
        codeText: code?.textContent ?? null,
        codeKanaCount: code?.querySelectorAll("span.ygana-kana").length ?? null,
        decorationLine: getComputedStyle(wrapper).textDecorationLine,
      };
    `,
    (state) => state !== null,
  );
  assert.equal(kanaState.baseText, kanaStaticText, "kana paragraph base text");
  assert.equal(kanaState.wrapperText, "する", "kana wrapper text");
  assert.equal(kanaState.word, null, "kana wrapper omits redundant dictionary word");
  assert.equal(kanaState.tabindex, "0", "kana wrapper focusable");
  assert.equal(kanaState.kanaCount, 1, "kana wrapper count");
  assert.equal(kanaState.rubyCount, 2, "kana paragraph keeps kanji ruby");
  assert.equal(kanaState.wrapperRubyCount, 0, "kana wrapper has no ruby");
  assert.equal(kanaState.noEntryText, kanaNoEntryText, "missing-entry kana text unchanged");
  assert.equal(kanaState.noEntryKanaCount, 0, "missing-entry kana not wrapped");
  assert.equal(kanaState.codeText, kanaCodeText, "excluded kana code text unchanged");
  assert.equal(kanaState.codeKanaCount, 0, "excluded kana code not wrapped");
  assert.equal(kanaState.decorationLine, "none", "kana wrapper has no persistent underline");

  const kanaSuruCompound = await page.waitForState(
    "noun + suru compound annotations",
    "#kana-suru-compound",
    kanaSuruCompoundExpected,
  );
  const kanaSuruCompoundState = await client.execute(`
    const root = document.querySelector("#kana-suru-compound");
    const clone = root?.cloneNode(true);
    clone?.querySelectorAll("rt").forEach((rt) => rt.remove());
    return root ? { baseText: clone?.textContent ?? null, kanaCount: root.querySelectorAll("span.ygana-kana").length } : null;
  `);
  assert.equal(kanaSuruCompoundState?.baseText, kanaSuruCompoundText, "noun + suru base text");
  assert.equal(kanaSuruCompoundState?.kanaCount, 0, "auxiliary suru is not wrapped");
  assert.equal(kanaSuruCompound.rubyCount, 2, "noun + suru keeps kanji rubies");

  const kanaAuxiliaryCases = [
    ["#kana-you-ni-naru", "you-ni-naru", kanaYouNiNaruText, kanaYouNiNaruExpected],
    ["#kana-kamo-shirenai", "kamo-shirenai", kanaKamoShirenaiText, kanaKamoShirenaiExpected],
    ["#kana-kudasai", "kudasai", kanaKudasaiText, kanaKudasaiExpected],
  ];
  for (const [selector, label, text, expected] of kanaAuxiliaryCases) {
    const state = await page.waitForState(
      `kana auxiliary ${label} annotations`,
      selector,
      expected,
    );
    const detail = await client.execute(`
      const root = document.querySelector(${JSON.stringify(selector)});
      const clone = root?.cloneNode(true);
      clone?.querySelectorAll("rt").forEach((rt) => rt.remove());
      return root
        ? {
            baseText: clone?.textContent ?? null,
            kanaCount: root.querySelectorAll("span.ygana-kana").length,
          }
        : null;
    `);
    assert.equal(detail?.baseText, text, `${label} base text`);
    assert.equal(detail?.kanaCount, 0, `${label} is not wrapped`);
    assert.equal(state.rubyCount, expected.length, `${label} keeps kanji rubies`);
  }

  const kanaFocused = await client.execute(`
    const kana = document.querySelector("#kana-static span.ygana-kana");
    if (!kana) return false;
    kana.scrollIntoView({ block: "center" });
    kana.focus();
    return document.activeElement === kana;
  `);
  assert.equal(kanaFocused, true, "kana wrapper receives keyboard focus");
  const kanaTooltip = await page.waitFor(
    "kana word tooltip",
    `
      const kana = document.querySelector("#kana-static span.ygana-kana");
      const tooltip = document.querySelector(".ygana-dictionary-tooltip");
      if (!kana || !tooltip || tooltip.hidden) return null;
      const kanaStyle = getComputedStyle(kana);
      const tooltipStyle = getComputedStyle(tooltip);
      return {
        decorationLine: kanaStyle.textDecorationLine,
        decorationStyle: kanaStyle.textDecorationStyle,
        wordText: tooltip.querySelector(".ygana-dictionary-word-text")?.textContent ?? "",
        meanings: tooltip.querySelector(".ygana-dictionary-word .ygana-dictionary-meanings")?.textContent ?? "",
        kanjiEntryCount: tooltip.querySelectorAll(".ygana-dictionary-entry").length,
        tooltipText: tooltip.textContent ?? "",
        position: tooltipStyle.position,
        pointerEvents: tooltipStyle.pointerEvents,
        saveText: tooltip.querySelector(".ygana-dictionary-save")?.textContent ?? null,
        active: document.activeElement === kana,
      };
    `,
    (value) => value !== null,
  );
  assert.equal(kanaTooltip.decorationLine, "underline", "focused kana underline");
  assert.equal(kanaTooltip.decorationStyle, "dotted", "focused kana dotted underline");
  assert.equal(kanaTooltip.wordText, "する", "kana tooltip headword");
  assert.ok(kanaTooltip.meanings.includes("to do"), "kana tooltip meanings");
  assert.equal(kanaTooltip.kanjiEntryCount, 0, "kana tooltip omits individual kanji entries");
  assert.ok(kanaTooltip.tooltipText.includes("する"), "kana tooltip shows word");
  assert.equal(kanaTooltip.position, "fixed", "kana tooltip position");
  assert.equal(kanaTooltip.pointerEvents, "none", "kana tooltip pointer events");
  assert.equal(kanaTooltip.saveText, "Save", "kana tooltip save action");
  assert.equal(kanaTooltip.active, true, "kana tooltip focus stays on wrapper");

  await client.execute(`
    document.querySelector(".ygana-dictionary-tooltip .ygana-dictionary-save")?.click();
    return true;
  `);
  await page.waitFor(
    "kana word saved from tooltip",
    `const save = document.querySelector(".ygana-dictionary-tooltip .ygana-dictionary-save"); return save?.textContent ?? null;`,
    (value) => value === "Saved",
  );
  await client.execute(`
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    return true;
  `);
  await page.waitFor(
    "kana tooltip hidden after Escape",
    `const tooltip = document.querySelector(".ygana-dictionary-tooltip"); return tooltip ? tooltip.hidden : null;`,
    (value) => value === true,
  );
  const kanaAfterEscape = await client.execute(`
    const kana = document.querySelector("#kana-static span.ygana-kana");
    const tooltip = document.querySelector(".ygana-dictionary-tooltip");
    return kana
      ? {
          active: document.activeElement === kana,
          decorationLine: getComputedStyle(kana).textDecorationLine,
          tooltipHidden: tooltip ? tooltip.hidden : null,
        }
      : null;
  `);
  assert.deepEqual(
    kanaAfterEscape,
    { active: true, decorationLine: "underline", tooltipHidden: true },
    "Escape hides kana tooltip without clearing focus underline",
  );
  await client.execute(`
    document.querySelector("#kana-static span.ygana-kana")?.blur();
    return true;
  `);
  await page.waitFor(
    "kana underline hidden after blur",
    `const kana = document.querySelector("#kana-static span.ygana-kana"); return kana ? getComputedStyle(kana).textDecorationLine : null;`,
    (value) => value === "none",
  );

  await client.execute(`document.getElementById("add-kana").click(); return true;`);
  const dynamicKana = await page.waitFor(
    "dynamic kana annotations",
    `
      const root = document.querySelector("#dynamic-kana p");
      const kana = root?.querySelector("span.ygana-kana");
      if (!root || !kana) return null;
      const clone = root.cloneNode(true);
      clone.querySelectorAll("rt").forEach((rt) => rt.remove());
      return {
        baseText: clone.textContent,
        kanaText: kana.textContent,
        tabindex: kana.getAttribute("tabindex"),
        kanaCount: root.querySelectorAll("span.ygana-kana").length,
        rubyCount: root.querySelectorAll("ruby.ygana-ruby").length,
      };
    `,
    (state) => state !== null,
  );
  assert.equal(dynamicKana.baseText, dynamicKanaText, "dynamic kana base text");
  assert.equal(dynamicKana.kanaText, "する", "dynamic kana wrapper text");
  assert.equal(dynamicKana.tabindex, "0", "dynamic kana wrapper focusable");
  assert.equal(dynamicKana.kanaCount, 1, "dynamic kana wrapper count");
  assert.equal(dynamicKana.rubyCount, 2, "dynamic kana paragraph keeps kanji ruby");

  const tightLayoutScript = `
    const paragraph = document.getElementById("tight-lines");
    const ruby = document.querySelector("#tight-second-line ruby.ygana-ruby");
    const rt = ruby?.querySelector("rt");
    if (!paragraph || !ruby || !rt) return null;
    const paragraphRect = paragraph.getBoundingClientRect();
    const rubyRect = ruby.getBoundingClientRect();
    const rtRect = rt.getBoundingClientRect();
    return {
      paragraphHeight: paragraphRect.height,
      rubyTop: rubyRect.top - paragraphRect.top,
      rubyBottom: rubyRect.bottom - paragraphRect.top,
      rtTop: rtRect.top - paragraphRect.top,
      rtBottom: rtRect.bottom - paragraphRect.top,
    };
  `;
  const tightHiddenLayout = await client.execute(tightLayoutScript);
  assert.ok(tightHiddenLayout, "hidden tight layout available");
  const tightFocused = await client.execute(`
    const ruby = document.querySelector("#tight-second-line ruby.ygana-ruby");
    if (!ruby) return false;
    ruby.focus();
    return document.activeElement === ruby;
  `);
  assert.equal(tightFocused, true, "tight ruby receives focus");
  await page.waitFor(
    "tight hover-only reading visible",
    `const rt = document.querySelector("#tight-second-line ruby.ygana-ruby rt"); return rt ? getComputedStyle(rt).visibility : null;`,
    (visibility) => visibility === "visible",
  );
  const focusedUnderline = await client.execute(`
    const ruby = document.querySelector("#tight-second-line ruby.ygana-ruby");
    return ruby
      ? {
          line: getComputedStyle(ruby).textDecorationLine,
          style: getComputedStyle(ruby).textDecorationStyle,
        }
      : null;
  `);
  assert.equal(focusedUnderline?.line, "underline", "focused ruby underline");
  assert.equal(focusedUnderline?.style, "dotted", "focused ruby dotted underline");
  const tightVisibleLayout = await client.execute(tightLayoutScript);
  assert.ok(tightVisibleLayout, "visible tight layout available");
  for (const key of Object.keys(tightHiddenLayout)) {
    assert.ok(
      Math.abs(tightVisibleLayout[key] - tightHiddenLayout[key]) < 0.1,
      `hover-only reveal shifts tight layout ${key}: ${tightVisibleLayout[key]} vs ${tightHiddenLayout[key]}`,
    );
  }
  await client.execute(
    `document.querySelector("#tight-second-line ruby.ygana-ruby")?.blur(); return true;`,
  );
  await page.waitFor(
    "tight hover-only reading hidden after blur",
    `const rt = document.querySelector("#tight-second-line ruby.ygana-ruby rt"); return rt ? getComputedStyle(rt).visibility : null;`,
    (visibility) => visibility === "hidden",
  );
  const blurredUnderline = await client.execute(`
    const ruby = document.querySelector("#tight-second-line ruby.ygana-ruby");
    return ruby ? getComputedStyle(ruby).textDecorationLine : null;
  `);
  assert.equal(blurredUnderline, "none", "blurred ruby underline");

  await page.waitFor(
    "vertical annotations",
    `
      return ["#vertical-rl", "#vertical-lr", "#vertical-host-rule", "#vertical-busy", "#vertical-mixed"]
        .every((selector) => document.querySelectorAll(selector + " ruby.ygana-ruby").length > 0);
    `,
    (value) => value === true,
  );

  const assertVerticalGeometry = (state, mode, label) => {
    assert.equal(state.writingMode, mode, `${label} container writing mode`);
    assert.equal(state.rubyWritingMode, mode, `${label} ruby inherits writing mode`);
    assert.equal(state.rtWritingMode, mode, `${label} reading inherits writing mode`);
    assert.ok(state.rubyCount > 0, `${label} annotated`);
    assert.ok(near(state.fontSize, 9.92), `${label} comfortable reading size: ${state.fontSize}`);
    assert.equal(state.fontWeight, "600", `${label} comfortable reading weight`);
    assert.equal(state.borderRadius, "3px", `${label} comfortable reading radius`);
    const rubyBox = state.rubyRects[0].ruby;
    const baseInset = (rubyBox.right - rubyBox.left - state.baseFontSize) / 2;
    const readingInset = (state.rt.right - state.rt.left - state.fontSize) / 2;
    const baseLeft = rubyBox.left + baseInset;
    const baseRight = rubyBox.right - baseInset;
    const readingLeft = state.rt.left + readingInset;
    const readingRight = state.rt.right - readingInset;
    const rightGap = readingLeft - baseRight;
    const leftGap = baseLeft - readingRight;
    const gap = Math.max(rightGap, leftGap);
    if (mode === "vertical-rl") {
      assert.ok(gap > 0.5, `${label} reading does not overlap base glyphs: ${gap}`);
      assert.ok(near(state.marginLeft, 5.952), `${label} clearance: ${state.marginLeft}`);
      assert.ok(near(state.marginRight, 0), `${label} margin right: ${state.marginRight}`);
      assert.ok(near(state.paddingTop, 2.1824), `${label} padding top: ${state.paddingTop}`);
      assert.ok(
        near(state.paddingBottom, 2.1824),
        `${label} padding bottom: ${state.paddingBottom}`,
      );
      assert.ok(near(state.paddingLeft, 0), `${label} padding left: ${state.paddingLeft}`);
      assert.ok(near(state.paddingRight, 0), `${label} padding right: ${state.paddingRight}`);
      assert.ok(near(gap, state.marginLeft, 0.35), `${label} reading clearance gap: ${gap}`);
    } else {
      assert.ok(gap >= -0.05, `${label} reading does not overlap base glyphs: ${gap}`);
      assert.ok(near(state.marginRight, 5.952), `${label} clearance: ${state.marginRight}`);
      assert.ok(near(state.marginLeft, 0), `${label} margin left: ${state.marginLeft}`);
      assert.ok(near(state.paddingTop, 2.1824), `${label} padding top: ${state.paddingTop}`);
      assert.ok(
        near(state.paddingBottom, 2.1824),
        `${label} padding bottom: ${state.paddingBottom}`,
      );
      assert.ok(near(state.paddingLeft, 0), `${label} padding left: ${state.paddingLeft}`);
      assert.ok(near(state.paddingRight, 0), `${label} padding right: ${state.paddingRight}`);
    }
    assert.ok(
      Math.abs(state.rt.left + state.rt.right - rubyBox.left - rubyBox.right) > state.fontSize,
      `${label} reading sits beside base`,
    );
    assert.ok(near(state.marginTop, 0), `${label} margin top: ${state.marginTop}`);
    assert.ok(near(state.marginBottom, 0), `${label} margin bottom: ${state.marginBottom}`);
    assert.ok(state.rt.left >= state.container.left - 1, `${label} reading inside left bound`);
    assert.ok(state.rt.right <= state.container.right + 1, `${label} reading inside right bound`);
    assert.ok(state.rt.top >= state.container.top - 1, `${label} reading inside top bound`);
    assert.ok(
      state.rt.bottom <= state.container.bottom + 1,
      `${label} reading inside bottom bound`,
    );
    assert.ok(
      state.container.scrollWidth <= state.container.clientWidth + 1,
      `${label} horizontal overflow`,
    );
    assert.ok(
      state.container.scrollHeight <= state.container.clientHeight + 1,
      `${label} vertical overflow`,
    );
  };

  const verticalRlInitial = await client.execute(verticalLayoutScript("#vertical-rl"));
  assert.ok(verticalRlInitial, "vertical-rl annotations available");
  assert.ok(verticalRlInitial.baseText.startsWith(verticalRlText), "vertical-rl base text");
  assert.equal(verticalRlInitial.visibility, "hidden", "vertical-rl reading hidden by default");
  assertVerticalGeometry(verticalRlInitial, "vertical-rl", "vertical-rl");

  const verticalLr = await client.execute(verticalLayoutScript("#vertical-lr"));
  assert.ok(verticalLr, "vertical-lr annotations available");
  assert.equal(verticalLr.baseText, verticalLrText, "vertical-lr base text");
  assert.equal(verticalLr.visibility, "hidden", "vertical-lr reading hidden by default");
  assertVerticalGeometry(verticalLr, "vertical-lr", "vertical-lr");

  const verticalHost = await client.execute(verticalLayoutScript("#vertical-host-rule"));
  assert.ok(verticalHost, "vertical host annotations available");
  assert.equal(verticalHost.baseText, verticalHostText, "vertical host base text");
  assertVerticalGeometry(verticalHost, "vertical-rl", "vertical host rule");

  const verticalBusy = await client.execute(verticalLayoutScript("#vertical-busy"));
  assert.ok(verticalBusy, "vertical busy annotations available");
  assert.equal(verticalBusy.baseText, verticalBusyText, "vertical busy base text");
  assert.equal(verticalBusy.visibility, "hidden", "vertical busy reading hidden by default");
  assert.equal(verticalBusy.background, "rgb(255, 255, 255)", "vertical busy reading backing");
  assertVerticalGeometry(verticalBusy, "vertical-rl", "vertical busy");

  const mixedState = await client.execute(`
    const container = document.getElementById("vertical-mixed");
    const inline = document.getElementById("vertical-inline");
    if (!container || !inline) return null;
    const horizontalRuby = [...container.querySelectorAll("ruby.ygana-ruby")].find(
      (ruby) => !ruby.closest("#vertical-inline"),
    );
    const verticalRuby = inline.querySelector("ruby.ygana-ruby");
    if (!horizontalRuby || !verticalRuby) return null;
    const data = (ruby) => {
      const rt = ruby.querySelector("rt");
      if (!rt) return null;
      const style = getComputedStyle(rt);
      return {
        writingMode: style.writingMode,
        marginLeft: parseFloat(style.marginLeft),
        marginRight: parseFloat(style.marginRight),
        marginTop: parseFloat(style.marginTop),
        marginBottom: parseFloat(style.marginBottom),
        paddingLeft: parseFloat(style.paddingLeft),
        paddingRight: parseFloat(style.paddingRight),
        paddingTop: parseFloat(style.paddingTop),
        paddingBottom: parseFloat(style.paddingBottom),
      };
    };
    const clone = container.cloneNode(true);
    clone.querySelectorAll("rt").forEach((node) => node.remove());
    return {
      containerWritingMode: getComputedStyle(container).writingMode,
      inlineWritingMode: getComputedStyle(inline).writingMode,
      horizontalRubyWritingMode: getComputedStyle(horizontalRuby).writingMode,
      verticalRubyWritingMode: getComputedStyle(verticalRuby).writingMode,
      horizontal: data(horizontalRuby),
      vertical: data(verticalRuby),
      baseText: clone.textContent,
      rubyCount: container.querySelectorAll("ruby.ygana-ruby").length,
    };
  `);
  assert.ok(mixedState, "mixed vertical inline annotations available");
  assert.equal(mixedState.baseText, verticalMixedText, "mixed vertical base text");
  assert.ok(mixedState.rubyCount > 2, "mixed vertical ruby count");
  assert.equal(mixedState.containerWritingMode, "horizontal-tb", "mixed paragraph writing mode");
  assert.equal(mixedState.inlineWritingMode, "vertical-rl", "inline vertical span writing mode");
  assert.equal(
    mixedState.horizontalRubyWritingMode,
    "horizontal-tb",
    "horizontal ruby inherits paragraph writing mode",
  );
  assert.equal(
    mixedState.verticalRubyWritingMode,
    "vertical-rl",
    "vertical ruby inherits inline writing mode",
  );
  assert.ok(mixedState.horizontal, "mixed horizontal reading style");
  assert.equal(mixedState.horizontal.writingMode, "horizontal-tb", "mixed horizontal reading mode");
  assert.ok(near(mixedState.horizontal.marginBottom, 5.952), "mixed horizontal clearance");
  assert.ok(near(mixedState.horizontal.paddingLeft, 2.1824), "mixed horizontal padding");
  assert.ok(near(mixedState.horizontal.marginLeft, 0), "mixed horizontal margin left");
  assert.ok(near(mixedState.horizontal.paddingTop, 0), "mixed horizontal padding top");
  assert.ok(mixedState.vertical, "mixed vertical reading style");
  assert.equal(mixedState.vertical.writingMode, "vertical-rl", "mixed vertical reading mode");
  assert.ok(near(mixedState.vertical.marginLeft, 5.952), "mixed vertical clearance");
  assert.ok(near(mixedState.vertical.paddingTop, 2.1824), "mixed vertical padding");
  assert.ok(near(mixedState.vertical.marginBottom, 0), "mixed vertical margin bottom");
  assert.ok(near(mixedState.vertical.paddingLeft, 0), "mixed vertical padding left");
  assert.ok(near(mixedState.vertical.paddingBottom, 2.1824), "mixed vertical padding bottom");
  const relativeRects = (state) =>
    state.rubyRects.map((item) => ({
      ruby: {
        left: item.ruby.left - state.container.left,
        right: item.ruby.right - state.container.left,
        top: item.ruby.top - state.container.top,
        bottom: item.ruby.bottom - state.container.top,
      },
      rt: item.rt
        ? {
            left: item.rt.left - state.container.left,
            right: item.rt.right - state.container.left,
            top: item.rt.top - state.container.top,
            bottom: item.rt.bottom - state.container.top,
          }
        : null,
    }));

  const verticalFocusedRuby = await client.execute(`
    const ruby = document.querySelector("#vertical-rl ruby.ygana-ruby");
    if (!ruby) return false;
    ruby.focus();
    return document.activeElement === ruby;
  `);
  assert.equal(verticalFocusedRuby, true, "vertical ruby receives focus");
  await page.waitFor(
    "vertical hover-only reading visible",
    `const rt = document.querySelector("#vertical-rl ruby.ygana-ruby rt"); return rt ? getComputedStyle(rt).visibility : null;`,
    (visibility) => visibility === "visible",
  );
  const verticalFocused = await client.execute(verticalLayoutScript("#vertical-rl"));
  assert.ok(verticalFocused, "focused vertical state available");
  assert.equal(verticalFocused.visibility, "visible", "focused vertical reading visible");
  assert.equal(verticalFocused.decorationLine, "underline", "vertical focus indicator visible");
  assert.equal(verticalFocused.decorationStyle, "dotted", "vertical focus indicator dotted");
  const verticalRtDecoration = await client.execute(`
    const rt = document.querySelector("#vertical-rl ruby.ygana-ruby rt");
    return rt ? getComputedStyle(rt).textDecorationLine : null;
  `);
  assert.equal(verticalRtDecoration, "none", "focus indicator does not underline vertical reading");
  const initialRects = relativeRects(verticalRlInitial);
  const focusedRects = relativeRects(verticalFocused);
  assert.equal(focusedRects.length, initialRects.length, "vertical ruby count stable after focus");
  assert.ok(
    Math.abs(
      verticalFocused.container.right -
        verticalFocused.container.left -
        (verticalRlInitial.container.right - verticalRlInitial.container.left),
    ) < 0.1,
    "vertical focus does not shift container width",
  );
  assert.ok(
    Math.abs(
      verticalFocused.container.bottom -
        verticalFocused.container.top -
        (verticalRlInitial.container.bottom - verticalRlInitial.container.top),
    ) < 0.1,
    "vertical focus does not shift container height",
  );
  for (let index = 0; index < initialRects.length; index += 1) {
    for (const kind of ["ruby", "rt"]) {
      const before = initialRects[index][kind];
      const after = focusedRects[index][kind];
      if (!before || !after) {
        assert.equal(after, before, `vertical focus ${kind} presence stable`);
        continue;
      }
      for (const edge of ["left", "right", "top", "bottom"]) {
        assert.ok(
          Math.abs(after[edge] - before[edge]) < 0.1,
          `vertical focus shifts ${kind} ${edge}: ${after[edge]} vs ${before[edge]}`,
        );
      }
    }
  }

  const verticalTooltip = await page.waitFor(
    "vertical dictionary tooltip",
    `
      const tooltip = document.querySelector(".ygana-dictionary-tooltip");
      if (!tooltip || tooltip.hidden) return null;
      const entries = [...tooltip.querySelectorAll(".ygana-dictionary-entry")].map((entry) => entry.getAttribute("data-kanji"));
      const style = getComputedStyle(tooltip);
      const rect = tooltip.getBoundingClientRect();
      return {
        entries,
        text: tooltip.textContent ?? "",
        writingMode: style.writingMode,
        position: style.position,
        pointerEvents: style.pointerEvents,
        rect: { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom },
        viewport: { width: innerWidth, height: innerHeight },
      };
    `,
    (value) => value !== null,
  );
  assert.deepEqual(verticalTooltip.entries, ["今", "日"], "vertical tooltip entries");
  assert.equal(verticalTooltip.text, tooltip.text, "vertical tooltip content matches horizontal");
  assert.equal(verticalTooltip.writingMode, "horizontal-tb", "vertical tooltip writing mode");
  assert.equal(verticalTooltip.position, "fixed", "vertical tooltip position");
  assert.equal(verticalTooltip.pointerEvents, "none", "vertical tooltip pointer events");
  assert.ok(verticalTooltip.rect.left >= -1, "vertical tooltip left in viewport");
  assert.ok(verticalTooltip.rect.top >= -1, "vertical tooltip top in viewport");
  assert.ok(
    verticalTooltip.rect.right <= verticalTooltip.viewport.width + 1,
    "vertical tooltip right in viewport",
  );
  assert.ok(
    verticalTooltip.rect.bottom <= verticalTooltip.viewport.height + 1,
    "vertical tooltip bottom in viewport",
  );

  await client.execute(`
    const ruby = document.querySelector("#vertical-rl ruby.ygana-ruby");
    ruby?.dispatchEvent(new PointerEvent("pointerout", { bubbles: true }));
    return true;
  `);
  await page.waitFor(
    "vertical tooltip hidden after pointerout",
    `const tooltip = document.querySelector(".ygana-dictionary-tooltip"); return tooltip ? tooltip.hidden : null;`,
    (value) => value === true,
  );
  await client.execute(
    `document.querySelector("#vertical-rl ruby.ygana-ruby")?.blur(); return true;`,
  );
  await page.waitFor(
    "vertical reading hidden after blur",
    `const rt = document.querySelector("#vertical-rl ruby.ygana-ruby rt"); return rt ? getComputedStyle(rt).visibility : null;`,
    (visibility) => visibility === "hidden",
  );
  await client.execute(
    `document.querySelector("#vertical-rl ruby.ygana-ruby")?.focus(); return true;`,
  );
  await page.waitFor(
    "vertical tooltip reopened on focus",
    `const tooltip = document.querySelector(".ygana-dictionary-tooltip"); return tooltip ? !tooltip.hidden : false;`,
    (value) => value === true,
  );
  await client.execute(`
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    return true;
  `);
  await page.waitFor(
    "vertical tooltip hidden after Escape",
    `const tooltip = document.querySelector(".ygana-dictionary-tooltip"); return tooltip ? tooltip.hidden : null;`,
    (value) => value === true,
  );
  const verticalAfterEscape = await client.execute(`
    const ruby = document.querySelector("#vertical-rl ruby.ygana-ruby");
    const rt = ruby?.querySelector("rt");
    return ruby && rt
      ? { active: document.activeElement === ruby, visibility: getComputedStyle(rt).visibility }
      : null;
  `);
  assert.deepEqual(
    verticalAfterEscape,
    { active: true, visibility: "visible" },
    "vertical Escape hides tooltip without clearing focused reading",
  );
  await client.execute(
    `document.querySelector("#vertical-rl ruby.ygana-ruby")?.blur(); return true;`,
  );
  await page.waitFor(
    "vertical reading hidden after Escape blur",
    `const rt = document.querySelector("#vertical-rl ruby.ygana-ruby rt"); return rt ? getComputedStyle(rt).visibility : null;`,
    (visibility) => visibility === "hidden",
  );

  await client.execute(`
    const ruby = document.querySelector("#vertical-site-ruby ruby:not(.ygana-ruby)");
    ruby?.dispatchEvent(new PointerEvent("pointerover", { bubbles: true }));
    return true;
  `);
  await delay(300);
  const verticalSiteRubyAfterHover = await client.execute(`
    const tooltip = document.querySelector(".ygana-dictionary-tooltip");
    const ruby = document.querySelector("#vertical-site-ruby ruby:not(.ygana-ruby)");
    return {
      tooltipHidden: tooltip ? tooltip.hidden : null,
      html: ruby?.outerHTML ?? null,
    };
  `);
  assert.equal(verticalSiteRubyAfterHover.tooltipHidden, true, "vertical site ruby no tooltip");
  assert.equal(
    verticalSiteRubyAfterHover.html,
    verticalSiteRubyHtml,
    "vertical site ruby untouched by hover",
  );

  await client.execute(`document.getElementById("add").click(); return true;`);
  const dynamicState = await page.waitForState(
    "dynamic annotations",
    "#dynamic p",
    dynamicExpected,
  );
  assert.deepEqual(dynamicState.pairs, dynamicExpected, "dynamic paragraph readings");
  assert.equal(dynamicState.baseText, dynamicText, "dynamic paragraph base text");
  assert.equal(dynamicState.nestedRubyCount, 0, "dynamic paragraph nested ruby");
  const staticAfterDynamic = await client.execute(pageStateScript("#static"));
  assert.equal(staticAfterDynamic.html, staticState.html, "static markup after dynamic insert");

  await client.execute(`document.getElementById("update-dynamic-inline").click(); return true;`);
  const dynamicInlineState = await page.waitForState(
    "dynamic inline annotations",
    "#dynamic-inline",
    dynamicInlineExpected,
  );
  assert.deepEqual(dynamicInlineState.pairs, dynamicInlineExpected, "dynamic inline readings");
  assert.equal(
    dynamicInlineState.baseText,
    `これは${dynamicInlineText}です。`,
    "dynamic inline base text",
  );
  assert.equal(dynamicInlineState.nestedRubyCount, 0, "dynamic inline nested ruby");

  await client.execute(`document.getElementById("update-excluded").click(); return true;`);
  await page.waitFor(
    "updated page title",
    `return document.title === ${JSON.stringify(updatedTitle)} && document.getElementById("title-status")?.textContent === ${JSON.stringify(titleStatus)};`,
    (value) => value === true,
  );
  await delay(1000);
  const excludedAfterUpdate = await client.execute(`
    const title = document.querySelector("title");
    const code = document.getElementById("dynamic-code");
    const editable = document.getElementById("dynamic-editable");
    const translate = document.getElementById("dynamic-translate");
    return {
      title: document.title,
      titleText: title?.textContent ?? null,
      titleChildren: title?.childElementCount ?? null,
      titleRubyCount: document.querySelectorAll("title ruby").length,
      codeText: code?.textContent ?? null,
      codeRubyCount: code?.querySelectorAll("ruby").length ?? null,
      editableText: editable?.textContent ?? null,
      editableRubyCount: editable?.querySelectorAll("ruby").length ?? null,
      translateText: translate?.textContent ?? null,
      translateRubyCount: translate?.querySelectorAll("ruby").length ?? null,
    };
  `);
  assert.equal(excludedAfterUpdate.title, updatedTitle, "updated title");
  assert.equal(excludedAfterUpdate.titleText, updatedTitle, "updated title text");
  assert.equal(excludedAfterUpdate.titleChildren, 0, "updated title child elements");
  assert.equal(excludedAfterUpdate.titleRubyCount, 0, "updated title ruby");
  assert.equal(excludedAfterUpdate.codeText, dynamicExcluded.codeText, "dynamic code text");
  assert.equal(excludedAfterUpdate.codeRubyCount, 0, "dynamic code ruby");
  assert.equal(
    excludedAfterUpdate.editableText,
    dynamicExcluded.editableText,
    "dynamic editable text",
  );
  assert.equal(excludedAfterUpdate.editableRubyCount, 0, "dynamic editable ruby");
  assert.equal(
    excludedAfterUpdate.translateText,
    dynamicExcluded.translateText,
    "dynamic translate text",
  );
  assert.equal(excludedAfterUpdate.translateRubyCount, 0, "dynamic translate ruby");

  const spaResult = await client.execute(`
    const view = document.createElement("main");
    view.id = "spa-view";
    const text = document.createElement("p");
    text.id = "spa-text";
    text.textContent = ${JSON.stringify(spacedText)};
    const kana = document.createElement("p");
    kana.id = "spa-kana";
    kana.textContent = ${JSON.stringify(dynamicKanaText)};
    const code = document.createElement("pre");
    const codeEl = document.createElement("code");
    codeEl.id = "spa-code";
    codeEl.textContent = ${JSON.stringify(spaCodeText)};
    code.append(codeEl);
    const translate = document.createElement("p");
    translate.id = "spa-translate";
    translate.setAttribute("translate", "no");
    translate.textContent = ${JSON.stringify(spaTranslateText)};
    view.append(text, kana, code, translate);
    document.body.replaceChildren(view);
    history.pushState({}, "", "/test.html?view=spa");
    return { url: location.href };
  `);
  assert.equal(spaResult.url, spaUrl, "SPA route URL");

  const spaState = await page.waitForState("SPA annotations", "#spa-text", spaExpected);
  assert.deepEqual(spaState.pairs, spaExpected, "SPA paragraph readings");
  assert.equal(spaState.baseText, spacedText, "SPA paragraph base text");
  assert.equal(spaState.rubyCount, spaExpected.length, "SPA paragraph ruby count");
  assert.equal(spaState.nestedRubyCount, 0, "SPA paragraph nested ruby");

  const spaKana = await page.waitFor(
    "SPA kana annotation",
    `
      const root = document.getElementById("spa-kana");
      const wrapper = root?.querySelector("span.ygana-kana");
      if (!root || !wrapper) return null;
      const clone = root.cloneNode(true);
      clone.querySelectorAll("rt").forEach((rt) => rt.remove());
      return {
        baseText: clone.textContent,
        wrapperText: wrapper.textContent,
        rubyCount: root.querySelectorAll("ruby.ygana-ruby").length,
        kanaCount: root.querySelectorAll("span.ygana-kana").length,
        wrapperRubyCount: wrapper.querySelectorAll("ruby").length,
      };
    `,
    (state) =>
      state !== null &&
      state.kanaCount === 1 &&
      state.rubyCount === 2 &&
      state.wrapperRubyCount === 0,
  );
  assert.equal(spaKana.baseText, dynamicKanaText, "SPA kana paragraph base text");
  assert.equal(spaKana.wrapperText, "する", "SPA kana wrapper text");
  assert.equal(spaKana.rubyCount, 2, "SPA kana paragraph kanji ruby count");
  assert.equal(spaKana.kanaCount, 1, "SPA kana paragraph wrapper count");
  assert.equal(spaKana.wrapperRubyCount, 0, "SPA kana wrapper has no ruby");

  const spaExcluded = await client.execute(`
    const code = document.getElementById("spa-code");
    const translate = document.getElementById("spa-translate");
    return {
      codeText: code?.textContent ?? null,
      codeRubyCount: code?.querySelectorAll("ruby").length ?? null,
      translateText: translate?.textContent ?? null,
      translateRubyCount: translate?.querySelectorAll("ruby").length ?? null,
      translateAttribute: translate?.getAttribute("translate") ?? null,
    };
  `);
  assert.equal(spaExcluded.codeText, spaCodeText, "SPA code text");
  assert.equal(spaExcluded.codeRubyCount, 0, "SPA code ruby");
  assert.equal(spaExcluded.translateText, spaTranslateText, "SPA translate text");
  assert.equal(spaExcluded.translateRubyCount, 0, "SPA translate ruby");
  assert.equal(spaExcluded.translateAttribute, "no", "SPA translate attribute");

  const spaBeforeReprocess = spaState.html;
  await client.execute(`
    const wrapper = document.createElement("section");
    wrapper.id = "spa-reprocessed";
    const existing = document.getElementById("spa-text");
    wrapper.append(existing);
    document.getElementById("spa-view").append(wrapper);
    return true;
  `);
  await delay(1000);
  const spaAfterReprocess = await client.execute(pageStateScript("#spa-text"));
  assert.equal(
    spaAfterReprocess.html,
    spaBeforeReprocess,
    "repeated processing changed rendered markup",
  );
  assert.deepEqual(spaAfterReprocess.pairs, spaExpected, "repeated processing readings");
  assert.equal(spaAfterReprocess.baseText, spacedText, "repeated processing base text");
  assert.equal(spaAfterReprocess.nestedRubyCount, 0, "repeated processing nested ruby");

  await client.execute(`window.__yganaE2eMarker = "alive"; return true;`);

  const optionsWindow = await client.request("WebDriver:NewWindow", {
    type: "tab",
    focus: true,
  });
  const optionsHandle = optionsWindow.handle ?? optionsWindow.value?.handle;
  if (!optionsHandle) throw new Error("Could not create the options tab");
  await client.request("WebDriver:SwitchToWindow", { handle: optionsHandle });
  await client.navigate(optionsUrl);
  await page.waitFor(
    "initial options state",
    `
      const hiragana = document.querySelector('input[name="readingScript"][value="hiragana"]');
      const katakana = document.querySelector('input[name="readingScript"][value="katakana"]');
      const comfortable = document.querySelector('input[name="readingStyle"][value="comfortable"]');
      const tooltipPlacement = document.querySelector('input[name="tooltipPlacement"]:checked');
      if (!hiragana || !katakana || !comfortable) return null;
      return {
        form: Boolean(document.getElementById("appearance-form")),
        theme: document.querySelector('input[name="theme"]:checked')?.value ?? null,
        hiragana: hiragana.checked,
        katakana: katakana.checked,
        comfortable: comfortable.checked,
        tooltipPlacement: tooltipPlacement?.value ?? null,
        readingGap: document.querySelector('input[name="readingGap"]:checked')?.value ?? null,
        previewSize: document.getElementById("preview")?.style.getPropertyValue("--ygana-reading-size") ?? null,
        previewClearance: document.getElementById("preview")?.style.getPropertyValue("--ygana-reading-clearance") ?? null,
        hoverOnly: document.getElementById("hover-only")?.checked ?? null,
        lightColor: document.getElementById("light-color")?.value ?? null,
        darkColor: document.getElementById("dark-color")?.value ?? null,
      };
    `,
    (state) =>
      state !== null &&
      state.form &&
      state.theme === "light" &&
      state.hiragana &&
      !state.katakana &&
      state.comfortable &&
      state.tooltipPlacement === "near-word" &&
      state.readingGap === "balanced" &&
      state.previewSize === "0.62em" &&
      state.previewClearance === "0.6em" &&
      state.hoverOnly === true &&
      state.lightColor === "#0052a3" &&
      state.darkColor === "#9ccaff",
  );

  await client.execute(`
    const theme = document.querySelector('input[name="theme"][value="dark"]');
    theme.checked = true;
    theme.dispatchEvent(new Event("change", { bubbles: true }));
    const input = document.querySelector('input[name="readingScript"][value="katakana"]');
    input.checked = true;
    input.dispatchEvent(new Event("change", { bubbles: true }));
    const readingStyle = document.querySelector('input[name="readingStyle"][value="large"]');
    readingStyle.checked = true;
    readingStyle.dispatchEvent(new Event("change", { bubbles: true }));
    const hoverOnly = document.getElementById("hover-only");
    hoverOnly.checked = true;
    hoverOnly.dispatchEvent(new Event("change", { bubbles: true }));
    const tooltipPlacement = document.querySelector('input[name="tooltipPlacement"][value="bottom-left"]');
    tooltipPlacement.checked = true;
    tooltipPlacement.dispatchEvent(new Event("change", { bubbles: true }));
    const readingGap = document.querySelector('input[name="readingGap"][value="airy"]');
    readingGap.checked = true;
    readingGap.dispatchEvent(new Event("change", { bubbles: true }));
    return true;
  `);
  await page.waitFor(
    "options save",
    `
      const status = document.getElementById("status")?.textContent ?? "";
      const hiragana = document.querySelector('input[name="readingScript"][value="hiragana"]');
      const katakana = document.querySelector('input[name="readingScript"][value="katakana"]');
      const large = document.querySelector('input[name="readingStyle"][value="large"]');
      return {
        status,
        theme: document.querySelector('input[name="theme"]:checked')?.value ?? null,
        hiragana: hiragana?.checked ?? null,
        katakana: katakana?.checked ?? null,
        large: large?.checked ?? null,
        previewSize: document.getElementById("preview")?.style.getPropertyValue("--ygana-reading-size") ?? null,
        previewWeight: document.getElementById("preview")?.style.getPropertyValue("--ygana-reading-weight") ?? null,
        previewClearance: document.getElementById("preview")?.style.getPropertyValue("--ygana-reading-clearance") ?? null,
        hoverOnly: document.getElementById("hover-only")?.checked ?? null,
        tooltipPlacement: document.querySelector('input[name="tooltipPlacement"]:checked')?.value ?? null,
        readingGap: document.querySelector('input[name="readingGap"]:checked')?.value ?? null,
      };
    `,
    (state) =>
      state !== null &&
      state.status === "Saved." &&
      state.theme === "dark" &&
      state.katakana &&
      !state.hiragana &&
      state.large &&
      state.previewSize === "0.72em" &&
      state.previewWeight === "700" &&
      state.previewClearance === "0.85em" &&
      state.hoverOnly === true &&
      state.tooltipPlacement === "bottom-left" &&
      state.readingGap === "airy",
  );
  const storedAppearance = await client.execute(`
    return browser.storage.local.get("appearance").then((stored) => stored.appearance ?? null);
  `);
  assert.equal(storedAppearance?.theme, "dark", "stored theme");
  assert.equal(storedAppearance?.readingScript, "katakana", "stored reading script");
  assert.equal(storedAppearance?.readingStyle, "large", "stored reading style");
  assert.equal(storedAppearance?.hoverOnly, true, "stored hover-only mode");
  assert.equal(storedAppearance?.tooltipPlacement, "bottom-left", "stored tooltip placement");
  assert.equal(storedAppearance?.readingGap, "airy", "stored furigana gap");
  assert.equal(storedAppearance?.version, 3, "stored appearance version");
  assert.equal(
    await client
      .execute(`
      return {
        theme: document.documentElement.dataset.theme,
        preview: document.getElementById("preview")?.dataset.theme ?? null,
      };
    `)
      .then((state) => `${state.theme}:${state.preview}`),
    "dark:dark",
    "options page theme applied",
  );

  await client.request("WebDriver:SwitchToWindow", { handle: fixtureHandle });
  const liveState = await page.waitForState(
    "live reading-script update",
    "#spa-text",
    spaKatakanaExpected,
  );
  assert.deepEqual(liveState.pairs, spaKatakanaExpected, "live katakana readings");
  assert.equal(liveState.baseText, spacedText, "live update base text");
  assert.equal(liveState.nestedRubyCount, 0, "live update nested ruby");
  await page.waitFor(
    "hover-only class after options change",
    `return document.documentElement.classList.contains("ygana-hover-only");`,
    (value) => value === true,
  );
  const contentThemeVars = await client.execute(`
    return {
      tooltipBackground: document.documentElement.style.getPropertyValue("--ygana-tooltip-background"),
      furiganaBackground: document.documentElement.style.getPropertyValue("--ygana-furigana-background"),
      readingSize: document.documentElement.style.getPropertyValue("--ygana-reading-size"),
      readingWeight: document.documentElement.style.getPropertyValue("--ygana-reading-weight"),
      readingPadding: document.documentElement.style.getPropertyValue("--ygana-reading-padding-inline"),
      readingRadius: document.documentElement.style.getPropertyValue("--ygana-reading-radius"),
      readingClearance: document.documentElement.style.getPropertyValue("--ygana-reading-clearance"),
    };
  `);
  assert.equal(contentThemeVars.tooltipBackground, "#10201e", "open page tooltip dark theme");
  assert.equal(contentThemeVars.furiganaBackground, "#000", "open page dark furigana backing");
  assert.equal(contentThemeVars.readingSize, "0.72em", "open page large reading size");
  assert.equal(contentThemeVars.readingWeight, "700", "open page large reading weight");
  assert.equal(contentThemeVars.readingPadding, "0.30em", "open page large reading padding");
  assert.equal(contentThemeVars.readingRadius, "4px", "open page large reading radius");
  assert.equal(contentThemeVars.readingClearance, "0.85em", "open page large reading clearance");
  const contentReadingStyle = await client.execute(`
    const rt = document.querySelector("#spa-text ruby.ygana-ruby rt");
    if (!rt) return null;
    const style = getComputedStyle(rt);
    return {
      writingMode: style.writingMode,
      fontSize: parseFloat(style.fontSize),
      fontWeight: style.fontWeight,
      paddingLeft: parseFloat(style.paddingLeft),
      paddingRight: parseFloat(style.paddingRight),
      paddingTop: parseFloat(style.paddingTop),
      paddingBottom: parseFloat(style.paddingBottom),
      borderRadius: style.borderRadius,
      marginBottom: parseFloat(style.marginBottom),
      marginLeft: parseFloat(style.marginLeft),
      marginRight: parseFloat(style.marginRight),
      marginTop: parseFloat(style.marginTop),
    };
  `);
  assert.ok(contentReadingStyle, "open page large reading style target");
  assert.equal(contentReadingStyle.writingMode, "horizontal-tb", "large reading writing mode");
  assert.ok(
    near(contentReadingStyle.fontSize, 11.52),
    `large reading font size: ${contentReadingStyle.fontSize}`,
  );
  assert.equal(contentReadingStyle.fontWeight, "700", "large reading computed weight");
  assert.ok(
    near(contentReadingStyle.paddingLeft, 3.456),
    `large reading computed padding: ${contentReadingStyle.paddingLeft}`,
  );
  assert.ok(near(contentReadingStyle.paddingTop, 0), "large reading padding top");
  assert.ok(near(contentReadingStyle.paddingBottom, 0), "large reading padding bottom");
  assert.ok(near(contentReadingStyle.paddingRight, 3.456), "large reading padding right");
  assert.equal(contentReadingStyle.borderRadius, "4px", "large reading computed radius");
  assert.ok(
    near(contentReadingStyle.marginBottom, 9.792),
    `large reading computed clearance: ${contentReadingStyle.marginBottom}`,
  );
  assert.ok(near(contentReadingStyle.marginLeft, 0), "large reading margin left");
  assert.ok(near(contentReadingStyle.marginRight, 0), "large reading margin right");
  assert.ok(near(contentReadingStyle.marginTop, 0), "large reading margin top");
  const hoverOnlyState = await client.execute(`
    const ruby = document.querySelector("#spa-text ruby.ygana-ruby");
    const rt = ruby?.querySelector("rt");
    return ruby && rt
      ? {
          visibility: getComputedStyle(rt).visibility,
          tabindex: ruby.getAttribute("tabindex"),
          color: getComputedStyle(rt).color,
          background: getComputedStyle(rt).backgroundColor,
        }
      : null;
  `);
  assert.deepEqual(
    hoverOnlyState,
    {
      visibility: "hidden",
      tabindex: "0",
      color: "rgb(156, 202, 255)",
      background: "rgb(0, 0, 0)",
    },
    "hover-only hides readings, keeps Ygana rubies focusable, and applies dark defaults",
  );
  const hoverOnlyFocused = await client.execute(`
    const ruby = document.querySelector("#spa-text ruby.ygana-ruby");
    if (!ruby) return false;
    ruby.focus();
    return document.activeElement === ruby;
  `);
  assert.equal(hoverOnlyFocused, true, "hover-only ruby receives focus");
  const hoverOnlyTooltip = await page.waitFor(
    "hover-only focus tooltip",
    `
      const ruby = document.querySelector("#spa-text ruby.ygana-ruby");
      const rt = ruby?.querySelector("rt");
      const tooltip = document.querySelector(".ygana-dictionary-tooltip");
      if (!ruby || !rt || !tooltip || tooltip.hidden) return null;
      return {
        visibility: getComputedStyle(rt).visibility,
        entries: [...tooltip.querySelectorAll(".ygana-dictionary-entry")].map((entry) => entry.getAttribute("data-kanji")),
        text: tooltip.textContent ?? "",
      };
    `,
    (value) => value !== null,
  );
  assert.equal(hoverOnlyTooltip.visibility, "visible", "focused hover-only reading visible");
  assert.deepEqual(hoverOnlyTooltip.entries, ["新"], "focused tooltip entry");
  assert.ok(hoverOnlyTooltip.text.includes("シン"), "tooltip uses katakana readings");
  assert.ok(hoverOnlyTooltip.text.includes("アタラ.シイ"), "tooltip includes katakana kun reading");
  await client.execute(`
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    return true;
  `);
  await page.waitFor(
    "tooltip hidden after Escape in hover-only",
    `const tooltip = document.querySelector(".ygana-dictionary-tooltip"); return tooltip ? tooltip.hidden : null;`,
    (value) => value === true,
  );
  const focusAfterEscape = await client.execute(`
    const ruby = document.querySelector("#spa-text ruby.ygana-ruby");
    const rt = ruby?.querySelector("rt");
    return ruby && rt
      ? {
          active: document.activeElement === ruby,
          visibility: getComputedStyle(rt).visibility,
        }
      : null;
  `);
  assert.deepEqual(
    focusAfterEscape,
    { active: true, visibility: "visible" },
    "Escape hides tooltip without clearing focused reading",
  );
  await client.execute(`document.querySelector("#spa-text ruby.ygana-ruby")?.blur(); return true;`);
  await page.waitFor(
    "reading hidden after blur in hover-only",
    `
      const rt = document.querySelector("#spa-text ruby.ygana-ruby rt");
      return rt ? getComputedStyle(rt).visibility : null;
    `,
    (value) => value === "hidden",
  );
  await client.execute(`
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Shift" }));
    return true;
  `);
  const revealAllState = await page.waitFor(
    "temporary reveal-all shows hidden readings",
    `
      const rt = document.querySelector("#spa-text ruby.ygana-ruby rt");
      return {
        classActive: document.documentElement.classList.contains("ygana-reveal-all"),
        visibility: rt ? getComputedStyle(rt).visibility : null,
      };
    `,
    (value) => value !== null && value.classActive && value.visibility === "visible",
  );
  assert.equal(revealAllState.visibility, "visible", "temporary reveal-all shows readings");
  await client.execute(`
    window.dispatchEvent(new KeyboardEvent("keyup", { key: "Shift" }));
    return true;
  `);
  await page.waitFor(
    "temporary reveal-all hides readings on keyup",
    `
      const rt = document.querySelector("#spa-text ruby.ygana-ruby rt");
      return {
        classActive: document.documentElement.classList.contains("ygana-reveal-all"),
        visibility: rt ? getComputedStyle(rt).visibility : null,
      };
    `,
    (value) => value !== null && !value.classActive && value.visibility === "hidden",
  );
  const liveMarker = await client.execute(`
    return {
      marker: window.__yganaE2eMarker ?? null,
      href: location.href,
    };
  `);
  assert.equal(liveMarker.marker, "alive", "fixture page reloaded during live update");
  assert.equal(liveMarker.href, spaUrl, "fixture page URL during live update");

  await client.navigate(spaUrl);
  const reloadedState = await page.waitForState(
    "persisted katakana after reload",
    "#static",
    staticKatakanaExpected,
  );
  assert.equal(reloadedState.baseText, staticText, "reloaded base text");
  assert.equal(reloadedState.nestedRubyCount, 0, "reloaded nested ruby");
  await page.waitFor(
    "persisted hover-only class after reload",
    `return document.documentElement.classList.contains("ygana-hover-only");`,
    (value) => value === true,
  );
  const reloadedHoverOnly = await client.execute(`
    const ruby = document.querySelector("#static ruby.ygana-ruby");
    const rt = ruby?.querySelector("rt");
    return ruby && rt
      ? {
          visibility: getComputedStyle(rt).visibility,
          tabindex: ruby.getAttribute("tabindex"),
        }
      : null;
  `);
  assert.deepEqual(
    reloadedHoverOnly,
    { visibility: "hidden", tabindex: "0" },
    "hover-only persisted after reload",
  );
  await page.waitFor(
    "reloaded vertical annotations",
    `return document.querySelectorAll("#vertical-rl ruby.ygana-ruby").length > 0;`,
    (value) => value === true,
  );
  const largeVertical = await client.execute(verticalLayoutScript("#vertical-rl"));
  assert.ok(largeVertical, "large vertical annotations available after reload");
  assert.equal(largeVertical.writingMode, "vertical-rl", "large vertical writing mode");
  assert.equal(largeVertical.rubyWritingMode, "vertical-rl", "large vertical ruby writing mode");
  assert.equal(largeVertical.rtWritingMode, "vertical-rl", "large vertical reading writing mode");
  assert.equal(largeVertical.visibility, "hidden", "large vertical hover-only hidden");
  assert.ok(near(largeVertical.fontSize, 11.52), `large vertical size: ${largeVertical.fontSize}`);
  assert.equal(largeVertical.fontWeight, "700", "large vertical weight");
  assert.equal(largeVertical.borderRadius, "4px", "large vertical radius");
  assert.ok(
    near(largeVertical.marginLeft, 9.792),
    `large vertical clearance: ${largeVertical.marginLeft}`,
  );
  assert.ok(near(largeVertical.marginRight, 0), "large vertical margin right");
  assert.ok(
    near(largeVertical.paddingTop, 3.456),
    `large vertical padding top: ${largeVertical.paddingTop}`,
  );
  assert.ok(near(largeVertical.paddingBottom, 3.456), "large vertical padding bottom");
  assert.ok(near(largeVertical.paddingLeft, 0), "large vertical padding left");
  assert.ok(near(largeVertical.paddingRight, 0), "large vertical padding right");
  assert.ok(near(largeVertical.marginTop, 0), "large vertical margin top");
  assert.ok(near(largeVertical.marginBottom, 0), "large vertical margin bottom");
  assert.equal(largeVertical.color, "rgb(156, 202, 255)", "large vertical dark reading color");
  assert.equal(largeVertical.background, "rgb(0, 0, 0)", "large vertical dark reading backing");
  const largeVerticalReading = await client.execute(`
    const rt = document.querySelector("#vertical-rl ruby.ygana-ruby rt");
    return rt ? rt.textContent : null;
  `);
  assert.equal(largeVerticalReading, "キョウ", "large vertical katakana reading");
  const largeVerticalLr = await client.execute(verticalLayoutScript("#vertical-lr"));
  assert.ok(largeVerticalLr, "large vertical-lr annotations available after reload");
  assert.equal(largeVerticalLr.writingMode, "vertical-lr", "large vertical-lr writing mode");
  assert.ok(near(largeVerticalLr.marginRight, 9.792), "large vertical-lr clearance");
  assert.ok(near(largeVerticalLr.paddingTop, 3.456), "large vertical-lr padding top");
  assert.ok(near(largeVerticalLr.paddingLeft, 0), "large vertical-lr padding left");
  assert.ok(near(largeVerticalLr.marginLeft, 0), "large vertical-lr margin left");
  assert.ok(near(largeVerticalLr.marginBottom, 0), "large vertical-lr margin bottom");

  await client.request("WebDriver:SwitchToWindow", { handle: optionsHandle });
  await client.navigate(optionsUrl);
  await page.waitFor(
    "options reflects stored value",
    `
      const hiragana = document.querySelector('input[name="readingScript"][value="hiragana"]');
      const katakana = document.querySelector('input[name="readingScript"][value="katakana"]');
      const large = document.querySelector('input[name="readingStyle"][value="large"]');
      if (!hiragana || !katakana || !large) return null;
      return {
        theme: document.querySelector('input[name="theme"]:checked')?.value ?? null,
        hiragana: hiragana.checked,
        katakana: katakana.checked,
        large: large.checked,
        readingGap: document.querySelector('input[name="readingGap"]:checked')?.value ?? null,
        previewSize: document.getElementById("preview")?.style.getPropertyValue("--ygana-reading-size") ?? null,
        previewClearance: document.getElementById("preview")?.style.getPropertyValue("--ygana-reading-clearance") ?? null,
        hoverOnly: document.getElementById("hover-only")?.checked ?? null,
      };
    `,
    (state) =>
      state !== null &&
      state.theme === "dark" &&
      state.katakana &&
      !state.hiragana &&
      state.large &&
      state.readingGap === "airy" &&
      state.previewSize === "0.72em" &&
      state.previewClearance === "0.85em" &&
      state.hoverOnly === true,
  );
  const reloadedStoredAppearance = await client.execute(`
    return browser.storage.local.get("appearance").then((stored) => stored.appearance ?? null);
  `);
  assert.equal(reloadedStoredAppearance?.theme, "dark", "stored theme after reload");
  assert.equal(
    reloadedStoredAppearance?.readingScript,
    "katakana",
    "stored reading script after reload",
  );
  assert.equal(
    reloadedStoredAppearance?.readingStyle,
    "large",
    "stored reading style after reload",
  );
  assert.equal(reloadedStoredAppearance?.hoverOnly, true, "stored hover-only mode after reload");
  assert.equal(reloadedStoredAppearance?.readingGap, "airy", "stored furigana gap after reload");

  await client.request("WebDriver:SwitchToWindow", { handle: fixtureHandle });
  await client.execute(`window.__yganaE2eMarker = "alive"; return true;`);

  const secondWindow = await client.request("WebDriver:NewWindow", {
    type: "tab",
    focus: true,
  });
  const secondHandle = secondWindow.handle ?? secondWindow.value?.handle;
  if (!secondHandle) throw new Error("Could not create the second same-host tab");
  await client.request("WebDriver:SwitchToWindow", { handle: secondHandle });
  await client.navigate(fixtureUrl);
  await page.waitFor(
    "second same-host tab annotated",
    `return document.querySelectorAll("#static ruby.ygana-ruby").length;`,
    (count) => typeof count === "number" && count > 0,
  );
  await client.execute(`window.__yganaSecondMarker = "alive"; return true;`);

  await client.request("WebDriver:SwitchToWindow", { handle: optionsHandle });
  const handlesBeforePopup = await client.request("WebDriver:GetWindowHandles");
  await client.execute(`
    return (async () => {
      const tabs = await browser.tabs.query({});
      const fixture = tabs.find((tab) => tab.url === ${JSON.stringify(spaUrl)});
      if (!fixture?.id) throw new Error("Could not find the fixture tab");
      await browser.tabs.update(fixture.id, { active: true });
      const popup = await browser.tabs.create({
        url: browser.runtime.getURL("popup.html"),
        active: false,
      });
      const deadline = Date.now() + 10000;
      while (Date.now() < deadline) {
        const current = await browser.tabs.get(popup.id);
        if (current.status === "complete") break;
        await new Promise((resolve) => setTimeout(resolve, 50));
      }
      await new Promise((resolve) => setTimeout(resolve, 500));
      return popup.id;
    })();
  `);
  const handlesAfterPopup = await client.request("WebDriver:GetWindowHandles");
  const popupHandle = handlesAfterPopup.find((handle) => !handlesBeforePopup.includes(handle));
  if (!popupHandle) throw new Error("Could not find the background popup tab");
  await client.request("WebDriver:SwitchToWindow", { handle: popupHandle });
  const popupInitial = await page.waitFor(
    "popup initial state",
    `
      const tabs = [...document.querySelectorAll('[role="tab"]')].map((tab) => tab.dataset.tab);
      const host = document.getElementById("site-host")?.textContent ?? "";
      const controls = document.getElementById("site-controls");
      const error = document.getElementById("site-error");
      const unsupported = document.getElementById("site-unsupported");
      const siteRow = document.getElementById("site-row");
      const tablist = document.querySelector('[role="tablist"]');
      return {
        tabs,
        selected: document.querySelector('[role="tab"][aria-selected="true"]')?.dataset.tab ?? null,
        siteBeforeTabs: Boolean(
          siteRow &&
            tablist &&
            siteRow.compareDocumentPosition(tablist) & Node.DOCUMENT_POSITION_FOLLOWING,
        ),
        siteRowHidden: siteRow?.hidden ?? null,
        host,
        optionsLabel: document.getElementById("open-options")?.textContent ?? null,
        form: Boolean(document.getElementById("appearance-form")),
        themeInputs: document.querySelectorAll('#appearance-form input[name="theme"]').length,
        scriptInputs: document.querySelectorAll('#appearance-form input[name="readingScript"]').length,
        kanjiInputs: document.querySelectorAll('#appearance-form input[name="showIndividualKanji"]').length,
        colorInputs: document.querySelectorAll('#appearance-form input[type="color"]').length,
        resetButton: Boolean(document.getElementById("reset-defaults")),
        hoverOnly: document.getElementById("hover-only")?.checked ?? null,
        readingStyleLarge: document.querySelector('input[name="readingStyle"][value="large"]')?.checked ?? null,
        previewSize: document.getElementById("preview")?.style.getPropertyValue("--ygana-reading-size") ?? null,
        previewTheme: document.getElementById("preview")?.dataset.theme ?? null,
        moreSettingsLabel: document.getElementById("more-appearance-settings")?.textContent ?? null,
        controlsHidden: controls?.hidden ?? null,
        checkbox: document.getElementById("site-enabled")?.checked ?? null,
        checkboxDisabled: document.getElementById("site-enabled")?.disabled ?? null,
        errorHidden: error?.hidden ?? null,
        unsupportedHidden: unsupported?.hidden ?? null,
      };
    `,
    (state) =>
      state !== null &&
      state.tabs.length === 2 &&
      state.tabs[0] === "reading" &&
      state.tabs[1] === "vocabulary" &&
      state.selected === "reading" &&
      state.siteBeforeTabs &&
      state.optionsLabel === "Options" &&
      state.form &&
      state.hoverOnly === true &&
      state.readingStyleLarge === true &&
      state.previewSize === "0.72em" &&
      state.previewTheme === "dark" &&
      state.host === "127.0.0.1" &&
      state.controlsHidden === false &&
      state.checkbox === true &&
      state.checkboxDisabled === false &&
      state.errorHidden === true &&
      state.unsupportedHidden === true,
  );
  assert.deepEqual(popupInitial.tabs, ["reading", "vocabulary"], "popup tabs");
  assert.equal(popupInitial.siteBeforeTabs, true, "site row above popup tabs");
  assert.equal(popupInitial.siteRowHidden, false, "site row visible");
  assert.equal(popupInitial.host, "127.0.0.1", "popup active hostname");
  assert.equal(popupInitial.optionsLabel, "Options", "popup options link label");
  assert.equal(popupInitial.checkbox, true, "popup reflects enabled site");
  assert.equal(popupInitial.hoverOnly, true, "popup reflects stored hover-only mode");
  assert.equal(popupInitial.readingStyleLarge, true, "popup reflects stored reading style");
  assert.equal(popupInitial.previewSize, "0.72em", "popup preview reading size");
  assert.equal(popupInitial.previewTheme, "dark", "popup preview reflects stored dark theme");
  assert.equal(
    popupInitial.moreSettingsLabel,
    "More appearance settings",
    "popup more settings link",
  );
  assert.equal(popupInitial.themeInputs, 0, "popup omits theme controls");
  assert.equal(popupInitial.scriptInputs, 0, "popup omits reading script controls");
  assert.equal(popupInitial.kanjiInputs, 0, "popup omits individual kanji controls");
  assert.equal(popupInitial.colorInputs, 0, "popup omits color controls");
  assert.equal(popupInitial.resetButton, false, "popup omits reset appearance control");

  const popupTabs = await client.execute(`
    document.getElementById("tab-vocabulary").click();
    const afterVocabulary = {
      selected: document.querySelector('[role="tab"][aria-selected="true"]')?.dataset.tab ?? null,
      readingHidden: document.getElementById("panel-reading")?.hidden ?? null,
      vocabularyHidden: document.getElementById("panel-vocabulary")?.hidden ?? null,
      vocabularyText: document.getElementById("panel-vocabulary")?.textContent ?? "",
      surface: document.querySelector("#panel-vocabulary #flashcards-root")?.dataset.surface ?? null,
      managerButton: document.getElementById("open-flashcards-manager")?.textContent ?? null,
      controls: document.querySelectorAll("#panel-vocabulary input, #panel-vocabulary button").length,
      siteControlsHidden: document.getElementById("site-controls")?.hidden ?? null,
      host: document.getElementById("site-host")?.textContent ?? "",
    };
    document.getElementById("tab-reading").click();
    const afterReading = {
      selected: document.querySelector('[role="tab"][aria-selected="true"]')?.dataset.tab ?? null,
      readingHidden: document.getElementById("panel-reading")?.hidden ?? null,
      vocabularyHidden: document.getElementById("panel-vocabulary")?.hidden ?? null,
      hoverOnly: document.getElementById("hover-only")?.checked ?? null,
      readingStyleLarge: document.querySelector('input[name="readingStyle"][value="large"]')?.checked ?? null,
      previewSize: document.getElementById("preview")?.style.getPropertyValue("--ygana-reading-size") ?? null,
      previewTheme: document.getElementById("preview")?.dataset.theme ?? null,
      siteControlsHidden: document.getElementById("site-controls")?.hidden ?? null,
      host: document.getElementById("site-host")?.textContent ?? "",
    };
    return { afterVocabulary, afterReading };
  `);
  assert.equal(popupTabs.afterVocabulary.selected, "vocabulary", "popup vocabulary tab");
  assert.equal(popupTabs.afterVocabulary.readingHidden, true, "reading panel hidden");
  assert.equal(popupTabs.afterVocabulary.vocabularyHidden, false, "vocabulary panel shown");
  assert.equal(popupTabs.afterVocabulary.surface, "quick", "popup vocabulary quick surface");
  assert.equal(
    popupTabs.afterVocabulary.managerButton,
    "Open vocabulary manager",
    "popup vocabulary manager button",
  );
  assert.ok(
    !popupTabs.afterVocabulary.vocabularyText.includes("planned for Ygana"),
    "popup vocabulary placeholder removed",
  );
  assert.ok(popupTabs.afterVocabulary.controls > 0, "popup vocabulary renders controls");
  assert.equal(
    popupTabs.afterVocabulary.siteControlsHidden,
    false,
    "site row stays visible on vocabulary tab",
  );
  assert.equal(popupTabs.afterVocabulary.host, "127.0.0.1", "site host stays on vocabulary tab");
  assert.deepEqual(
    popupTabs.afterReading,
    {
      selected: "reading",
      readingHidden: false,
      vocabularyHidden: true,
      hoverOnly: true,
      readingStyleLarge: true,
      previewSize: "0.72em",
      previewTheme: "dark",
      siteControlsHidden: false,
      host: "127.0.0.1",
    },
    "popup reading tab",
  );

  await client.execute(`
    const checkbox = document.getElementById("site-enabled");
    checkbox.checked = false;
    checkbox.dispatchEvent(new Event("change", { bubbles: true }));
    return true;
  `);
  await page.waitFor(
    "popup saved site off",
    `
      return {
        status: document.getElementById("site-status")?.textContent ?? "",
        checked: document.getElementById("site-enabled")?.checked ?? null,
        disabled: document.getElementById("site-enabled")?.disabled ?? null,
      };
    `,
    (state) =>
      state !== null &&
      state.status === "Off for this site" &&
      state.checked === false &&
      state.disabled === false,
  );

  await client.request("WebDriver:SwitchToWindow", { handle: fixtureHandle });
  await page.waitFor(
    "fixture tab annotations removed live",
    `
      return {
        rubies: document.querySelectorAll("ruby.ygana-ruby").length,
        marker: window.__yganaE2eMarker ?? null,
      };
    `,
    (state) => state !== null && state.rubies === 0 && state.marker === "alive",
  );
  await client.request("WebDriver:SwitchToWindow", { handle: secondHandle });
  await page.waitFor(
    "second same-host tab annotations removed live",
    `
      return {
        rubies: document.querySelectorAll("ruby.ygana-ruby").length,
        marker: window.__yganaSecondMarker ?? null,
      };
    `,
    (state) => state !== null && state.rubies === 0 && state.marker === "alive",
  );

  await client.request("WebDriver:SwitchToWindow", { handle: popupHandle });
  const siteOffAction = await client.execute(`
    return (async () => {
      const tabs = await browser.tabs.query({});
      const hostTabs = tabs.filter((tab) => {
        try {
          return new URL(tab.url).hostname === "127.0.0.1";
        } catch {
          return false;
        }
      });
      const actions = [];
      for (const tab of hostTabs) {
        if (tab.id === undefined) continue;
        actions.push({
          badge: await browser.action.getBadgeText({ tabId: tab.id }),
          title: await browser.action.getTitle({ tabId: tab.id }),
        });
      }
      const stored = await browser.storage.local.get("siteOverrides");
      return { actions, overrides: stored.siteOverrides ?? null };
    })();
  `);
  assert.equal(siteOffAction.overrides?.["127.0.0.1"], false, "stored site off");
  assert.equal(siteOffAction.actions.length, 2, "same-host tab action count");
  for (const action of siteOffAction.actions) {
    assert.equal(action.badge, "OFF", "off badge on same-host tabs");
    assert.equal(action.title, "Ygana is OFF for 127.0.0.1", "off title on same-host tabs");
  }

  await client.execute(`
    const checkbox = document.getElementById("site-enabled");
    checkbox.checked = true;
    checkbox.dispatchEvent(new Event("change", { bubbles: true }));
    return true;
  `);
  await page.waitFor(
    "popup saved site on",
    `
      return {
        status: document.getElementById("site-status")?.textContent ?? "",
        checked: document.getElementById("site-enabled")?.checked ?? null,
        disabled: document.getElementById("site-enabled")?.disabled ?? null,
      };
    `,
    (state) =>
      state !== null &&
      state.status === "On for this site" &&
      state.checked === true &&
      state.disabled === false,
  );

  await client.request("WebDriver:SwitchToWindow", { handle: fixtureHandle });
  await page.waitFor(
    "fixture tab reannotated live",
    `
      return {
        rubies: document.querySelectorAll("ruby.ygana-ruby").length,
        marker: window.__yganaE2eMarker ?? null,
      };
    `,
    (state) => state !== null && state.rubies > 0 && state.marker === "alive",
  );
  await client.request("WebDriver:SwitchToWindow", { handle: secondHandle });
  await page.waitFor(
    "second same-host tab reannotated live",
    `
      return {
        rubies: document.querySelectorAll("ruby.ygana-ruby").length,
        marker: window.__yganaSecondMarker ?? null,
      };
    `,
    (state) => state !== null && state.rubies > 0 && state.marker === "alive",
  );

  await client.request("WebDriver:SwitchToWindow", { handle: popupHandle });
  const siteOnAction = await client.execute(`
    return (async () => {
      const tabs = await browser.tabs.query({});
      const hostTabs = tabs.filter((tab) => {
        try {
          return new URL(tab.url).hostname === "127.0.0.1";
        } catch {
          return false;
        }
      });
      const actions = [];
      for (const tab of hostTabs) {
        if (tab.id === undefined) continue;
        actions.push({
          badge: await browser.action.getBadgeText({ tabId: tab.id }),
          title: await browser.action.getTitle({ tabId: tab.id }),
        });
      }
      const stored = await browser.storage.local.get("siteOverrides");
      return { actions, overrides: stored.siteOverrides ?? null };
    })();
  `);
  assert.equal(siteOnAction.overrides?.["127.0.0.1"], true, "stored site on");
  assert.equal(siteOnAction.actions.length, 2, "same-host tab action count after on");
  for (const action of siteOnAction.actions) {
    assert.equal(action.badge, "ON", "on badge on same-host tabs");
    assert.equal(action.title, "Ygana is ON for 127.0.0.1", "on title on same-host tabs");
  }

  await client.execute(`
    return browser.storage.local.remove("vocabulary").then(() => true);
  `);
  await client.request("WebDriver:SwitchToWindow", { handle: fixtureHandle });
  const pointerStart = await client.execute(`
    window.scrollTo(0, 0);
    const ruby = document.querySelector("#static ruby.ygana-ruby");
    if (!ruby) return null;
    const rect = ruby.getBoundingClientRect();
    return { x: Math.round(rect.left + rect.width / 2), y: Math.round(rect.top + rect.height / 2) };
  `);
  assert.ok(pointerStart, "vocabulary fixture ruby geometry");
  const pointerActions = (actions) => [
    {
      type: "pointer",
      id: "ygana-mouse",
      parameters: { pointerType: "mouse" },
      actions,
    },
  ];
  await client.request("WebDriver:PerformActions", {
    actions: pointerActions([
      {
        type: "pointerMove",
        duration: 0,
        origin: "viewport",
        x: pointerStart.x,
        y: pointerStart.y,
      },
    ]),
  });
  const tooltipSave = await page.waitFor(
    "tooltip save action",
    `
      const tooltip = document.querySelector(".ygana-dictionary-tooltip");
      const save = tooltip?.querySelector(".ygana-dictionary-save");
      if (!tooltip || tooltip.hidden || !save) return null;
      const saveRect = save.getBoundingClientRect();
      const tooltipRect = tooltip.getBoundingClientRect();
      const style = getComputedStyle(tooltip);
      return {
        text: save.textContent ?? "",
        left: parseFloat(style.left),
        top: parseFloat(style.top),
        bottomGap: Math.round(innerHeight - tooltipRect.bottom),
        rightGap: Math.round(innerWidth - tooltipRect.right),
        viewportWidth: innerWidth,
        viewportHeight: innerHeight,
        tooltipText: tooltip.textContent ?? "",
        tooltipPointerEvents: getComputedStyle(tooltip).pointerEvents,
        savePointerEvents: getComputedStyle(save).pointerEvents,
        saveX: Math.round(saveRect.left + saveRect.width / 2),
        saveY: Math.round(saveRect.top + saveRect.height / 2),
      };
    `,
    (value) => value !== null && value.text === "Save" && value.saveX > 0 && value.saveY > 0,
  );
  assert.ok(tooltipSave.tooltipText.includes("今日"), "tooltip shows hovered word before save");
  assert.ok(near(tooltipSave.left, 8), `pinned tooltip left: ${tooltipSave.left}`);
  assert.ok(
    near(tooltipSave.bottomGap, 8, 1),
    `pinned tooltip bottom gap: ${tooltipSave.bottomGap}`,
  );
  assert.ok(tooltipSave.left >= 0 && tooltipSave.top >= 0, "pinned tooltip stays in viewport");
  assert.equal(tooltipSave.tooltipPointerEvents, "none", "tooltip background stays click-through");
  assert.equal(tooltipSave.savePointerEvents, "auto", "tooltip Save button is interactive");
  const midpoint = {
    x: Math.round((pointerStart.x + tooltipSave.saveX) / 2),
    y: Math.round((pointerStart.y + tooltipSave.saveY) / 2),
  };
  await client.request("WebDriver:PerformActions", {
    actions: pointerActions([
      { type: "pointerMove", duration: 0, origin: "viewport", x: midpoint.x, y: midpoint.y },
    ]),
  });
  await delay(50);
  const afterPointerMidpoint = await client.execute(`
    const tooltip = document.querySelector(".ygana-dictionary-tooltip");
    return { connected: Boolean(tooltip?.isConnected), hidden: tooltip?.hidden ?? true };
  `);
  assert.equal(
    afterPointerMidpoint.hidden,
    false,
    "tooltip stays open while pointer crosses toward Save",
  );
  await client.request("WebDriver:PerformActions", {
    actions: pointerActions([
      {
        type: "pointerMove",
        duration: 0,
        origin: "viewport",
        x: tooltipSave.saveX,
        y: tooltipSave.saveY,
      },
    ]),
  });
  await delay(50);
  const atSaveButton = await client.execute(`
    const tooltip = document.querySelector(".ygana-dictionary-tooltip");
    return { connected: Boolean(tooltip?.isConnected), hidden: tooltip?.hidden ?? true };
  `);
  assert.equal(atSaveButton.hidden, false, "tooltip stays open at Save button with real pointer");
  await client.request("WebDriver:PerformActions", {
    actions: pointerActions([
      { type: "pointerDown", button: 0 },
      { type: "pointerUp", button: 0 },
    ]),
  });
  await page.waitFor(
    "tooltip saved state after real pointer click",
    `const save = document.querySelector(".ygana-dictionary-tooltip .ygana-dictionary-save"); return save?.textContent ?? null;`,
    (value) => value === "Saved",
  );
  const vocabFocused = await client.execute(`
    const rubies = [...document.querySelectorAll("#static ruby.ygana-ruby")];
    const ruby = rubies[1];
    if (!ruby) return false;
    ruby.focus();
    return document.activeElement === ruby;
  `);
  assert.equal(vocabFocused, true, "second vocabulary ruby receives focus");
  await page.waitFor(
    "second tooltip save action",
    `
      const tooltip = document.querySelector(".ygana-dictionary-tooltip");
      const save = tooltip?.querySelector(".ygana-dictionary-save");
      if (!tooltip || tooltip.hidden || !save) return null;
      return { word: tooltip.querySelector(".ygana-dictionary-word")?.getAttribute("data-word") ?? "", text: save.textContent ?? "" };
    `,
    (value) => value !== null && value.word === "天気" && value.text === "Save",
  );
  await client.execute(`
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "s", bubbles: true }));
    return true;
  `);
  await page.waitFor(
    "second word saved with S key",
    `const save = document.querySelector(".ygana-dictionary-tooltip .ygana-dictionary-save"); return save?.textContent ?? null;`,
    (value) => value === "Saved",
  );
  await client.execute(`document.querySelector(".ygana-dictionary-save")?.click(); return true;`);
  const duplicatePrompt = await page.waitFor(
    "tooltip duplicate prompt",
    `
      const tooltip = document.querySelector(".ygana-dictionary-tooltip");
      const prompt = document.querySelector(".ygana-dictionary-duplicate");
      if (!tooltip || !prompt) return null;
      const tooltipRect = tooltip.getBoundingClientRect();
      const style = getComputedStyle(tooltip);
      return {
        text: prompt.textContent ?? "",
        decisions: [...prompt.querySelectorAll(".ygana-dictionary-duplicate-button")].map((button) => button.textContent ?? ""),
        left: parseFloat(style.left),
        top: parseFloat(style.top),
        bottomGap: Math.round(innerHeight - tooltipRect.bottom),
      };
    `,
    (value) => value !== null && value.decisions.includes("Keep existing"),
  );
  assert.ok(
    near(duplicatePrompt.left, 8),
    `duplicate prompt tooltip left: ${duplicatePrompt.left}`,
  );
  assert.ok(
    near(duplicatePrompt.bottomGap, 8, 1),
    `duplicate prompt pinned bottom gap: ${duplicatePrompt.bottomGap}`,
  );
  assert.ok(duplicatePrompt.top >= 0, "duplicate prompt tooltip stays in viewport");
  assert.ok(duplicatePrompt.text.includes("Existing"), "duplicate prompt shows existing context");
  assert.ok(duplicatePrompt.text.includes("Incoming"), "duplicate prompt shows incoming context");
  assert.deepEqual(
    duplicatePrompt.decisions,
    ["Keep existing", "Replace", "Cancel"],
    "duplicate prompt decisions",
  );
  await client.execute(`
    const keep = [...document.querySelectorAll(".ygana-dictionary-duplicate-button")].find(
      (button) => button.textContent === "Keep existing",
    );
    keep?.click();
    return true;
  `);
  await page.waitFor(
    "duplicate prompt resolved with keep existing",
    `
      const tooltip = document.querySelector(".ygana-dictionary-tooltip");
      const prompt = tooltip?.querySelector(".ygana-dictionary-duplicate");
      const save = tooltip?.querySelector(".ygana-dictionary-save");
      return { prompt: Boolean(prompt), save: save?.textContent ?? null };
    `,
    (value) => value.prompt === false && value.save === "Saved",
  );
  await client.execute(`document.querySelector("#static ruby.ygana-ruby")?.blur(); return true;`);

  await client.request("WebDriver:SwitchToWindow", { handle: popupHandle });
  const storedVocabulary = await client.execute(`
    return browser.storage.local.get("vocabulary").then((stored) => stored.vocabulary ?? null);
  `);
  assert.equal(storedVocabulary?.version, 1, "stored vocabulary version");
  assert.equal(storedVocabulary?.history?.length, 2, "stored lookup history count");
  assert.deepEqual(
    storedVocabulary?.history?.map((entry) => entry.word).sort(),
    ["今日", "天気"].sort(),
    "stored lookup history words",
  );
  assert.equal(storedVocabulary?.saved?.length, 2, "stored saved words count");
  assert.deepEqual(
    storedVocabulary?.saved?.map((entry) => entry.word).sort(),
    ["今日", "天気"].sort(),
    "stored saved words",
  );
  const todaySaved = storedVocabulary.saved.find((entry) => entry.word === "今日");
  const weatherSaved = storedVocabulary.saved.find((entry) => entry.word === "天気");
  assert.ok(todaySaved && weatherSaved, "saved entries exist for both words");
  for (const entry of storedVocabulary.saved) {
    assert.ok(entry.reading.length > 0, `saved reading for ${entry.word}`);
    assert.ok(entry.meanings.length > 0, `saved meanings for ${entry.word}`);
    assert.ok(entry.sentence.includes(entry.word), `saved context sentence for ${entry.word}`);
    assert.equal(entry.sourceTitle, "Ygana test page", `saved source title for ${entry.word}`);
    assert.equal(entry.sourceUrl, spaUrl, `saved source URL for ${entry.word}`);
    assert.match(
      entry.encounterDate,
      /^\d{4}-\d{2}-\d{2}$/,
      `saved encounter date for ${entry.word}`,
    );
  }
  const dayListId = `day:${todaySaved.encounterDate}`;
  const dayList = storedVocabulary.lists.find((list) => list.id === dayListId);
  assert.ok(dayList, "automatic day list created");
  assert.equal(dayList.kind, "day", "automatic list kind");
  assert.equal(dayList.name, todaySaved.encounterDate, "automatic day list name");
  assert.deepEqual(
    [...dayList.keys].sort(),
    [
      `${todaySaved.word}\u0000${todaySaved.reading}`,
      `${weatherSaved.word}\u0000${weatherSaved.reading}`,
    ].sort(),
    "automatic day list membership",
  );

  const popupQuick = await page.waitFor(
    "popup quick vocabulary state",
    `
      document.getElementById("tab-vocabulary")?.click();
      const root = document.getElementById("flashcards-root");
      if (!root) return null;
      return {
        surface: root.dataset.surface ?? null,
        heading: root.querySelector(".fc-quick-head h2")?.textContent ?? null,
        managerButton: document.getElementById("open-flashcards-manager")?.textContent ?? null,
        historyCount: root.querySelectorAll(".fc-history-item").length,
        savedBadges: root.querySelectorAll(".fc-saved-badge").length,
        controls: root.querySelectorAll("button, input, select").length,
        clearButton: Boolean(root.querySelector("#fc-clear-history")),
        exportButton: Boolean(root.querySelector("#fc-export-button")),
      };
    `,
    (value) =>
      value !== null &&
      value.surface === "quick" &&
      value.heading === "Vocabulary" &&
      value.managerButton === "Open vocabulary manager" &&
      value.historyCount === 2 &&
      value.savedBadges === 2 &&
      value.controls > 0,
  );
  assert.equal(popupQuick.clearButton, false, "quick surface omits clear history");
  assert.equal(popupQuick.exportButton, false, "quick surface omits Anki export");
  const handlesBeforeManager = await client.request("WebDriver:GetWindowHandles");
  await client.execute(`document.getElementById("open-flashcards-manager")?.click(); return true;`);
  let managerHandle = null;
  const managerDeadline = Date.now() + 15000;
  while (Date.now() < managerDeadline) {
    const handles = await client.request("WebDriver:GetWindowHandles");
    managerHandle = handles.find((handle) => !handlesBeforeManager.includes(handle));
    if (managerHandle) break;
    await delay(100);
  }
  if (!managerHandle) throw new Error("Open vocabulary manager did not open a tab");
  await client.request("WebDriver:SwitchToWindow", { handle: managerHandle });
  const managerInitial = await page.waitFor(
    "full vocabulary manager loaded",
    `
      const root = document.getElementById("flashcards-root");
      const saved = [...document.querySelectorAll(".fc-saved-item")].map((item) => ({
        word: item.dataset.word ?? "",
        reading: item.dataset.reading ?? "",
      }));
      return {
        href: location.href,
        title: document.title,
        heading: document.querySelector(".fc-manager-header h1")?.textContent ?? null,
        surface: root?.dataset.surface ?? null,
        theme: document.documentElement.dataset.theme ?? null,
        saved,
        savedCount: saved.length,
        historyCount: document.querySelectorAll(".fc-history-item").length,
        historyDays: document.querySelectorAll(".fc-history-day").length,
      };
    `,
    (value) =>
      value !== null &&
      value.surface === "manager" &&
      value.savedCount === 2 &&
      value.historyCount === 2,
  );
  assert.ok(managerInitial.href.endsWith("/flashcards.html"), "full manager page URL");
  assert.equal(managerInitial.title, "Ygana Vocabulary", "full manager document title");
  assert.equal(managerInitial.heading, "Ygana Vocabulary", "full manager heading");
  assert.equal(managerInitial.theme, "dark", "full manager uses stored theme");
  assert.equal(managerInitial.historyDays, 1, "manager groups history by encounter day");
  await client.execute(`
    const input = document.getElementById("fc-new-list-name");
    if (!input) return false;
    input.value = "JLPT";
    document.getElementById("fc-create-list")?.click();
    return true;
  `);
  const createdListId = await page.waitFor(
    "custom list created",
    `
      const input = [...document.querySelectorAll(".fc-list-row input[data-list-name]")]
        .find((element) => element.value === "JLPT");
      if (!input) return null;
      return input.closest(".fc-list-row")?.getAttribute("data-list") ?? null;
    `,
    (value) => typeof value === "string" && value.startsWith("custom:"),
  );
  const membershipToggled = await client.execute(`
    const card = [...document.querySelectorAll(".fc-saved-item")].find(
      (item) => item.dataset.word === "今日",
    );
    const input = [...(card?.querySelectorAll("input[data-membership]") ?? [])]
      .find((element) => element.dataset.membership === ${JSON.stringify(createdListId)});
    if (!input) return false;
    input.checked = true;
    input.dispatchEvent(new Event("change", { bubbles: true }));
    return true;
  `);
  assert.equal(membershipToggled, true, "saved word membership checkbox available");
  const storedAfterMembership = await page.waitFor(
    "custom list membership persisted",
    `
      return browser.storage.local.get("vocabulary").then((stored) => stored.vocabulary ?? null);
    `,
    (value) =>
      value !== null &&
      value.lists.some((list) => list.id === createdListId && list.keys.length === 1),
  );
  const customList = storedAfterMembership.lists.find((list) => list.id === createdListId);
  assert.deepEqual(customList.keys, [`今日\u0000${todaySaved.reading}`], "custom list key");
  assert.equal(customList.kind, "custom", "custom list kind");
  assert.equal(customList.name, "JLPT", "custom list name");

  await client.execute(`document.getElementById("fc-export-button")?.click(); return true;`);
  const exportedAll = await client.execute(`
    return document.getElementById("fc-export-output")?.value ?? null;
  `);
  assert.ok(typeof exportedAll === "string" && exportedAll.length > 0, "export output populated");
  assert.ok(!exportedAll.startsWith("Word\tReading"), "TSV export has no header");
  const exportLines = exportedAll.split("\n");
  assert.equal(exportLines.length, 2, "TSV export includes one row per saved word");
  for (const line of exportLines) {
    assert.equal(line.split("\t").length, 6, "TSV row has six columns");
  }
  const todayColumns = exportLines.find((line) => line.startsWith("今日\t"))?.split("\t") ?? [];
  assert.equal(todayColumns[0], "今日", "TSV word column");
  assert.equal(todayColumns[1], todaySaved.reading, "TSV reading column");
  assert.equal(todayColumns[2], todaySaved.meanings.join("; "), "TSV meaning column");
  assert.ok(todayColumns[3]?.includes("<b>今日</b>"), "TSV sentence marks target word");
  assert.ok(todayColumns[4]?.includes("Ygana test page"), "TSV source title");
  assert.ok(todayColumns[4]?.includes(spaUrl), "TSV source URL");
  assert.ok(todayColumns[5]?.includes(todaySaved.encounterDate), "TSV tags include day list");
  assert.ok(todayColumns[5]?.includes("JLPT"), "TSV tags include custom list");

  await client.execute(`
    const select = document.getElementById("fc-export-scope");
    if (!select) return false;
    select.value = ${JSON.stringify(createdListId)};
    select.dispatchEvent(new Event("change", { bubbles: true }));
    document.getElementById("fc-export-button")?.click();
    return true;
  `);
  const exportedList = await client.execute(`
    return document.getElementById("fc-export-output")?.value ?? null;
  `);
  assert.equal(exportedList.split("\n").length, 1, "single-list export has only its words");
  assert.ok(exportedList.startsWith("今日\t"), "single-list export contains member word");
  assert.ok(exportedList.includes("JLPT"), "single-list export tags include list name");

  await client.execute(`document.getElementById("fc-clear-history")?.click(); return true;`);
  const clearDialog = await page.waitFor(
    "clear history confirmation dialog",
    `
      const dialog = document.querySelector('.fc-dialog[role="dialog"]');
      return dialog
        ? {
            modal: dialog.getAttribute("aria-modal") ?? null,
            heading: dialog.querySelector("h2")?.textContent ?? null,
            copy: dialog.textContent ?? "",
            focus: document.activeElement?.getAttribute("data-clear-decision") ?? null,
          }
        : null;
    `,
    (value) =>
      value !== null &&
      value.modal === "true" &&
      value.heading === "Clear history?" &&
      value.copy.includes("Clearing removes history only. Saved words and lists are kept.") &&
      value.focus === "cancel",
  );
  assert.equal(clearDialog.modal, "true", "clear history dialog aria-modal");
  await client.execute(
    `document.querySelector('[data-clear-decision="cancel"]')?.click(); return true;`,
  );
  const cancelledClear = await page.waitFor(
    "clear history cancel keeps history",
    `
      return browser.storage.local.get("vocabulary").then((stored) => ({
        history: stored.vocabulary?.history?.length ?? -1,
        saved: stored.vocabulary?.saved?.length ?? -1,
        dialog: Boolean(document.querySelector('.fc-dialog[role="dialog"]')),
        focus: document.activeElement?.id ?? null,
      }));
    `,
    (value) => value !== null && value.history === 2 && value.saved === 2 && value.dialog === false,
  );
  assert.equal(cancelledClear.focus, "fc-clear-history", "clear cancel focus returns to trigger");
  await client.execute(`document.getElementById("fc-clear-history")?.click(); return true;`);
  await page.waitFor(
    "clear history confirmation reopened",
    `
      const dialog = document.querySelector('.fc-dialog[role="dialog"]');
      return dialog ? dialog.querySelector("h2")?.textContent ?? "" : null;
    `,
    (value) => value === "Clear history?",
  );
  await client.execute(
    `document.querySelector('[data-clear-decision="confirm"]')?.click(); return true;`,
  );
  const clearedState = await page.waitFor(
    "history cleared while saved words stay",
    `
      return browser.storage.local.get("vocabulary").then((stored) => {
        const vocabulary = stored.vocabulary ?? null;
        return {
          history: vocabulary?.history?.length ?? -1,
          saved: vocabulary?.saved?.length ?? -1,
          savedItems: document.querySelectorAll(".fc-saved-item").length,
          historyItems: document.querySelectorAll(".fc-history-item").length,
          status: document.querySelector(".fc-status")?.textContent ?? "",
          lists: vocabulary?.lists?.map((list) => ({ id: list.id, keys: list.keys.length })) ?? [],
        };
      });
    `,
    (value) =>
      value !== null &&
      value.history === 0 &&
      value.saved === 2 &&
      value.savedItems === 2 &&
      value.historyItems === 0,
  );
  assert.ok(clearedState.status.includes("History cleared"), "clear history status");
  assert.ok(
    clearedState.lists.some((list) => list.id === createdListId && list.keys === 1),
    "clear history preserves custom list membership",
  );
  assert.ok(
    clearedState.lists.some((list) => list.id === dayListId && list.keys === 2),
    "clear history preserves day list membership",
  );
  await client.request("WebDriver:SwitchToWindow", { handle: popupHandle });
  await client.execute(`
    return (async () => {
      const tabs = await browser.tabs.query({});
      for (const tab of tabs) {
        if (tab.id !== undefined && tab.url && tab.url.endsWith("/flashcards.html")) {
          await browser.tabs.remove(tab.id);
        }
      }
      return true;
    })();
  `);

  await client.execute(`
    return (async () => {
      const tabs = await browser.tabs.query({});
      const options = tabs.find((tab) => tab.url === ${JSON.stringify(optionsUrl)});
      if (options?.id !== undefined) await browser.tabs.remove(options.id);
      return true;
    })();
  `);
  const handlesBeforeOptionsLink = await client.request("WebDriver:GetWindowHandles");
  await client.execute(`document.getElementById("open-options").click(); return true;`);
  let allOptionsHandle = null;
  const optionsDeadline = Date.now() + 15000;
  while (Date.now() < optionsDeadline) {
    const handles = await client.request("WebDriver:GetWindowHandles");
    allOptionsHandle = handles.find((handle) => !handlesBeforeOptionsLink.includes(handle));
    if (allOptionsHandle) break;
    await delay(100);
  }
  if (!allOptionsHandle) throw new Error("Options did not open an options tab");
  await client.request("WebDriver:SwitchToWindow", { handle: allOptionsHandle });
  await page.waitFor(
    "all options opened from popup",
    `
      return {
        path: location.pathname,
        form: Boolean(document.getElementById("appearance-form")),
        siteHidden: document.getElementById("site-appearance-section")?.hidden ?? null,
        siteHost: document.getElementById("site-appearance-host")?.textContent ?? "",
        search: location.search,
      };
    `,
    (state) =>
      state !== null &&
      state.path === "/options.html" &&
      state.form &&
      state.siteHidden === false &&
      state.siteHost === "127.0.0.1" &&
      state.search === "?site=127.0.0.1",
  );
  await page.waitFor(
    "site appearance controls ready",
    `const input = document.getElementById("site-profile-enabled"); return input ? !input.disabled : null;`,
    (value) => value === true,
  );
  const savedProfile = await client.execute(`
    return (async () => {
      const profile = document.getElementById("site-profile-enabled");
      profile.checked = true;
      profile.dispatchEvent(new Event("change", { bubbles: true }));
      for (let attempt = 0; attempt < 100; attempt += 1) {
        const stored = await browser.storage.local.get("siteAppearances");
        const entry = stored.siteAppearances?.["127.0.0.1"];
        if (entry) return entry;
        await new Promise((resolve) => setTimeout(resolve, 50));
      }
      return null;
    })();
  `);
  assert.ok(savedProfile?.lightColor, "site profile saves light color");
  assert.ok(savedProfile?.darkColor, "site profile saves dark color");
  assert.ok(
    savedProfile?.readingScript === "hiragana" || savedProfile?.readingScript === "katakana",
    "site profile saves reading script",
  );
  assert.equal(typeof savedProfile?.hoverOnly, "boolean", "site profile saves hover-only");
}
