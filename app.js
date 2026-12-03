
"use strict";

// =============================================
// POKEPROF — APPLICATION PC + MOBILE
// VERSION CORRIGÉE
// =============================================

const $ = (id) => document.getElementById(id);

const STORAGE_KEY = "pokeProfCollectionV1";
const OLD_STORAGE_KEY = "profGeneratorCollectionV2";

let collection = [];
let currentImage = "";
let editingId = null;
let cardZoomOverlay = null;

const rarities = {
  common: { label: "COMMUNE", symbol: "✦" },
  rare: { label: "RARE", symbol: "✦✦" },
  epic: { label: "ÉPIQUE", symbol: "✦✦✦" },
  legendary: { label: "LÉGENDAIRE", symbol: "✦✦✦✦" },
  mythic: { label: "MYTHIQUE", symbol: "✦✦✦✦✦" }
};

const fields = [
  "cardName", "cardSubject", "cardLevel", "cardHP",
  "cardRarity", "attack1Name", "attack1Description",
  "attack1Damage", "attack2Name", "attack2Description",
  "attack2Damage", "cardPower", "cardWeakness",
  "cardDescription", "cardColor"
];

// =============================================
// INITIALISATION
// =============================================

function initApp() {
  const requiredIds = [
    ...fields,
    "cardImage", "removeImage", "cardForm",
    "resetButton", "downloadButton",
    "collectionSearch", "collectionFilter",
    "collectionGrid", "cardPreview",
    "homeButton", "newCardButton",
    "emptyCreateButton", "creatorView",
    "collectionView", "collectionCount",
    "emptyCollection", "imageFilename",
    "saveButton", "formMessage", "exportCanvas"
  ];

  const missing = requiredIds.filter((id) => !$(id));

  if (missing.length) {
    console.error("PokeProf : éléments HTML introuvables :", missing);
    return;
  }

  loadCollection();
  updateCollectionCount();
  updatePreview();
  renderCollection();

  fields.forEach((id) => {
    $(id).addEventListener("input", updatePreview);
    $(id).addEventListener("change", updatePreview);
  });

  $("cardImage").addEventListener("change", handleImageUpload);
  $("removeImage").addEventListener("click", removeImage);

  $("cardForm").addEventListener("submit", saveCard);

  $("resetButton").addEventListener("click", (event) => {
    event.preventDefault();
    resetForm();
  });

  $("downloadButton").addEventListener("click", (event) => {
    event.preventDefault();
    downloadCard();
  });

  $("collectionSearch").addEventListener("input", renderCollection);
  $("collectionFilter").addEventListener("change", renderCollection);

  $("collectionGrid").addEventListener("click", handleCollectionAction);

  $("collectionGrid").addEventListener("keydown", (event) => {
    const target = event.target.closest('[data-action="zoom"]');

    if (target && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      handleCollectionAction({
        target,
        preventDefault: () => {}
      });
    }
  });

  $("cardPreview").addEventListener("click", () => {
    openCardZoom(getCardData());
  });

  document.querySelectorAll(".nav-btn").forEach((button) => {
    button.addEventListener("click", () => {
      showView(button.dataset.view);
    });
  });

  $("homeButton").addEventListener("click", (event) => {
    event.preventDefault();
    showView("creator");
  });

  $("newCardButton").addEventListener("click", () => {
    resetForm();
    showView("creator");
  });

  $("emptyCreateButton").addEventListener("click", () => {
    resetForm();
    showView("creator");
  });

  resetForm();

  console.log("PokeProf : application chargée correctement.");
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initApp);
} else {
  initApp();
}

// =============================================
// NAVIGATION
// =============================================

function showView(viewName) {
  closeCardZoom();

  document.querySelectorAll(".view").forEach((view) => {
    view.classList.remove("active");
  });

  document.querySelectorAll(".nav-btn").forEach((button) => {
    button.classList.toggle(
      "active",
      button.dataset.view === viewName
    );
  });

  if (viewName === "collection") {
    renderCollection();
    $("collectionView").classList.add("active");
  } else {
    $("creatorView").classList.add("active");
  }

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
}

