/* =========================================================
   KYNENCE LAB
   MOTOR EDITORIAL DE ARTIGOS
   V1.0

   Responsabilidades:

   - Ler o ID do artigo pela URL
   - Localizar o artigo em window.KYNENCE_ARTIGOS
   - Verificar se está publicado
   - Renderizar metadados
   - Renderizar blocos editoriais
   - Renderizar:
       • introducao
       • titulo
       • paragrafo
       • destaque
       • lista
       • citacao
       • tabela
       • imagem
       • conclusao
       • aviso
   - Criar artigos relacionados
   - Tratar erros de forma segura

   Exemplo:

   artigo.html?id=inflacao
   artigo.html?id=precos

   ========================================================= */


/* =========================================================
   1. ELEMENTOS DA PÁGINA
========================================================= */

const articlePage =
    document.getElementById("articlePage");

const articleCategory =
    document.getElementById("articleCategory");

const articleTitle =
    document.getElementById("articleTitle");

const articleSummary =
    document.getElementById("articleSummary");

const articleAuthor =
    document.getElementById("articleAuthor");

const articleDate =
    document.getElementById("articleDate");

const articleReadingTime =
    document.getElementById("articleReadingTime");

const articleUpdated =
    document.getElementById("articleUpdated");

const articleContent =
    document.getElementById("articleContent");

const relatedArticles =
    document.getElementById("relatedArticles");


/* =========================================================
   2. LER IDENTIFICADORES DO ARTIGO
========================================================= */

const parametrosArtigo =
    new URLSearchParams(
        window.location.search
    );

const artigoId =
    (
        parametrosArtigo.get("id") || ""
    )
    .trim()
    .toLowerCase();

const artigoSlug =
    (
        parametrosArtigo.get("slug") || ""
    )
    .trim()
    .toLowerCase();
/* =========================================================
   3. OBTENER CATÁLOGO
========================================================= */

function obterCatalogoArtigos() {

    if (
        Array.isArray(
            window.KYNENCE_ARTIGOS
        )
    ) {

        return window.KYNENCE_ARTIGOS;

    }

    return [];

}


/* =========================================================
   4. LOCALIZAR ARTIGO
========================================================= */

function encontrarArtigo() {
    
    const artigos =
        obterCatalogoArtigos();
    
    
    // Primeiro tenta localizar pelo ID.
    if (artigoId) {
        
        const encontradoPorId =
            artigos.find(function(artigo) {
                
                return (
                    artigo &&
                    String(artigo.id || "")
                    .trim()
                    .toLowerCase() === artigoId
                );
                
            });
        
        
        if (encontradoPorId) {
            return encontradoPorId;
        }
        
    }
    
    
    // Se não encontrou pelo ID, tenta pelo slug.
    if (artigoSlug || artigoId) {
        
        const slugPesquisa =
            artigoSlug || artigoId;
        
        
        return artigos.find(function(artigo) {
            
            return (
                artigo &&
                String(artigo.slug || "")
                .trim()
                .toLowerCase() === slugPesquisa
            );
            
        });
        
    }
    
    
    return null;
    
}
/* =========================================================
   5. MOSTRAR ERRO
========================================================= */

function mostrarErroArtigo(
    titulo,
    mensagem
) {

    if (articlePage) {

        articlePage.innerHTML = "";

    }


    const estado =
        document.createElement("section");

    estado.className =
        "article-error";


    const h1 =
        document.createElement("h1");

    h1.textContent =
        titulo;


    const p =
        document.createElement("p");

    p.textContent =
        mensagem;


    const link =
        document.createElement("a");

    link.href =
        "../index.html";

    link.className =
        "article-link";

    link.textContent =
        "Voltar para a Home →";


    estado.appendChild(h1);

    estado.appendChild(p);

    estado.appendChild(link);


    if (articlePage) {

        articlePage.appendChild(
            estado
        );

    }


    document.title =
        `${titulo} — KYNENCE LAB`;

}


/* =========================================================
   KYNENCE LAB
   MOTOR SEO V1.1 — CORRIGIDO
========================================================= */

function definirMetaSEO(atributo, nome, valor) {

    if (!valor) return;

    let elemento = document.querySelector(
        `meta[${atributo}="${nome}"]`
    );

    if (!elemento) {
        elemento = document.createElement("meta");
        elemento.setAttribute(atributo, nome);
        document.head.appendChild(elemento);
    }

    elemento.setAttribute("content", valor);
}


