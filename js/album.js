const cardStage = document.querySelector("#cardStage");
const cardTemp = document.querySelector("#cardTemp");

const modalEl = document.querySelector("#spotifyModal");
const modalTitleEl = document.querySelector("#spotifyModalTitle");
const modalBodyEl = document.querySelector("#spotifyModalBody");
const modalLinkEl = document.querySelector("#spotifyModalLink");
const modalCloseBtn = document.querySelector("#spotifyModalClose");

let ultimoFoco = null;

async function dbUP() {
  try {
    const resposta = await fetch("./data/spotify.json", { cache: "no-store" });

    if (!resposta.ok) {
      throw new Error(`Erro HTTP: ${resposta.status}`);
    }

    return await resposta.json();
  } catch (erro) {
    console.error("Falha ao carregar spotify.json:", erro);
    return null;
  }
}

function escolherCapa(images) {
  if (!Array.isArray(images) || images.length === 0) return "";
  return images.find((img) => img.width === 300)?.url ?? images[0].url;
}

function formatarDataBR(isoDate) {
  if (!isoDate) return "--/--/----";
  const partes = isoDate.split("-");
  if (partes.length !== 3) return isoDate;
  return `${partes[2]}/${partes[1]}/${partes[0]}`;
}

function abrirModalSpotify(album, artistaNome, triggerEl) {
  if (!modalEl || !modalBodyEl) return;

  ultimoFoco = triggerEl ?? document.activeElement;

  if (modalTitleEl) {
    modalTitleEl.textContent = `${album.name} — ${artistaNome}`;
  }

  if (modalLinkEl) {
    modalLinkEl.href = album.external_url || "#";
  }

  modalBodyEl.replaceChildren();

  if (album.id) {
    const iframe = document.createElement("iframe");
    iframe.src = `https://open.spotify.com/embed/album/${encodeURIComponent(album.id)}?utm_source=generator&theme=0`;
    iframe.width = "100%";
    iframe.height = "352";
    iframe.loading = "lazy";
    iframe.allow =
      "autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture";
    iframe.title = `Player do Spotify para ${album.name}`;
    modalBodyEl.appendChild(iframe);
  } else {
    const aviso = document.createElement("p");
    aviso.className = "p-4 text-sm";
    aviso.textContent = "Embed indisponível. Use o link abaixo para abrir no Spotify.";
    modalBodyEl.appendChild(aviso);
  }

  modalEl.classList.remove("hidden");
  modalEl.classList.add("flex");
  document.body.classList.add("overflow-hidden");
  modalCloseBtn?.focus();
}

function fecharModalSpotify() {
  if (!modalEl || modalEl.classList.contains("hidden")) return;

  // Destrói o iframe para encerrar a reprodução imediatamente
  modalBodyEl?.replaceChildren();

  modalEl.classList.add("hidden");
  modalEl.classList.remove("flex");
  document.body.classList.remove("overflow-hidden");

  ultimoFoco?.focus();
  ultimoFoco = null;
}

function configurarModal() {
  if (!modalEl) return;

  modalCloseBtn?.addEventListener("click", fecharModalSpotify);

  modalEl.addEventListener("click", (event) => {
    if (event.target === modalEl) {
      fecharModalSpotify();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      fecharModalSpotify();
    }
  });
}

function criarCardAlbum(album, artistaNome) {
  const card = cardTemp.cloneNode(true);
  card.removeAttribute("id");
  card.classList.remove("hidden");

  const tituloEl = card.querySelector("span.font-semibold");
  const imgEl = card.querySelector("img");
  const timeEl = card.querySelector("time");
  const tracksEl = card.querySelector("div.text-xs span");
  const btnEl = card.querySelector("button");

  if (tituloEl) tituloEl.textContent = album.name;

  if (imgEl) {
    imgEl.src = escolherCapa(album.images);
    imgEl.alt = `Capa do álbum ${album.name} — ${artistaNome}`;
    imgEl.loading = "lazy";
  }

  if (timeEl) {
    timeEl.dateTime = album.release_date ?? "";
    timeEl.textContent = formatarDataBR(album.release_date);
  }

  if (tracksEl) {
    const total = album.total_tracks ?? 0;
    tracksEl.textContent = `${total} ${total === 1 ? "track" : "tracks"}`;
  }

  if (btnEl) {
    btnEl.addEventListener("click", () => {
      abrirModalSpotify(album, artistaNome, btnEl);
    });
  }

  return card;
}

async function initAlbums() {
  if (!cardStage || !cardTemp) return;

  configurarModal();

  const dados = await dbUP();
  const albuns = Array.isArray(dados?.albums) ? dados.albums : [];

  if (albuns.length === 0) {
    cardTemp.classList.remove("hidden");
    return;
  }

  const fragmento = document.createDocumentFragment();

  for (const album of albuns) {
    fragmento.appendChild(criarCardAlbum(album, dados.name ?? "Duzz"));
  }

  cardTemp.remove();
  cardStage.replaceChildren(fragmento);
}

initAlbums();
