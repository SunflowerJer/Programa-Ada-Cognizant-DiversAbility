class Filme {
  constructor(nome, diretor, avaliacao, dataLancamentoISO, duracao, streaming, poster) {
    this.nome = nome;
    this.diretor = diretor;
    this.avaliacao = avaliacao;
    this.dataLancamento = dataLancamentoISO; // guardo ISO
    this.duracao = duracao;
    this.streaming = streaming === "true" || streaming === true;
    this.poster = poster || "";
  }
  atualizar(d) {
    this.nome = d.nome;
    this.diretor = d.diretor;
    this.avaliacao = d.avaliacao;
    this.dataLancamento = d.dataLancamento;
    this.duracao = d.duracao;
    this.streaming = d.streaming === "true" || d.streaming === true;
    this.poster = d.poster || "";
  }
}

let catalogo = [];

// refs
const lista = document.getElementById("lista-catalogo");
const feedbackDiv = document.getElementById("feedback-catalogo");
const modal = document.getElementById("modal-cadastro");
const botaoAbrirModal = document.getElementById("botaoAbrirModal");
const botaoFecharModal = document.getElementById("fecharModal");
const botaoCancelar = document.getElementById("botaoCancelar");
const formulario = document.getElementById("formulario-cadastro");
const tituloModal = document.getElementById("titulo-modal");
const botaoSalvar = document.getElementById("botaoSalvar");
const campoIndiceEdicao = document.getElementById("indice-edicao");
const erroDiv = document.getElementById("mensagem-erro");
const estrelasDiv = document.getElementById("avaliacao-estrelas");
const inputAvaliacao = document.getElementById("input-avaliacao");
const campoBusca = document.getElementById("input-busca");
const inputData = document.getElementById("input-data");

let valorAvaliacao = 0;
const modalInstance = new bootstrap.Modal(modal);

// limita data no futuro
const HOJE_ISO = new Date().toISOString().split("T")[0];
inputData.max = HOJE_ISO;

// estrelas interativas que me deixaram maluco
function atualizarEstrelas(v) {
  valorAvaliacao = v;
  inputAvaliacao.value = String(v);
  let html = "";
  for (let i = 1; i <= 10; i++) {
    html += `<span class="estrela ${i <= v ? "selecionada" : ""}" data-valor="${i}" role="button" tabindex="0" aria-label="Avaliação ${i}">&#9733;</span>`;
  }
  estrelasDiv.innerHTML = html;
  estrelasDiv.querySelectorAll(".estrela").forEach(e => {
    e.onclick = () => atualizarEstrelas(Number(e.dataset.valor));
    e.onkeydown = ev => { if (ev.key === "Enter" || ev.key === " ") atualizarEstrelas(Number(e.dataset.valor)); };
  });
}

function gerarEstrelasLeitura(v) {
  let html = `<span class="visually-hidden">Avaliação ${v} de 10</span>`;
  for (let i = 1; i <= 10; i++) {
    html += `<span class="estrela ${i <= v ? "selecionada" : ""}" aria-hidden="true" style="font-size:1em;">&#9733;</span>`;
  }
  return html + ` (${v})`;
}

// feedback rápidin
function mostrarAvisoRapido(msg, ms = 2000) {
  feedbackDiv.innerHTML = `<div class="aviso-rapido">${msg}</div>`;
  setTimeout(() => {
    if (feedbackDiv.querySelector(".aviso-rapido")) feedbackDiv.innerHTML = "";
  }, ms);
}

// caixa de erro do formulário antes que eu esqueça
function exibirErro(msg) { erroDiv.innerText = msg; erroDiv.style.display = "block"; }
function limparErro() { erroDiv.innerText = ""; erroDiv.style.display = "none"; }

// nome para evitar duplicidade com espaços extras e variação de maiúsculas
function checarNomeDuplicado(nome, ignorarIndice) {
  nome = nome.trim().toLowerCase().replace(/\s+/g, " ");
  const idxIgnorar = Number(ignorarIndice ?? -1);
  return catalogo.some((f, idx) =>
    f.nome.toLowerCase().replace(/\s+/g, " ") === nome && idx !== idxIgnorar
  );
}

function validarPoster(url) {
  if (!url) return true;
  try { new URL(url); return true; } catch { return false; }
}