function definirLinkSEO(rel, href) {

    let elemento = document.querySelector(
        `link[rel="${rel}"]`
    );

    if (!elemento) {
        elemento = document.createElement("link");
        elemento.rel = rel;
        document.head.appendChild(elemento);
    }

    elemento.href = href;
}


function atualizarSEOArtigo(artigo) {

    if (!artigo) return;

    const siteUrl = "https://kynence-lab.netlify.app/";

    const tituloBase =
        artigo.seoTitulo ||
        artigo.titulo ||
        "Artigo";

    const tituloSEO =
        tituloBase.includes("KYNENCE LAB")
            ? tituloBase
            : `${tituloBase} | KYNENCE LAB`;

    const descricaoSEO = (
        artigo.seoDescricao ||
        artigo.resumo ||
        "Artigo de educação financeira e economia."
    ).trim().slice(0, 160);

    document.title = tituloSEO;

    // URL canónica
    const urlCanonica = new URL(
        "artigos/artigo.html",
        siteUrl
    );

    if (artigo.id) {
        urlCanonica.searchParams.set("id", artigo.id);
    } else if (artigo.slug) {
        urlCanonica.searchParams.set("slug", artigo.slug);
    }

    const urlFinal = urlCanonica.href;

    definirLinkSEO("canonical", urlFinal);

    // Imagem
    let imagemSEO = "";

    if (artigo.imagem) {
        try {
            imagemSEO = new URL(
                artigo.imagem,
                siteUrl
            ).href;
        } catch (erro) {
            console.warn(
                "[KYNENCE SEO] Imagem inválida:",
                artigo.imagem
            );
        }
    }

    // Atualizar diretamente a meta description
    let metaDescricao = document.querySelector(
        'meta[name="description"]'
    );
    
    if (!metaDescricao) {
        metaDescricao = document.createElement("meta");
        metaDescricao.name = "description";
        document.head.appendChild(metaDescricao);
    }
    
    metaDescricao.setAttribute(
        "content",
        descricaoSEO
    );
    

    // Open Graph
    definirMetaSEO("property", "og:type", "article");
    definirMetaSEO("property", "og:site_name", "KYNENCE LAB");
    definirMetaSEO("property", "og:title", tituloSEO);
    definirMetaSEO("property", "og:description", descricaoSEO);
    definirMetaSEO("property", "og:url", urlFinal);
    definirMetaSEO("property", "og:locale", "pt_AO");

    if (imagemSEO) {
        definirMetaSEO("property", "og:image", imagemSEO);
    }

    // Twitter Cards
    definirMetaSEO(
        "name",
        "twitter:card",
        imagemSEO ? "summary_large_image" : "summary"
    );

    definirMetaSEO("name", "twitter:title", tituloSEO);
    definirMetaSEO("name", "twitter:description", descricaoSEO);

    if (imagemSEO) {
        definirMetaSEO("name", "twitter:image", imagemSEO);
    }

    // Dados estruturados
    const schemaDados = {
        "@context": "https://schema.org",
        "@type": "BlogPosting",
        "headline": tituloBase,
        "description": descricaoSEO,

        "mainEntityOfPage": {
            "@type": "WebPage",
            "@id": urlFinal
        },

        "author": {
            "@type": "Person",
            "name": artigo.autor || "KYNENCE LAB"
        },

        "publisher": {
            "@type": "Organization",
            "name": "KYNENCE LAB",
            "url": siteUrl
        },

        "inLanguage": "pt-AO",

        "articleSection":
            artigo.categoria || "Educação Financeira"
    };

    if (artigo.dataISO) {
        schemaDados.datePublished = artigo.dataISO;
    }

    if (artigo.dataAtualizacaoISO) {
        schemaDados.dateModified = artigo.dataAtualizacaoISO;
    }

    if (imagemSEO) {
        schemaDados.image = [imagemSEO];
    }

    let schema = document.getElementById(
        "kynenceArticleSchema"
    );

    if (!schema) {
        schema = document.createElement("script");
        schema.id = "kynenceArticleSchema";
        schema.type = "application/ld+json";
        document.head.appendChild(schema);
    }

    schema.textContent = JSON.stringify(schemaDados);

    console.log(
        "[KYNENCE SEO V1.1] Metadados atualizados:",
        urlFinal
    );
}

/* =========================================================
   6. ATUALIZAR METADADOS
========================================================= */