// =============================================
// OUTILS
// =============================================

function createId() {
  return Date.now().toString(36) +
    Math.random().toString(36).slice(2, 8);
}

function clampNumber(value, min, max, fallback) {
  const number = Number(value);

  if (!Number.isFinite(number)) return fallback;

  return Math.max(min, Math.min(max, number));
}

function getCardData() {
  const value = (id) => $(id).value.trim();

  return {
    id: editingId || createId(),

    name: value("cardName") || "Sans nom",
    subject: value("cardSubject") || "Professeur",
    level: value("cardLevel") || "PROF",

    hp: clampNumber(value("cardHP"), 10, 999, 120),
    rarity: value("cardRarity"),
    image: currentImage,

    attack1Name: value("attack1Name") || "Attaque 1",
    attack1Description: value("attack1Description"),
    attack1Damage: clampNumber(value("attack1Damage"), 0, 999, 0),

    attack2Name: value("attack2Name") || "Attaque 2",
    attack2Description: value("attack2Description"),
    attack2Damage: clampNumber(value("attack2Damage"), 0, 999, 0),

    power: value("cardPower"),
    weakness: value("cardWeakness"),
    description: value("cardDescription"),
    color: value("cardColor") || "#e7b94f"
  };
}

// =============================================
// APERÇU EN DIRECT
// =============================================

function updatePreview() {
  const card = getCardData();
  const rarity = rarities[card.rarity] || rarities.common;

  $("previewName").textContent = card.name;
  $("previewSubject").textContent = card.subject.toUpperCase();
  $("previewHP").textContent = card.hp;
  $("previewLevel").textContent = card.level || "PROF";
  $("previewRarity").textContent =
    rarity.symbol + " " + rarity.label;

  $("previewPower").textContent =
    card.power || "POUVOIR SPÉCIAL";

  $("previewAttack1").textContent = card.attack1Name;
  $("previewAttack1Description").textContent =
    card.attack1Description;

  $("previewDamage1").textContent = card.attack1Damage;

  $("previewAttack2").textContent = card.attack2Name;
  $("previewAttack2Description").textContent =
    card.attack2Description;

  $("previewDamage2").textContent = card.attack2Damage;

  $("previewWeakness").textContent = card.weakness || "—";

  $("previewDescription").textContent =
    card.description || "Une description apparaîtra ici.";

  $("cardPreview").style.setProperty(
    "--card-color",
    card.color
  );

  $("cardPreview").style.cursor = "zoom-in";

  const safeRarity = rarities[card.rarity]
    ? card.rarity
    : "common";

  $("cardPreview").className =
    "trading-card rarity-" + safeRarity;

  const previewImage = $("previewImage");
  const placeholder = $("imagePlaceholder");

  if (currentImage) {
    previewImage.src = currentImage;
    previewImage.hidden = false;
    placeholder.hidden = true;
  } else {
    previewImage.removeAttribute("src");
    previewImage.hidden = true;
    placeholder.hidden = false;
  }
}

// =============================================
// ZOOM DES CARTES — PC ET MOBILE
// =============================================

function createZoomOverlay() {
  if (cardZoomOverlay) return;

  cardZoomOverlay = document.createElement("div");

  cardZoomOverlay.className = "card-zoom-overlay";
  cardZoomOverlay.setAttribute("role", "dialog");
  cardZoomOverlay.setAttribute("aria-modal", "true");
  cardZoomOverlay.setAttribute("aria-label", "Carte agrandie");

  cardZoomOverlay.innerHTML = `
    <button class="card-zoom-close"
      type="button"
      aria-label="Fermer le zoom">×</button>

    <div class="card-zoom-content"></div>

    <p class="card-zoom-hint">
      Appuie à côté de la carte pour fermer
    </p>
  `;

  document.body.appendChild(cardZoomOverlay);

  cardZoomOverlay.addEventListener("click", (event) => {
    if (
      event.target === cardZoomOverlay ||
      event.target.closest(".card-zoom-close")
    ) {
      closeCardZoom();
    }
  });

  document.addEventListener("keydown", handleZoomKeyboard);
}