function pegarDadosForm() {
  return {
    nome: document.getElementById("input-nome").value.trim(),
    diretor: document.getElementById("input-diretor").value.trim(),
    avaliacao: parseInt(document.getElementById("input-avaliacao").value),
    dataLancamento: inputData.value,
    duracao: parseInt(document.getElementById("input-duracao").value),
    streaming: document.getElementById("input-streaming").value,
    poster: document.getElementById("input-poster").value.trim()
  };
}

// colocar a data em br só para exibição
function formatarData(iso) {
  if (!iso) return "";
  const [a, m, d] = iso.split("-");
  return `${d}/${m}/${a}`;
}

function validarDados(d, indiceEdicao) {
  if (!d.nome || !d.diretor || !d.dataLancamento) return "Preencha todos os campos obrigatórios.";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d.dataLancamento)) return "Data inválida.";
  const [anoS, mesS, diaS] = d.dataLancamento.split("-");
  const ano = +anoS, mes = +mesS, dia = +diaS;
  const dt = new Date(d.dataLancamento + "T00:00:00");
  if (dt.getFullYear() !== ano || dt.getMonth() + 1 !== mes || dt.getDate() !== dia) return "Data inválida.";
  if (d.dataLancamento < "1888-01-01" || d.dataLancamento > HOJE_ISO) return "Data fora do intervalo.";
  if (!Number.isInteger(d.avaliacao) || d.avaliacao < 0 || d.avaliacao > 10) return "Avaliação deve ser de 0 a 10.";
  if (!Number.isInteger(d.duracao) || d.duracao < 1) return "Duração deve ser positiva.";
  if (d.streaming !== "true" && d.streaming !== "false") return "Selecione se está em streaming.";
  if (checarNomeDuplicado(d.nome, indiceEdicao)) return "Já existe um filme ou série com esse nome!";
  if (d.poster && !validarPoster(d.poster)) return "O link do poster deve ser uma URL válida.";
  return "";
}

function salvarOuAtualizar(d, indice) {
  if (indice === "") {
    catalogo.push(new Filme(d.nome, d.diretor, d.avaliacao, d.dataLancamento, d.duracao, d.streaming, d.poster));
  } else {
    catalogo[indice].atualizar(d);
  }
}

formulario.onsubmit = e => {
  e.preventDefault();
  limparErro();
  const indice = campoIndiceEdicao.value;
  const dados = pegarDadosForm();
  try {
    const erro = validarDados(dados, indice === "" ? null : Number(indice));
    if (erro) { exibirErro(erro); return; }
    salvarOuAtualizar(dados, indice);
    fecharModalCadastro();
    renderizarCatalogo();
    mostrarAvisoRapido(indice === "" ? "Filme ou série cadastrado!" : "Filme ou série atualizado!");
  } catch {
    exibirErro("Erro inesperado ao salvar.");
  }
};

function abrirModalCadastro() {
  formulario.reset();
  campoIndiceEdicao.value = "";
  tituloModal.innerText = "Cadastrar Filme ou Série";
  botaoSalvar.innerText = "Salvar";
  valorAvaliacao = 0;
  inputAvaliacao.value = "0";
  atualizarEstrelas(0);
  limparErro();
  inputData.max = HOJE_ISO;
  modalInstance.show();
  setTimeout(() => document.getElementById("input-nome").focus(), 120);
}

function fecharModalCadastro() {
  modalInstance.hide();
  formulario.reset();
  valorAvaliacao = 0;
  atualizarEstrelas(0);
  limparErro();
}

botaoAbrirModal.onclick = abrirModalCadastro;
botaoFecharModal.onclick = fecharModalCadastro;
botaoCancelar.onclick = fecharModalCadastro;

function editarFilme(i) {
  const f = catalogo[i];
  document.getElementById("input-nome").value = f.nome;
  document.getElementById("input-diretor").value = f.diretor;
  inputData.value = f.dataLancamento;
  document.getElementById("input-duracao").value = f.duracao;
  document.getElementById("input-streaming").value = f.streaming ? "true" : "false";
  document.getElementById("input-poster").value = f.poster;
  campoIndiceEdicao.value = i;
  tituloModal.innerText = "Editar Filme ou Série";
  botaoSalvar.innerText = "Atualizar";
  valorAvaliacao = f.avaliacao;
  atualizarEstrelas(f.avaliacao);
  inputAvaliacao.value = String(f.avaliacao);
  limparErro();
  modalInstance.show();
}

function removerFilme(i) {
  if (confirm("Excluir este filme ou série?")) {
    catalogo.splice(i, 1);
    renderizarCatalogo();
    mostrarAvisoRapido("Filme ou série excluído!");
  }
}

