const username = sessionStorage.getItem('username');
if (!username) window.location.href = '/index.html';

let stompClient = null;
let onlineUsers  = new Set();
let typingTimer  = null;
let isTyping     = false;
let isDarkMode   = true;
const messageReactions = {};
const typingUsers = new Set();
const AVATAR_COLORS = ['#7289da','#57f287','#ff73b3','#fee75c','#9b59b6','#ff9500','#34c759'];
const QUICK_REACTIONS = ['👍','❤️','😂','😮','😢','🔥'];

// ── Page load ─────────────────────────────────────────────
window.onload = function () {
    const myName   = document.getElementById('myName');
    const myAvatar = document.getElementById('myAvatar');
    if (myName)   myName.textContent = username;
    if (myAvatar) {
        myAvatar.textContent      = username.charAt(0).toUpperCase();
        myAvatar.style.background = getAvatarColor(username);
    }
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'light') {
        isDarkMode = false;
        document.body.classList.add('light-mode');
        const btn = document.querySelector('.theme-toggle');
        if (btn) btn.textContent = '☀️';
    }
    loadChatHistory();
};

// ── Chat history ──────────────────────────────────────────
async function loadChatHistory() {
    try {
        const res  = await fetch('/api/messages');
        const msgs = await res.json();
        if (msgs.length > 0) {
            addDivider('Chat History');
            msgs.forEach(m => appendMessage({
                sender:    m.sender,
                content:   m.content,
                time:      formatTime(m.sentAt),
                type:      'CHAT',
                messageId: String(m.id)
            }));
            addDivider('Live Chat');
        }
    } catch (e) { console.log('History error:', e); }
    connectWebSocket();
}

// ── WebSocket ─────────────────────────────────────────────
function connectWebSocket() {
    console.log('Connecting...');
    const socket = new SockJS('/ws');
    stompClient  = Stomp.over(socket);
    stompClient.debug = null;

    stompClient.connect({},
        function (frame) {
            console.log('Connected!', frame);
            stompClient.subscribe('/topic/public', function (payload) {
                const msg = JSON.parse(payload.body);
                handleIncomingMessage(msg);
            });
            setTimeout(function () {
                stompClient.send('/app/chat.addUser', {},
                    JSON.stringify({
                        sender:  username,
                        content: '',
                        type:    'JOIN'
                    })
                );
            }, 500);
        },
        function (err) {
            console.error('WS Error:', err);
            setTimeout(connectWebSocket, 3000);
        }
    );
}

// ── Handle messages ───────────────────────────────────────
function handleIncomingMessage(msg) {
    if (!msg || !msg.type) return;
    switch (msg.type) {
        case 'CHAT':
            appendMessage(msg);
            if (msg.sender !== username) playNotificationSound();
            break;
        case 'JOIN':
            addSystemMessage('🟢 ' + msg.sender + ' joined!');
            break;
        case 'LEAVE':
            addSystemMessage('🔴 ' + msg.sender + ' left.');
            break;
        case 'ONLINE_USERS':
            onlineUsers.clear();
            if (msg.content && msg.content.trim()) {
                msg.content.split(',').forEach(u => {
                    if (u.trim()) onlineUsers.add(u.trim());
                });
            }
            updateOnlineUsers();
            break;
        case 'TYPING':
            if (msg.sender !== username) showTypingIndicator(msg.sender);
            break;
        case 'STOP_TYPING':
            if (msg.sender !== username) hideTypingIndicator(msg.sender);
            break;
        case 'REACTION':
            updateReaction(msg.messageId, msg.reaction, msg.sender);
            break;
        case 'DELETE':
            deleteMessageUI(msg.messageId);
            break;
    }
}

// ── Send message ──────────────────────────────────────────
function sendMessage() {
    const input   = document.getElementById('messageInput');
    const content = input.value.trim();
    if (!content || !stompClient) return;
    const msgId = username + '_' + Date.now();
    stompClient.send('/app/chat.sendMessage', {},
        JSON.stringify({
            sender:    username,
            content:   content,
            type:      'CHAT',
            messageId: msgId
        })
    );
    stopTypingIndicator();
    input.value = '';
    input.focus();
    const picker = document.getElementById('emojiPicker');
    if (picker) picker.classList.remove('show');
}