function handleZoomKeyboard(event) {
  if (event.key === "Escape") {
    closeCardZoom();
  }
}

function openCardZoom(card) {
  if (!card) return;

  createZoomOverlay();

  const content = cardZoomOverlay.querySelector(
    ".card-zoom-content"
  );

  content.innerHTML = "";

  const clone = $("cardPreview").cloneNode(true);
  clone.removeAttribute("id");

  const rarity = rarities[card.rarity] || rarities.common;

  const values = {
    previewName: card.name || "Sans nom",
    previewSubject: (card.subject || "Professeur").toUpperCase(),
    previewHP: card.hp || 120,
    previewLevel: card.level || "PROF",
    previewRarity: rarity.symbol + " " + rarity.label,
    previewPower: card.power || "POUVOIR SPÉCIAL",

    previewAttack1: card.attack1Name || "Attaque 1",
    previewAttack1Description: card.attack1Description || "",
    previewDamage1: card.attack1Damage ?? 0,

    previewAttack2: card.attack2Name || "Attaque 2",
    previewAttack2Description: card.attack2Description || "",
    previewDamage2: card.attack2Damage ?? 0,

    previewWeakness: card.weakness || "—",
    previewDescription:
      card.description || "Une description apparaîtra ici."
  };

  Object.entries(values).forEach(([id, value]) => {
    const element = clone.querySelector("#" + id);

    if (element) {
      element.textContent = value;
    }
  });

  clone.style.setProperty(
    "--card-color",
    card.color || "#e7b94f"
  );

  clone.className =
    "trading-card zoomed-card rarity-" +
    (rarities[card.rarity] ? card.rarity : "common");

  const image = clone.querySelector("#previewImage");
  const placeholder = clone.querySelector("#imagePlaceholder");

  if (card.image && image) {
    image.src = card.image;
    image.hidden = false;

    if (placeholder) {
      placeholder.hidden = true;
    }
  } else {
    if (image) {
      image.removeAttribute("src");
      image.hidden = true;
    }

    if (placeholder) {
      placeholder.hidden = false;
    }
  }

  // Supprime les identifiants dupliqués.
  clone.querySelectorAll("[id]").forEach((element) => {
    element.removeAttribute("id");
  });

  content.appendChild(clone);

  cardZoomOverlay.classList.add("active");
  document.body.classList.add("zoom-open");
}

function closeCardZoom() {
  if (!cardZoomOverlay) return;

  cardZoomOverlay.classList.remove("active");
  document.body.classList.remove("zoom-open");

  const content = cardZoomOverlay.querySelector(
    ".card-zoom-content"
  );

  if (content) {
    content.innerHTML = "";
  }
}

// =============================================
// IMPORTATION IMAGE
// =============================================

async function handleImageUpload(event) {
  const file = event.target.files?.[0];

  if (!file) return;

  if (!file.type.startsWith("image/")) {
    alert("Choisis un fichier image valide.");
    return;
  }

  try {
    currentImage = await compressImage(file);

    $("imageFilename").textContent = file.name;

    updatePreview();
  } catch (error) {
    console.error("Erreur image :", error);
    alert("Impossible de charger cette image.");
  }
}

function compressImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onerror = () => {
      reject(new Error("Lecture impossible"));
    };

    reader.onload = () => {
      const image = new Image();

      image.onerror = () => {
        reject(new Error("Image invalide"));
      };

      image.onload = () => {
        const maxSize = 800;

        const ratio = Math.min(
          1,
          maxSize / Math.max(image.width, image.height)
        );

        const canvas = document.createElement("canvas");

        canvas.width = Math.round(image.width * ratio);
        canvas.height = Math.round(image.height * ratio);

        const context = canvas.getContext("2d");

        if (!context) {
          reject(new Error("Canvas indisponible"));
          return;
        }

        context.fillStyle = "#ffffff";

        context.fillRect(
          0,
          0,
          canvas.width,
          canvas.height
        );

        context.drawImage(
          image,
          0,
          0,
          canvas.width,
          canvas.height
        );

        resolve(canvas.toDataURL("image/jpeg", 0.78));
      };

      image.src = reader.result;
    };

    reader.readAsDataURL(file);
  });
}