function calcularMediaAvaliacoes(lista) {
  if (lista.length === 0) return 0;
  return lista.reduce((t, f) => t + f.avaliacao, 0) / lista.length;
}

function filtrarMelhores() {
  const listaFiltrada = catalogo.filter(f => f.avaliacao > 6);
  if (listaFiltrada.length === 0) mostrarMensagemCatalogo("Nenhum filme ou série com avaliação maior que 6.");
  else renderizarCatalogo(listaFiltrada);
}
function filtrarStreaming() {
  const listaFiltrada = catalogo.filter(f => f.streaming);
  if (listaFiltrada.length === 0) mostrarMensagemCatalogo("Nenhum filme ou série em streaming.");
  else renderizarCatalogo(listaFiltrada);
}

// usar o bendito reduce para achar alvo sem criar array separado só de durações
function mostrarMaiorOuMenor(tipo) {
  if (catalogo.length === 0) { mostrarMensagemCatalogo("Nenhum item cadastrado."); return; }
  const alvo = catalogo.reduce((ref, f) => {
    if (tipo === "maior") return f.duracao > ref ? f.duracao : ref;
    return f.duracao < ref ? f.duracao : ref;
  }, catalogo[0].duracao);
  const empatados = catalogo.filter(f => f.duracao === alvo);
  renderizarCatalogo(empatados);
}

function mostrarMedia() {
  if (catalogo.length === 0) { mostrarMensagemCatalogo("Nenhum item cadastrado."); return; }
  const media = calcularMediaAvaliacoes(catalogo).toFixed(2);
  mostrarMensagemCatalogo("Média das avaliações: " + media);
}

function buscarPorNome() {
  const termo = (campoBusca.value || "").trim().toLowerCase();
  if (!termo) { mostrarMensagemCatalogo("Digite um nome para buscar."); return; }
  const filme = catalogo.find(f => f.nome.toLowerCase() === termo);
  if (!filme) mostrarMensagemCatalogo(`Nenhum filme ou série com o nome: "${campoBusca.value}"`);
  else renderizarCatalogo([filme]);
}

function mostrarMensagemCatalogo(msg) {
  lista.innerHTML = `<p class="mensagem-filtro">${msg}</p>`;
}

function criarCardFilme(f, idxOriginal) {
  const card = document.createElement("div");
  card.className = "filme-card";

  const img = document.createElement("img");
  img.src = f.poster ? f.poster : "https://via.placeholder.com/70x100?text=Poster";
  img.alt = "Poster de " + f.nome;

  const info = document.createElement("div");
  info.className = "filme-info";
  info.innerHTML =
    `<strong>${f.nome}</strong><br>` +
    `Diretor: ${f.diretor}<br>` +
    `Avaliação: ${gerarEstrelasLeitura(f.avaliacao)}<br>` +
    `Lançamento: ${formatarData(f.dataLancamento)}<br>` +
    `Duração: ${f.duracao} min<br>` +
    `Streaming: ${f.streaming ? "Sim" : "Não"}`;

  const acoes = document.createElement("div");
  acoes.className = "filme-acoes";

  const btnEditar = document.createElement("button");
  btnEditar.innerHTML = "✏️ Editar";
  btnEditar.onclick = () => editarFilme(idxOriginal);
  btnEditar.setAttribute("aria-label", "Editar " + f.nome);

  const btnExcluir = document.createElement("button");
  btnExcluir.innerHTML = "🗑️ Excluir";
  btnExcluir.onclick = () => removerFilme(idxOriginal);
  btnExcluir.setAttribute("aria-label", "Excluir " + f.nome);

  acoes.appendChild(btnEditar);
  acoes.appendChild(btnExcluir);
  card.appendChild(img);
  card.appendChild(info);
  card.appendChild(acoes);
  return card;
}

function renderizarCatalogo(filmes) {
  filmes = filmes || catalogo;
  lista.innerHTML = "";
  if (filmes.length === 0) {
    mostrarMensagemCatalogo("Nenhum filme ou série encontrado.");
    return;
  }
  const frag = document.createDocumentFragment();
  const usandoListaCompleta = filmes === catalogo;
  filmes.forEach((f, i) => {
    const idxOriginal = usandoListaCompleta ? i : catalogo.indexOf(f);
    frag.appendChild(criarCardFilme(f, idxOriginal));
  });
  lista.appendChild(frag);
}

// init
valorAvaliacao = 0;
inputAvaliacao.value = "0";
atualizarEstrelas(0);
renderizarCatalogo();