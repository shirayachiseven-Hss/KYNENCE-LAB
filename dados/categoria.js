
/* =========================================================
   KYNENCE LAB
   SISTEMA DE CATEGORIAS
   V2.5 — VERSÃO LIMPA E ESTÁVEL

   Funcionalidades:
   - Leitura da categoria pela URL
   - Integração com o catálogo de artigos
   - Sincronização com Supabase
   - Compatibilidade com artigos estáticos e dinâmicos
   - Filtro de artigos publicados
   - Ordenação por data
   - Construção de links
   - Renderização de cartões
   - Tratamento de erros

   Estrutura:

   /index.html
   /artigos/artigo.html?id=UUID
   /artigos/o-que-e-inflacao.html?id=inflacao
   /categorias/categoria.html?categoria=economia

   ========================================================= */

(function () {

    "use strict";

    /* =====================================================
       1. LER A CATEGORIA DA URL
    ===================================================== */

    const parametrosCategoria =
        new URLSearchParams(window.location.search);

    const categoriaSlug =
        (
            parametrosCategoria.get("categoria") || ""
        )
        .trim()
        .toLowerCase();


    /* =====================================================
       2. ELEMENTOS DA PÁGINA
    ===================================================== */

    const categoryTitle =
        document.getElementById("categoryTitle");

    const categoryLabel =
        document.getElementById("categoryLabel");

    const categoryDescription =
        document.getElementById("categoryDescription");

    const categoryArticles =
        document.getElementById("categoryArticles");

    const categoryMetaDescription =
        document.getElementById("categoryMetaDescription");


    /* =====================================================
       3. OBTER CATÁLOGO DE CATEGORIAS
    ===================================================== */

    function obterCategorias() {

        if (
            Array.isArray(window.KYNENCE_CATEGORIAS)
        ) {

            return window.KYNENCE_CATEGORIAS;

        }

        if (
            Array.isArray(window.categorias)
        ) {

            return window.categorias;

        }

        return [];

    }


    /* =====================================================
       4. OBTER CATÁLOGO DE ARTIGOS
    ===================================================== */

    function obterArtigos() {

        if (
            Array.isArray(window.KYNENCE_ARTIGOS)
        ) {

            return window.KYNENCE_ARTIGOS;

        }

        return [];

    }


    /* =====================================================
       5. CONSTRUIR URL DO ARTIGO
    ===================================================== */

    function construirUrlArtigoCategoria(artigo) {

        if (!artigo) {

            return "#";

        }

        const id =
            String(artigo.id || "").trim();

        const slug =
            String(artigo.slug || "").trim();

        if (!id && !slug) {

            return "#";

        }

        let caminho =
            String(artigo.url || "").trim();

        caminho =
            caminho.replace(/^\.?\//, "");

        if (!caminho || caminho === "#") {

            caminho = "artigo.html";

        }

        if (caminho.startsWith("artigos/")) {

            caminho =
                caminho.substring("artigos/".length);

        }

        const destino =
            `../artigos/${caminho}`;

        const parametros =
            new URLSearchParams();

        if (id) {

            parametros.set("id", id);

        } else {

            parametros.set("slug", slug);

        }

        return `${destino}?${parametros.toString()}`;

    }


    /* =====================================================
       6. NAVEGAR PARA O ARTIGO
    ===================================================== */

    function abrirArtigoDaCategoria(artigo) {

        const url =
            construirUrlArtigoCategoria(artigo);

        if (!url || url === "#") {

            console.warn(
                "[KYNENCE] Não foi possível construir o link do artigo."
            );

            return;

        }

        window.location.href = url;

    }


    /* =====================================================
       7. MOSTRAR ESTADO VAZIO
    ===================================================== */

    function mostrarEstadoVazio() {

        if (!categoryArticles) {

            return;

        }

        categoryArticles.innerHTML = "";

        const estado =
            document.createElement("div");

        estado.className = "empty-state";

        const titulo =
            document.createElement("h3");

        titulo.textContent =
            "Ainda não existem artigos nesta categoria.";

        const descricao =
            document.createElement("p");

        descricao.textContent =
            "A KYNENCE LAB está preparando novos conteúdos.";

        estado.appendChild(titulo);

        estado.appendChild(descricao);

        categoryArticles.appendChild(estado);

    }


    /* =====================================================
       8. CRIAR CARTÃO DE ARTIGO
    ===================================================== */

    function criarCartaoArtigo(artigo) {

        const card =
            document.createElement("article");

        card.className = "article-card";


        /* CATEGORIA */

        const categoria =
            document.createElement("span");

        categoria.className = "article-category";

        categoria.textContent =
            (
                artigo.categoria ||
                "KYNENCE LAB"
            ).toUpperCase();


        /* TÍTULO */

        const titulo =
            document.createElement("h3");

        titulo.textContent =
            artigo.titulo ||
            "Artigo sem título";


        /* RESUMO */

        const resumo =
            document.createElement("p");

        resumo.textContent =
            artigo.resumo || "";


        /* METADADOS */

        const meta =
            document.createElement("div");

        meta.className = "article-card-meta";

        const data =
            artigo.data || "";

        const leitura =
            artigo.leitura || "";

        if (data && leitura) {

            meta.textContent =
                `${data} • ${leitura}`;

        } else {

            meta.textContent =
                data || leitura;

        }


        /* LINK */

        const link =
            document.createElement("a");

        link.className = "article-link";

        const urlArtigo =
            construirUrlArtigoCategoria(artigo);

        link.href = urlArtigo;

        link.textContent = "Ler artigo →";

        link.setAttribute(
            "aria-label",
            `Ler artigo: ${artigo.titulo || "Artigo"}`
        );


        /* MONTAR CARTÃO */

        card.appendChild(categoria);

        card.appendChild(titulo);

        card.appendChild(resumo);

        card.appendChild(meta);

        card.appendChild(link);

        return card;

    }


    /* =====================================================
       9. CARREGAR ARTIGOS DA CATEGORIA
    ===================================================== */

    function carregarArtigosDaCategoria() {

        if (!categoryArticles) {

            console.warn(
                "[KYNENCE] #categoryArticles não encontrado."
            );

            return;

        }

        const artigos =
            obterArtigos();

        const artigosDaCategoria =
            artigos.filter(function (artigo) {

                if (!artigo) {

                    return false;

                }

                const publicado =
                    artigo.publicado === true ||
                    String(artigo.publicado)
                        .trim()
                        .toLowerCase() === "true";

                if (!publicado) {

                    return false;

                }

                const slugArtigo =
                    String(artigo.categoriaSlug || "")
                        .trim()
                        .toLowerCase();

                return slugArtigo === categoriaSlug;

            });


        /* ORDENAR POR DATA */

        artigosDaCategoria.sort(function (a, b) {

            const dataA =
                a.dataISO
                    ? new Date(a.dataISO)
                    : new Date(0);

            const dataB =
                b.dataISO
                    ? new Date(b.dataISO)
                    : new Date(0);

            return dataB - dataA;

        });


        /* LIMPAR CONTEÚDO */

        categoryArticles.innerHTML = "";


        /* ESTADO VAZIO */

        if (artigosDaCategoria.length === 0) {

            mostrarEstadoVazio();

            return;

        }


        /* CRIAR CARTÕES */

        artigosDaCategoria.forEach(function (artigo) {

            const card =
                criarCartaoArtigo(artigo);

            categoryArticles.appendChild(card);

        });

        console.log(
            "[KYNENCE] Artigos da categoria carregados:",
            artigosDaCategoria.length
        );

    }


    /* =====================================================
       10. MOSTRAR ERRO
    ===================================================== */

    function mostrarErro(mensagem) {

        console.error(
            "[KYNENCE] Erro:",
            mensagem
        );

        if (categoryLabel) {

            categoryLabel.textContent = "KYNENCE LAB";

        }

        if (categoryTitle) {

            categoryTitle.textContent =
                "Categoria não encontrada";

        }

        if (categoryDescription) {

            categoryDescription.textContent = mensagem;

        }

        if (categoryMetaDescription) {

            categoryMetaDescription.content = mensagem;

        }

        if (!categoryArticles) {

            return;

        }

        categoryArticles.innerHTML = "";

        const estado =
            document.createElement("div");

        estado.className = "empty-state";

        const titulo =
            document.createElement("h3");

        titulo.textContent = "Ops!";

        const descricao =
            document.createElement("p");

        descricao.textContent = mensagem;

        const link =
            document.createElement("a");

        link.href = "../index.html";

        link.className = "article-link";

        link.textContent = "Voltar para a Home →";

        estado.appendChild(titulo);

        estado.appendChild(descricao);

        estado.appendChild(link);

        categoryArticles.appendChild(estado);

    }


/* =====================================================
   10.1. MOSTRAR IMAGEM DA CATEGORIA
===================================================== */


    function mostrarImagemCategoria(categoria) {
    
        const hero = document.getElementById("categoryHero");
    
        if (!hero) {
            console.warn("[KYNENCE] Banner da categoria não encontrado.");
            return;
        }
    
        const imagemUrl = String(categoria.imagem || "").trim();
    
        if (!imagemUrl) {
            hero.classList.add("category-hero-no-image");
            return;
        }
    
        try {
            const url = new URL(imagemUrl);
    
            if (url.protocol !== "https:" && url.protocol !== "http:") {
                return;
            }
    
            hero.style.backgroundImage =
                `url("${url.href}")`;
    
            hero.classList.add("category-hero-has-image");
    
        } catch (erro) {
            console.error("[KYNENCE] URL da imagem inválida:", erro);
            hero.classList.add("category-hero-no-image");
        }
    }

    

    /* =====================================================
       11. INICIAR CATEGORIA
    ===================================================== */

    function iniciarCategoria() {

        if (!categoryArticles) {

            console.error(
                "[KYNENCE] Elemento #categoryArticles não encontrado."
            );

            return;

        }

        const categorias =
            obterCategorias();

        if (categorias.length === 0) {

            mostrarErro(
                "O catálogo de categorias não foi carregado."
            );

            return;

        }

        if (!categoriaSlug) {

            mostrarErro(
                "Nenhuma categoria foi selecionada."
            );

            return;

        }

        const categoriaAtual =
            categorias.find(function (categoria) {

                return (
                    categoria &&
                    String(categoria.slug || "")
                        .trim()
                        .toLowerCase() === categoriaSlug
                );

            });

        if (!categoriaAtual) {

            mostrarErro(
                "A categoria que você procura não existe."
            );

            return;

        }
        
        /* IMAGEM DA CATEGORIA */

        mostrarImagemCategoria(categoriaAtual);

        /* TÍTULO DO DOCUMENTO */

        document.title =
            `${categoriaAtual.nome} — KYNENCE LAB`;


        /* LABEL */

        if (categoryLabel) {

            categoryLabel.textContent =
                String(
                    categoriaAtual.nome || "CATEGORIA"
                ).toUpperCase();

        }


        /* TÍTULO */

        if (categoryTitle) {

            categoryTitle.textContent =
                categoriaAtual.nome || "Artigos";

        }


        /* DESCRIÇÃO */

        if (categoryDescription) {

            categoryDescription.textContent =
                categoriaAtual.descricao ||
                "Explore os conteúdos desta categoria.";

        }


        /* META DESCRIPTION */

        if (categoryMetaDescription) {

            categoryMetaDescription.content =
                categoriaAtual.descricao ||
                `Explore os artigos de ${categoriaAtual.nome} no KYNENCE LAB.`;

        }


        /* CARREGAR ARTIGOS */

        carregarArtigosDaCategoria();

        console.log(
            "[KYNENCE] Categoria inicializada:",
            categoriaSlug
        );

    }


    /* =====================================================
       12. INICIALIZAÇÃO E SINCRONIZAÇÃO
    ===================================================== */

    async function inicializarPaginaCategoria() {

        if (window.__KYNENCE_CATEGORIA_INICIALIZADA) {
            return;
        }

        window.__KYNENCE_CATEGORIA_INICIALIZADA = true;

        try {

            console.log(
                "[KYNENCE] A aguardar sincronização..."
            );

            // Aguardar o catálogo de artigos.
            // Aguardar também o catálogo de categorias.

            await Promise.allSettled([

                window.KYNENCE_ARTIGOS_READY || Promise.resolve(),

                window.KYNENCE_CATEGORIAS_READY || Promise.resolve()

            ]);

            console.log(
                "[KYNENCE] Sincronização concluída."
            );

            console.log(
                "[KYNENCE] Categorias disponíveis:",
                window.KYNENCE_CATEGORIAS
            );

            iniciarCategoria();

        } catch (erro) {

            console.error(
                "[KYNENCE] Erro na inicialização:",
                erro
            );

            iniciarCategoria();

        }

    }


    /* =====================================================
       13. DOM READY
    ===================================================== */

    if (document.readyState === "loading") {

        document.addEventListener(
            "DOMContentLoaded",
            inicializarPaginaCategoria,
            {
                once: true
            }
        );

    } else {

        inicializarPaginaCategoria();

    }


    /* =====================================================
       14. EXPORTAÇÕES
    ===================================================== */

    window.obterCategorias =
        obterCategorias;

    window.obterArtigosCategoria =
        obterArtigos;

    window.carregarArtigosDaCategoria =
        carregarArtigosDaCategoria;

    window.iniciarCategoria =
        iniciarCategoria;

    window.construirUrlArtigoCategoria =
        construirUrlArtigoCategoria;

    window.abrirArtigoDaCategoria =
        abrirArtigoDaCategoria;


    console.log(
        "[KYNENCE] Sistema de categorias carregado."
    );

})();
