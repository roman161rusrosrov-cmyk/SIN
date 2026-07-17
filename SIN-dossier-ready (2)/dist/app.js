import { verifyAccessCode } from "./lock.js";

(() => {
  "use strict";

  const focusableSelector = [
    'a[href]:not([tabindex="-1"])',
    'button:not([disabled]):not([tabindex="-1"])',
    'input:not([disabled]):not([tabindex="-1"])',
    '[tabindex]:not([tabindex="-1"])',
  ].join(",");

  function openModal(dialog) {
    if (typeof dialog.showModal === "function") {
      dialog.showModal();
    } else {
      dialog.setAttribute("open", "");
    }
  }

  function closeModal(dialog) {
    if (typeof dialog.close === "function") {
      dialog.close();
    } else {
      dialog.removeAttribute("open");
      dialog.dispatchEvent(new Event("close"));
    }
  }

  function trapModalFocus(dialog, event) {
    if (event.key !== "Tab") return;
    const controls = [...dialog.querySelectorAll(focusableSelector)].filter(
      (element) => !element.hidden && element.getClientRects().length > 0,
    );
    if (!controls.length) return;
    const first = controls[0];
    const last = controls.at(-1);
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  const siteHeader = document.querySelector(".site-header");
  const menuToggle = document.querySelector(".menu-toggle");
  const primaryNav = document.querySelector(".primary-nav");

  function setMenu(open, restoreFocus = false) {
    siteHeader?.classList.toggle("menu-is-open", open);
    document.body.classList.toggle("menu-open", open);
    menuToggle?.setAttribute("aria-expanded", String(open));
    if (!open && restoreFocus) menuToggle?.focus();
  }

  menuToggle?.addEventListener("click", () => {
    setMenu(menuToggle.getAttribute("aria-expanded") !== "true");
  });

  const desktopNavigation = window.matchMedia("(min-width: 1101px)");
  desktopNavigation.addEventListener?.("change", (event) => {
    if (event.matches) setMenu(false);
  });

  primaryNav?.addEventListener("click", (event) => {
    if (event.target.closest("a")) setMenu(false);
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menuToggle?.getAttribute("aria-expanded") === "true") {
      event.preventDefault();
      setMenu(false, true);
    }
  });

  const navLinks = [...document.querySelectorAll('.primary-nav a[href^="#"]')];
  const navSections = navLinks
    .map((link) => document.querySelector(link.getAttribute("href")))
    .filter(Boolean);

  function setCurrentSection(id) {
    navLinks.forEach((link) => {
      if (link.getAttribute("href") === `#${id}`) {
        link.setAttribute("aria-current", "location");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  }

  if ("IntersectionObserver" in window && navSections.length) {
    const visible = new Map();
    const navObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => visible.set(entry.target.id, entry.intersectionRatio));
        const current = [...visible.entries()]
          .filter(([, ratio]) => ratio > 0)
          .sort((a, b) => b[1] - a[1])[0];
        if (current) setCurrentSection(current[0]);
      },
      { rootMargin: "-22% 0px -58% 0px", threshold: [0, 0.15, 0.45, 0.8] },
    );
    navSections.forEach((section) => navObserver.observe(section));
  }

  const configButtons = [...document.querySelectorAll(".config-switch")];
  const appearanceImage = document.querySelector("#appearance-image");
  const appearanceCaption = document.querySelector("#appearance-caption");

  function selectConfiguration(button, moveFocus = false) {
    if (!button || !appearanceImage || !appearanceCaption) return;
    configButtons.forEach((candidate) => {
      const selected = candidate === button;
      candidate.setAttribute("aria-selected", String(selected));
      candidate.tabIndex = selected ? 0 : -1;
    });
    appearanceImage.classList.add("is-changing");
    appearanceImage.src = button.dataset.src;
    appearanceImage.srcset = button.dataset.srcset;
    appearanceImage.alt = button.dataset.alt;
    appearanceCaption.textContent = button.dataset.caption;
    const reveal = () => appearanceImage.classList.remove("is-changing");
    if (appearanceImage.complete) {
      requestAnimationFrame(reveal);
    } else {
      appearanceImage.addEventListener("load", reveal, { once: true });
    }
    if (moveFocus) button.focus();
  }

  configButtons.forEach((button, index) => {
    button.addEventListener("click", () => selectConfiguration(button));
    button.addEventListener("keydown", (event) => {
      if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
      event.preventDefault();
      let nextIndex = index;
      if (event.key === "ArrowLeft") nextIndex = (index - 1 + configButtons.length) % configButtons.length;
      if (event.key === "ArrowRight") nextIndex = (index + 1) % configButtons.length;
      if (event.key === "Home") nextIndex = 0;
      if (event.key === "End") nextIndex = configButtons.length - 1;
      selectConfiguration(configButtons[nextIndex], true);
    });
  });

  const filterButtons = [...document.querySelectorAll(".filter-button")];
  const equipmentCards = [...document.querySelectorAll(".equipment-card")];
  const filterStatus = document.querySelector("#filter-status");

  filterButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const filter = button.dataset.filter;
      filterButtons.forEach((candidate) =>
        candidate.setAttribute("aria-pressed", String(candidate === button)),
      );
      let visibleCount = 0;
      equipmentCards.forEach((card) => {
        const visible = filter === "all" || card.dataset.category === filter;
        card.hidden = !visible;
        if (visible) visibleCount += 1;
      });
      if (filterStatus) {
        filterStatus.textContent =
          filter === "all"
            ? `Показаны все категории: ${visibleCount}`
            : `Показана категория «${button.textContent.trim()}»: ${visibleCount}`;
      }
    });
  });

  const lightbox = document.querySelector("#lightbox");
  const galleryButtons = [...document.querySelectorAll(".gallery-button")];
  const lightboxImage = document.querySelector("#lightbox-image");
  const lightboxCaption = document.querySelector("#lightbox-caption");
  const lightboxCounter = document.querySelector("#lightbox-counter");
  const lightboxTitle = document.querySelector("#lightbox-title");
  const lightboxClose = document.querySelector(".lightbox-close");
  const lightboxPrev = document.querySelector(".lightbox-prev");
  const lightboxNext = document.querySelector(".lightbox-next");
  let galleryIndex = 0;
  let galleryOpener = null;

  const galleryItems = galleryButtons.map((button) => {
    const figure = button.closest("figure");
    const image = button.querySelector("img");
    const caption = figure?.querySelector("figcaption");
    const title = caption?.querySelector("strong")?.textContent.trim() ?? "Исходный материал";
    const description = caption?.querySelector(":scope > span:last-child")?.textContent.trim() ?? "";
    return {
      src: button.dataset.full,
      alt: image?.alt ?? "",
      title,
      description,
    };
  });

  function updateLightbox() {
    const item = galleryItems[galleryIndex];
    if (!item || !lightboxImage || !lightboxCaption || !lightboxCounter || !lightboxTitle) return;
    lightboxImage.src = item.src;
    lightboxImage.alt = item.alt;
    lightboxCaption.textContent = item.description;
    lightboxCounter.textContent = `${galleryIndex + 1} из ${galleryItems.length}`;
    lightboxTitle.textContent = item.title;
  }

  function openLightbox(index, opener) {
    if (!lightbox) return;
    galleryIndex = index;
    galleryOpener = opener;
    updateLightbox();
    openModal(lightbox);
    lightboxClose?.focus();
  }

  function stepLightbox(direction) {
    galleryIndex = (galleryIndex + direction + galleryItems.length) % galleryItems.length;
    updateLightbox();
  }

  galleryButtons.forEach((button, index) => {
    button.addEventListener("click", () => openLightbox(index, button));
  });
  lightboxClose?.addEventListener("click", () => closeModal(lightbox));
  lightboxPrev?.addEventListener("click", () => stepLightbox(-1));
  lightboxNext?.addEventListener("click", () => stepLightbox(1));
  lightbox?.addEventListener("keydown", (event) => {
    trapModalFocus(lightbox, event);
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      stepLightbox(-1);
    }
    if (event.key === "ArrowRight") {
      event.preventDefault();
      stepLightbox(1);
    }
  });
  lightbox?.addEventListener("close", () => {
    lightboxImage?.removeAttribute("src");
    galleryOpener?.focus();
  });

  const classifiedPanel = document.querySelector("#classified-panel");
  const classifiedTitle = classifiedPanel?.querySelector(".classified-copy h3");
  const classifiedCopy = classifiedPanel?.querySelector(".classified-copy > p");
  const classifiedEyebrow = classifiedPanel?.querySelector(".classified-copy .eyebrow");
  const classifiedStatus = document.querySelector("#classified-status-label");
  const classifiedMessage = document.querySelector("#classified-message");
  const openPasswordButton = document.querySelector("#open-password-dialog");
  const closeSessionButton = document.querySelector("#close-session");
  const passwordDialog = document.querySelector("#password-dialog");
  const passwordForm = document.querySelector("#password-form");
  const passwordInput = document.querySelector("#password-input");
  const passwordError = document.querySelector("#password-error");
  const submitPassword = document.querySelector("#submit-password");
  const showPassword = document.querySelector("#show-password");
  const passwordDialogClose = document.querySelector(".dialog-close");
  const passwordDialogCancel = document.querySelector(".dialog-cancel");
  let accessGranted = false;
  let failedAttempts = 0;
  const maxLocalAttempts = 5;

  const lockedContent = {
    title: classifiedTitle?.textContent ?? "БИОГРАФИЯ / ДОСТУП ОГРАНИЧЕН",
    copy: classifiedCopy?.textContent ?? "Для проверки уровня допуска требуется код доступа.",
    eyebrow: classifiedEyebrow?.textContent ?? "SECURITY LAYER / ACTIVE",
    message:
      classifiedMessage?.textContent ??
      "Сеанс не сохраняется. После обновления страницы доступ снова закрыт.",
  };

  function setPanelState(state, statusLabel, message) {
    if (classifiedPanel) classifiedPanel.dataset.state = state;
    if (classifiedStatus) classifiedStatus.textContent = statusLabel;
    if (classifiedMessage && message) classifiedMessage.textContent = message;
  }

  function resetPasswordForm() {
    passwordForm?.reset();
    if (passwordInput) passwordInput.type = "password";
    if (showPassword) {
      showPassword.textContent = "ПОКАЗАТЬ";
      showPassword.setAttribute("aria-label", "Показать пароль");
      showPassword.setAttribute("aria-pressed", "false");
    }
    if (passwordError) passwordError.textContent = "";
    passwordInput?.removeAttribute("aria-invalid");
    if (submitPassword) {
      submitPassword.disabled = false;
      submitPassword.textContent = "Подтвердить";
    }
  }

  function restoreLockedPanel() {
    accessGranted = false;
    setPanelState("locked", "LOCKED", lockedContent.message);
    if (classifiedTitle) classifiedTitle.textContent = lockedContent.title;
    if (classifiedCopy) classifiedCopy.textContent = lockedContent.copy;
    if (classifiedEyebrow) classifiedEyebrow.textContent = lockedContent.eyebrow;
    if (openPasswordButton) openPasswordButton.hidden = false;
    if (closeSessionButton) closeSessionButton.hidden = true;
  }

  function showClassifiedResult() {
    accessGranted = true;
    failedAttempts = 0;
    const successCopy = classifiedPanel?.dataset.successCopy ?? "ЗАСЕКРЕЧЕННО";
    const successNote = classifiedPanel?.dataset.successNote ?? "Материал изъят из доступного архива.";
    setPanelState("classified", "CLASSIFIED", "Допуск подтверждён для текущей вкладки.");
    if (classifiedTitle) classifiedTitle.textContent = successCopy;
    if (classifiedCopy) classifiedCopy.textContent = successNote;
    if (classifiedEyebrow) classifiedEyebrow.textContent = "ACCESS / VERIFIED";
    if (openPasswordButton) openPasswordButton.hidden = true;
    if (closeSessionButton) closeSessionButton.hidden = false;
  }

  function showPasswordError(message, state = "denied", status = "DENIED") {
    if (passwordError) passwordError.textContent = message;
    passwordInput?.setAttribute("aria-invalid", "true");
    setPanelState(state, status);
    passwordInput?.focus();
  }

  openPasswordButton?.addEventListener("click", () => {
    if (!passwordDialog) return;
    resetPasswordForm();
    openModal(passwordDialog);
    requestAnimationFrame(() => passwordInput?.focus());
  });

  passwordDialogClose?.addEventListener("click", () => closeModal(passwordDialog));
  passwordDialogCancel?.addEventListener("click", () => closeModal(passwordDialog));
  passwordDialog?.addEventListener("keydown", (event) => trapModalFocus(passwordDialog, event));
  passwordDialog?.addEventListener("close", () => {
    resetPasswordForm();
    if (accessGranted) {
      requestAnimationFrame(() => closeSessionButton?.focus());
    } else {
      restoreLockedPanel();
      requestAnimationFrame(() => openPasswordButton?.focus());
    }
  });

  showPassword?.addEventListener("click", () => {
    if (!passwordInput) return;
    const start = passwordInput.selectionStart;
    const end = passwordInput.selectionEnd;
    const willShow = passwordInput.type === "password";
    passwordInput.type = willShow ? "text" : "password";
    showPassword.textContent = willShow ? "СКРЫТЬ" : "ПОКАЗАТЬ";
    showPassword.setAttribute("aria-label", willShow ? "Скрыть пароль" : "Показать пароль");
    showPassword.setAttribute("aria-pressed", String(willShow));
    passwordInput.focus();
    if (start !== null && end !== null) passwordInput.setSelectionRange(start, end);
  });

  passwordForm?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const password = passwordInput?.value ?? "";
    if (!password) {
      showPasswordError("Введите код доступа.", "denied", "INPUT REQUIRED");
      return;
    }

    if (submitPassword) {
      submitPassword.disabled = true;
      submitPassword.textContent = "Проверка…";
    }
    if (passwordError) passwordError.textContent = "";
    passwordInput?.removeAttribute("aria-invalid");
    setPanelState("checking", "CHECKING", "Проверка допуска…");

    try {
      if (failedAttempts >= maxLocalAttempts) {
        showPasswordError(
          "Лимит проверок исчерпан. Обновите страницу, чтобы повторить.",
          "denied",
          "RATE LIMITED",
        );
        return;
      }

      if (await verifyAccessCode(password)) {
        showClassifiedResult();
        closeModal(passwordDialog);
        return;
      }

      failedAttempts += 1;
      if (failedAttempts >= maxLocalAttempts) {
        showPasswordError(
          "Лимит проверок исчерпан. Обновите страницу, чтобы повторить.",
          "denied",
          "RATE LIMITED",
        );
        return;
      }
      showPasswordError(
        "Доступ не подтверждён. Проверьте код и повторите попытку.",
        "denied",
        "DENIED",
      );
    } catch {
      showPasswordError(
        "Локальная проверка недоступна в этом браузере. Доступ не предоставлен.",
        "unavailable",
        "UNAVAILABLE",
      );
    } finally {
      if (submitPassword && !accessGranted) {
        submitPassword.disabled = false;
        submitPassword.textContent = "Подтвердить";
      }
    }
  });

  closeSessionButton?.addEventListener("click", () => {
    failedAttempts = 0;
    restoreLockedPanel();
    openPasswordButton?.focus();
  });
})();
