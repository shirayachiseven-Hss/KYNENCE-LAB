
const SITE_URL = "https://kynence-lab.netlify.app";
const SUPABASE_URL = "https://kixrhervwyfzyyksnleh.supabase.co";

function escapar(valor) {
    return String(valor ?? "").replace(/[&<>"']/g, function (c) {
        return {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        }[c];
    });
}

function urlImagem(valor) {
    if (!valor) return "";

    try {
        const url = new URL(valor, SITE_URL);
        return ["https:", "http:"].includes(url.protocol)
            ? url.href
            : "";
    } catch {
        return "";
    }
}

function formatarData(valor) {
    if (!valor) return "";

    const data = new Date(valor);

    if (Number.isNaN(data.getTime())) return "";

    return new Intl.DateTimeFormat("pt-AO", {
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "Africa/Luanda"
    }).format(data);
}

function renderizarBloco(bloco) {
    if (!bloco || !bloco.tipo) return "";

    const texto = escapar(bloco.texto);
    const titulo = escapar(bloco.titulo);

    switch (String(bloco.tipo).toLowerCase()) {
        case "introducao":
            return `<p class="article-introduction">${texto}</p>`;

        case "titulo":
            return `<h2>${texto}</h2>`;

        case "paragrafo":
            return `<p>${texto}</p>`;

        case "destaque":
            return `<aside class="article-highlight">
                ${titulo ? `<h3>${titulo}</h3>` : ""}
                ${texto ? `<p>${texto}</p>` : ""}
            </aside>`;

        case "lista":
            if (!Array.isArray(bloco.itens)) return "";
            return `<ul class="article-list">
                ${bloco.itens.map(item =>
                    `<li>${escapar(item)}</li>`
                ).join("")}
            </ul>`;

        case "citacao":
            return `<blockquote class="article-quote">${texto}</blockquote>`;

        case "tabela": {
            const cabecalho = Array.isArray(bloco.cabecalho)
                ? `<thead><tr>${bloco.cabecalho.map(c =>
                    `<th>${escapar(c)}</th>`
                ).join("")}</tr></thead>`
                : "";

            const linhas = Array.isArray(bloco.linhas)
                ? `<tbody>${bloco.linhas.map(linha => {
                    if (!Array.isArray(linha)) return "";
                    return `<tr>${linha.map(c =>
                        `<td>${escapar(c)}</td>`
                    ).join("")}</tr>`;
                }).join("")}</tbody>`
                : "";

            return `<div class="article-table-wrapper">
                <table class="article-table">${cabecalho}${linhas}</table>
            </div>`;
        }

        case "imagem": {
            const src = urlImagem(bloco.src);
            if (!src) return "";

            return `<figure class="article-image">
                <img src="${escapar(src)}"
                     alt="${escapar(bloco.alt)}"
                     loading="lazy">
                ${bloco.legenda
                    ? `<figcaption>${escapar(bloco.legenda)}</figcaption>`
                    : ""}
            </figure>`;
        }

        case "conclusao":
            return `<section class="article-conclusion">
                ${titulo ? `<h2>${titulo}</h2>` : ""}
                ${texto ? `<p>${texto}</p>` : ""}
            </section>`;

        case "aviso":
            return `<aside class="article-notice">
                ${titulo ? `<h3>${titulo}</h3>` : ""}
                ${texto ? `<p>${texto}</p>` : ""}
            </aside>`;

        default:
            return "";
    }
}

function paginaErro(titulo, mensagem, statusCode) {
    return {
        statusCode,
        headers: {
            "Content-Type": "text/html; charset=utf-8",
            "Cache-Control": "no-store"
        },
        body: `<!DOCTYPE html>
<html lang="pt-AO">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapar(titulo)} — KYNENCE LAB</title>
<meta name="robots" content="noindex">
<link rel="stylesheet" href="/style.css">
</head>
<body>
<main class="article-page">
<section class="article-error container">
<h1>${escapar(titulo)}</h1>
<p>${escapar(mensagem)}</p>
<a class="article-link" href="/index.html">Voltar para a Home</a>
</section>
</main>
</body>
</html>`
    };
}

