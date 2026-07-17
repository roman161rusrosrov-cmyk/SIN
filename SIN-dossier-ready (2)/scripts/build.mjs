import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { dossier } from "../content/character.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SITE = join(ROOT, "site");
const DIST = join(ROOT, "dist");

const escapeHtml = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");

const imagePath = (filename) => `./assets/images/${filename}`;

function picture(image, options = {}) {
  const {
    className = "",
    sizes = "(max-width: 767px) 100vw, 50vw",
    loading = "lazy",
    fetchPriority = "auto",
  } = options;
  const stem = escapeHtml(image.stem);
  return `<picture class="${escapeHtml(className)}">
    <source type="image/webp" srcset="${imagePath(`${stem}-640.webp`)} 640w, ${imagePath(`${stem}-960.webp`)} 960w, ${imagePath(`${stem}-1280.webp`)} 1280w, ${imagePath(`${stem}-1672.webp`)} 1672w" sizes="${escapeHtml(sizes)}">
    <img src="${imagePath(image.original)}" width="1672" height="941" alt="${escapeHtml(image.alt)}" loading="${loading}" fetchpriority="${fetchPriority}" decoding="async">
  </picture>`;
}

function iconSvg(name, gold = false) {
  const paths = {
    shield:
      '<path d="M24 4 40 10v12c0 10-6.2 17.1-16 22C14.2 39.1 8 32 8 22V10l16-6Z"/><path d="m17 24 5 5 10-11"/>',
    helmet:
      '<path d="M9 29V19c0-9 6-15 15-15s15 6 15 15v10"/><path d="M6 29h36v10H6zM14 18h20v11H14z"/>',
    load:
      '<path d="M14 13h20l5 8v21H9V21l5-8Z"/><path d="M18 13V8h12v5M9 27h30M17 27v15M31 27v15"/>',
    inventory:
      '<path d="M7 15h34v26H7zM14 15V9h20v6M12 24h24M12 32h17"/><path d="M34 31v6m-3-3h6"/>',
    tool:
      '<path d="m11 36 23-23M28 9l5-5 11 11-5 5M7 32l9 9-5 3-8-8 4-4Z"/>',
    restricted:
      '<circle cx="24" cy="24" r="19"/><path d="m11 11 26 26M18 17h12v15H18zM21 17v-3a3 3 0 0 1 6 0v3"/>',
    medal:
      '<path d="m15 4 9 15L33 4M24 19v7"/><circle cx="24" cy="35" r="9"/><path d="m24 29 2 4 4 .6-3 3 .7 4.4-3.7-2-3.7 2 .7-4.4-3-3 4-.6 2-4Z"/>',
    beads:
      '<circle cx="24" cy="8" r="3"/><circle cx="15" cy="12" r="3"/><circle cx="9" cy="20" r="3"/><circle cx="11" cy="30" r="3"/><circle cx="19" cy="36" r="3"/><circle cx="29" cy="36" r="3"/><circle cx="37" cy="30" r="3"/><circle cx="39" cy="20" r="3"/><circle cx="33" cy="12" r="3"/><path d="M24 39v6m-4-3h8"/>',
  };
  return `<svg class="equipment-icon${gold ? " equipment-icon--gold" : ""}" viewBox="0 0 48 48" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2">${paths[name] ?? paths.inventory}</svg>`;
}

function renderIntro() {
  return dossier.intro
    .map(
      (item) => `<article class="intro-strike">
        <span class="eyebrow">${escapeHtml(item.code)}</span>
        <h3>${escapeHtml(item.title)}</h3>
        <p>${escapeHtml(item.text)}</p>
      </article>`,
    )
    .join("\n");
}

function renderDossierFields() {
  return dossier.dossierFields
    .map(
      ([term, value]) => `<div class="dossier-field">
        <dt>${escapeHtml(term)}</dt>
        <dd>${escapeHtml(value)}</dd>
      </div>`,
    )
    .join("\n");
}

function renderRoleBranches() {
  return dossier.roleBranches
    .map(
      (label, index) => `<li>
        <span class="role-branch-index">0${index + 1}</span>
        <span>${escapeHtml(label)}</span>
      </li>`,
    )
    .join("\n");
}