// ── Append message ────────────────────────────────────────
function appendMessage(msg) {
    const messagesDiv = document.getElementById('messages');
    if (!messagesDiv) return;

    const isMe  = msg.sender === username;
    const msgId = msg.messageId || ('msg_' + Date.now());

    // ── Outer group ───────────────────────────────────────
    const group = document.createElement('div');
    group.classList.add('msg-group');
    if (isMe) group.classList.add('mine');
    group.setAttribute('data-id', msgId);

    // ── Hover actions ─────────────────────────────────────
    const actions = document.createElement('div');
    actions.classList.add('msg-actions');

    // React button — sirf DUSRE ke messages pe
    if (!isMe) {
        const reactBtn = document.createElement('button');
        reactBtn.classList.add('msg-action-btn');
        reactBtn.textContent = '😊';
        reactBtn.title = 'React';
        reactBtn.onclick = (e) => {
            e.stopPropagation();
            showReactionPicker(msgId, reactBtn);
        };
        actions.appendChild(reactBtn);
    }

    // Delete button — sirf APNE messages pe
    if (isMe) {
        const delBtn = document.createElement('button');
        delBtn.classList.add('msg-action-btn');
        delBtn.textContent = '🗑️';
        delBtn.title = 'Delete';
        delBtn.onclick = () => deleteMessage(msgId);
        actions.appendChild(delBtn);
    }

    group.appendChild(actions);

    // ── Header: avatar + name + time ──────────────────────
    const header = document.createElement('div');
    header.classList.add('msg-header');
    if (isMe) header.style.flexDirection = 'row-reverse';

    const av = document.createElement('div');
    av.classList.add('avatar');
    av.style.cssText    = 'width:28px;height:28px;font-size:12px;flex-shrink:0;';
    av.textContent      = msg.sender.charAt(0).toUpperCase();
    av.style.background = getAvatarColor(msg.sender);

    const senderEl = document.createElement('span');
    senderEl.classList.add('msg-sender');
    senderEl.textContent = msg.sender;
    senderEl.style.color = isMe ? '#7289da' : getAvatarColor(msg.sender);

    const timeEl = document.createElement('span');
    timeEl.classList.add('msg-time');
    timeEl.textContent = msg.time || getCurrentTime();

    if (isMe) {
        const tick = document.createElement('span');
        tick.style.cssText = 'color:#7289da;font-size:11px;margin-left:4px;';
        tick.textContent   = ' ✓✓';
        timeEl.appendChild(tick);
    }

    header.appendChild(av);
    header.appendChild(senderEl);
    header.appendChild(timeEl);

    // ── Message bubble ────────────────────────────────────
    const body = document.createElement('div');
    body.style.cssText = `
        display: flex;
        justify-content: ${isMe ? 'flex-end' : 'flex-start'};
        margin-top: 4px;
    `;

    const contentEl = document.createElement('div');
    contentEl.classList.add('msg-content');
    contentEl.id = 'content_' + msgId;
    if (isMe) contentEl.classList.add('me');
    contentEl.style.cssText = `
        display: inline-block;
        max-width: 65%;
        min-width: 40px;
        word-break: break-word;
        white-space: pre-wrap;
    `;
    contentEl.textContent = msg.content;
    body.appendChild(contentEl);

    // ── Reactions area ────────────────────────────────────
    const reactDiv = document.createElement('div');
    reactDiv.id = 'reactions_' + msgId;
    reactDiv.style.cssText = `
        display: flex;
        flex-wrap: wrap;
        gap: 4px;
        margin-top: 4px;
        justify-content: ${isMe ? 'flex-end' : 'flex-start'};
    `;

    group.appendChild(header);
    group.appendChild(body);
    group.appendChild(reactDiv);
    messagesDiv.appendChild(group);
    messagesDiv.scrollTop = messagesDiv.scrollHeight;
}

// ── Reaction picker ───────────────────────────────────────
function showReactionPicker(msgId, anchor) {
    document.querySelectorAll('.reaction-picker').forEach(p => p.remove());

    const picker = document.createElement('div');
    picker.classList.add('reaction-picker', 'show');

    QUICK_REACTIONS.forEach(emoji => {
        const span = document.createElement('span');
        span.textContent = emoji;
        span.onclick = () => {
            sendReaction(msgId, emoji);
            picker.remove();
        };
        picker.appendChild(span);
    });

    anchor.parentElement.appendChild(picker);

    setTimeout(() => {
        document.addEventListener('click', () => picker.remove(), { once: true });
    }, 100);
}

function sendReaction(msgId, emoji) {
    if (!stompClient) return;
    stompClient.send('/app/chat.reaction', {},
        JSON.stringify({
            sender:    username,
            messageId: msgId,
            reaction:  emoji,
            type:      'REACTION'
        })
    );
}

