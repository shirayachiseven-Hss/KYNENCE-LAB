
/* =====================================================
   KYNENCE LAB — API DE ARTIGOS
   V1.0
   Integração: Catálogo estático + Supabase
===================================================== */

(function () {
 "use strict";

 const supabase = window.kynenceSupabase;

 // Evita inicializações duplicadas.
 if (window.KYNENCE_ARTIGOS_READY) return;

 // Mantém o catálogo estático como base.
 window.KYNENCE_ARTIGOS =
  window.KYNENCE_ARTIGOS || [];

 async function carregarArtigosSupabase() {

  if (!supabase) {
   console.warn("[KYNENCE API] Supabase indisponível.");
   return window.KYNENCE_ARTIGOS;
  }

  try {

   const { data, error } = await supabase
    .from("artigos")
    .select(`
     *,
     categorias (
      nome,
      slug
     )
    `)
    .eq("publicado", true)
    .order("data_publicacao", {
     ascending: false
    });

   if (error) throw error;

   const artigosBanco = (data || []).map(function (item) {

    return {
     id: item.id,
     titulo: item.titulo,
     slug: item.slug,
     resumo: item.resumo || "",
     categoria: item.categorias?.nome || "Geral",
     categoriaSlug:
      item.categorias?.slug ||
      item.categoria_slug ||
      "geral",

     autor: item.autor || "KYNENCE LAB",
     publicado: item.publicado === true,
     destaque: item.destaque === true,

     dataISO:
      item.data_publicacao ||
      item.created_at,

     data: item.data_publicacao ||
      item.created_at,

     leitura: item.leitura || 5,
     imagem: item.imagem || "",
     tags: item.tags || [],

     seoTitulo: item.seo_titulo || "",
     seoDescricao: item.seo_descricao || "",

     conteudo: item.conteudo || [],

     url: "artigos/artigo.html?id=" + item.id
    };

   });

   // Evita duplicar artigos pelo slug.
   const slugsExistentes = new Set(
    artigosBanco.map(function (artigo) {
     return artigo.slug;
    })
   );

   const artigosEstaticos =
    window.KYNENCE_ARTIGOS.filter(function (artigo) {
     return !slugsExistentes.has(artigo.slug);
    });

   window.KYNENCE_ARTIGOS = [
    ...artigosBanco,
    ...artigosEstaticos
   ];

   console.log(
    "[KYNENCE API] Artigos sincronizados:",
    artigosBanco.length
   );

  } catch (error) {

   console.error(
    "[KYNENCE API] Erro ao carregar artigos:",
    error
   );

  }

  return window.KYNENCE_ARTIGOS;
 }

 window.KYNENCE_ARTIGOS_READY =
  carregarArtigosSupabase();

})();
