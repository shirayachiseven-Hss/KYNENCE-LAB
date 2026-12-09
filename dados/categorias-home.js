
/* =========================================================
   KYNENCE LAB
   CATEGORIAS DA PÁGINA INICIAL
   V2.0
   Cartões editoriais com imagens
========================================================= */

(function () {
    "use strict";

    const container = document.getElementById(
        "homeCategoryGrid"
    );

    if (!container) {
        console.warn(
            "[KYNENCE HOME] Área de categorias não encontrada."
        );
        return;
    }

    const icones = {
        financas: "💰",
        economia: "🌍",
        investimentos: "📈",
        educacao: "🎓",
        trabalho: "💼"
    };


    function criarCartao(categoria) {
        const card = document.createElement("a");
    
        card.className = "category-card";
    
        card.href =
            "categorias/categoria.html?categoria=" +
            encodeURIComponent(categoria.slug);
    
        if (categoria.imagem) {
            card.style.backgroundImage =
                "linear-gradient(to top, rgba(5, 16, 29, 0.94), rgba(5, 16, 29, 0.08)), url('" +
                categoria.imagem.replace(/['"\\]/g, "") +
                "')";
    
            card.classList.add("has-image");
        } else {
            card.classList.add("no-image");
        }
    
        const conteudo = document.createElement("div");
        conteudo.className = "category-card-content";
    
        const titulo = document.createElement("h3");
        titulo.textContent = categoria.nome;
    
        const descricao = document.createElement("p");
        descricao.textContent =
            categoria.descricao ||
            "Explore os artigos desta categoria.";
    
        conteudo.appendChild(titulo);
        conteudo.appendChild(descricao);
    
        card.appendChild(conteudo);
    
        return card;
    }

    async function carregarCategoriasHome() {
        try {
            if (window.KYNENCE_CATEGORIAS_READY) {
                await window.KYNENCE_CATEGORIAS_READY;
            }

            const categorias =
                window.KYNENCE_CATEGORIAS || [];

            container.innerHTML = "";

            if (!categorias.length) {
                container.innerHTML =
                    '<div class="empty-state">' +
                    'Não existem categorias disponíveis.' +
                    '</div>';

                return;
            }

            categorias.forEach(function (categoria) {
                if (!categoria.slug || !categoria.nome) {
                    return;
                }

                container.appendChild(
                    criarCartao(categoria)
                );
            });

            console.log(
                "[KYNENCE HOME] Categorias apresentadas:",
                container.children.length
            );

            console.log(
                "[KYNENCE HOME] Categorias com imagem:",
                categorias.filter(item => item.imagem).length
            );

        } catch (erro) {
            console.error(
                "[KYNENCE HOME] Erro ao carregar categorias:",
                erro
            );

            container.innerHTML =
                '<div class="empty-state">' +
                'Não foi possível carregar as categorias.' +
                '</div>';
        }
    }

    carregarCategoriasHome();

})();