function updateReaction(msgId, emoji, sender) {
    if (!msgId || !emoji) return;
    const div = document.getElementById('reactions_' + msgId);
    if (!div) return;

    if (!messageReactions[msgId]) messageReactions[msgId] = {};
    if (!messageReactions[msgId][emoji]) messageReactions[msgId][emoji] = new Set();
    messageReactions[msgId][emoji].add(sender);

    div.innerHTML = '';
    Object.entries(messageReactions[msgId]).forEach(([em, users]) => {
        if (!users.size) return;
        const badge = document.createElement('div');
        badge.classList.add('reaction-badge');
        badge.textContent = em + ' ' + users.size;
        badge.title       = [...users].join(', ');
        badge.onclick     = () => sendReaction(msgId, em);
        div.appendChild(badge);
    });
}

// ── Delete ────────────────────────────────────────────────
function deleteMessage(msgId) {
    if (!stompClient || !confirm('Delete this message?')) return;
    stompClient.send('/app/chat.delete', {},
        JSON.stringify({
            sender:    username,
            messageId: msgId,
            type:      'DELETE'
        })
    );
}

function deleteMessageUI(msgId) {
    const el = document.getElementById('content_' + msgId);
    if (el) {
        el.textContent = 'This message was deleted.';
        el.className   = 'msg-content deleted';
        el.style.cssText = 'display:inline-block;max-width:65%;';
    }
}

// ── Typing ────────────────────────────────────────────────
function handleTyping() {
    if (!stompClient) return;
    if (!isTyping) {
        isTyping = true;
        stompClient.send('/app/chat.typing', {},
            JSON.stringify({ sender: username, type: 'TYPING' })
        );
    }
    clearTimeout(typingTimer);
    typingTimer = setTimeout(stopTypingIndicator, 2000);
}

function stopTypingIndicator() {
    if (isTyping && stompClient) {
        isTyping = false;
        stompClient.send('/app/chat.stopTyping', {},
            JSON.stringify({ sender: username, type: 'STOP_TYPING' })
        );
    }
    clearTimeout(typingTimer);
}

function showTypingIndicator(sender) {
    typingUsers.add(sender);
    renderTypingIndicator();
}

function hideTypingIndicator(sender) {
    typingUsers.delete(sender);
    renderTypingIndicator();
}

function renderTypingIndicator() {
    const el = document.getElementById('typingIndicator');
    if (!el) return;
    if (!typingUsers.size) { el.innerHTML = ''; return; }
    const names = [...typingUsers].join(', ');
    el.innerHTML = `<span>${names} is typing</span>
        <span class="typing-dots">
            <span></span><span></span><span></span>
        </span>`;
}

// ── Search ────────────────────────────────────────────────
function toggleSearch() {
    const bar = document.getElementById('searchBar');
    if (!bar) return;
    bar.classList.toggle('show');
    if (bar.classList.contains('show')) {
        document.getElementById('searchInput').focus();
    } else { clearSearch(); }
}

function closeSearch() {
    const bar = document.getElementById('searchBar');
    if (bar) bar.classList.remove('show');
    clearSearch();
}