function renderAppearance() {
  return dossier.appearance
    .map(
      (item) => `<article class="appearance-card">
        <span class="eyebrow">${escapeHtml(item.code)}</span>
        <h3>${escapeHtml(item.title)}</h3>
        <p>${escapeHtml(item.text)}</p>
        <p class="card-note">${escapeHtml(item.note)}</p>
      </article>`,
    )
    .join("\n");
}

function renderEquipmentFilters() {
  return dossier.equipmentFilters
    .map(
      ([value, label], index) => `<button class="filter-button" type="button" data-filter="${escapeHtml(value)}" aria-pressed="${index === 0 ? "true" : "false"}">${escapeHtml(label)}</button>`,
    )
    .join("\n");
}

function renderEquipment() {
  return dossier.equipment
    .map(
      (item) => `<article class="equipment-card${item.gold ? " equipment-card--gold" : ""}" data-category="${escapeHtml(item.category)}">
        <div class="equipment-card-top">
          <span class="eyebrow">${escapeHtml(item.code)}</span>
          ${iconSvg(item.icon, item.gold)}
        </div>
        <h3>${escapeHtml(item.title)}</h3>
        <p>${escapeHtml(item.summary)}</p>
        <span class="equipment-status">${escapeHtml(item.status)}</span>
      </article>`,
    )
    .join("\n");
}

function renderGallery() {
  return [dossier.images.face, dossier.images.battle]
    .map(
      (image, index) => `<figure class="gallery-item">
        <button class="gallery-button" type="button" data-gallery-index="${index}" data-full="${imagePath(image.original)}" aria-label="Открыть изображение: ${escapeHtml(image.title)}">
          ${picture(image, {
            className: "gallery-picture",
            sizes: "(max-width: 899px) 100vw, 50vw",
          })}
          <span class="gallery-open" aria-hidden="true">УВЕЛИЧИТЬ ↗</span>
        </button>
        <figcaption>
          <span class="eyebrow">SOURCE 0${index + 1} / VERIFIED</span>
          <strong>${escapeHtml(image.title)}</strong>
          <span>${escapeHtml(image.caption)}</span>
        </figcaption>
      </figure>`,
    )
    .join("\n");
}

function renderTimeline() {
  return dossier.timeline
    .map(
      (item) => `<li class="timeline-item">
        <span class="timeline-index">${escapeHtml(item.index)}</span>
        <div>
          <span class="eyebrow">${escapeHtml(item.status)}</span>
          <h3>${escapeHtml(item.title)}</h3>
          <p>${escapeHtml(item.text)}</p>
        </div>
      </li>`,
    )
    .join("\n");
}

function renderAppearanceSwitcher() {
  const face = dossier.images.face;
  const battle = dossier.images.battle;
  const button = (image, active) =>
    `<button type="button" class="config-switch" role="tab" aria-selected="${active}" tabindex="${active ? "0" : "-1"}" data-config="${escapeHtml(image.id)}" data-src="${imagePath(`${image.stem}-1280.webp`)}" data-srcset="${imagePath(`${image.stem}-640.webp`)} 640w, ${imagePath(`${image.stem}-960.webp`)} 960w, ${imagePath(`${image.stem}-1280.webp`)} 1280w, ${imagePath(`${image.stem}-1672.webp`)} 1672w" data-alt="${escapeHtml(image.alt)}" data-caption="${escapeHtml(image.caption)}">${escapeHtml(image.id === "face" ? "Лицо" : "Маска")}</button>`;
  return {
    buttons: `${button(face, true)}${button(battle, false)}`,
    image: `<img id="appearance-image" src="${imagePath(`${face.stem}-1280.webp`)}" srcset="${imagePath(`${face.stem}-640.webp`)} 640w, ${imagePath(`${face.stem}-960.webp`)} 960w, ${imagePath(`${face.stem}-1280.webp`)} 1280w, ${imagePath(`${face.stem}-1672.webp`)} 1672w" sizes="(max-width: 899px) 100vw, 58vw" width="1672" height="941" alt="${escapeHtml(face.alt)}" loading="lazy" decoding="async">`,
    caption: escapeHtml(face.caption),
  };
}

function validateHttpsUrl(value, label) {
  if (!value) return "";
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`${label} must be an absolute URL.`);
  }
  if (url.protocol !== "https:") {
    throw new Error(`${label} must use HTTPS.`);
  }
  return url.href;
}