function atualizarMetadados(artigo) {

    // Atualizar SEO
    atualizarSEOArtigo(artigo);

    // Categoria
    if (articleCategory) {
        articleCategory.textContent =
            (artigo.categoria || "KYNENCE LAB").toUpperCase();
    }

    // Título visível
    if (articleTitle) {
        articleTitle.textContent =
            artigo.titulo || "Artigo sem título";
    }

    // Resumo
    if (articleSummary) {
        articleSummary.textContent =
            artigo.resumo || "";
    }

    // Autor
    if (articleAuthor) {
        articleAuthor.textContent =
            artigo.autor || "KYNENCE LAB";
    }

    // Data
    if (articleDate) {
        articleDate.textContent =
            artigo.data || "";
    }

    // Tempo de leitura
    if (articleReadingTime) {
        articleReadingTime.textContent =
            artigo.tempoLeitura ||
            artigo.leitura ||
            "";
    }

    // Última atualização
    if (articleUpdated) {

        articleUpdated.textContent =
            artigo.dataAtualizacao
                ? `Atualizado em ${artigo.dataAtualizacao}`
                : "";
    }
}

/* =========================================================
   7. CRIAR ELEMENTO DE TEXTO
========================================================= */

function criarParagrafo(
    texto
) {

    const p =
        document.createElement("p");

    p.textContent =
        texto || "";

    return p;

}


/* =========================================================
   8. RENDERIZAR INTRODUÇÃO
========================================================= */

function renderizarIntroducao(
    bloco
) {

    const elemento =
        document.createElement("p");

    elemento.className =
        "article-introduction";

    elemento.textContent =
        bloco.texto || "";

    return elemento;

}


/* =========================================================
   9. RENDERIZAR TÍTULO
========================================================= */

function renderizarTitulo(
    bloco
) {

    const h2 =
        document.createElement("h2");

    h2.textContent =
        bloco.texto || "";

    return h2;

}


/* =========================================================
   10. RENDERIZAR PARÁGRAFO
========================================================= */

function renderizarParagrafo(
    bloco
) {

    return criarParagrafo(
        bloco.texto
    );

}


/* =========================================================
   11. RENDERIZAR DESTAQUE
========================================================= */

function renderizarDestaque(
    bloco
) {

    const div =
        document.createElement("aside");

    div.className =
        "article-highlight";


    if (bloco.titulo) {

        const titulo =
            document.createElement("h3");

        titulo.textContent =
            bloco.titulo;

        div.appendChild(
            titulo
        );

    }


    if (bloco.texto) {

        const texto =
            document.createElement("p");

        texto.textContent =
            bloco.texto;

        div.appendChild(
            texto
        );

    }


    return div;

}


/* =========================================================
   12. RENDERIZAR LISTA
========================================================= */

function renderizarLista(
    bloco
) {

    const lista =
        document.createElement("ul");

    lista.className =
        "article-list";


    if (
        !Array.isArray(
            bloco.itens
        )
    ) {

        return lista;

    }


    bloco.itens.forEach(
        function (item) {

            const li =
                document.createElement("li");

            li.textContent =
                item || "";

            lista.appendChild(
                li
            );

        }
    );


    return lista;

}


/* =========================================================
   13. RENDERIZAR CITAÇÃO
========================================================= */

function renderizarCitacao(
    bloco
) {

    const blockquote =
        document.createElement(
            "blockquote"
        );

    blockquote.className =
        "article-quote";


    blockquote.textContent =
        bloco.texto || "";


    return blockquote;

}


/* =========================================================
   14. RENDERIZAR TABELA
========================================================= */

function renderizarTabela(
    bloco
) {

    const wrapper =
        document.createElement("div");

    wrapper.className =
        "article-table-wrapper";


    const table =
        document.createElement("table");

    table.className =
        "article-table";


    /*
       Cabeçalho
    */

    if (
        Array.isArray(
            bloco.cabecalho
        )
    ) {

        const thead =
            document.createElement("thead");

        const tr =
            document.createElement("tr");


        bloco.cabecalho.forEach(
            function (celula) {

                const th =
                    document.createElement("th");

                th.textContent =
                    celula || "";

                tr.appendChild(
                    th
                );

            }
        );


        thead.appendChild(
            tr
        );

        table.appendChild(
            thead
        );

    }


    /*
       Corpo
    */

    if (
        Array.isArray(
            bloco.linhas
        )
    ) {

        const tbody =
            document.createElement("tbody");


        bloco.linhas.forEach(
            function (linha) {

                if (
                    !Array.isArray(
                        linha
                    )
                ) {

                    return;

                }


                const tr =
                    document.createElement("tr");


                linha.forEach(
                    function (celula) {

                        const td =
                            document.createElement("td");

                        td.textContent =
                            celula || "";

                        tr.appendChild(
                            td
                        );

                    }
                );


                tbody.appendChild(
                    tr
                );

            }
        );


        table.appendChild(
            tbody
        );

    }


    wrapper.appendChild(
        table
    );


    return wrapper;

}


