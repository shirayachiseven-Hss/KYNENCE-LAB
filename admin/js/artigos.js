/* =====================================================
   KYNENCE LAB — GESTÃO DE ARTIGOS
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
 
 function criarCelula(texto) {
  
  const coluna = document.createElement("td");
  
  coluna.textContent = texto || "—";
  
  return coluna;
 }
 
 function criarEstado(publicado) {
  
  const coluna = document.createElement("td");
  
  const etiqueta = document.createElement("span");
  
  etiqueta.className = publicado ?
   "status-badge published" :
   "status-badge draft";
  
  etiqueta.textContent = publicado ?
   "Publicado" :
   "Rascunho";
  
  coluna.appendChild(etiqueta);
  
  return coluna;
 }
 
 function formatarData(data) {
  
  if (!data) return "—";
  
  const dataFormatada = new Date(data);
  
  if (Number.isNaN(dataFormatada.getTime())) {
   return "—";
  }
  
  return dataFormatada.toLocaleDateString("pt-PT");
 }
 
 function mostrarEstadoVazio(tabela, mensagem) {
  
  tabela.replaceChildren();
  
  const linha = document.createElement("tr");
  
  const coluna = document.createElement("td");
  
  coluna.colSpan = 5;
  coluna.className = "empty-state";
  coluna.textContent = mensagem;
  
  linha.appendChild(coluna);
  
  tabela.appendChild(linha);
 }
 
 async function carregarArtigos() {
  
  const tabela = document.getElementById("articles-list");
  
  if (!tabela) return;
  
  if (!supabase) {
   
   mostrarEstadoVazio(
    tabela,
    "Não foi possível conectar ao Supabase."
   );
   
   mostrarMensagem(
    "Falha na ligação à base de dados.",
    true
   );
   
   return;
  }
  
  try {
   
   const { data, error } = await supabase
    .from("artigos")
    .select(`
                    id,
                    titulo,
                    slug,
                    categoria_slug,
                    publicado,
                    data_publicacao,
                    created_at
                `)
    .order("created_at", {
     ascending: false
    });
   
   if (error) throw error;
   
   tabela.replaceChildren();
   
   if (!data || data.length === 0) {
    
    mostrarEstadoVazio(
     tabela,
     "Ainda não existem artigos registados."
    );
    
    return;
   }
   
   data.forEach(artigo => {
    
    const linha = document.createElement("tr");
    
    const titulo = criarCelula(artigo.titulo);
    
    const categoria = criarCelula(
     artigo.categoria_slug || "Sem categoria"
    );
    
    const estado = criarEstado(artigo.publicado);
    
    const data = criarCelula(
     formatarData(
      artigo.data_publicacao || artigo.created_at
     )
    );
    
    const acoes = document.createElement("td");
    
    const editar = document.createElement("a");
    
    editar.href = "editor.html?id=" +
     encodeURIComponent(artigo.id);
    
    editar.className = "text-link";
    
    editar.textContent = "Editar";
    
    acoes.appendChild(editar);
    
    linha.append(
     titulo,
     categoria,
     estado,
     data,
     acoes
    );
    
    tabela.appendChild(linha);
    
   });
   
  } catch (error) {
   
   console.error(
    "[KYNENCE ADMIN] Erro ao carregar artigos:",
    error
   );
   
   mostrarEstadoVazio(
    tabela,
    "Erro ao carregar os artigos."
   );
   
   mostrarMensagem(
    "Não foi possível carregar a lista de artigos.",
    true
   );
   
  }
 }
 
 function aguardarAutenticacao() {
  
  if (
   document.body.classList.contains(
    "admin-authenticated"
   )
  ) {
   
   carregarArtigos();
   
   return;
  }
  
  const observador = new MutationObserver(() => {
   
   if (
    document.body.classList.contains(
     "admin-authenticated"
    )
   ) {
    
    observador.disconnect();
    
    carregarArtigos();
    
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