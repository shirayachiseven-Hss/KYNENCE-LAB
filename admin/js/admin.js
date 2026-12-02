/* =====================================================
   KYNENCE LAB — DASHBOARD ADMINISTRATIVO
   ===================================================== */

(function() {
 "use strict";
 
 const supabase = window.kynenceSupabase;
 
 function mostrarMensagem(texto, erro = false) {
  const elemento = document.getElementById("admin-message");
  
  if (!elemento) return;
  
  elemento.textContent = texto;
  elemento.className = erro ?
   "admin-message error" :
   "admin-message success";
 }
 
 function atualizarNumero(id, valor) {
  const elemento = document.getElementById(id);
  
  if (elemento) {
   elemento.textContent = valor;
  }
 }
 
 async function carregarEstatisticas() {
  
  if (!supabase) {
   mostrarMensagem("Não foi possível conectar ao Supabase.", true);
   return;
  }
  
  try {
   
   const [
    artigos,
    publicados,
    rascunhos,
    categorias
   ] = await Promise.all([
    
    supabase
    .from("artigos")
    .select("*", { count: "exact", head: true }),
    
    supabase
    .from("artigos")
    .select("*", { count: "exact", head: true })
    .eq("publicado", true),
    
    supabase
    .from("artigos")
    .select("*", { count: "exact", head: true })
    .eq("publicado", false),
    
    supabase
    .from("categorias")
    .select("*", { count: "exact", head: true })
    
   ]);
   
   const resultados = [
    artigos,
    publicados,
    rascunhos,
    categorias
   ];
   
   const erro = resultados.find(resultado => resultado.error);
   
   if (erro) {
    throw erro.error;
   }
   
   atualizarNumero("total-artigos", artigos.count ?? 0);
   atualizarNumero("artigos-publicados", publicados.count ?? 0);
   atualizarNumero("artigos-rascunho", rascunhos.count ?? 0);
   atualizarNumero("total-categorias", categorias.count ?? 0);
   
  } catch (error) {
   
   console.error("[KYNENCE ADMIN] Erro nas estatísticas:", error);
   
   mostrarMensagem(
    "Não foi possível carregar todas as estatísticas.",
    true
   );
   
  }
 }
 

async function carregarArtigosRecentes() {

    const tabela = document.getElementById("recent-articles");

    if (!tabela) return;

    if (!supabase) {
        tabela.textContent = "Não foi possível conectar ao Supabase.";
        return;
    }

    try {

        const { data, error } = await supabase
            .from("artigos")
            .select(`
                id,
                titulo,
                publicado,
                created_at,
                data_publicacao,
                categorias (
                    nome
                )
            `)
            .order("created_at", { ascending: false })
            .limit(5);

        if (error) throw error;

        tabela.replaceChildren();

        if (!data || data.length === 0) {

            const linha = document.createElement("tr");
            const coluna = document.createElement("td");

            coluna.colSpan = 4;
            coluna.className = "empty-state";
            coluna.textContent = "Ainda não existem artigos registados.";

            linha.appendChild(coluna);
            tabela.appendChild(linha);

            return;
        }

        data.forEach(artigo => {

            const linha = document.createElement("tr");

            const titulo = document.createElement("td");
            titulo.textContent = artigo.titulo || "Sem título";

            const categoria = document.createElement("td");

            categoria.textContent =
                artigo.categorias?.nome || "Sem categoria";

            const estado = document.createElement("td");
            const etiqueta = document.createElement("span");

            etiqueta.className = artigo.publicado
                ? "status-badge published"
                : "status-badge draft";

            etiqueta.textContent = artigo.publicado
                ? "Publicado"
                : "Rascunho";

            estado.appendChild(etiqueta);

            const colunaData = document.createElement("td");

            const dataArtigo = artigo.publicado
                ? artigo.data_publicacao || artigo.created_at
                : artigo.created_at;

            colunaData.textContent = dataArtigo
                ? new Date(dataArtigo).toLocaleDateString("pt-PT")
                : "—";

            linha.append(
                titulo,
                categoria,
                estado,
                colunaData
            );

            tabela.appendChild(linha);

        });

    } catch (error) {

        console.error(
            "[KYNENCE ADMIN] Erro nos artigos:",
            error
        );

        tabela.replaceChildren();

        const linha = document.createElement("tr");
        const coluna = document.createElement("td");

        coluna.colSpan = 4;
        coluna.className = "empty-state";
        coluna.textContent = "Erro ao carregar os artigos.";

        linha.appendChild(coluna);
        tabela.appendChild(linha);

    }
}

 
 function aguardarAutenticacao() {
  
  if (document.body.classList.contains("admin-authenticated")) {
   iniciarDashboard();
   return;
  }
  
  const observador = new MutationObserver(() => {
   
   if (document.body.classList.contains("admin-authenticated")) {
    
    observador.disconnect();
    iniciarDashboard();
    
   }
   
  });
  
  observador.observe(document.body, {
   attributes: true,
   attributeFilter: ["class"]
  });
  
  setTimeout(() => observador.disconnect(), 15000);
 }
 
 function iniciarDashboard() {
  carregarEstatisticas();
  carregarArtigosRecentes();
 }
 
 document.addEventListener("DOMContentLoaded", aguardarAutenticacao);
 
})();