/* =====================================================
KYNENCE LAB — AUTENTICAÇÃO ADMINISTRATIVA
===================================================== */

(function() {
 "use strict";
 
 const LOGIN_URL = "../login.html";
 
 let verificacaoConcluida = false;
 
 async function protegerPainel() {
  
  if (!window.kynenceSupabase) {
   console.error("[KYNENCE ADMIN] Supabase não está conectado.");
   window.location.replace(LOGIN_URL);
   return;
  }
  
  const supabase = window.kynenceSupabase;
  
  try {
   
   const {
    data: { session },
    error: sessionError
   } = await supabase.auth.getSession();
   
   if (sessionError || !session) {
    window.location.replace(LOGIN_URL);
    return;
   }
   
   const { data: perfil, error: perfilError } = await supabase
    .from("profiles")
    .select("id, nome, papel")
    .eq("id", session.user.id)
    .maybeSingle();
   
   if (perfilError || !perfil) {
    console.error("[KYNENCE ADMIN] Erro ao verificar perfil:", perfilError);
    await supabase.auth.signOut();
    window.location.replace(LOGIN_URL);
    return;
   }
   
   if (perfil.papel !== "admin") {
    alert("Não tens autorização para aceder ao painel administrativo.");
    window.location.replace("../index.html");
    return;
   }
   
   verificacaoConcluida = true;
   
   document.body.classList.add("admin-authenticated");
   
   const nome = perfil.nome || "Administrador";
   
   const nomeElemento = document.getElementById("admin-name");
   const avatarElemento = document.getElementById("admin-avatar");
   
   if (nomeElemento) {
    nomeElemento.textContent = nome;
   }
   
   if (avatarElemento) {
    avatarElemento.textContent = nome.charAt(0).toUpperCase();
   }
   
   console.log("[KYNENCE ADMIN] Acesso administrativo autorizado.");
   
  } catch (error) {
   
   console.error("[KYNENCE ADMIN] Erro de autenticação:", error);
   window.location.replace(LOGIN_URL);
   
  }
 }
 
 document.addEventListener("DOMContentLoaded", async function() {
  
  await protegerPainel();
  
  if (!verificacaoConcluida) return;
  
  const logoutButton = document.getElementById("logout-btn");
  
  if (logoutButton) {
   
   logoutButton.addEventListener("click", async function() {
    
    const confirmar = confirm(
     "Tens a certeza de que pretendes terminar a sessão?"
    );
    
    if (!confirmar) return;
    
    const { error } = await window.kynenceSupabase.auth.signOut();
    
    if (error) {
     alert("Não foi possível terminar a sessão.");
     console.error(error);
     return;
    }
    
    window.location.replace(LOGIN_URL);
    
   });
   
  }
  
  const menuButton = document.getElementById("menu-toggle");
  const sidebar = document.getElementById("sidebar");
  
  
if (menuButton && sidebar) {

    menuButton.addEventListener("click", function() {
        sidebar.classList.toggle("sidebar-open");
    });

    document.addEventListener("click", function(event) {

        const clicouNoMenu = sidebar.contains(event.target);
        const clicouNoBotao = menuButton.contains(event.target);

        if (!clicouNoMenu && !clicouNoBotao) {
            sidebar.classList.remove("sidebar-open");
        }

    });

    sidebar.querySelectorAll(".nav-link").forEach(link => {

        link.addEventListener("click", function() {
            sidebar.classList.remove("sidebar-open");
        });

    });

}

  
 });
 
})();