
/* =====================================================
   KYNENCE LAB — API DE ARTIGOS
   V1.1

   Integração:
   - Supabase como fonte principal
   - Catálogo estático como complemento
   - Normalização dos artigos
   - Prevenção de duplicações
   - Compatibilidade com o motor antigo
===================================================== */

(function () {

    "use strict";


    // =================================================
    // 1. PROTEÇÃO CONTRA INICIALIZAÇÕES DUPLICADAS
    // =================================================

    if (window.KYNENCE_ARTIGOS_READY) {
        return;
    }


    // =================================================
    // 2. REFERÊNCIAS INICIAIS
    // =================================================

    const supabase =
        window.kynenceSupabase;


    // Preserva uma cópia do catálogo estático.
    const catalogoEstatico =
        Array.isArray(window.KYNENCE_ARTIGOS)
            ? window.KYNENCE_ARTIGOS.slice()
            : [];


    // Garante que o catálogo existe.
    window.KYNENCE_ARTIGOS =
        catalogoEstatico.slice();


    // =================================================
    // 3. UTILITÁRIOS
    // =================================================

    function normalizarTexto(valor) {

        if (
            valor === null ||
            valor === undefined
        ) {
            return "";
        }

        return String(valor).trim();
    }


    function normalizarIdentificador(valor) {

        return normalizarTexto(valor)
            .toLowerCase();
    }


    function obterArray(valor) {

        return Array.isArray(valor)
            ? valor
            : [];
    }


    function obterCategoria(item) {

        const relacao =
            item.categorias;

        // Suporta relação em objeto.
        if (
            relacao &&
            !Array.isArray(relacao)
        ) {
            return relacao;
        }

        // Suporta relação em array.
        if (
            Array.isArray(relacao) &&
            relacao.length
        ) {
            return relacao[0];
        }

        return {};
    }


    // =================================================
    // 4. NORMALIZAR ARTIGO DO SUPABASE
    // =================================================

    function normalizarArtigoBanco(item) {

        const categoria =
            obterCategoria(item);


        const dataPublicacao =
            item.data_publicacao ||
            item.created_at ||
            "";


        const dataAtualizacao =
            item.updated_at ||
            "";


        const leitura =
            item.leitura || 5;


        return {

            // Identificação
            id: normalizarTexto(item.id),

            titulo:
                normalizarTexto(item.titulo),

            slug:
                normalizarTexto(item.slug),


            // Informação editorial
            resumo:
                normalizarTexto(item.resumo),

            categoria:
                normalizarTexto(
                    categoria.nome
                ) || "Geral",

            categoriaSlug:
                normalizarTexto(
                    categoria.slug
                ) ||
                normalizarTexto(
                    item.categoria_slug
                ) ||
                "geral",


            // Autoria e publicação
            autor:
                normalizarTexto(item.autor) ||
                "KYNENCE LAB",

            publicado:
                item.publicado === true,

            destaque:
                item.destaque === true,


            // Datas
            data: dataPublicacao,

            dataISO: dataPublicacao,

            dataAtualizacao:
                dataAtualizacao,

            dataAtualizacaoISO:
                dataAtualizacao,


            // Leitura
            leitura: leitura,

            tempoLeitura:
                item.tempo_leitura ||
                leitura,


            // Imagem e organização
            imagem:
                normalizarTexto(item.imagem),

            tags:
                obterArray(item.tags),


            // SEO
            seoTitulo:
                normalizarTexto(
                    item.seo_titulo
                ),

            seoDescricao:
                normalizarTexto(
                    item.seo_descricao
                ),


            // Conteúdo editorial
            conteudo:
                obterArray(item.conteudo),

            fontes:
                obterArray(item.fontes),


            // URL-base.
            // O script principal acrescentará o ID.
            url: "artigos/artigo.html"

        };

    }


    // =================================================
    // 5. COMBINAR ARTIGOS
    // =================================================

    function combinarArtigos(artigosBanco) {

        const idsExistentes =
            new Set(
                artigosBanco.map(function (artigo) {

                    return normalizarIdentificador(
                        artigo.id
                    );

                }).filter(Boolean)
            );


        const slugsExistentes =
            new Set(
                artigosBanco.map(function (artigo) {

                    return normalizarIdentificador(
                        artigo.slug
                    );

                }).filter(Boolean)
            );


        const artigosEstaticos =
            catalogoEstatico.filter(function (artigo) {

                const id =
                    normalizarIdentificador(
                        artigo.id
                    );

                const slug =
                    normalizarIdentificador(
                        artigo.slug
                    );


                const idDuplicado =
                    id && idsExistentes.has(id);

                const slugDuplicado =
                    slug && slugsExistentes.has(slug);


                return !idDuplicado &&
                       !slugDuplicado;

            });


        // Supabase primeiro.
        // Artigos estáticos depois.
        return [
            ...artigosBanco,
            ...artigosEstaticos
        ];

    }


    // =================================================
    // 6. CARREGAR ARTIGOS DO SUPABASE
    // =================================================

    async function carregarArtigosSupabase() {

        // Supabase indisponível:
        // mantém o catálogo estático.

        if (!supabase) {

            console.warn(
                "[KYNENCE API] Supabase indisponível."
            );

            return window.KYNENCE_ARTIGOS;
        }


        try {

            console.log(
                "[KYNENCE API] Consultando Supabase..."
            );


            const { data, error } =
                await supabase

                    .from("artigos")

                    .select(`
                        *,
                        categorias (
                            nome,
                            slug
                        )
                    `)

                    .eq("publicado", true)

                    .order(
                        "data_publicacao",
                        {
                            ascending: false
                        }
                    );


            if (error) {
                throw error;
            }


            // Normalizar artigos recebidos.
            const artigosBanco =
                (data || []).map(
                    normalizarArtigoBanco
                );


            // Combinar com o catálogo estático.
            window.KYNENCE_ARTIGOS =
                combinarArtigos(
                    artigosBanco
                );


            console.log(
                "[KYNENCE API] Sincronização concluída."
            );


            console.log(
                "[KYNENCE API] Artigos do Supabase:",
                artigosBanco.length
            );


            console.log(
                "[KYNENCE API] Total no catálogo:",
                window.KYNENCE_ARTIGOS.length
            );


        } catch (error) {

            console.error(
                "[KYNENCE API] Erro ao carregar artigos:",
                error
            );


            // Em caso de erro, recupera o catálogo original.
            window.KYNENCE_ARTIGOS =
                catalogoEstatico.slice();

        }


        return window.KYNENCE_ARTIGOS;

    }


    // =================================================
    // 7. DISPONIBILIZAR PROMESSA DE SINCRONIZAÇÃO
    // =================================================

    window.KYNENCE_ARTIGOS_READY =
        carregarArtigosSupabase();


})();
