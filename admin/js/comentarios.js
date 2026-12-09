
/* =========================================
   KYNENCE LAB
   GESTÃO E MODERAÇÃO DE COMENTÁRIOS
========================================= */

(() => {
    "use strict";

    const supabase = window.kynenceSupabase;

    const lista = document.getElementById("lista-comentarios");
    const pesquisa = document.getElementById("pesquisa-comentarios");
    const filtro = document.getElementById("filtro-comentarios");
    const mensagem = document.getElementById("comentarios-message");

    let comentarios = [];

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

    function atualizarEstatisticas() {
        document.getElementById("total-comentarios").textContent =
            comentarios.length;

        document.getElementById("comentarios-pendentes").textContent =
            comentarios.filter(c => c.aprovado === false).length;

        document.getElementById("comentarios-aprovados").textContent =
            comentarios.filter(c => c.aprovado === true).length;
    }

    function formatarData(data) {
        if (!data) return "Data indisponível";

        const valor = new Date(data);

        return Number.isNaN(valor.getTime())
            ? "Data indisponível"
            : valor.toLocaleString("pt-PT");
    }

    // =====================================
    // APROVAR COMENTÁRIO
    // =====================================

    async function aprovarComentario(id, botao) {
        botao.disabled = true;
        mostrarMensagem("A aprovar comentário...");

        const { data, error } = await supabase
            .from("comentarios")
            .update({ aprovado: true })
            .eq("id", id)
            .eq("aprovado", false)
            .select("id")
            .maybeSingle();

        if (error || !data) {
            console.error("[KYNENCE] Erro ao aprovar:", error);

            mostrarMensagem(
                error
                    ? "Não foi possível aprovar o comentário."
                    : "O comentário não foi atualizado. Verifica o estado atual.",
                "error"
            );

            botao.disabled = false;
            return;
        }

        mostrarMensagem("Comentário aprovado com sucesso.", "success");

        await carregarComentarios();
    }

    // =====================================
    // ELIMINAR COMENTÁRIO
    // =====================================

    async function eliminarComentario(id, botao) {
        const confirmar = window.confirm(
            "Tens a certeza de que pretendes eliminar este comentário? Esta ação é permanente."
        );

        if (!confirmar) return;

        botao.disabled = true;
        mostrarMensagem("A eliminar comentário...");

        const { data, error } = await supabase
            .from("comentarios")
            .delete()
            .eq("id", id)
            .select("id")
            .maybeSingle();

        if (error || !data) {
            console.error("[KYNENCE] Erro ao eliminar:", error);

            mostrarMensagem(
                error
                    ? "Não foi possível eliminar o comentário."
                    : "O comentário não foi eliminado. Verifica se ainda existe.",
                "error"
            );

            botao.disabled = false;
            return;
        }

        mostrarMensagem("Comentário eliminado com sucesso.", "success");

        await carregarComentarios();
    }

    // =====================================
    // RENDERIZAR COMENTÁRIOS
    // =====================================

    function renderizarComentarios() {
        const termo = pesquisa.value.trim().toLowerCase();
        const estado = filtro.value;

        const filtrados = comentarios.filter(comentario => {
            const correspondeTexto =
                (comentario.conteudo || "").toLowerCase().includes(termo);

            const correspondeEstado =
                estado === "todos" ||
                (estado === "pendentes" && comentario.aprovado === false) ||
                (estado === "aprovados" && comentario.aprovado === true);

            return correspondeTexto && correspondeEstado;
        });

        lista.replaceChildren();

        if (filtrados.length === 0) {
            lista.appendChild(
                criarElemento(
                    "div",
                    "comments-empty",
                    "Não existem comentários para apresentar."
                )
            );

            return;
        }

        filtrados.forEach(comentario => {
            const card = criarElemento("article", "comment-card");

            const cabecalho = criarElemento("div", "comment-header");

            const autor = criarElemento(
                "span",
                "comment-author",
                comentario.nome ||
                comentario.profiles?.nome ||
                "Visitante"
            );

            const estadoComentario = criarElemento(
                "span",
                `comment-status ${
                    comentario.aprovado ? "approved" : "pending"
                }`,
                comentario.aprovado ? "Aprovado" : "Pendente"
            );

            cabecalho.append(autor, estadoComentario);

            const artigo = criarElemento(
                "p",
                "comment-article",
                `Artigo: ${comentario.artigos?.titulo || "Artigo não identificado"}`
            );

            const conteudo = criarElemento(
                "p",
                "comment-content",
                comentario.conteudo
            );

            const data = criarElemento(
                "span",
                "comment-date",
                formatarData(comentario.created_at)
            );

            const acoes = criarElemento("div", "comment-actions");

            if (comentario.aprovado === false) {
                const botaoAprovar = criarElemento(
                    "button",
                    "comment-approve",
                    "Aprovar"
                );

                botaoAprovar.type = "button";

                botaoAprovar.addEventListener("click", () => {
                    aprovarComentario(comentario.id, botaoAprovar);
                });

                acoes.appendChild(botaoAprovar);
            }

            const botaoEliminar = criarElemento(
                "button",
                "comment-delete",
                "Eliminar"
            );

            botaoEliminar.type = "button";

            botaoEliminar.addEventListener("click", () => {
                eliminarComentario(comentario.id, botaoEliminar);
            });

            acoes.appendChild(botaoEliminar);

            card.append(
                cabecalho,
                artigo,
                conteudo,
                data,
                acoes
            );

            lista.appendChild(card);
        });
    }

    // =====================================
    // CARREGAR COMENTÁRIOS
    // =====================================

    async function carregarComentarios() {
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
                "comments-loading",
                "A carregar comentários..."
            )
        );

        const { data, error } = await supabase
            .from("comentarios")
            .select(`
                id,
                nome,
                conteudo,
                aprovado,
                created_at,
                profiles (nome),
                artigos (titulo)
            `)
            .order("created_at", { ascending: false });

        if (error) {
            console.error("[KYNENCE] Erro:", error);

            mostrarMensagem(
                "Não foi possível carregar os comentários.",
                "error"
            );

            lista.replaceChildren(
                criarElemento(
                    "div",
                    "comments-empty",
                    "Erro ao carregar comentários."
                )
            );

            return;
        }

        comentarios = data || [];

        atualizarEstatisticas();
        renderizarComentarios();
    }

    // =====================================
    // PESQUISA E FILTROS
    // =====================================

    pesquisa.addEventListener("input", renderizarComentarios);
    filtro.addEventListener("change", renderizarComentarios);

    // =====================================
    // AUTENTICAÇÃO
    // =====================================

    function aguardarAutenticacao() {
        if (document.body.classList.contains("admin-authenticated")) {
            carregarComentarios();
            return;
        }

        const observador = new MutationObserver(() => {
            if (document.body.classList.contains("admin-authenticated")) {
                observador.disconnect();
                carregarComentarios();
            }
        });

        observador.observe(document.body, {
            attributes: true,
            attributeFilter: ["class"]
        });

        setTimeout(() => observador.disconnect(), 15000);
    }

    document.addEventListener(
        "DOMContentLoaded",
        aguardarAutenticacao
    );

})();