function removeImage() {
  currentImage = "";

  $("cardImage").value = "";

  $("imageFilename").textContent =
    "Aucune image sélectionnée";

  updatePreview();
}

// =============================================
// SAUVEGARDE COLLECTION
// =============================================

function loadCollection() {
  try {
    let saved = localStorage.getItem(STORAGE_KEY);

    if (!saved) {
      saved = localStorage.getItem(OLD_STORAGE_KEY);

      if (saved) {
        localStorage.setItem(STORAGE_KEY, saved);
      }
    }

    collection = saved ? JSON.parse(saved) : [];

    if (!Array.isArray(collection)) {
      collection = [];
    }
  } catch (error) {
    console.error("Erreur de chargement :", error);
    collection = [];
  }
}

function persistCollection() {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(collection)
    );

    return true;
  } catch (error) {
    console.error("Erreur de sauvegarde :", error);

    alert(
      "La sauvegarde a échoué. L'image est peut-être trop volumineuse. " +
      "Essaie avec une image plus légère."
    );

    return false;
  }
}

function saveCard(event) {
  event.preventDefault();

  const wasEditing = Boolean(editingId);
  const card = getCardData();

  if (wasEditing) {
    const index = collection.findIndex(
      (item) => item.id === editingId
    );

    if (index !== -1) {
      collection[index] = card;
    } else {
      collection.push(card);
    }
  } else {
    collection.push(card);
  }

  if (!persistCollection()) return;

  updateCollectionCount();
  renderCollection();
  resetForm();

  $("formMessage").textContent = wasEditing
    ? "Carte modifiée avec succès !"
    : "Carte sauvegardée dans ta collection !";
}

// =============================================
// RÉINITIALISATION DU FORMULAIRE
// =============================================

function resetForm() {
  $("cardForm").reset();

  currentImage = "";
  editingId = null;

  $("cardName").value = "Nouveau professeur";
  $("cardHP").value = 120;
  $("cardRarity").value = "common";

  $("attack1Name").value = "Interrogation surprise";

  $("attack1Description").value =
    "Le professeur sort un contrôle sans prévenir.";

  $("attack1Damage").value = 50;

  $("attack2Name").value = "Devoir maison";

  $("attack2Description").value =
    "Un exercice supplémentaire pour tout le monde.";

  $("attack2Damage").value = 90;

  $("cardColor").value = "#e7b94f";

  $("imageFilename").textContent =
    "Aucune image sélectionnée";

  $("saveButton").textContent =
    "＋ Sauvegarder la carte";

  $("formMessage").textContent = "";

  updatePreview();
}

// =============================================
// AFFICHAGE COLLECTION
// =============================================

function updateCollectionCount() {
  $("collectionCount").textContent = collection.length;
}

