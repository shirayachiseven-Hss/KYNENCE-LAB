
/* =========================================================
   KYNENCE LAB
   CATÁLOGO E SINCRONIZAÇÃO DE CATEGORIAS
   V2.1
   Suporte para imagens das categorias
========================================================= */

(function () {
    "use strict";

    const categoriasBase = [
        {
            nome: "Finanças",
            slug: "financas",
            descricao: "Conteúdos para compreender melhor o dinheiro, orçamento, poupança e organização financeira.",
            imagem: ""
        },
        {
            nome: "Economia",
            slug: "economia",
            descricao: "Conteúdos sobre inflação, preços, moeda, mercados e atividade económica.",
            imagem: ""
        },
        {
            nome: "Investimentos",
            slug: "investimentos",
            descricao: "Informações sobre investimentos, risco, retorno e diversificação.",
            imagem: ""
        },
        {
            nome: "Educação Financeira",
            slug: "educacao",
            descricao: "Conhecimentos para desenvolver hábitos financeiros mais conscientes.",
            imagem: ""
        },
        {
            nome: "Trabalho & Renda",
            slug: "trabalho",
            descricao: "Conteúdos sobre trabalho, carreira, empreendedorismo e fontes de renda.",
            imagem: ""
        }
    ];

    // Disponibilizar imediatamente o catálogo local.
    window.KYNENCE_CATEGORIAS = categoriasBase;
    window.categorias = categoriasBase;

    function normalizarCategoria(item) {
        return {
            id: item.id || null,
            nome: item.nome,
            slug: item.slug,
            descricao: item.descricao || "",
            imagem: item.imagem || ""
        };
    }

    async function sincronizarCategorias() {
        const supabase = window.kynenceSupabase;

        if (!supabase) {
            console.warn(
                "[KYNENCE CATEGORIAS] Supabase indisponível. A usar catálogo local."
            );

            return categoriasBase;
        }

        try {
            console.log(
                "[KYNENCE CATEGORIAS] Consultando Supabase..."
            );

            const { data, error } = await supabase
                .from("categorias")
                .select("id,nome,slug,descricao,imagem")
                .order("nome", { ascending: true });

            if (error) {
                throw error;
            }

            if (!Array.isArray(data)) {
                throw new Error("Resposta inválida do Supabase.");
            }

            const categoriasRemotas = data
                .filter(item => item.nome && item.slug)
                .map(normalizarCategoria);

            // Preservar categorias locais que ainda não
            // existem no banco de dados.
            const mapa = new Map();

            categoriasBase.forEach(item => {
                mapa.set(item.slug, item);
            });

            categoriasRemotas.forEach(item => {
                mapa.set(item.slug, item);
            });

            const resultado = Array.from(mapa.values());

            window.KYNENCE_CATEGORIAS = resultado;
            window.categorias = resultado;

            console.log(
                "[KYNENCE CATEGORIAS] Sincronização concluída."
            );

            console.log(
                "[KYNENCE CATEGORIAS] Categorias do Supabase:",
                categoriasRemotas.length
            );

            console.log(
                "[KYNENCE CATEGORIAS] Total no catálogo:",
                resultado.length
            );

            console.log(
                "[KYNENCE CATEGORIAS] Imagens disponíveis:",
                categoriasRemotas.filter(item => item.imagem).length
            );

            return resultado;

        } catch (error) {
            console.error(
                "[KYNENCE CATEGORIAS] Erro na sincronização:",
                error
            );

            return categoriasBase;
        }
    }

    window.KYNENCE_CATEGORIAS_READY =
        sincronizarCategorias();

    window.KYNENCE_SINCRONIZAR_CATEGORIAS =
        sincronizarCategorias;

})();
