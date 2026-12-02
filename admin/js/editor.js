
/* =====================================================
   KYNENCE LAB — EDITOR ADMINISTRATIVO
   V2.1 — Motor de blocos + Metadados e SEO
===================================================== */

(function () {
    "use strict";

    /* =====================================
       1. ELEMENTOS E ESTADO
    ===================================== */

    let supabase = null;
    let contadorBlocos = 0;
    
    // Estado do artigo
    let artigoId = null;
    let artigoEmEdicao = false;
    let aGuardar = false;
    
    // Identificar artigo através do URL
    const parametrosURL = new URLSearchParams(
        window.location.search
    );
    
    artigoId = parametrosURL.get("id");
    
    artigoEmEdicao = Boolean(artigoId);
    
    
    const categoriaSelect =
        document.getElementById("categoria");

    const mensagem =
        document.getElementById("admin-message");

    const formulario =
        document.getElementById("article-form");

    const areaBlocos =
        document.getElementById("editor-blocks");

    const estadoVazio =
        document.getElementById("blocks-empty");

    const contadorElemento =
        document.getElementById("block-count");

    const botoesAdicionar =
        document.querySelectorAll("[data-block]");

    let blocos = [];

    /* =====================================
       2. MENSAGENS
    ===================================== */

    function mostrarMensagem(texto, erro = false) {

        if (!mensagem) return;

        mensagem.textContent = texto;

        mensagem.className = erro
            ? "admin-message error"
            : "admin-message success";
    }

    /* =====================================
       3. CARREGAR CATEGORIAS
    ===================================== */

    async function carregarCategorias() {

        if (!categoriaSelect) return;

        if (!window.kynenceSupabase) {

            mostrarMensagem(
                "Não foi possível ligar ao Supabase.",
                true
            );

            return;
        }

        supabase = window.kynenceSupabase;

        categoriaSelect.disabled = true;

        try {

            const { data, error } = await supabase
                .from("categorias")
                .select("id, nome, slug")
                .order("nome", { ascending: true });

            if (error) throw error;

            categoriaSelect.replaceChildren();

            const opcaoInicial =
                document.createElement("option");

            opcaoInicial.value = "";

            opcaoInicial.textContent =
                "Seleciona uma categoria";

            categoriaSelect.appendChild(opcaoInicial);

            if (!data || data.length === 0) {

                mostrarMensagem(
                    "Ainda não existem categorias disponíveis.",
                    true
                );

                return;
            }

            data.forEach(function (categoria) {

                const opcao =
                    document.createElement("option");

                opcao.value = categoria.id;

                opcao.textContent = categoria.nome;

                opcao.dataset.slug = categoria.slug;

                categoriaSelect.appendChild(opcao);

            });

            mostrarMensagem(
                "Categorias carregadas com sucesso."
            );

        } catch (error) {

            console.error(
                "[KYNENCE EDITOR] Erro ao carregar categorias:",
                error
            );

            mostrarMensagem(
                "Não foi possível carregar as categorias.",
                true
            );

        } finally {

            categoriaSelect.disabled = false;

        }
    }

    /* =====================================
       3.1. CARREGAR PERFIL DO AUTOR
    ===================================== */

    async function carregarPerfilAutor() {

        const autorInput =
            document.getElementById("autor-artigo");

        if (!autorInput) return;

        if (!supabase) {
            supabase = window.kynenceSupabase;
        }

        if (!supabase) {

            autorInput.placeholder =
                "Perfil indisponível";

            return;
        }

        autorInput.placeholder =
            "A carregar perfil...";

        try {

            const {
                data: { user },
                error: erroAutenticacao
            } = await supabase.auth.getUser();

            if (erroAutenticacao) {
                throw erroAutenticacao;
            }

            if (!user) {

                autorInput.value = "";

                autorInput.placeholder =
                    "Utilizador não autenticado";

                return;
            }

            const { data: perfil, error } = await supabase
                .from("profiles")
                .select("nome")
                .eq("id", user.id)
                .maybeSingle();

            if (error) throw error;

            autorInput.value =
                perfil?.nome || "Administrador";

        } catch (error) {

            console.error(
                "[KYNENCE EDITOR] Erro ao carregar autor:",
                error
            );

            autorInput.value = "";

            autorInput.placeholder =
                "Não foi possível carregar o autor";

        }
    }
    
    /* =====================================
   3.2. CARREGAR ARTIGO PARA EDIÇÃO
===================================== */

async function carregarArtigoParaEdicao() {

    if (!artigoEmEdicao || !artigoId) return;

    if (!supabase) {
        mostrarMensagem(
            "Ligação ao Supabase indisponível.",
            true
        );
        return;
    }

    mostrarMensagem("A carregar artigo...");

    try {

        const { data: artigo, error } = await supabase
            .from("artigos")
            .select("*")
            .eq("id", artigoId)
            .maybeSingle();

        if (error) throw error;

        if (!artigo) {

            mostrarMensagem(
                "O artigo solicitado não foi encontrado.",
                true
            );

            return;
        }

        document.getElementById("titulo").value =
            artigo.titulo || "";

        document.getElementById("slug").value =
            artigo.slug || "";

        document.getElementById("resumo").value =
            artigo.resumo || "";

        document.getElementById("imagem").value =
            artigo.imagem || "";

        document.getElementById("estado").value =
            artigo.publicado ? "publicado" : "rascunho";

        document.getElementById("leitura").value =
            artigo.leitura || "";

        document.getElementById("tags").value =
            Array.isArray(artigo.tags)
                ? artigo.tags.join(", ")
                : "";

        document.getElementById("seo_titulo").value =
            artigo.seo_titulo || "";

        document.getElementById("seo_descricao").value =
            artigo.seo_descricao || "";

        document.getElementById("destaque").checked =
            artigo.destaque === true;

        if (artigo.categoria_id) {
            categoriaSelect.value = artigo.categoria_id;
        }

        blocos = Array.isArray(artigo.conteudo)
            ? artigo.conteudo.map(function (bloco) {
                return {
                    ...bloco,
                    id: ++contadorBlocos
                };
            })
            : [];

        renderizarEditor();

        const tituloEditor =
            document.querySelector(".editor-intro h2");

        if (tituloEditor) {
            tituloEditor.textContent = "Editar artigo";
        }

        mostrarMensagem(
            "Artigo carregado para edição."
        );

    } catch (error) {

        console.error(
            "[KYNENCE EDITOR] Erro ao carregar artigo:",
            error
        );

        mostrarMensagem(
            "Não foi possível carregar o artigo.",
            true
        );
    }
}
    

    /* =====================================
       4. FUNÇÕES AUXILIARES
    ===================================== */

    function criarElemento(tag, classe, texto) {

        const elemento =
            document.createElement(tag);

        if (classe) {
            elemento.className = classe;
        }

        if (texto !== undefined) {
            elemento.textContent = texto;
        }

        return elemento;
    }

    function criarCampo(
        rotulo,
        valor,
        opcoes = {}
    ) {

        const grupo =
            criarElemento("div", "form-group");

        const id = "campo-" +
            Math.random().toString(36).slice(2, 11);

        const label =
            criarElemento("label", "", rotulo);

        label.htmlFor = id;

        const campo = opcoes.multiline
            ? document.createElement("textarea")
            : document.createElement("input");

        campo.id = id;

        campo.value = valor || "";

        if (opcoes.multiline) {

            campo.rows = opcoes.rows || 4;

            campo.placeholder =
                opcoes.placeholder || "";

        } else {

            campo.type = opcoes.type || "text";

            campo.placeholder =
                opcoes.placeholder || "";
        }

        campo.dataset.field = opcoes.field;

        if (opcoes.required) {
            campo.required = true;
        }

        grupo.append(label, campo);

        return grupo;
    }

    function encontrarBloco(id) {

        return blocos.find(function (bloco) {
            return bloco.id === id;
        });
    }

    function criarBloco(tipo) {

        const base = {
            id: ++contadorBlocos,
            tipo: tipo
        };

        switch (tipo) {

            case "introducao":
                return {
                    ...base,
                    texto: ""
                };

            case "titulo":
                return {
                    ...base,
                    texto: ""
                };

            case "paragrafo":
                return {
                    ...base,
                    texto: ""
                };

            case "destaque":
                return {
                    ...base,
                    titulo: "",
                    texto: ""
                };

            case "lista":
                return {
                    ...base,
                    itens: [""]
                };

            case "citacao":
                return {
                    ...base,
                    texto: ""
                };

            case "tabela":
                return {
                    ...base,
                    cabecalho: ["Coluna 1", "Coluna 2"],
                    linhas: [["", ""]]
                };

            case "imagem":
                return {
                    ...base,
                    src: "",
                    alt: "",
                    legenda: ""
                };

            case "conclusao":
                return {
                    ...base,
                    titulo: "",
                    texto: ""
                };

            case "aviso":
                return {
                    ...base,
                    titulo: "",
                    texto: ""
                };

            default:
                return null;
        }
    }

    /* =====================================
       5. NOMES DOS BLOCOS
    ===================================== */

    const nomesBlocos = {

        introducao: "Introdução",
        titulo: "Título de secção",
        paragrafo: "Parágrafo",
        destaque: "Destaque",
        lista: "Lista",
        citacao: "Citação",
        tabela: "Tabela",
        imagem: "Imagem",
        conclusao: "Conclusão",
        aviso: "Aviso"

    };

    /* =====================================
       6. CAMPOS DOS BLOCOS
    ===================================== */

    function criarCamposTexto(
        bloco,
        campo,
        rotulo,
        multiline = true
    ) {

        return criarCampo(
            rotulo,
            bloco[campo],
            {
                field: campo,
                multiline: multiline,
                rows: campo === "texto" ? 5 : 3,
                placeholder: "Escreve aqui..."
            }
        );
    }

    function renderizarCampos(bloco, corpo) {

        switch (bloco.tipo) {

            case "introducao":

                corpo.appendChild(
                    criarCamposTexto(
                        bloco,
                        "texto",
                        "Texto de introdução"
                    )
                );

                break;

            case "titulo":

                corpo.appendChild(
                    criarCamposTexto(
                        bloco,
                        "texto",
                        "Título da secção",
                        false
                    )
                );

                break;

            case "paragrafo":

                corpo.appendChild(
                    criarCamposTexto(
                        bloco,
                        "texto",
                        "Texto do parágrafo"
                    )
                );

                break;

            case "destaque":

                corpo.append(
                    criarCamposTexto(
                        bloco,
                        "titulo",
                        "Título do destaque",
                        false
                    ),
                    criarCamposTexto(
                        bloco,
                        "texto",
                        "Conteúdo do destaque"
                    )
                );

                break;

            case "lista":

                renderizarLista(bloco, corpo);

                break;

            case "citacao":

                corpo.appendChild(
                    criarCamposTexto(
                        bloco,
                        "texto",
                        "Texto da citação"
                    )
                );

                break;

            case "tabela":

                renderizarTabela(bloco, corpo);

                break;

            case "imagem":

                corpo.append(
                    criarCampo(
                        "Endereço da imagem",
                        bloco.src,
                        {
                            field: "src",
                            placeholder:
                                "https://exemplo.com/imagem.jpg"
                        }
                    ),

                    criarCamposTexto(
                        bloco,
                        "alt",
                        "Descrição alternativa",
                        false
                    ),

                    criarCamposTexto(
                        bloco,
                        "legenda",
                        "Legenda da imagem",
                        false
                    )
                );

                break;

            case "conclusao":
            case "aviso":

                corpo.append(
                    criarCamposTexto(
                        bloco,
                        "titulo",
                        "Título",
                        false
                    ),

                    criarCamposTexto(
                        bloco,
                        "texto",
                        "Texto"
                    )
                );

                break;
        }
    }

    /* =====================================
       7. EDITOR DE LISTAS
    ===================================== */

    function renderizarLista(bloco, corpo) {

        const grupo =
            criarElemento("div", "form-group");

        grupo.appendChild(
            criarElemento(
                "label",
                "",
                "Itens da lista"
            )
        );

        const lista =
            criarElemento("div", "block-list-items");

        bloco.itens.forEach(function (item, indice) {

            const linha =
                criarElemento("div", "block-list-row");

            const campo =
                document.createElement("input");

            campo.type = "text";

            campo.value = item;

            campo.placeholder =
                "Escreve um item";

            campo.dataset.listIndex = indice;

            const remover =
                criarElemento("button", "", "×");

            remover.type = "button";

            remover.setAttribute(
                "aria-label",
                "Remover item"
            );

            remover.addEventListener("click", function () {

                if (bloco.itens.length <= 1) {

                    bloco.itens[0] = "";

                } else {

                    bloco.itens.splice(indice, 1);

                }

                renderizarEditor();

            });

            linha.append(campo, remover);

            lista.appendChild(linha);

        });

        const adicionar =
            criarElemento(
                "button",
                "block-add-row",
                "+ Adicionar item"
            );

        adicionar.type = "button";

        adicionar.addEventListener("click", function () {

            bloco.itens.push("");

            renderizarEditor();

        });

        grupo.append(lista, adicionar);

        corpo.appendChild(grupo);
    }

    /* =====================================
       8. EDITOR DE TABELAS
    ===================================== */

    function renderizarTabela(bloco, corpo) {

        const grupo =
            criarElemento("div", "form-group");

        grupo.appendChild(
            criarElemento(
                "label",
                "",
                "Cabeçalho da tabela"
            )
        );

        const wrapper =
            criarElemento("div", "block-table-wrapper");

        const tabela =
            document.createElement("table");

        const cabecalho =
            document.createElement("thead");

        const linhaCabecalho =
            document.createElement("tr");

        bloco.cabecalho.forEach(function (titulo, indice) {

            const celula =
                document.createElement("th");

            const campo =
                document.createElement("input");

            campo.type = "text";

            campo.value = titulo;

            campo.placeholder =
                "Cabeçalho";

            campo.className =
                "block-table-input";

            campo.dataset.headerIndex = indice;

            celula.appendChild(campo);

            linhaCabecalho.appendChild(celula);

        });

        cabecalho.appendChild(linhaCabecalho);

        const corpoTabela =
            document.createElement("tbody");

        bloco.linhas.forEach(function (linha, indiceLinha) {

            const tr =
                document.createElement("tr");

            linha.forEach(function (valor, indiceColuna) {

                const td =
                    document.createElement("td");

                const campo =
                    document.createElement("input");

                campo.type = "text";

                campo.value = valor;

                campo.placeholder =
                    "Conteúdo";

                campo.className =
                    "block-table-input";

                campo.dataset.rowIndex = indiceLinha;

                campo.dataset.colIndex = indiceColuna;

                td.appendChild(campo);

                tr.appendChild(td);

            });

            corpoTabela.appendChild(tr);

        });

        tabela.append(cabecalho, corpoTabela);

        wrapper.appendChild(tabela);

        const adicionarLinha =
            criarElemento(
                "button",
                "block-add-row",
                "+ Adicionar linha"
            );

        adicionarLinha.type = "button";

        adicionarLinha.addEventListener("click", function () {

            bloco.linhas.push(
                bloco.cabecalho.map(function () {
                    return "";
                })
            );

            renderizarEditor();

        });

        grupo.append(wrapper, adicionarLinha);

        corpo.appendChild(grupo);
    }

    /* =====================================
       9. CONTROLAR BLOCOS
    ===================================== */

    function criarControlos(bloco, indice) {

        const controlos =
            criarElemento(
                "div",
                "editor-block-controls"
            );

        const subir =
            criarElemento("button", "", "↑");

        subir.type = "button";

        subir.title = "Mover para cima";

        subir.disabled = indice === 0;

        subir.addEventListener("click", function () {

            if (indice <= 0) return;

            const anterior = blocos[indice - 1];

            blocos[indice - 1] = blocos[indice];

            blocos[indice] = anterior;

            renderizarEditor();

        });

        const descer =
            criarElemento("button", "", "↓");

        descer.type = "button";

        descer.title = "Mover para baixo";

        descer.disabled =
            indice === blocos.length - 1;

        descer.addEventListener("click", function () {

            if (indice >= blocos.length - 1) return;

            const seguinte = blocos[indice + 1];

            blocos[indice + 1] = blocos[indice];

            blocos[indice] = seguinte;

            renderizarEditor();

        });

        const remover =
            criarElemento(
                "button",
                "block-delete",
                "×"
            );

        remover.type = "button";

        remover.title = "Remover bloco";

        remover.addEventListener("click", function () {

            blocos = blocos.filter(function (item) {
                return item.id !== bloco.id;
            });

            renderizarEditor();

        });

        controlos.append(subir, descer, remover);

        return controlos;
    }

    /* =====================================
       10. RENDERIZAR EDITOR
    ===================================== */

    function renderizarEditor() {

        if (!areaBlocos) return;

        areaBlocos.replaceChildren();

        if (contadorElemento) {

            contadorElemento.textContent =
                blocos.length +
                (blocos.length === 1 ? " bloco" : " blocos");

        }

        if (blocos.length === 0) {

            if (estadoVazio) {
                areaBlocos.appendChild(estadoVazio);
            }

            return;
        }

        blocos.forEach(function (bloco, indice) {

            const cartao =
                criarElemento("div", "editor-block");

            const cabecalho =
                criarElemento(
                    "div",
                    "editor-block-header"
                );

            const titulo =
                criarElemento(
                    "span",
                    "editor-block-title",
                    nomesBlocos[bloco.tipo]
                );

            cabecalho.append(
                titulo,
                criarControlos(bloco, indice)
            );

            const corpo =
                criarElemento(
                    "div",
                    "editor-block-body"
                );

            renderizarCampos(bloco, corpo);

            cartao.append(cabecalho, corpo);

            areaBlocos.appendChild(cartao);

        });
    }

    /* =====================================
       11. ADICIONAR BLOCOS
    ===================================== */

    function adicionarBloco(tipo) {

        const bloco = criarBloco(tipo);

        if (!bloco) {

            mostrarMensagem(
                "Tipo de bloco não reconhecido.",
                true
            );

            return;
        }

        blocos.push(bloco);

        renderizarEditor();

        mostrarMensagem(
            nomesBlocos[tipo] + " adicionado."
        );
    }

    function configurarBotoesBlocos() {

        botoesAdicionar.forEach(function (botao) {

            botao.addEventListener("click", function () {

                adicionarBloco(botao.dataset.block);

            });

        });
    }

    /* =====================================
       12. ACTUALIZAR CONTEÚDO
    ===================================== */

    function configurarActualizacaoCampos() {

        if (!areaBlocos) return;

        areaBlocos.addEventListener("input", function (evento) {

            const campo = evento.target;

            const cartao =
                campo.closest(".editor-block");

            if (!cartao) return;

            const indice =
                Array.from(areaBlocos.children)
                    .indexOf(cartao);

            const bloco = blocos[indice];

            if (!bloco) return;

            const propriedade =
                campo.dataset.field;

            if (propriedade) {

                bloco[propriedade] = campo.value;

                return;
            }

            if (campo.dataset.listIndex !== undefined) {

                const item =
                    Number(campo.dataset.listIndex);

                bloco.itens[item] = campo.value;

                return;
            }

            if (campo.dataset.headerIndex !== undefined) {

                const coluna =
                    Number(campo.dataset.headerIndex);

                bloco.cabecalho[coluna] = campo.value;

                return;
            }

            if (campo.dataset.rowIndex !== undefined) {

                const linha =
                    Number(campo.dataset.rowIndex);

                const coluna =
                    Number(campo.dataset.colIndex);

                bloco.linhas[linha][coluna] =
                    campo.value;
            }

        });
    }

    /* =====================================
       13. EXPORTAR JSON EDITORIAL
    ===================================== */

    function obterConteudo() {

        return blocos.map(function (bloco) {

            const copia = {
                tipo: bloco.tipo
            };

            Object.keys(bloco).forEach(function (chave) {

                if (chave === "id" || chave === "tipo") {
                    return;
                }

                copia[chave] = Array.isArray(bloco[chave])
                    ? bloco[chave].map(function (item) {

                        return Array.isArray(item)
                            ? [...item]
                            : item;

                    })
                    : bloco[chave];

            });

            return copia;

        });
    }

    /* =====================================
       13.1. RECOLHER METADADOS E SEO
    ===================================== */

    function obterMetadados() {

        const autor =
            document.getElementById("autor-artigo");

        const leitura =
            document.getElementById("leitura");

        const tags =
            document.getElementById("tags");

        const seoTitulo =
            document.getElementById("seo_titulo");

        const seoDescricao =
            document.getElementById("seo_descricao");

        const destaque =
            document.getElementById("destaque");

        return {

            autor: autor?.value.trim() || "",

            leitura: leitura?.value.trim() || "",

            tags: tags?.value
                .split(",")
                .map(function (tag) {
                    return tag.trim();
                })
                .filter(Boolean) || [],

            seo_titulo:
                seoTitulo?.value.trim() || "",

            seo_descricao:
                seoDescricao?.value.trim() || "",

            destaque:
                destaque?.checked || false

        };
    }

    /* =====================================
       13.2. RECOLHER INFORMAÇÕES PRINCIPAIS
    ===================================== */

    function obterInformacoesArtigo() {

        const titulo =
            document.getElementById("titulo");

        const slug =
            document.getElementById("slug");

        const resumo =
            document.getElementById("resumo");

        const imagem =
            document.getElementById("imagem");

        const estado =
            document.getElementById("estado");

        const categoria =
            document.getElementById("categoria");

        const opcaoCategoria =
            categoria?.selectedOptions[0];

        return {

            titulo: titulo?.value.trim() || "",

            slug: slug?.value.trim() || "",

            resumo: resumo?.value.trim() || "",

            imagem: imagem?.value.trim() || "",

            estado: estado?.value || "rascunho",

            categoria_id: categoria?.value || "",

            categoria_slug:
                opcaoCategoria?.dataset.slug || ""

        };
    }
    
        /* =====================================
       13.3. PREPARAR DADOS PARA SUPABASE
    ===================================== */
    
    async function prepararDadosArtigo(publicado) {
        
        const informacoes = obterInformacoesArtigo();
        const metadados = obterMetadados();
        
        const {
            data: { user },
            error: erroAutenticacao
        } = await supabase.auth.getUser();
        
        if (erroAutenticacao) {
            throw erroAutenticacao;
        }
        
        if (!user) {
            throw new Error(
                "A sessão expirou. Inicia sessão novamente."
            );
        }
        
        if (!informacoes.titulo || !informacoes.slug) {
            throw new Error(
                "Preenche o título e o slug do artigo."
            );
        }
        
        if (!informacoes.categoria_id) {
            throw new Error(
                "Seleciona uma categoria."
            );
        }
        
        if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(informacoes.slug)) {
            throw new Error(
                "O slug deve conter apenas letras minúsculas, números e hífen."
            );
        }
        
        if (publicado && blocos.length === 0) {
            throw new Error(
                "Adiciona conteúdo antes de publicar o artigo."
            );
        }
        
        return {
            
            titulo: informacoes.titulo,
            
            slug: informacoes.slug,
            
            resumo: informacoes.resumo || null,
            
            conteudo: obterConteudo(),
            
            categoria_id: informacoes.categoria_id,
            
            categoria_slug: informacoes.categoria_slug,
            
            autor_id: user.id,
            
            autor: metadados.autor || "KYNENCE LAB",
            
            publicado: publicado,
            
            leitura: metadados.leitura || null,
            
            imagem: informacoes.imagem || null,
            
            tags: metadados.tags,
            
            seo_titulo: metadados.seo_titulo || null,
            
            seo_descricao: metadados.seo_descricao || null,
            
            destaque: metadados.destaque,
            
            url: "artigos/" + informacoes.slug + ".html"
            
        };
    }

    /* =====================================
       14. PROTEGER ACÇÕES DE PUBLICAÇÃO
    ===================================== */

    function configurarFormulario() {
        
        const formulario = document.getElementById("article-form");
        
        const botaoRascunho = document.getElementById("save-draft");
        
        formulario.addEventListener("submit", function(event) {
            
            event.preventDefault();
            
            // O botão Publicar publica o artigo.
            guardarArtigo(true);
            
        });
        
        botaoRascunho.addEventListener("click", function() {
            
            // O botão Guardar rascunho mantém o artigo não publicado.
            guardarArtigo(false);
            
        });
        
    }

    /* =====================================
       15. DISPONIBILIZAR DADOS DO EDITOR
    ===================================== */

    window.KYNENCE_EDITOR = {

        obterConteudo: obterConteudo,

        obterMetadados: obterMetadados,

        obterInformacoesArtigo:
            obterInformacoesArtigo,

        contarBlocos: function () {
            return blocos.length;
        }

    };

/* =====================================
   VERIFICAR SLUG DUPLICADO
===================================== */

    async function verificarSlug(slug) {
        
        const { data, error } = await supabase
            .from("artigos")
            .select("id")
            .eq("slug", slug)
            .maybeSingle();
        
        if (error) {
            throw error;
        }
        
        if (data && data.id !== artigoId) {
            throw new Error(
                "Este slug já está a ser utilizado por outro artigo."
            );
        }
    }

    /* =====================================
       GUARDAR ARTIGO
    ===================================== */
    
    async function guardarArtigo(publicado) {
    
        if (aGuardar) return;
    
        aGuardar = true;
    
        const botaoPublicar = document.getElementById("publish-article");
        const botaoRascunho = document.getElementById("save-draft");
        
     if (!botaoPublicar || !botaoRascunho) {
        mostrarMensagem("Não foi possível encontrar os botões do editor.", true);
        aGuardar = false;
        return;
    }
    
        botaoPublicar.disabled = true;
        botaoRascunho.disabled = true;
    
        mostrarMensagem("A guardar artigo...");
    
        try {
    
            const dados = await prepararDadosArtigo(publicado);
    
            await verificarSlug(dados.slug);
    
            let resultado;
    
            if (artigoEmEdicao && artigoId) {
    
                resultado = await supabase
                    .from("artigos")
                    .update(dados)
                    .eq("id", artigoId)
                    .select("id")
                    .maybeSingle();
    
            } else {
    
                resultado = await supabase
                    .from("artigos")
                    .insert(dados)
                    .select("id")
                    .single();
    
            }
    
            if (resultado.error) {
                throw resultado.error;
            }
    
            if (!resultado.data) {
                throw new Error("Não foi possível confirmar a gravação.");
            }
    
            artigoId = resultado.data.id;
            artigoEmEdicao = true;
    
            const novaURL = new URL(window.location.href);
            novaURL.searchParams.set("id", artigoId);
            window.history.replaceState({}, "", novaURL);
    
            document.getElementById("estado").value =
                publicado ? "publicado" : "rascunho";
    
            mostrarMensagem(
                publicado
                    ? "Artigo publicado com sucesso!"
                    : "Rascunho guardado com sucesso!"
            );
    
        } catch (error) {
    
            console.error("[KYNENCE EDITOR] Erro:", error);
    
            mostrarMensagem(
                error.message || "Ocorreu um erro ao guardar o artigo.",
                true
            );
    
        } finally {
    
            aGuardar = false;
    
            botaoPublicar.disabled = false;
            botaoRascunho.disabled = false;
    
        }
    }

    /* =====================================
       16. AUTENTICAÇÃO
    ===================================== */


    function aguardarAutenticacao() {

        if (
            document.body.classList.contains(
                "admin-authenticated"
            )
        ) {

            iniciarEditor();

            return;
        }

        const observador =
            new MutationObserver(function () {

                if (
                    document.body.classList.contains(
                        "admin-authenticated"
                    )
                ) {

                    observador.disconnect();

                    iniciarEditor();

                }

            });

        observador.observe(document.body, {

            attributes: true,

            attributeFilter: ["class"]

        });

        setTimeout(function () {

            observador.disconnect();

        }, 15000);
    }

    /* =====================================
       17. INICIAR
    ===================================== */

    async function iniciarEditor() {
        
        supabase = window.kynenceSupabase;
        
        await carregarCategorias();
        
        await carregarPerfilAutor();
        
        configurarBotoesBlocos();
        
        configurarActualizacaoCampos();
        
        configurarFormulario();
        
        renderizarEditor();
        
        if (artigoEmEdicao) {
            await carregarArtigoParaEdicao();
        }
        
        console.log(
            "[KYNENCE EDITOR] Editor V2.2 iniciado."
        );
    }

    document.addEventListener(
        "DOMContentLoaded",
        aguardarAutenticacao
    );

})();
