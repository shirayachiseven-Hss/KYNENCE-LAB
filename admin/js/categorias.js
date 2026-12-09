
/* =========================================================
   KYNENCE LAB
   GESTÃO DE CATEGORIAS
   V2.0 — IMAGENS E SUPABASE STORAGE
========================================================= */

(() => {
    "use strict";

    const supabase = window.kynenceSupabase;

    const lista = document.getElementById("lista-categorias");
    const pesquisa = document.getElementById("pesquisa-categorias");
    const mensagem = document.getElementById("categorias-message");

    const modal = document.getElementById("categoria-modal");
    const formulario = document.getElementById("categoria-form");

    const campoId = document.getElementById("categoria-id");
    const campoNome = document.getElementById("categoria-nome");
    const campoSlug = document.getElementById("categoria-slug");
    const campoDescricao = document.getElementById("categoria-descricao");
    const campoImagem = document.getElementById("categoria-imagem");
    const preview = document.getElementById("categoria-imagem-preview");

    const tituloModal = document.getElementById("categoria-modal-titulo");
    const botaoGuardar = document.getElementById("guardar-categoria-btn");

    const BUCKET = "categorias";
    const TAMANHO_MAXIMO = 5 * 1024 * 1024;

    const TIPOS_PERMITIDOS = [
        "image/jpeg",
        "image/png",
        "image/webp"
    ];

    let categorias = [];
    let slugManual = false;
    let imagemAtual = null;
    let ficheiroPreviewURL = null;

    // =====================================================
    // MENSAGENS
    // =====================================================

    function mostrarMensagem(texto, tipo = "info") {
        mensagem.textContent = texto;
        mensagem.dataset.type = tipo;
    }

    function criarElemento(tag, classe, texto = "") {
        const elemento = document.createElement(tag);

        if (classe) elemento.className = classe;

        elemento.textContent = texto;

        return elemento;
    }

    function gerarSlug(texto) {
        return texto
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLowerCase()
            .trim()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-+|-+$/g, "");
    }

    // =====================================================
    // PRÉ-VISUALIZAÇÃO
    // =====================================================

    function limparPreviewURL() {
        if (ficheiroPreviewURL) {
            URL.revokeObjectURL(ficheiroPreviewURL);
            ficheiroPreviewURL = null;
        }
    }

    function mostrarPreview(url) {
        preview.replaceChildren();

        if (!url) {
            preview.appendChild(
                criarElemento(
                    "span",
                    "",
                    "Pré-visualização da imagem"
                )
            );
            return;
        }

        const imagem = document.createElement("img");

        imagem.src = url;
        imagem.alt = "Pré-visualização da categoria";

        preview.appendChild(imagem);
    }

    campoImagem.addEventListener("change", () => {
        limparPreviewURL();

        const ficheiro = campoImagem.files[0];

        if (!ficheiro) {
            mostrarPreview(imagemAtual);
            return;
        }

        if (!TIPOS_PERMITIDOS.includes(ficheiro.type)) {
            campoImagem.value = "";

            mostrarPreview(imagemAtual);

            mostrarMensagem(
                "Formato inválido. Utiliza JPG, PNG ou WebP.",
                "error"
            );

            return;
        }

        if (ficheiro.size > TAMANHO_MAXIMO) {
            campoImagem.value = "";

            mostrarPreview(imagemAtual);

            mostrarMensagem(
                "A imagem ultrapassa o limite de 5 MB.",
                "error"
            );

            return;
        }

        ficheiroPreviewURL = URL.createObjectURL(ficheiro);

        mostrarPreview(ficheiroPreviewURL);
        mostrarMensagem("Imagem selecionada.", "success");
    });

    // =====================================================
    // ESTATÍSTICAS
    // =====================================================

    function atualizarEstatisticas() {
        const total = categorias.length;

        const utilizadas = categorias.filter(
            categoria => categoria.total_artigos > 0
        ).length;

        document.getElementById("total-categorias").textContent = total;

        document.getElementById("categorias-utilizadas").textContent =
            utilizadas;

        document.getElementById("categorias-vazias").textContent =
            total - utilizadas;
    }

    // =====================================================
    // LISTAR CATEGORIAS
    // =====================================================

    function renderizarCategorias() {
        const termo = pesquisa.value.trim().toLowerCase();

        const filtradas = categorias.filter(categoria => {
            return (
                categoria.nome.toLowerCase().includes(termo) ||
                categoria.slug.toLowerCase().includes(termo) ||
                (categoria.descricao || "").toLowerCase().includes(termo)
            );
        });

        lista.replaceChildren();

        if (filtradas.length === 0) {
            lista.appendChild(
                criarElemento(
                    "div",
                    "categories-empty",
                    "Não foram encontradas categorias."
                )
            );

            return;
        }

        filtradas.forEach(categoria => {
            const card = criarElemento("article", "category-card");

            if (categoria.imagem) {
                const imagem = document.createElement("img");

                imagem.src = categoria.imagem;
                imagem.alt = categoria.nome;
                imagem.className = "category-admin-image";
                imagem.loading = "lazy";

                card.appendChild(imagem);
            }

            const info = criarElemento("div", "category-info");

            const nome = criarElemento(
                "h3",
                "category-name",
                categoria.nome
            );

            const descricao = criarElemento(
                "p",
                "category-description",
                categoria.descricao || "Sem descrição."
            );

            const slug = criarElemento(
                "span",
                "category-slug",
                `Slug: ${categoria.slug}`
            );

            const utilizacao = criarElemento(
                "span",
                "category-usage",
                `${categoria.total_artigos} artigo(s)`
            );

            info.append(nome, descricao, slug, utilizacao);

            const acoes = criarElemento("div", "category-actions");

            const editar = criarElemento(
                "button",
                "category-edit",
                "Editar"
            );

            editar.type = "button";

            editar.addEventListener("click", () => {
                abrirModal(categoria);
            });

            const eliminar = criarElemento(
                "button",
                "category-delete",
                "Eliminar"
            );

            eliminar.type = "button";

            eliminar.addEventListener("click", () => {
                eliminarCategoria(categoria.id, eliminar);
            });

            acoes.append(editar, eliminar);

            card.append(info, acoes);

            lista.appendChild(card);
        });
    }

    // =====================================================
    // CARREGAR DADOS
    // =====================================================

    async function carregarCategorias() {
        if (!supabase) {
            mostrarMensagem(
                "A ligação ao Supabase não está disponível.",
                "error"
            );
            return;
        }

        lista.replaceChildren(
            criarElemento(
                "div",
                "categories-loading",
                "A carregar categorias..."
            )
        );

        const [categoriasResult, artigosResult] = await Promise.all([
            supabase
                .from("categorias")
                .select("id, nome, slug, descricao, imagem, created_at")
                .order("nome", { ascending: true }),

            supabase
                .from("artigos")
                .select("id, categoria_id")
        ]);

        if (categoriasResult.error || artigosResult.error) {
            console.error(
                "[KYNENCE] Erro ao carregar categorias:",
                categoriasResult.error || artigosResult.error
            );

            mostrarMensagem(
                "Não foi possível carregar as categorias.",
                "error"
            );

            lista.replaceChildren(
                criarElemento(
                    "div",
                    "categories-empty",
                    "Erro ao carregar categorias."
                )
            );

            return;
        }

        const contagens = {};

        (artigosResult.data || []).forEach(artigo => {
            if (artigo.categoria_id) {
                contagens[artigo.categoria_id] =
                    (contagens[artigo.categoria_id] || 0) + 1;
            }
        });

        categorias = (categoriasResult.data || []).map(categoria => ({
            ...categoria,
            total_artigos: contagens[categoria.id] || 0
        }));

        atualizarEstatisticas();
        renderizarCategorias();

        mostrarMensagem(
            `${categorias.length} categoria(s) carregada(s).`,
            "success"
        );
    }

    // =====================================================
    // UPLOAD DE IMAGEM
    // =====================================================

    async function enviarImagem(ficheiro, slug) {
        const extensao = ficheiro.name
            .split(".")
            .pop()
            .toLowerCase();

        const nomeSeguro = gerarSlug(slug) || "categoria";

        const caminho =
            `${nomeSeguro}/${Date.now()}.${extensao}`;

        const { data, error } = await supabase
            .storage
            .from(BUCKET)
            .upload(caminho, ficheiro, {
                cacheControl: "3600",
                upsert: false,
                contentType: ficheiro.type
            });

        if (error) {
            throw error;
        }

        const { data: urlData } = supabase
            .storage
            .from(BUCKET)
            .getPublicUrl(data.path);

        if (!urlData?.publicUrl) {
            throw new Error("Não foi possível obter o endereço da imagem.");
        }

        return {
            url: urlData.publicUrl,
            caminho: data.path
        };
    }

    // =====================================================
    // REMOVER IMAGEM ANTIGA
    // =====================================================

    function obterCaminhoImagem(url) {
        if (!url) return null;

        try {
            const endereco = new URL(url);

            const marcador = `/storage/v1/object/public/${BUCKET}/`;

            const posicao = endereco.pathname.indexOf(marcador);

            if (posicao === -1) return null;

            return decodeURIComponent(
                endereco.pathname.slice(posicao + marcador.length)
            );

        } catch (erro) {
            console.warn(
                "[KYNENCE] Não foi possível interpretar a imagem antiga.",
                erro
            );

            return null;
        }
    }

    async function removerImagem(url) {
        const caminho = obterCaminhoImagem(url);

        if (!caminho) return;

        const { error } = await supabase
            .storage
            .from(BUCKET)
            .remove([caminho]);

        if (error) {
            console.warn(
                "[KYNENCE] Não foi possível remover a imagem antiga:",
                error
            );
        }
    }

    // =====================================================
    // ABRIR E FECHAR MODAL
    // =====================================================

    function abrirModal(categoria = null) {
        limparPreviewURL();

        formulario.reset();

        campoId.value = "";
        imagemAtual = null;
        slugManual = false;

        if (categoria) {
            tituloModal.textContent = "Editar categoria";

            campoId.value = categoria.id;
            campoNome.value = categoria.nome;
            campoSlug.value = categoria.slug;
            campoDescricao.value = categoria.descricao || "";

            imagemAtual = categoria.imagem || null;

            slugManual = true;
        } else {
            tituloModal.textContent = "Nova categoria";
        }

        mostrarPreview(imagemAtual);

        modal.classList.add("active");
        modal.setAttribute("aria-hidden", "false");

        campoNome.focus();
    }

    function fecharModal() {
        limparPreviewURL();

        modal.classList.remove("active");
        modal.setAttribute("aria-hidden", "true");

        formulario.reset();

        campoId.value = "";
        imagemAtual = null;
        slugManual = false;

        mostrarPreview(null);
    }

    // =====================================================
    // CRIAR OU EDITAR CATEGORIA
    // =====================================================

    async function guardarCategoria(evento) {
        evento.preventDefault();

        if (!supabase) {
            mostrarMensagem("Supabase indisponível.", "error");
            return;
        }

        const id = campoId.value;

        const nome = campoNome.value.trim();
        const slug = gerarSlug(campoSlug.value);
        const descricao = campoDescricao.value.trim();
        const ficheiro = campoImagem.files[0];

        if (!nome || !slug) {
            mostrarMensagem(
                "Preenche o nome e o slug da categoria.",
                "error"
            );
            return;
        }

        if (nome.length > 100 || slug.length > 120) {
            mostrarMensagem(
                "O nome ou o slug ultrapassa o limite permitido.",
                "error"
            );
            return;
        }

        if (ficheiro) {
            if (!TIPOS_PERMITIDOS.includes(ficheiro.type)) {
                mostrarMensagem(
                    "Formato de imagem não permitido.",
                    "error"
                );
                return;
            }

            if (ficheiro.size > TAMANHO_MAXIMO) {
                mostrarMensagem(
                    "A imagem ultrapassa o limite de 5 MB.",
                    "error"
                );
                return;
            }
        }

        botaoGuardar.disabled = true;
        botaoGuardar.textContent = "A guardar...";

        mostrarMensagem("A guardar categoria...");

        let imagemNova = null;

        try {
            if (ficheiro) {
                mostrarMensagem("A enviar imagem...");

                imagemNova = await enviarImagem(ficheiro, slug);
            }

            const dados = {
                nome,
                slug,
                descricao: descricao || null
            };

            if (imagemNova) {
                dados.imagem = imagemNova.url;
            } else if (!id) {
                dados.imagem = null;
            }

            mostrarMensagem("A guardar categoria...");

            let resultado;

            if (id) {
                resultado = await supabase
                    .from("categorias")
                    .update(dados)
                    .eq("id", id)
                    .select("id")
                    .maybeSingle();
            } else {
                resultado = await supabase
                    .from("categorias")
                    .insert(dados)
                    .select("id")
                    .single();
            }

            if (resultado.error || !resultado.data) {
                console.error(
                    "[KYNENCE] Erro ao guardar categoria:",
                    resultado.error
                );

                if (imagemNova) {
                    await removerImagem(imagemNova.url);
                }

                const duplicada = resultado.error?.code === "23505";

                mostrarMensagem(
                    duplicada
                        ? "Já existe uma categoria com esse nome ou slug."
                        : "Não foi possível guardar a categoria.",
                    "error"
                );

                return;
            }

            if (imagemNova && imagemAtual) {
                await removerImagem(imagemAtual);
            }

            fecharModal();

            mostrarMensagem(
                id
                    ? "Categoria atualizada com sucesso."
                    : "Categoria criada com sucesso.",
                "success"
            );

            await carregarCategorias();

        } catch (erro) {
            console.error(
                "[KYNENCE] Erro ao guardar categoria:",
                erro
            );

            if (imagemNova) {
                await removerImagem(imagemNova.url);
            }

            mostrarMensagem(
                "Ocorreu um erro ao enviar ou guardar a imagem.",
                "error"
            );

        } finally {
            botaoGuardar.disabled = false;
            botaoGuardar.textContent = "Guardar categoria";
        }
    }

    // =====================================================
    // ELIMINAR CATEGORIA
    // =====================================================

    async function eliminarCategoria(id, botao) {
        const categoria = categorias.find(item => item.id === id);

        if (!categoria) return;

        const confirmar = window.confirm(
            `Pretendes eliminar a categoria "${categoria.nome}"?`
        );

        if (!confirmar) return;

        botao.disabled = true;

        mostrarMensagem("A verificar artigos associados...");

        const { count, error: erroContagem } = await supabase
            .from("artigos")
            .select("id", { count: "exact", head: true })
            .eq("categoria_id", id);

        if (erroContagem) {
            console.error(erroContagem);

            mostrarMensagem(
                "Não foi possível verificar os artigos associados.",
                "error"
            );

            botao.disabled = false;
            return;
        }

        if (count > 0) {
            mostrarMensagem(
                `Esta categoria possui ${count} artigo(s). Transfere os artigos para outra categoria antes de a eliminar.`,
                "error"
            );

            botao.disabled = false;
            return;
        }

        const { data, error } = await supabase
            .from("categorias")
            .delete()
            .eq("id", id)
            .select("id")
            .maybeSingle();

        if (error || !data) {
            console.error(
                "[KYNENCE] Erro ao eliminar categoria:",
                error
            );

            mostrarMensagem(
                "Não foi possível eliminar a categoria.",
                "error"
            );

            botao.disabled = false;
            return;
        }

        if (categoria.imagem) {
            await removerImagem(categoria.imagem);
        }

        mostrarMensagem(
            "Categoria eliminada com sucesso.",
            "success"
        );

        await carregarCategorias();
    }

    // =====================================================
    // EVENTOS
    // =====================================================

    document
        .getElementById("nova-categoria-btn")
        .addEventListener("click", () => abrirModal());

    document
        .getElementById("fechar-modal-categoria")
        .addEventListener("click", fecharModal);

    document
        .getElementById("cancelar-categoria-btn")
        .addEventListener("click", fecharModal);

    modal.addEventListener("click", evento => {
        if (evento.target === modal) {
            fecharModal();
        }
    });

    document.addEventListener("keydown", evento => {
        if (
            evento.key === "Escape" &&
            modal.classList.contains("active")
        ) {
            fecharModal();
        }
    });

    campoNome.addEventListener("input", () => {
        if (!slugManual) {
            campoSlug.value = gerarSlug(campoNome.value);
        }
    });

    campoSlug.addEventListener("input", () => {
        slugManual = true;
    });

    pesquisa.addEventListener("input", renderizarCategorias);

    formulario.addEventListener("submit", guardarCategoria);

    // =====================================================
    // AUTENTICAÇÃO
    // =====================================================

    function aguardarAutenticacao() {
        if (document.body.classList.contains("admin-authenticated")) {
            carregarCategorias();
            return;
        }

        const observador = new MutationObserver(() => {
            if (document.body.classList.contains("admin-authenticated")) {
                observador.disconnect();
                carregarCategorias();
            }
        });

        observador.observe(document.body, {
            attributes: true,
            attributeFilter: ["class"]
        });

        setTimeout(() => observador.disconnect(), 15000);
    }

    if (document.readyState === "loading") {
        document.addEventListener(
            "DOMContentLoaded",
            aguardarAutenticacao
        );
    } else {
        aguardarAutenticacao();
    }

})();
