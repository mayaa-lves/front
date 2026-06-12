const URL_BACKEND = 'https://chatbot-flask-backend-nrxq.onrender.com' 

document.addEventListener('DOMContentLoaded', () => {
    let socket = null;

    const chatBox = document.getElementById('chat-box');
    const messageInput = document.getElementById('message-input');
    const sendButton = document.getElementById('send-button');
    const connectionStatus = document.getElementById('connection-status');
    const iniciarBtn = document.getElementById('iniciarBtn');
    const encerrarBtn = document.getElementById('encerrarBtn');
    const limparBtn = document.getElementById('limparBtn');
    // Elemento das respostas rápidas
    const quickRepliesContainer = document.getElementById('quick-replies-container');

    let userSessionId = null;

    function addMessageToChat(sender, text, type = 'normal') {
        const messageElement = document.createElement('div');
        messageElement.classList.add('message');

        if (sender.toLowerCase() === 'user') {
            messageElement.classList.add('user-message');
            sender = 'Você';
        } else if (sender.toLowerCase() === 'bot') {
            messageElement.classList.add('bot-message');
            sender = 'Pixel';
        } else {
            messageElement.classList.add('status-message');
        }

        if (type === 'error') {
            messageElement.classList.add('error-text');
            sender = 'Erro';
        } else if (type === 'status') {
            messageElement.classList.add('status-text');
            sender = 'Status';
        }

        const senderSpan = document.createElement('strong');
        senderSpan.textContent = `${sender}: `;
        messageElement.appendChild(senderSpan);

        const textSpan = document.createElement('span');
        if (type === 'normal') {
            textSpan.innerHTML = marked.parse(text);
        } else {
            textSpan.textContent = text;
        }
        messageElement.appendChild(textSpan);

        // 🌟 Modificação 4: Adiciona botões 👍 e 👎 discretos abaixo do texto do robô
        if (sender === 'Pixel' && type === 'normal') {
            const feedbackContainer = document.createElement('div');
            feedbackContainer.classList.add('feedback-actions');
            feedbackContainer.innerHTML = `
                <button class="feedback-btn like-btn" title="Gostei"><i class="fa-regular fa-thumbs-up"></i></button>
                <button class="feedback-btn dislike-btn" title="Não gostei"><i class="fa-regular fa-thumbs-down"></i></button>
            `;
            
            feedbackContainer.querySelectorAll('.feedback-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    const icon = btn.querySelector('i');
                    if (btn.classList.contains('like-btn')) {
                        icon.className = icon.className.includes('regular') ? 'fa-solid fa-thumbs-up active-like' : 'fa-regular fa-thumbs-up';
                        btn.parentElement.querySelector('.dislike-btn i').className = 'fa-regular fa-thumbs-down';
                    } else {
                        icon.className = icon.className.includes('regular') ? 'fa-solid fa-thumbs-down active-dislike' : 'fa-regular fa-thumbs-down';
                        btn.parentElement.querySelector('.like-btn i').className = 'fa-regular fa-thumbs-up';
                    }
                });
            });
            messageElement.appendChild(feedbackContainer);
        }

        chatBox.appendChild(messageElement);
        chatBox.scrollTop = chatBox.scrollHeight;

        // 🌟 Modificação 2: Se o robô enviar a primeira pergunta de escolha, brota as opções na tela
        const textoMinusculo = text.toLowerCase();
        if (sender === 'Pixel' && textoMinusculo.includes('filme') && textoMinusculo.includes('livro')) {
            showQuickReplies(['🎬 Filme', '📺 Série', '📚 Livro']);
        }
    }

    // 🌟 Modificação 1: Gerenciamento do indicador de digitação ("...")
    function showTypingIndicator() {
        removeTypingIndicator(); 
        const typingElement = document.createElement('div');
        typingElement.id = 'typing-indicator-node';
        typingElement.className = 'message bot-message typing-container';
        typingElement.innerHTML = `
            <div class="typing-indicator">
                <span></span><span></span><span></span>
            </div>
        `;
        chatBox.appendChild(typingElement);
        chatBox.scrollTop = chatBox.scrollHeight;
    }

    function removeTypingIndicator() {
        const indicator = document.getElementById('typing-indicator-node');
        if (indicator) indicator.remove();
    }

    // 🌟 Modificação 2: Funções para exibir e ocultar as respostas rápidas
    function showQuickReplies(options) {
        quickRepliesContainer.innerHTML = '';
        options.forEach(opt => {
            const btn = document.createElement('button');
            btn.className = 'quick-reply-btn';
            btn.textContent = opt;
            btn.addEventListener('click', () => {
                // Remove o emoji mantendo o texto limpo para o Python
                const textoLimpo = opt.replace(/[\u00a0-\u1fa9f]/g, '').trim();
                messageInput.value = textoLimpo;
                sendMessageToServer();
                hideQuickReplies();
            });
            quickRepliesContainer.appendChild(btn);
        });
        quickRepliesContainer.classList.add('visible');
    }

    function hideQuickReplies() {
        quickRepliesContainer.classList.remove('visible');
        quickRepliesContainer.innerHTML = '';
    }

    function setChatEnabled(enabled) {
        messageInput.disabled = !enabled;
        sendButton.disabled = !enabled;
    }

    setChatEnabled(false);
    connectionStatus.textContent = 'Desconectado';
    connectionStatus.className = 'status-offline';
    addMessageToChat('Status', 'Clique em "Iniciar conversa" para começar.', 'status');

    function iniciarConversa() {
        if (socket && socket.connected) return;

        connectionStatus.textContent = 'Conectando...';
        connectionStatus.className = 'status-offline';

        socket = io(URL_BACKEND);

        socket.on('connect', () => {
            connectionStatus.textContent = 'Conectado';
            connectionStatus.className = 'status-online';
            addMessageToChat('Status', 'Conectado ao servidor de chat.', 'status');
            setChatEnabled(true);
        });

        socket.on('disconnect', () => {
            connectionStatus.textContent = 'Desconectado';
            connectionStatus.className = 'status-offline';
            addMessageToChat('Status', 'Você foi desconectado.', 'status');
            setChatEnabled(false);
            hideQuickReplies();
        });

        socket.on('status_conexao', (data) => {
            if (data.session_id) {
                userSessionId = data.session_id;
            }
        });

        socket.on('nova_mensagem', (data) => {
            removeTypingIndicator(); // 🌟 Tira os pontinhos assim que a resposta chega
            addMessageToChat(data.remetente, data.texto, 'normal');
        });

        socket.on('erro', (data) => {
            removeTypingIndicator();
            addMessageToChat('Erro', data.erro, 'error');
        });
    }

    function encerrarConversa() {
        if (socket && socket.connected) {
            socket.disconnect();
            setChatEnabled(false);
            hideQuickReplies();
            addMessageToChat('Status', 'Conversa encerrada pelo usuário.', 'status');
        }
    }

    function limparTela() {
        chatBox.innerHTML = '';
        hideQuickReplies();
        addMessageToChat('Status', 'Tela limpa.', 'status');
    }

    function sendMessageToServer() {
        const messageText = messageInput.value.trim();
        if (messageText === '') return;

        if (socket && socket.connected) {
            addMessageToChat('user', messageText);
            showTypingIndicator(); // 🌟 Ativa os três pontinhos imediatamente após enviar
            socket.emit('enviar_mensagem', { mensagem: messageText });
            messageInput.value = '';
            messageInput.focus();
            hideQuickReplies();
        } else {
            addMessageToChat('Erro', 'Não conectado ao servidor.', 'error');
        }
    }

    iniciarBtn.addEventListener('click', iniciarConversa);
    encerrarBtn.addEventListener('click', encerrarConversa);
    limparBtn.addEventListener('click', limparTela);
    sendButton.addEventListener('click', sendMessageToServer);

    messageInput.addEventListener('keypress', (event) => {
        if (event.key === 'Enter') {
            sendMessageToServer();
        }
    });
});