/* =========================================================
   15. RENDERIZAR IMAGEM
========================================================= */

function renderizarImagem(
    bloco
) {

    const figure =
        document.createElement("figure");

    figure.className =
        "article-image";


    if (
        bloco.src
    ) {

        const img =
            document.createElement("img");

        img.src =
            bloco.src;

        img.alt =
            bloco.alt ||
            "";


        img.loading =
            "lazy";


        figure.appendChild(
            img
        );

    }


    if (
        bloco.legenda
    ) {

        const caption =
            document.createElement(
                "figcaption"
            );

        caption.textContent =
            bloco.legenda;


        figure.appendChild(
            caption
        );

    }


    return figure;

}


/* =========================================================
   16. RENDERIZAR CONCLUSÃO
========================================================= */

function renderizarConclusao(
    bloco
) {

    const section =
        document.createElement(
            "section"
        );

    section.className =
        "article-conclusion";


    if (
        bloco.titulo
    ) {

        const h2 =
            document.createElement("h2");

        h2.textContent =
            bloco.titulo;


        section.appendChild(
            h2
        );

    }


    if (
        bloco.texto
    ) {

        const p =
            document.createElement("p");

        p.textContent =
            bloco.texto;


        section.appendChild(
            p
        );

    }


    return section;

}


/* =========================================================
   17. RENDERIZAR AVISO
========================================================= */

function renderizarAviso(
    bloco
) {

    const aside =
        document.createElement("aside");

    aside.className =
        "article-notice";


    if (
        bloco.titulo
    ) {

        const h3 =
            document.createElement("h3");

        h3.textContent =
            bloco.titulo;


        aside.appendChild(
            h3
        );

    }


    if (
        bloco.texto
    ) {

        const p =
            document.createElement("p");

        p.textContent =
            bloco.texto;


        aside.appendChild(
            p
        );

    }


    return aside;

}


/* =========================================================
   18. RENDERIZAR BLOCO
========================================================= */

function renderizarBloco(
    bloco
) {

    if (
        !bloco ||
        !bloco.tipo
    ) {

        return null;

    }


    switch (
        String(
            bloco.tipo
        )
        .trim()
        .toLowerCase()
    ) {

        case "introducao":

            return renderizarIntroducao(
                bloco
            );


        case "titulo":

            return renderizarTitulo(
                bloco
            );


        case "paragrafo":

            return renderizarParagrafo(
                bloco
            );


        case "destaque":

            return renderizarDestaque(
                bloco
            );


        case "lista":

            return renderizarLista(
                bloco
            );


        case "citacao":

            return renderizarCitacao(
                bloco
            );


        case "tabela":

            return renderizarTabela(
                bloco
            );


        case "imagem":

            return renderizarImagem(
                bloco
            );


        case "conclusao":

            return renderizarConclusao(
                bloco
            );


        case "aviso":

            return renderizarAviso(
                bloco
            );


        default:

            console.warn(
                "[KYNENCE] Tipo de bloco desconhecido:",
                bloco.tipo
            );

            return null;

    }

}


/* =========================================================
   19. RENDERIZAR CONTEÚDO
========================================================= */

function renderizarConteudo(
    artigo
) {

    if (!articleContent) {

        console.warn(
            "[KYNENCE] #articleContent não encontrado."
        );

        return;

    }


    articleContent.innerHTML =
        "";


    if (
        !Array.isArray(
            artigo.conteudo
        ) ||
        artigo.conteudo.length === 0
    ) {

        const vazio =
            document.createElement("p");

        vazio.className =
            "article-empty";

        vazio.textContent =
            "O conteúdo deste artigo ainda não está disponível.";

        articleContent.appendChild(
            vazio
        );

        return;

    }


    artigo.conteudo.forEach(
        function (bloco) {

            const elemento =
                renderizarBloco(
                    bloco
                );


            if (elemento) {

                articleContent.appendChild(
                    elemento
                );

            }

        }
    );

}