function renderCollection() {
  const grid = $("collectionGrid");
  const empty = $("emptyCollection");

  if (!grid || !empty) return;

  const search = $("collectionSearch").value
    .trim()
    .toLowerCase();

  const filter = $("collectionFilter").value;

  const filtered = collection.filter((card) => {
    const name = String(card.name || "").toLowerCase();
    const subject = String(card.subject || "").toLowerCase();

    const matchesSearch =
      name.includes(search) || subject.includes(search);

    const matchesRarity =
      filter === "all" || card.rarity === filter;

    return matchesSearch && matchesRarity;
  });

  grid.innerHTML = "";

  empty.hidden = collection.length > 0;

  if (collection.length > 0 && filtered.length === 0) {
    grid.innerHTML =
      '<p class="no-results">Aucune carte ne correspond à ta recherche.</p>';

    return;
  }

  filtered.forEach((card) => {
    const item = document.createElement("article");
    item.className = "collection-item";

    const mini = document.createElement("div");

    mini.className = "collection-card-mini";
    mini.dataset.action = "zoom";
    mini.dataset.id = card.id;

    mini.style.setProperty(
      "--mini-color",
      card.color || "#e7b94f"
    );

    mini.setAttribute("role", "button");
    mini.setAttribute("tabindex", "0");

    mini.setAttribute(
      "aria-label",
      "Agrandir la carte " + card.name
    );

    if (card.image) {
      const img = document.createElement("img");

      img.src = card.image;
      img.alt = "Illustration de " + card.name;

      mini.appendChild(img);
    } else {
      const placeholder = document.createElement("span");

      placeholder.className = "mini-placeholder";
      placeholder.textContent = "✦";

      mini.appendChild(placeholder);
    }

    const title = document.createElement("h3");
    title.textContent = card.name || "Sans nom";

    const details = document.createElement("p");

    details.textContent =
      (card.subject || "Professeur") +
      " · " +
      (rarities[card.rarity]?.label || "COMMUNE");

    const actions = document.createElement("div");
    actions.className = "collection-item-actions";

    const editButton = document.createElement("button");

    editButton.type = "button";
    editButton.textContent = "Modifier";
    editButton.dataset.action = "edit";
    editButton.dataset.id = card.id;

    const downloadButton = document.createElement("button");

    downloadButton.type = "button";
    downloadButton.textContent = "PNG";
    downloadButton.dataset.action = "download";
    downloadButton.dataset.id = card.id;

    const deleteButton = document.createElement("button");

    deleteButton.type = "button";
    deleteButton.textContent = "×";
    deleteButton.className = "delete-card";
    deleteButton.dataset.action = "delete";
    deleteButton.dataset.id = card.id;

    deleteButton.setAttribute(
      "aria-label",
      "Supprimer " + card.name
    );

    actions.append(
      editButton,
      downloadButton,
      deleteButton
    );

    item.append(
      mini,
      title,
      details,
      actions
    );

    grid.appendChild(item);
  });
}

function handleCollectionAction(event) {
  const target = event.target.closest("[data-action]");

  if (!target) return;

  const card = collection.find(
    (item) => item.id === target.dataset.id
  );

  if (!card) return;

  const action = target.dataset.action;

  if (action === "zoom") {
    openCardZoom(card);
  }

  if (action === "edit") {
    editCard(card);
  }

  if (action === "delete") {
    deleteCard(card);
  }

  if (action === "download") {
    downloadCard(card);
  }
}

// =============================================
// MODIFICATION CARTE
// =============================================

function editCard(card) {
  closeCardZoom();

  editingId = card.id;

  $("cardName").value = card.name || "";
  $("cardSubject").value = card.subject || "";
  $("cardLevel").value = card.level || "";
  $("cardHP").value = card.hp || 120;
  $("cardRarity").value = card.rarity || "common";

  $("attack1Name").value = card.attack1Name || "";
  $("attack1Description").value =
    card.attack1Description || "";

  $("attack1Damage").value =
    card.attack1Damage ?? 0;

  $("attack2Name").value = card.attack2Name || "";
  $("attack2Description").value =
    card.attack2Description || "";

  $("attack2Damage").value =
    card.attack2Damage ?? 0;

  $("cardPower").value = card.power || "";
  $("cardWeakness").value = card.weakness || "";
  $("cardDescription").value = card.description || "";
  $("cardColor").value = card.color || "#e7b94f";

  currentImage = card.image || "";

  $("imageFilename").textContent = currentImage
    ? "Image de la carte chargée"
    : "Aucune image sélectionnée";

  $("saveButton").textContent =
    "✓ Enregistrer les modifications";

  $("formMessage").textContent = "";

  updatePreview();
  showView("creator");
}

// =============================================
// SUPPRESSION CARTE
// =============================================

function deleteCard(card) {
  const confirmed = confirm(
    "Supprimer définitivement la carte « " +
    card.name +
    " » ?"
  );

  if (!confirmed) return;

  collection = collection.filter(
    (item) => item.id !== card.id
  );

  if (!persistCollection()) return;

  updateCollectionCount();
  renderCollection();
}

