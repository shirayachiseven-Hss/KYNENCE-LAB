/* =====================================================
   KYNENCE LAB — SISTEMA DE CONTACTOS
   V1.0

   - Envio de mensagens anónimas
   - Integração com Supabase
   - Validação dos campos
   - Prevenção de envios repetidos durante o envio
   - Mensagens de estado
===================================================== */

(function () {

    "use strict";


    // =====================================
    // CONFIGURAÇÃO
    // =====================================

    const supabase = window.kynenceSupabase;

    const formulario =
        document.getElementById("contactForm");

    const campoNome =
        document.getElementById("contactName");

    const campoEmail =
        document.getElementById("contactEmail");

    const campoAssunto =
        document.getElementById("contactSubject");

    const campoMensagem =
        document.getElementById("contactMessage");

    const campoConsentimento =
        document.getElementById("contactConsent");

    const botaoEnviar =
        document.getElementById("contactSubmit");

    const textoBotao =
        document.getElementById("contactButtonText");

    const mensagemEstado =
        document.getElementById("contactMessageStatus");

    const contador =
        document.getElementById("messageCounter");


    if (!formulario) {
        return;
    }


    // =====================================
    // MENSAGENS
    // =====================================

    function mostrarMensagem(texto, tipo = "info") {

        mensagemEstado.textContent = texto;

        mensagemEstado.className =
            "contact-status " + tipo;

    }


    function limparMensagem() {

        mensagemEstado.textContent = "";

        mensagemEstado.className =
            "contact-status";

    }


    // =====================================
    // CONTADOR DE CARACTERES
    // =====================================

    function atualizarContador() {

        contador.textContent =
            campoMensagem.value.length;

    }


    campoMensagem.addEventListener(
        "input",
        atualizarContador
    );


    // =====================================
    // VALIDAÇÃO
    // =====================================

    function validarDados() {

        const nome = campoNome.value.trim();

        const email = campoEmail.value.trim();

        const assunto = campoAssunto.value.trim();

        const mensagem = campoMensagem.value.trim();


        if (nome.length < 2 || nome.length > 80) {

            mostrarMensagem(
                "O nome deve ter entre 2 e 80 caracteres.",
                "error"
            );

            return false;

        }


        if (
            email.length < 5 ||
            email.length > 254 ||
            !campoEmail.validity.valid
        ) {

            mostrarMensagem(
                "Introduz um endereço de email válido.",
                "error"
            );

            return false;

        }


        if (assunto.length < 3 || assunto.length > 120) {

            mostrarMensagem(
                "O assunto deve ter entre 3 e 120 caracteres.",
                "error"
            );

            return false;

        }


        if (
            mensagem.length < 10 ||
            mensagem.length > 5000
        ) {

            mostrarMensagem(
                "A mensagem deve ter entre 10 e 5000 caracteres.",
                "error"
            );

            return false;

        }


        if (!campoConsentimento.checked) {

            mostrarMensagem(
                "Confirma a leitura da política de privacidade.",
                "error"
            );

            return false;

        }


        return true;

    }


    // =====================================
    // ESTADO DO BOTÃO
    // =====================================

    function alterarEstadoBotao(enviar) {

        botaoEnviar.disabled = enviar;

        textoBotao.textContent = enviar
            ? "A enviar mensagem..."
            : "Enviar mensagem";

    }


    // =====================================
    // ENVIAR MENSAGEM
    // =====================================

    async function enviarMensagem(event) {

        event.preventDefault();
        
        const honeypot = document.getElementById("website");
        
        if (honeypot && honeypot.value.trim() !== "") {
            formulario.reset();
            return;
        }

        limparMensagem();


        if (!validarDados()) {
            return;
        }


        if (!supabase) {

            mostrarMensagem(
                "Não foi possível estabelecer ligação ao servidor. Tenta novamente mais tarde.",
                "error"
            );

            return;

        }


        const dados = {

            nome: campoNome.value.trim(),

            email: campoEmail.value.trim(),

            assunto: campoAssunto.value.trim(),

            mensagem: campoMensagem.value.trim()

        };


        alterarEstadoBotao(true);

        mostrarMensagem(
            "A enviar a tua mensagem...",
            "info"
        );


        try {

            const { error } = await supabase.functions.invoke("contactos", {
                body: {
                    ...dados,
                    website: document.getElementById("website")?.value || ""
                }
            });


            if (error) {

                console.error(
                    "[KYNENCE CONTACTOS] Erro:",
                    error
                );

                throw error;

            }


            formulario.reset();

            atualizarContador();

            mostrarMensagem(
                "Mensagem enviada com sucesso! Obrigado por entrares em contacto com o KYNENCE LAB.",
                "success"
            );


        } catch (error) {

            console.error(
                "[KYNENCE CONTACTOS] Falha no envio:",
                error
            );

            mostrarMensagem(
                "Não foi possível enviar a mensagem. Verifica a tua ligação e tenta novamente.",
                "error"
            );

        } finally {

            alterarEstadoBotao(false);

        }

    }


    // =====================================
    // INICIALIZAÇÃO
    // =====================================

    formulario.addEventListener(
        "submit",
        enviarMensagem
    );


    atualizarContador();


})();