exports.handler = async function (event) {
    try {
        const id = String(event.queryStringParameters?.id || "").trim();

        if (!id) {
            return paginaErro(
                "Artigo não encontrado",
                "Não foi indicado um artigo.",
                400
            );
        }

        const anonKey = process.env.SUPABASE_ANON_KEY;

        if (!anonKey) {
            throw new Error("SUPABASE_ANON_KEY não configurada.");
        }

        const consulta = new URL(
            `${SUPABASE_URL}/rest/v1/artigos`
        );

        consulta.searchParams.set(
            "select",
            "*,categorias(nome,slug)"
        );
        consulta.searchParams.set("id", `eq.${id}`);
        consulta.searchParams.set("publicado", "eq.true");
        consulta.searchParams.set("limit", "1");

        const resposta = await fetch(consulta.href, {
            headers: {
                apikey: anonKey,
                Authorization: `Bearer ${anonKey}`
            }
        });

        if (!resposta.ok) {
            throw new Error(`Supabase respondeu: ${resposta.status}`);
        }

        const resultados = await resposta.json();
        const artigo = resultados[0];

        if (!artigo) {
            return paginaErro(
                "Artigo não encontrado",
                "Este artigo não existe ou ainda não foi publicado.",
                404
            );
        }

        const categoria = Array.isArray(artigo.categorias)
            ? artigo.categorias[0]
            : artigo.categorias || {};

        const tituloBase = artigo.seo_titulo || artigo.titulo || "Artigo";

        const tituloSEO = tituloBase.includes("KYNENCE LAB")
            ? tituloBase
            : `${tituloBase} | KYNENCE LAB`;

        const descricao = String(
            artigo.seo_descricao ||
            artigo.resumo ||
            "Artigo de educação financeira e economia."
        ).trim().slice(0, 160);

        const canonica =
            `${SITE_URL}/artigos/artigo.html?id=${encodeURIComponent(artigo.id)}`;

        const imagem = urlImagem(artigo.imagem);

        const dataPublicacao =
            artigo.data_publicacao || artigo.created_at || "";

        const dataAtualizacao =
            artigo.updated_at || dataPublicacao;

        const conteudo = Array.isArray(artigo.conteudo)
            ? artigo.conteudo.map(renderizarBloco).join("")
            : "";

        const schema = {
            "@context": "https://schema.org",
            "@type": "BlogPosting",
            "headline": artigo.titulo,
            "description": descricao,
            "mainEntityOfPage": {
                "@type": "WebPage",
                "@id": canonica
            },
            "author": {
                "@type": "Person",
                "name": artigo.autor || "KYNENCE LAB"
            },
            "publisher": {
                "@type": "Organization",
                "name": "KYNENCE LAB",
                "url": SITE_URL
            },
            "inLanguage": "pt-AO",
            "articleSection": categoria.nome || "Educação Financeira",
            ...(dataPublicacao ? { datePublished: dataPublicacao } : {}),
            ...(dataAtualizacao ? { dateModified: dataAtualizacao } : {}),
            ...(imagem ? { image: [imagem] } : {})
        };

        const schemaSeguro = JSON.stringify(schema)
            .replace(/</g, "\\u003c");

        const tempoLeitura = artigo.leitura || 5;

        const html = `<!DOCTYPE html>
<html lang="pt-AO">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#0B1F33">
<meta name="description" content="${escapar(descricao)}">

<!-- GOOGLE ANALYTICS 4 — KYNENCE LAB -->
<script async src="https://www.googletagmanager.com/gtag/js?id=G-9KFE2X5SLN"></script>
<script>
    window.dataLayer = window.dataLayer || [];

    function gtag() {
        dataLayer.push(arguments);
    }

    gtag('js', new Date());
    gtag('config', 'G-9KFE2X5SLN');
</script>
<!-- FIM GOOGLE ANALYTICS -->

<meta name="robots" content="index, follow">

<title>${escapar(tituloSEO)}</title>
<link rel="canonical" href="${escapar(canonica)}">
<link rel="stylesheet" href="/style.css">

<meta property="og:type" content="article">
<meta property="og:site_name" content="KYNENCE LAB">
<meta property="og:title" content="${escapar(tituloSEO)}">
<meta property="og:description" content="${escapar(descricao)}">
<meta property="og:url" content="${escapar(canonica)}">
<meta property="og:locale" content="pt_AO">
${imagem ? `<meta property="og:image" content="${escapar(imagem)}">` : ""}

<meta name="twitter:card" content="${imagem ? "summary_large_image" : "summary"}">
<meta name="twitter:title" content="${escapar(tituloSEO)}">
<meta name="twitter:description" content="${escapar(descricao)}">
${imagem ? `<meta name="twitter:image" content="${escapar(imagem)}">` : ""}

<script type="application/ld+json">${schemaSeguro}</script>
</head>
<body>

<header class="header">
<div class="header-container">
<a href="/index.html" class="logo" aria-label="KYNENCE LAB — Página inicial">
<span class="logo-main">KYNENCE</span>
<span class="logo-lab">LAB</span>
</a>

<button class="menu-button" id="menuButton" type="button"
aria-label="Abrir menu" aria-expanded="false" aria-controls="navigation">☰</button>

<nav id="navigation" class="navigation" aria-label="Navegação principal">
<a href="/pesquisa.html">🔎 Pesquisa</a>
<a href="/index.html">Início</a>
<a href="/categorias/categoria.html?categoria=financas">Finanças</a>
<a href="/categorias/categoria.html?categoria=economia">Economia</a>
<a href="/categorias/categoria.html?categoria=investimentos">Investimentos</a>
<a href="/categorias/categoria.html?categoria=educacao">Educação</a>
<a href="/index.html#sobre">Sobre</a>
</nav>
</div>
</header>

<main id="articlePage" class="article-page">
<header class="article-header">
<div class="container">
<span id="articleCategory" class="article-category">${escapar(categoria.nome || "KYNENCE LAB")}</span>
<h1 id="articleTitle" class="article-title">${escapar(artigo.titulo)}</h1>
<p id="articleSummary" class="article-summary">${escapar(artigo.resumo || "")}</p>

<div class="article-meta" aria-label="Informações do artigo">
<span>Por <strong id="articleAuthor">${escapar(artigo.autor || "KYNENCE LAB")}</strong></span>
<span aria-hidden="true">•</span>
<span id="articleDate">${escapar(formatarData(dataPublicacao))}</span>
<span aria-hidden="true">•</span>
<span id="articleReadingTime">${escapar(tempoLeitura)} min de leitura</span>
</div>

<p id="articleUpdated" class="article-updated">${dataAtualizacao ? `Atualizado em ${escapar(formatarData(dataAtualizacao))}` : ""}</p>
</div>
</header>

<section class="article-content-section">
<div id="articleContent" class="article-content container">
${conteudo || "<p>O conteúdo deste artigo ainda não está disponível.</p>"}
</div>
</section>

<section id="relatedArticlesSection" class="section related-section">
<div class="container">
<div class="section-heading">
<span class="article-category">KYNENCE LAB</span>
<h2>Você também pode gostar</h2>
<p>Continue explorando conteúdos relacionados.</p>
</div>
<div id="relatedArticles" class="related-grid"></div>
</div>
</section>
</main>

<footer class="site-footer">
<div class="container">
<div class="footer-main">
<div>
<div class="logo footer-logo">
<span class="logo-main">KYNENCE</span>
<span class="logo-lab">LAB</span>
</div>
<p>Entenda o dinheiro. Entenda a economia.</p>
</div>
<div class="footer-links">
<a href="/index.html">Início</a>
<a href="/categorias/categoria.html?categoria=financas">Finanças</a>
<a href="/categorias/categoria.html?categoria=economia">Economia</a>
<a href="/categorias/categoria.html?categoria=investimentos">Investimentos</a>
<a href="/categorias/categoria.html?categoria=educacao">Educação Financeira</a>
<a href="/categorias/categoria.html?categoria=trabalho">Trabalho &amp; Renda</a>
<a href="/pesquisa.html">Pesquisa</a>
<a href="/index.html#sobre">Sobre</a>
</div>
</div>
<div class="footer-bottom">
© <span id="currentYear">${new Date().getFullYear()}</span> KYNENCE LAB.
</div>
</div>
</footer>

<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
<script src="/dados/supabase.js"></script>
<script src="/dados/artigos.js"></script>
<script src="/dados/artigos-api.js"></script>
<script src="/script.js"></script>
<script src="/dados/artigo.js"></script>

</body>
</html>`;

        return {
            statusCode: 200,
            headers: {
                "Content-Type": "text/html; charset=utf-8",
                "Cache-Control": "public, max-age=60"
            },
            body: html
        };

    } catch (erro) {
        console.error("[KYNENCE ARTIGO SSR]", erro);

        return paginaErro(
            "Erro ao carregar artigo",
            "Não foi possível carregar este artigo neste momento.",
            500
        );
    }
};