// =============================================
// EXPORT PNG
// =============================================

async function downloadCard(card = null) {
  const data = card || getCardData();

  const canvas = $("exportCanvas");
  const context = canvas.getContext("2d");

  if (!context) {
    alert("Impossible de créer l'image.");
    return;
  }

  const width = canvas.width;
  const height = canvas.height;

  context.clearRect(0, 0, width, height);

  const color = data.color || "#e7b94f";
  const rarity = rarities[data.rarity] || rarities.common;

  context.fillStyle = color;
  context.fillRect(0, 0, width, height);

  context.fillStyle = "#f4f0e7";
  context.fillRect(20, 20, width - 40, height - 40);

  context.strokeStyle = "#ffffff";
  context.lineWidth = 5;
  context.strokeRect(30, 30, width - 60, height - 60);

  context.fillStyle = "#17151b";
  context.textAlign = "left";
  context.font = "bold 28px Arial";

  context.fillText(
    String(data.subject || "PROFESSEUR")
      .toUpperCase()
      .slice(0, 30),
    55,
    72
  );

  context.font = "bold 46px Arial";

  drawFittedText(
    context,
    data.name || "Sans nom",
    55,
    125,
    640,
    46
  );

  context.textAlign = "right";
  context.fillStyle = "#b62d36";
  context.font = "bold 48px Arial";

  context.fillText(
    clampNumber(data.hp, 10, 999, 120) + " PV",
    845,
    112
  );

  const imageX = 55;
  const imageY = 155;
  const imageW = 790;
  const imageH = 490;

  context.fillStyle = "#d5cede";
  context.fillRect(imageX, imageY, imageW, imageH);

  if (data.image) {
    try {
      const image = await loadImage(data.image);

      drawCoverImage(
        context,
        image,
        imageX,
        imageY,
        imageW,
        imageH
      );
    } catch (error) {
      drawImagePlaceholder(
        context,
        imageX,
        imageY,
        imageW,
        imageH
      );
    }
  } else {
    drawImagePlaceholder(
      context,
      imageX,
      imageY,
      imageW,
      imageH
    );
  }

  context.strokeStyle = "#ffffff";
  context.lineWidth = 12;
  context.strokeRect(imageX, imageY, imageW, imageH);

  context.fillStyle = "#24202c";
  context.textAlign = "left";
  context.font = "bold 23px Arial";

  context.fillText(
    rarity.symbol + " " + rarity.label,
    55,
    690
  );

  context.textAlign = "right";
  context.font = "bold 21px Arial";

  drawFittedText(
    context,
    data.power || "POUVOIR SPÉCIAL",
    840,
    690,
    420,
    21,
    true
  );

  context.strokeStyle = "rgba(0,0,0,.25)";
  context.lineWidth = 2;

  context.beginPath();
  context.moveTo(55, 710);
  context.lineTo(845, 710);
  context.stroke();

  drawAttack(
    context,
    data.attack1Name || "Attaque 1",
    data.attack1Description || "",
    data.attack1Damage ?? 0,
    765
  );

  drawAttack(
    context,
    data.attack2Name || "Attaque 2",
    data.attack2Description || "",
    data.attack2Damage ?? 0,
    900
  );

  context.textAlign = "left";
  context.fillStyle = "#24202c";
  context.font = "bold 23px Arial";

  context.fillText("FAIBLESSE", 55, 1030);

  context.font = "24px Arial";

  context.fillText(
    fitText(data.weakness || "—", 50),
    230,
    1030
  );

  context.font = "22px Arial";

  drawWrappedText(
    context,
    data.description || "Une carte créée avec PokeProf.",
    55,
    1080,
    790,
    30,
    3
  );

  context.strokeStyle = "rgba(0,0,0,.25)";
  context.beginPath();
  context.moveTo(55, 1180);
  context.lineTo(845, 1180);
  context.stroke();

  context.font = "bold 17px Arial";
  context.fillStyle = "#393342";
  context.textAlign = "left";

  context.fillText("POKEPROF", 55, 1215);

  context.textAlign = "right";

  context.fillText(
    "CARTE À COLLECTIONNER",
    845,
    1215
  );

  try {
    const link = document.createElement("a");

    link.download = slugify(data.name) + ".png";
    link.href = canvas.toDataURL("image/png");

    document.body.appendChild(link);
    link.click();
    link.remove();
  } catch (error) {
    console.error("Erreur export :", error);
    alert("Impossible de télécharger cette carte.");
  }
}

