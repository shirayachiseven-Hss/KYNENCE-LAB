
const SITE_URL = "https://kynence-lab.netlify.app";
const SUPABASE_URL = "https://kixrhervwyfzyyksnleh.supabase.co";

exports.handler = async function () {
    try {
        const ANON_KEY = process.env.SUPABASE_ANON_KEY;

        if (!ANON_KEY) {
            throw new Error("SUPABASE_ANON_KEY não configurada.");
        }

        const resposta = await fetch(
            `${SUPABASE_URL}/rest/v1/artigos?select=id,slug,data_publicacao,updated_at&publicado=eq.true&order=data_publicacao.desc`,
            {
                headers: {
                    apikey: ANON_KEY,
                    Authorization: `Bearer ${ANON_KEY}`
                }
            }
        );

        if (!resposta.ok) {
            throw new Error(`Supabase respondeu: ${resposta.status}`);
        }

        const artigos = await resposta.json();

        // Páginas institucionais, categorias e artigos estáticos
        const paginas = [
            "/",
            "/sobre.html",
            "/privacidade.html",
            "/termos.html",
            "/contacto.html",

            // Categorias
            "/categorias/categoria?categoria=financas",
            "/categorias/categoria?categoria=economia",
            "/categorias/categoria?categoria=investimentos",
            "/categorias/categoria?categoria=educacao",

            // Artigos estáticos
            "/artigos/o-que-e-inflacao.html",
            "/artigos/por-que-os-precos-sobem.html"
        ];

        const paginasXML = paginas.map(pagina => `
    <url>
        <loc>${SITE_URL}${pagina}</loc>
    </url>`).join("");

        // Artigos publicados no Supabase
        const artigosXML = artigos.map(artigo => {
            const url = `${SITE_URL}/artigos/artigo.html?id=${encodeURIComponent(artigo.id)}`;

            const data = artigo.updated_at || artigo.data_publicacao;

            const lastmod = data
                ? `<lastmod>${new Date(data).toISOString()}</lastmod>`
                : "";

            return `
    <url>
        <loc>${url}</loc>
        ${lastmod}
    </url>`;
        }).join("");

        const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paginasXML}
${artigosXML}
</urlset>`;

        return {
            statusCode: 200,
            headers: {
                "Content-Type": "application/xml; charset=utf-8",
                "Cache-Control": "public, max-age=300"
            },
            body: xml
        };

    } catch (erro) {
        console.error("[KYNENCE SITEMAP]", erro);

        return {
            statusCode: 500,
            headers: {
                "Content-Type": "text/plain; charset=utf-8"
            },
            body: "Erro ao gerar sitemap."
        };
    }
};
