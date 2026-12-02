
/* =========================================
   KYNENCE LAB — BIBLIOTECA MULTIMÉDIA
========================================= */

(() => {
    "use strict";

    const supabase = window.kynenceSupabase;
    const BUCKET = "materiais";
    const LIMITE_MB = 50;

    const lista = document.getElementById("lista-biblioteca");
    const mensagem = document.getElementById("biblioteca-message");
    const pesquisa = document.getElementById("pesquisa-biblioteca");
    const filtro = document.getElementById("filtro-biblioteca");
    const uploadBtn = document.getElementById("upload-media-btn");

    if (!supabase || !lista || !mensagem || !uploadBtn) {
        console.error("Biblioteca: elementos ou cliente Supabase não encontrados.");
        return;
    }

    let ficheiros = [];

    function mostrarMensagem(texto, tipo = "info") {
        mensagem.textContent = texto;
        mensagem.className = `library-message ${tipo}`;
    }

    function formatarTamanho(bytes) {
        if (!Number.isFinite(bytes)) return "Tamanho desconhecido";
        if (bytes < 1024) return `${bytes} B`;
        if (bytes < 1024 * 1024) {
            return `${(bytes / 1024).toFixed(1)} KB`;
        }
        return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
    }

    function atualizarEstatisticas() {
        const imagens = ficheiros.filter(f =>
            f.metadata?.mimetype?.startsWith("image/")
        ).length;

        document.getElementById("total-ficheiros").textContent =
            ficheiros.length;

        document.getElementById("total-imagens").textContent =
            imagens;

        document.getElementById("total-outros").textContent =
            ficheiros.length - imagens;
    }

    function obterURL(caminho) {
        const { data } = supabase.storage
            .from(BUCKET)
            .getPublicUrl(caminho);

        return data.publicUrl;
    }

    function criarElemento(tag, classe, texto) {
        const elemento = document.createElement(tag);
        if (classe) elemento.className = classe;
        if (texto !== undefined) elemento.textContent = texto;
        return elemento;
    }

    function renderizarFicheiros() {
        const termo = pesquisa.value.trim().toLowerCase();
        const tipo = filtro.value;

        const resultados = ficheiros.filter(ficheiro => {
            const nome = ficheiro.name.toLowerCase();
            const mimetype = ficheiro.metadata?.mimetype || "";
            const imagem = mimetype.startsWith("image/");

            const correspondePesquisa = nome.includes(termo);

            const correspondeTipo =
                tipo === "todos" ||
                (tipo === "imagem" && imagem) ||
                (tipo === "outros" && !imagem);

            return correspondePesquisa && correspondeTipo;
        });

        lista.replaceChildren();

        if (resultados.length === 0) {
            lista.appendChild(
                criarElemento(
                    "div",
                    "library-empty",
                    ficheiros.length === 0
                        ? "Ainda não existem ficheiros nesta biblioteca."
                        : "Não foram encontrados ficheiros."
                )
            );
            return;
        }

        resultados.forEach(ficheiro => {
            const card = criarElemento("article", "library-card");
            const preview = criarElemento("div", "library-preview");
            const info = criarElemento("div", "library-card-info");
            const actions = criarElemento("div", "library-card-actions");

            const mimetype = ficheiro.metadata?.mimetype || "";
            const tamanho = ficheiro.metadata?.size;

            const caminho = ficheiro.name;
            const url = obterURL(caminho);

            if (mimetype.startsWith("image/")) {
                const imagem = document.createElement("img");
                imagem.src = url;
                imagem.alt = ficheiro.name;
                imagem.loading = "lazy";
                preview.appendChild(imagem);
            } else {
                preview.appendChild(
                    criarElemento("span", "library-file-icon", "📄")
                );
            }

            info.appendChild(
                criarElemento("span", "library-file-name", ficheiro.name)
            );

            info.appendChild(
                criarElemento(
                    "span",
                    "library-file-size",
                    formatarTamanho(tamanho)
                )
            );

            if (ficheiro.created_at) {
                info.appendChild(
                    criarElemento(
                        "span",
                        "library-file-date",
                        new Date(ficheiro.created_at).toLocaleDateString("pt-PT")
                    )
                );
            }

            const abrir = criarElemento("button", "", "Abrir");
            abrir.type = "button";

            abrir.addEventListener("click", () => {
                window.open(url, "_blank", "noopener,noreferrer");
            });

            const eliminar = criarElemento(
                "button",
                "library-delete",
                "Eliminar"
            );
            eliminar.type = "button";

            eliminar.addEventListener("click", () => {
                eliminarFicheiro(caminho);
            });

            actions.append(abrir, eliminar);
            card.append(preview, info, actions);
            lista.appendChild(card);
        });
    }

    async function carregarFicheiros() {
        lista.replaceChildren(
            criarElemento("div", "library-loading", "A carregar ficheiros...")
        );

        const { data, error } = await supabase.storage
            .from(BUCKET)
            .list("", {
                limit: 100,
                offset: 0,
                sortBy: { column: "name", order: "asc" }
            });

        if (error) {
            console.error("Erro ao carregar biblioteca:", error);
            mostrarMensagem(
                "Não foi possível carregar a biblioteca. Verifica as permissões do Storage.",
                "error"
            );
            lista.replaceChildren();
            return;
        }

        ficheiros = (data || []).filter(item => item.id);

        atualizarEstatisticas();
        renderizarFicheiros();
        mostrarMensagem("");
    }


async function carregarNovoFicheiro(arquivo) {
    if (!arquivo) return;

    const limiteBytes = LIMITE_MB * 1024 * 1024;

    const formatosPermitidos = [
        "image/jpeg",
        "image/png",
        "image/webp",
        "image/gif",
        "application/pdf"
    ];

    if (!formatosPermitidos.includes(arquivo.type)) {
        mostrarMensagem(
            "Formato não permitido. Utiliza JPG, PNG, WEBP, GIF ou PDF.",
            "error"
        );
        return;
    }

    if (arquivo.size > limiteBytes) {
        mostrarMensagem(
            `O ficheiro ultrapassa o limite de ${LIMITE_MB} MB.`,
            "error"
        );
        return;
    }

    const nomeSeguro = arquivo.name
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-zA-Z0-9._-]/g, "-")
        .replace(/-+/g, "-");

    const identificador = crypto.randomUUID();
    const caminho = `${identificador}-${nomeSeguro}`;

    uploadBtn.disabled = true;
    mostrarMensagem("A carregar ficheiro...", "info");

    try {
        const { error } = await supabase.storage
            .from(BUCKET)
            .upload(caminho, arquivo, {
                cacheControl: "3600",
                upsert: false,
                contentType: arquivo.type
            });

        if (error) {
            throw error;
        }

        mostrarMensagem(
            "Ficheiro carregado com sucesso.",
            "success"
        );

        await carregarFicheiros();

    } catch (error) {
        console.error("Erro no carregamento:", error);

        mostrarMensagem(
            "Não foi possível carregar o ficheiro: " +
            (error.message || "Erro inesperado."),
            "error"
        );

    } finally {
        uploadBtn.disabled = false;
    }
}


    async function eliminarFicheiro(caminho) {
        const confirmar = window.confirm(
            `Tens a certeza de que pretendes eliminar "${caminho}"?`
        );

        if (!confirmar) return;

        mostrarMensagem("A eliminar ficheiro...", "info");

        const { error } = await supabase.storage
            .from(BUCKET)
            .remove([caminho]);

        if (error) {
            console.error("Erro ao eliminar ficheiro:", error);
            mostrarMensagem(
                "Não foi possível eliminar o ficheiro: " + error.message,
                "error"
            );
            return;
        }

        mostrarMensagem("Ficheiro eliminado com sucesso.", "success");
        await carregarFicheiros();
    }

    function configurarUpload() {
        const input = document.createElement("input");

        input.type = "file";
        input.accept = "image/jpeg,image/png,image/webp,image/gif,application/pdf";
        input.hidden = true;

        document.body.appendChild(input);

        uploadBtn.disabled = false;

        uploadBtn.addEventListener("click", () => {
            input.click();
        });

        input.addEventListener("change", async () => {
            const arquivo = input.files?.[0];

            if (arquivo) {
                await carregarNovoFicheiro(arquivo);
            }

            input.value = "";
        });
    }

    function aguardarAutenticacao() {
        if (document.body.classList.contains("admin-authenticated")) {
            iniciarBiblioteca();
            return;
        }

        const observador = new MutationObserver(() => {
            if (document.body.classList.contains("admin-authenticated")) {
                observador.disconnect();
                iniciarBiblioteca();
            }
        });

        observador.observe(document.body, {
            attributes: true,
            attributeFilter: ["class"]
        });

        setTimeout(() => {
            observador.disconnect();

            if (!document.body.classList.contains("admin-authenticated")) {
                mostrarMensagem(
                    "Não foi possível confirmar a autenticação administrativa.",
                    "error"
                );
            }
        }, 15000);
    }

    function iniciarBiblioteca() {
        configurarUpload();

        pesquisa.addEventListener("input", renderizarFicheiros);
        filtro.addEventListener("change", renderizarFicheiros);

        carregarFicheiros();
    }

    aguardarAutenticacao();

})();