// =============================================
// DESSIN DES ATTAQUES
// =============================================

function drawAttack(context, name, description, damage, y) {
  context.fillStyle = "#24202c";
  context.textAlign = "left";
  context.font = "bold 32px Arial";

  drawFittedText(
    context,
    name,
    95,
    y,
    600,
    32
  );

  context.textAlign = "right";
  context.font = "bold 39px Arial";

  context.fillText(damage, 840, y);

  context.textAlign = "left";
  context.font = "20px Arial";

  drawWrappedText(
    context,
    description || " ",
    95,
    y + 35,
    650,
    25,
    2
  );

  context.fillStyle = "#b69aff";
  context.beginPath();
  context.arc(65, y - 10, 19, 0, Math.PI * 2);
  context.fill();

  context.fillStyle = "#ffffff";
  context.textAlign = "center";
  context.font = "bold 22px Arial";

  context.fillText("✦", 65, y - 2);
}

// =============================================
// DESSIN IMAGE
// =============================================

function drawImagePlaceholder(
  context,
  x,
  y,
  width,
  height
) {
  context.fillStyle = "#d5cede";
  context.fillRect(x, y, width, height);

  context.fillStyle = "#514663";
  context.textAlign = "center";
  context.font = "bold 38px Arial";

  context.fillText(
    "TON ILLUSTRATION",
    x + width / 2,
    y + height / 2
  );
}

function drawCoverImage(
  context,
  image,
  x,
  y,
  width,
  height
) {
  const scale = Math.max(
    width / image.width,
    height / image.height
  );

  const sourceWidth = width / scale;
  const sourceHeight = height / scale;

  const sourceX = (image.width - sourceWidth) / 2;
  const sourceY = (image.height - sourceHeight) / 2;

  context.drawImage(
    image,
    sourceX,
    sourceY,
    sourceWidth,
    sourceHeight,
    x,
    y,
    width,
    height
  );
}

// =============================================
// TEXTE ADAPTATIF
// =============================================

function drawFittedText(
  context,
  text,
  x,
  y,
  maxWidth,
  fontSize,
  alignRight = false
) {
  let size = fontSize;

  context.textAlign = alignRight ? "right" : "left";

  while (size > 15) {
    context.font = "bold " + size + "px Arial";

    if (
      context.measureText(String(text)).width <= maxWidth
    ) {
      break;
    }

    size--;
  }

  context.fillText(
    String(text),
    x,
    y,
    maxWidth
  );
}

function drawWrappedText(
  context,
  text,
  x,
  y,
  maxWidth,
  lineHeight,
  maxLines = 3
) {
  const words = String(text).split(/\s+/);

  let line = "";
  let lines = 0;

  context.textAlign = "left";

  for (const word of words) {
    const test = line
      ? line + " " + word
      : word;

    if (
      context.measureText(test).width > maxWidth &&
      line
    ) {
      context.fillText(line, x, y);

      y += lineHeight;
      lines++;

      if (lines >= maxLines) return;

      line = word;
    } else {
      line = test;
    }
  }

  if (line && lines < maxLines) {
    context.fillText(line, x, y);
  }
}

// =============================================
// OUTILS EXPORT
// =============================================

function fitText(text, maxLength) {
  const value = String(text || "—");

  return value.length > maxLength
    ? value.slice(0, maxLength - 1) + "…"
    : value;
}

function loadImage(source) {
  return new Promise((resolve, reject) => {
    const image = new Image();

    image.onload = () => resolve(image);
    image.onerror = reject;

    image.src = source;
  });
}

function slugify(text) {
  return String(text)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "carte";
}