/* =========================================================
   20. ARTIGOS RELACIONADOS
========================================================= */

function renderizarArtigosRelacionados(
    artigo
) {

    if (!relatedArticles) {

        return;

    }


    relatedArticles.innerHTML =
        "";


    const artigos =
        obterCatalogoArtigos();


    const relacionados =
        artigos
            .filter(
                function (item) {

                    return (
                        item &&
                        item.publicado === true &&
                        item.id !== artigo.id &&
                        item.categoriaSlug ===
                            artigo.categoriaSlug
                    );

                }
            )
            .slice(0, 3);


    if (
        relacionados.length === 0
    ) {

        relatedArticles.style.display =
            "none";

        return;

    }


    relatedArticles.style.display =
        "";


    relacionados.forEach(
        function (item) {

            const card =
                document.createElement(
                    "article"
                );

            card.className =
                "related-card";


            const categoria =
                document.createElement(
                    "span"
                );

            categoria.className =
                "article-category";

            categoria.textContent =
                (
                    item.categoria ||
                    "KYNENCE LAB"
                ).toUpperCase();


            const titulo =
                document.createElement(
                    "h3"
                );

            titulo.textContent =
                item.titulo ||
                "Artigo";


            const resumo =
                document.createElement(
                    "p"
                );

            resumo.textContent =
                item.resumo ||
                "";


            const link =
                document.createElement(
                    "a"
                );

            link.className =
                "article-link";

            if (item.id) {
                
                link.href =
                    `artigo.html?id=${encodeURIComponent(
                        item.id
                    )}`;
                
            } else {
                
                link.href =
                    `artigo.html?slug=${encodeURIComponent(
                        item.slug
                    )}`;
                
            }

            link.textContent =
                "Ler artigo →";


            card.appendChild(
                categoria
            );

            card.appendChild(
                titulo
            );

            card.appendChild(
                resumo
            );

            card.appendChild(
                link
            );


            relatedArticles.appendChild(
                card
            );

        }
    );

}


/* =========================================================
   21. INICIALIZAR ARTIGO
   V1.2 — INICIALIZAÇÃO ROBUSTA

   - Aguarda a sincronização com Supabase
   - Lê novamente os parâmetros da URL
   - Procura por ID ou slug
   - Confirma a publicação
   - Renderiza metadados e conteúdo
   - Regista cada etapa para diagnóstico
========================================================= */