async function build() {
  const siteUrl = validateHttpsUrl(
    process.env.PUBLIC_SITE_URL?.trim() ||
      "https://roman161rusrosrov-cmyk.github.io/SIN/",
    "PUBLIC_SITE_URL",
  );
  const switcher = renderAppearanceSwitcher();

  const replacements = {
    META_TITLE: escapeHtml(dossier.meta.title),
    META_DESCRIPTION: escapeHtml(dossier.meta.description),
    OG_IMAGE_URL: escapeHtml(
      siteUrl
        ? new URL("assets/images/sin-og.webp", siteUrl).href
        : imagePath("sin-og.webp"),
    ),
    CANONICAL_TAGS: siteUrl
      ? `<link rel="canonical" href="${escapeHtml(siteUrl)}">\n    <meta property="og:url" content="${escapeHtml(siteUrl)}">`
      : "",
    ORGANIZATION_NAME: escapeHtml(dossier.organization.name),
    ARCHIVE_LABEL: escapeHtml(dossier.organization.archiveLabel),
    ORGANIZATION_SUMMARY: escapeHtml(dossier.organization.summary),
    CALLSIGN: escapeHtml(dossier.character.callsign.toUpperCase()),
    DISPLAY_NAME: escapeHtml(dossier.character.displayName),
    HERO_FACTS: dossier.heroFacts
      .map((fact) => `<li>${escapeHtml(fact)}</li>`)
      .join(""),
    HERO_PICTURE: picture(dossier.images.battle, {
      className: "hero-picture",
      sizes: "(max-width: 767px) 100vw, 64vw",
      loading: "eager",
      fetchPriority: "high",
    }),
    INTRO_ITEMS: renderIntro(),
    DOSSIER_PICTURE: picture(dossier.images.face, {
      className: "dossier-picture",
      sizes: "(max-width: 899px) 100vw, 42vw",
    }),
    DOSSIER_FIELDS: renderDossierFields(),
    TRAIT_TAGS: dossier.character.traits
      .map((trait) => `<span class="trait-tag">${escapeHtml(trait)}</span>`)
      .join(""),
    ROLE_BRANCHES: renderRoleBranches(),
    QUOTE: escapeHtml(dossier.quote),
    APPEARANCE_ITEMS: renderAppearance(),
    APPEARANCE_SWITCH_BUTTONS: switcher.buttons,
    APPEARANCE_SWITCH_IMAGE: switcher.image,
    APPEARANCE_SWITCH_CAPTION: switcher.caption,
    EQUIPMENT_FILTERS: renderEquipmentFilters(),
    EQUIPMENT_CARDS: renderEquipment(),
    GALLERY_ITEMS: renderGallery(),
    TIMELINE_ITEMS: renderTimeline(),
    CLASSIFIED_TITLE: escapeHtml(dossier.classified.lockedTitle),
    CLASSIFIED_COPY: escapeHtml(dossier.classified.lockedCopy),
    OBJECT_ID: escapeHtml(dossier.classified.objectId),
    DOCUMENT_CLASS: escapeHtml(dossier.classified.documentClass),
    SUCCESS_COPY: escapeHtml(dossier.classified.successCopy),
    SUCCESS_NOTE: escapeHtml(dossier.classified.successNote),
    BUILD: escapeHtml(dossier.meta.build),
    YEAR: escapeHtml(dossier.meta.year),
  };

  let html = await readFile(join(SITE, "index.template.html"), "utf8");
  for (const [key, value] of Object.entries(replacements)) {
    html = html.replaceAll(`{{${key}}}`, value);
  }
  const unresolved = html.match(/\{\{[A-Z0-9_]+\}\}/g);
  if (unresolved) {
    throw new Error(`Unresolved template values: ${unresolved.join(", ")}`);
  }

  await rm(DIST, { recursive: true, force: true });
  await mkdir(DIST, { recursive: true });
  await cp(SITE, DIST, {
    recursive: true,
    filter(source) {
      const name = relative(SITE, source);
      return name !== "index.template.html";
    },
  });
  await writeFile(join(DIST, "index.html"), html, "utf8");
  console.log(`Built ${relative(ROOT, DIST)} with ${dossier.equipment.length} equipment cards.`);
  console.log("Standalone local access verifier included; no backend is required.");
}

await build();