function searchMessages(query) {
    document.querySelectorAll('.highlight').forEach(el => {
        const parent = el.parentNode;
        parent.replaceChild(
            document.createTextNode(el.textContent), el);
        parent.normalize();
    });
    if (!query.trim()) return;
    let first = null;
    document.querySelectorAll('.msg-content').forEach(el => {
        if (el.classList.contains('deleted')) return;
        const text  = el.textContent;
        const lower = text.toLowerCase();
        const q     = query.toLowerCase();
        if (lower.includes(q)) {
            const idx    = lower.indexOf(q);
            const before = text.substring(0, idx);
            const match  = text.substring(idx, idx + query.length);
            const after  = text.substring(idx + query.length);
            el.innerHTML =
                escapeHtml(before) +
                '<span class="highlight">' +
                escapeHtml(match) + '</span>' +
                escapeHtml(after);
            if (!first) first = el;
        }
    });
    if (first) first.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function clearSearch() {
    const inp = document.getElementById('searchInput');
    if (inp) inp.value = '';
    searchMessages('');
}

function escapeHtml(t) {
    return t
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
}

// ── Theme ─────────────────────────────────────────────────
function toggleTheme() {
    isDarkMode = !isDarkMode;
    document.body.classList.toggle('light-mode', !isDarkMode);
    const btn = document.querySelector('.theme-toggle');
    if (btn) btn.textContent = isDarkMode ? '🌙' : '☀️';
    localStorage.setItem('theme', isDarkMode ? 'dark' : 'light');
}

// ── Sound ─────────────────────────────────────────────────
function playNotificationSound() {
    try {
        const ctx  = new (window.AudioContext || window.webkitAudioContext)();
        const osc  = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.frequency.value = 800;
        osc.type = 'sine';
        gain.gain.setValueAtTime(0.1, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(
            0.001, ctx.currentTime + 0.3);
        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + 0.3);
    } catch (e) {}
}

// ── Online users ──────────────────────────────────────────
function updateOnlineUsers() {
    const list    = document.getElementById('membersList');
    const countEl = document.getElementById('onlineCount');
    if (!list) return;
    list.innerHTML = '';
    onlineUsers.forEach(user => {
        const item = document.createElement('div');
        item.classList.add('member-item');

        const av = document.createElement('div');
        av.classList.add('avatar');
        av.style.cssText    = 'width:28px;height:28px;font-size:12px;';
        av.textContent      = user.charAt(0).toUpperCase();
        av.style.background = getAvatarColor(user);

        const name = document.createElement('span');
        name.classList.add('member-name');
        name.textContent = user;
        if (user === username) name.style.color = '#7289da';

        const dot = document.createElement('span');
        dot.classList.add('member-dot');
        dot.textContent = '●';

        item.appendChild(av);
        item.appendChild(name);
        item.appendChild(dot);
        list.appendChild(item);
    });
    if (countEl) countEl.textContent = '🟢 ' + onlineUsers.size + ' online';
}

// ── System / Divider ──────────────────────────────────────
function addSystemMessage(text) {
    const msgs = document.getElementById('messages');
    if (!msgs) return;
    const div = document.createElement('div');
    div.classList.add('system-msg');
    div.textContent = '— ' + text + ' —';
    msgs.appendChild(div);
    msgs.scrollTop = 99999;
}

function addDivider(text) {
    const msgs = document.getElementById('messages');
    if (!msgs) return;
    const div = document.createElement('div');
    div.classList.add('history-divider');
    div.textContent = text;
    msgs.appendChild(div);
}

// ── Emoji ─────────────────────────────────────────────────
function toggleEmoji() {
    const p = document.getElementById('emojiPicker');
    if (p) p.classList.toggle('show');
}

document.addEventListener('DOMContentLoaded', function () {
    const picker = document.getElementById('emojiPicker');
    if (picker) {
        picker.querySelectorAll('span').forEach(span => {
            span.addEventListener('click', () => {
                const inp = document.getElementById('messageInput');
                inp.value += span.textContent;
                inp.focus();
                picker.classList.remove('show');
            });
        });
    }
});

document.addEventListener('click', function (e) {
    if (!e.target.closest('.emoji-btn') &&
        !e.target.closest('.emoji-picker')) {
        const p = document.getElementById('emojiPicker');
        if (p) p.classList.remove('show');
    }
});

// ── Keyboard / Logout ─────────────────────────────────────
function handleKeyPress(e) {
    if (e.key === 'Enter') sendMessage();
}

function logout() {
    stopTypingIndicator();
    if (stompClient) {
        stompClient.send('/app/chat.removeUser', {},
            JSON.stringify({
                sender:  username,
                content: '',
                type:    'LEAVE'
            })
        );
        stompClient.disconnect();
    }
    sessionStorage.removeItem('username');
    window.location.href = '/index.html';
}

// ── Helpers ───────────────────────────────────────────────
function getAvatarColor(name) {
    let h = 0;
    for (let i = 0; i < name.length; i++)
        h = name.charCodeAt(i) + ((h << 5) - h);
    return AVATAR_COLORS[Math.abs(h) % AVATAR_COLORS.length];
}

function getCurrentTime() {
    return new Date().toLocaleTimeString('en-US', {
        hour: '2-digit', minute: '2-digit', hour12: true
    });
}

function formatTime(ts) {
    if (!ts) return getCurrentTime();
    return new Date(ts).toLocaleTimeString('en-US', {
        hour: '2-digit', minute: '2-digit', hour12: true
    });
}

// ── Global expose ─────────────────────────────────────────
window.toggleTheme    = toggleTheme;
window.toggleSearch   = toggleSearch;
window.closeSearch    = closeSearch;
window.searchMessages = searchMessages;
window.toggleEmoji    = toggleEmoji;
window.sendMessage    = sendMessage;
window.handleKeyPress = handleKeyPress;
window.handleTyping   = handleTyping;
window.logout         = logout;
window.deleteMessage  = deleteMessage;

// ── Tab close ─────────────────────────────────────────────
window.addEventListener('beforeunload', function () {
    stopTypingIndicator();
    if (stompClient) {
        stompClient.send('/app/chat.removeUser', {},
            JSON.stringify({
                sender:  username,
                content: '',
                type:    'LEAVE'
            })
        );
    }
});