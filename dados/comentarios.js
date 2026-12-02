
/* =====================================================
   KYNENCE LAB — COMENTÁRIOS PÚBLICOS
   V1.0

   - Carrega comentários aprovados
   - Permite comentários anónimos
   - Mantém todos os novos comentários pendentes
   - Não permite aprovação pelo visitante
===================================================== */

(function () {

    "use strict";

    const supabase = window.kynenceSupabase;

    const formulario =
        document.getElementById("commentForm");

    const campoComentario =
        document.getElementById("commentContent");
    
    const campoNome =
        document.getElementById("commentName");

    const botaoEnviar =
        document.getElementById("submitComment");

    const mensagem =
        document.getElementById("commentMessage");

    const lista =
        document.getElementById("commentsList");


    function mostrarMensagem(texto, erro = false) {

        if (!mensagem) return;

        mensagem.textContent = texto;

        mensagem.className = erro
            ? "comment-error"
            : "comment-success";

    }


    function obterIdArtigo() {

        const parametros =
            new URLSearchParams(window.location.search);

        return parametros.get("id");

    }


    function formatarData(data) {

        if (!data) return "";

        const dataFormatada = new Date(data);

        if (Number.isNaN(dataFormatada.getTime())) {
            return "";
        }

        return dataFormatada.toLocaleDateString("pt-PT");

    }


    function criarComentario(comentario) {

        const artigo =
            document.createElement("article");

        artigo.className = "comment-card";


        const autor =
            document.createElement("strong");

        autor.textContent =
            comentario.nome || "Visitante";


        const data =
            document.createElement("span");

        data.className = "comment-date";

        data.textContent =
            formatarData(comentario.created_at);


        const conteudo =
            document.createElement("p");

        conteudo.textContent =
            comentario.conteudo;


        artigo.appendChild(autor);
        artigo.appendChild(data);
        artigo.appendChild(conteudo);

        return artigo;

    }


    async function carregarComentarios(artigoId) {

        if (!supabase || !lista) return;

        lista.innerHTML = "";

        const { data, error } = await supabase
            .from("comentarios")
            .select("id, nome, conteudo, created_at")
            .eq("artigo_id", artigoId)
            .eq("aprovado", true)
            .order("created_at", {
                ascending: false
            });

        if (error) {

            console.error(
                "[KYNENCE COMENTÁRIOS] Erro:",
                error
            );

            lista.textContent =
                "Não foi possível carregar os comentários.";

            return;

        }


        if (!data || data.length === 0) {

            lista.textContent =
                "Ainda não existem comentários aprovados.";

            return;

        }


        data.forEach(function (comentario) {

            lista.appendChild(
                criarComentario(comentario)
            );

        });

    }


    async function enviarComentario(event) {

        event.preventDefault();

        const artigoId = obterIdArtigo();

        const conteudo =
            campoComentario.value.trim();
        
        const nome =
            campoNome.value.trim();


        if (!artigoId) {

            mostrarMensagem(
                "Não foi possível identificar o artigo.",
                true
            );

            return;

        }


        if (!conteudo) {

            mostrarMensagem(
                "Escreve um comentário antes de enviar.",
                true
            );

            return;

        }


        if (conteudo.length > 2000) {

            mostrarMensagem(
                "O comentário ultrapassa o limite de 2000 caracteres.",
                true
            );

            return;

        }


        if (!supabase) {

            mostrarMensagem(
                "A ligação ao servidor não está disponível.",
                true
            );

            return;

        }


        botaoEnviar.disabled = true;

        mostrarMensagem("A enviar comentário...");


        try {

            const { error } = await supabase
                .from("comentarios")
                .insert({
                
                    artigo_id: artigoId,
                
                    utilizador_id: null,
                
                    nome: nome || null,
                
                    conteudo: conteudo,
                
                    aprovado: false
                
                });


            if (error) throw error;


            formulario.reset();

            mostrarMensagem(
                "Comentário enviado! Será apresentado depois da aprovação."
            );


        } catch (error) {

            console.error(
                "[KYNENCE COMENTÁRIOS] Erro ao enviar:",
                error
            );

            mostrarMensagem(
                "Não foi possível enviar o comentário. Tenta novamente.",
                true
            );

        } finally {

            botaoEnviar.disabled = false;

        }

    }


    async function iniciarComentarios() {

        if (!formulario || !campoComentario || !botaoEnviar) {
            return;
        }


        if (!supabase) {

            mostrarMensagem(
                "Não foi possível ligar aos comentários.",
                true
            );

            return;

        }


        const artigoId = obterIdArtigo();

        const UUID_REGEX =
            /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;


        if (!UUID_REGEX.test(artigoId || "")) {

            mostrarMensagem(
                "Os comentários ainda não estão disponíveis para este artigo.",
                true
            );

            formulario.hidden = true;

            return;

        }


        if (window.KYNENCE_ARTIGOS_READY) {

            await window.KYNENCE_ARTIGOS_READY;

        }


        const artigos =
            window.KYNENCE_ARTIGOS || [];

        const artigo =
            artigos.find(function (item) {

                return String(item.id) === artigoId;

            });


        if (!artigo || artigo.publicado !== true) {

            formulario.hidden = true;

            return;

        }


        formulario.addEventListener(
            "submit",
            enviarComentario
        );


        await carregarComentarios(artigoId);

    }


    iniciarComentarios();

})();