async function iniciarArtigo() {

    console.log(
        "[KYNENCE ARTIGO V1.2] Inicializando..."
    );

    try {

        /* -----------------------------------------
           1. VERIFICAR ELEMENTO PRINCIPAL
        ----------------------------------------- */

        if (!articlePage) {

            console.error(
                "[KYNENCE ARTIGO] #articlePage não encontrado."
            );

            return;
        }


        /* -----------------------------------------
           2. LER IDENTIFICADORES ATUAIS
        ----------------------------------------- */

        const parametros =
            new URLSearchParams(
                window.location.search
            );

        const idSolicitado =
            (
                parametros.get("id") || ""
            )
            .trim()
            .toLowerCase();

        const slugSolicitado =
            (
                parametros.get("slug") || ""
            )
            .trim()
            .toLowerCase();

        const identificador =
            idSolicitado || slugSolicitado;


        console.log(
            "[KYNENCE ARTIGO] ID:",
            idSolicitado
        );

        console.log(
            "[KYNENCE ARTIGO] Slug:",
            slugSolicitado
        );


        /* -----------------------------------------
           3. VALIDAR IDENTIFICADOR
        ----------------------------------------- */

        if (!identificador) {

            mostrarErroArtigo(
                "Artigo não encontrado",
                "Nenhum artigo foi selecionado."
            );

            return;
        }


        /* -----------------------------------------
           4. AGUARDAR SUPABASE
        ----------------------------------------- */

        if (window.KYNENCE_ARTIGOS_READY) {

            console.log(
                "[KYNENCE ARTIGO] Aguardando catálogo..."
            );

            await window.KYNENCE_ARTIGOS_READY;

            console.log(
                "[KYNENCE ARTIGO] Catálogo sincronizado."
            );

        }


        /* -----------------------------------------
           5. OBTER CATÁLOGO ATUALIZADO
        ----------------------------------------- */

        const artigos =
            obterCatalogoArtigos();

        console.log(
            "[KYNENCE ARTIGO] Total de artigos:",
            artigos.length
        );


        if (!artigos.length) {

            mostrarErroArtigo(
                "Artigo indisponível",
                "O catálogo de artigos não foi carregado."
            );

            return;
        }


        /* -----------------------------------------
           6. PROCURAR ARTIGO POR ID
        ----------------------------------------- */

        let artigo = null;

        if (idSolicitado) {

            artigo = artigos.find(
                function (item) {

                    return (
                        item &&
                        String(item.id || "")
                            .trim()
                            .toLowerCase() === idSolicitado
                    );

                }
            );

        }


        /* -----------------------------------------
           7. PROCURAR POR SLUG
        ----------------------------------------- */

        if (!artigo) {

            const slugPesquisa =
                slugSolicitado || idSolicitado;

            if (slugPesquisa) {

                artigo = artigos.find(
                    function (item) {

                        return (
                            item &&
                            String(item.slug || "")
                                .trim()
                                .toLowerCase() === slugPesquisa
                        );

                    }
                );

            }

        }


        console.log(
            "[KYNENCE ARTIGO] Resultado da pesquisa:",
            artigo
        );


        /* -----------------------------------------
           8. VALIDAR EXISTÊNCIA
        ----------------------------------------- */

        if (!artigo) {

            console.error(
                "[KYNENCE ARTIGO] Artigo não encontrado.",
                {
                    idSolicitado,
                    slugSolicitado,
                    identificador,
                    idsDisponiveis: artigos.map(
                        item => item?.id
                    )
                }
            );

            mostrarErroArtigo(
                "Artigo não encontrado",
                "O artigo que você procura não existe."
            );

            return;
        }


        /* -----------------------------------------
           9. VALIDAR PUBLICAÇÃO
        ----------------------------------------- */

        console.log(
            "[KYNENCE ARTIGO] Estado de publicação:",
            artigo.publicado
        );

        if (
            artigo.publicado !== true &&
            artigo.publicado !== "true"
        ) {

            mostrarErroArtigo(
                "Artigo indisponível",
                "Este artigo ainda não foi publicado."
            );

            return;
        }


        /* -----------------------------------------
           10. ATUALIZAR METADADOS
        ----------------------------------------- */

        atualizarMetadados(artigo);

        console.log(
            "[KYNENCE ARTIGO] Metadados atualizados."
        );


        /* -----------------------------------------
           11. RENDERIZAR CONTEÚDO
        ----------------------------------------- */

        renderizarConteudo(artigo);

        console.log(
            "[KYNENCE ARTIGO] Conteúdo renderizado."
        );


        /* -----------------------------------------
           12. ARTIGOS RELACIONADOS
        ----------------------------------------- */

        renderizarArtigosRelacionados(artigo);


        /* -----------------------------------------
           13. CONFIRMAR INICIALIZAÇÃO
        ----------------------------------------- */

        console.log(
            "[KYNENCE ARTIGO V1.2] Inicializado com sucesso:",
            artigo.id
        );

    } catch (error) {

        console.error(
            "[KYNENCE ARTIGO] Erro durante a inicialização:",
            error
        );

        mostrarErroArtigo(
            "Erro ao carregar artigo",
            "Ocorreu um problema ao apresentar este artigo. Tente novamente."
        );

    }

}
    

/* =========================================================
   22. INICIALIZAÇÃO ROBUSTA
========================================================= */

function inicializarPaginaArtigo() {

    if (
        window.__KYNENCE_ARTIGO_INICIALIZADO
    ) {

        return;

    }


    window.__KYNENCE_ARTIGO_INICIALIZADO =
        true;


    iniciarArtigo();

}


if (
    document.readyState === "loading"
) {

    document.addEventListener(
        "DOMContentLoaded",
        inicializarPaginaArtigo,
        {
            once: true
        }
    );

} else {

    inicializarPaginaArtigo();

}


/* =========================================================
   23. EXPORTAÇÕES
========================================================= */

window.obterCatalogoArtigos =
    obterCatalogoArtigos;

window.encontrarArtigo =
    encontrarArtigo;

window.renderizarConteudo =
    renderizarConteudo;

window.renderizarBloco =
    renderizarBloco;

window.iniciarArtigo =
    iniciarArtigo;


/* =========================================================
   FIM DO MOTOR EDITORIAL
========================================================= */