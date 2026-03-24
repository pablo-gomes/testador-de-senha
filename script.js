
// ─── UTILS ──────────────────────────────────────────────────────────
function showToast(msg) {
    const t = document.getElementById('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(t._tid);
    t._tid = setTimeout(() => t.classList.remove('show'), 2200);
}

function copyText(txt) {
    if (navigator.clipboard) {
        navigator.clipboard.writeText(txt).then(() => showToast('Copiado!'));
    } else {
        const el = document.createElement('textarea');
        el.value = txt; document.body.appendChild(el);
        el.select(); document.execCommand('copy');
        document.body.removeChild(el);
        showToast('Copiado!');
    }
}

function now() {
    return new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

function escHtml(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// ─── ANÁLISE ────────────────────────────────────────────────────────
function analyzePassword(pw) {
    const checks = {
        len: pw.length >= 8,
        upper: /[A-Z]/.test(pw),
        lower: /[a-z]/.test(pw),
        num: /[0-9]/.test(pw),
        sym: /[^A-Za-z0-9]/.test(pw),
        long: pw.length >= 12,
    };
    const score = Object.values(checks).filter(Boolean).length;
    let level = null;
    if (pw.length > 0) {
        if (score <= 2) level = 'fraca';
        else if (score <= 4) level = 'media';
        else level = 'forte';
    }
    return { checks, score, level };
}

function updateUI(pw) {
    const { checks, level } = analyzePassword(pw);

    const map = { cLen: 'len', cUpper: 'upper', cLower: 'lower', cNum: 'num', cSym: 'sym', cLong: 'long' };
    for (const [id, key] of Object.entries(map)) {
        document.getElementById(id).classList.toggle('pass', checks[key]);
    }

    const bars = ['b1', 'b2', 'b3', 'b4'].map(id => document.getElementById(id));
    const cls = { fraca: 'active-weak', media: 'active-medium', forte: 'active-strong' };
    const counts = { fraca: 1, media: 2, forte: 4 };
    const colors = { fraca: 'var(--weak)', media: 'var(--medium)', forte: 'var(--strong)' };
    const label = document.getElementById('strengthLabel');

    bars.forEach((b, i) => {
        b.className = 'bar';
        if (level && i < counts[level]) b.classList.add(cls[level]);
    });

    if (level) {
        const labels = { fraca: 'FRACA', media: 'MÉDIA', forte: 'FORTE' };
        label.textContent = labels[level];
        label.style.color = colors[level];
    } else {
        label.textContent = '—';
        label.style.color = 'var(--muted)';
    }
}

document.getElementById('pwInput').addEventListener('input', e => updateUI(e.target.value));

document.getElementById('toggleVis').addEventListener('click', () => {
    const inp = document.getElementById('pwInput');
    inp.type = inp.type === 'password' ? 'text' : 'password';
});

// ─── HISTÓRICO ──────────────────────────────────────────────────────
function loadHistory() {
    try { return JSON.parse(localStorage.getItem('pw_history') || '[]'); }
    catch { return []; }
}

function saveHistory(hist) {
    localStorage.setItem('pw_history', JSON.stringify(hist));
}

function renderHistory() {
    const hist = loadHistory();
    const list = document.getElementById('historyList');
    if (hist.length === 0) {
        list.innerHTML = '<div class="empty-hist">// nenhuma senha salva</div>';
        return;
    }

    list.innerHTML = hist.map((item, i) => `
    <div class="hist-item">
      <span class="hist-badge badge-${item.level}">${item.level === 'media' ? 'média' : item.level}</span>
      <div class="hist-pw hidden-pw" title="Passe o mouse para revelar">${escHtml(item.pw)}</div>
      <span class="hist-time">${item.time}</span>
      <button class="hist-copy" onclick="copyText(history_items[${i}])" title="Copiar">
        <svg width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
          <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
          <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/>
        </svg>
      </button>
      <button class="hist-del" onclick="deleteEntry(${i})" title="Remover">
        <svg width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
          <polyline points="3 6 5 6 21 6"/>
          <path d="M19 6l-1 14H6L5 6"/>
          <path d="M10 11v6M14 11v6M9 6V4h6v2"/>
        </svg>
      </button>
    </div>
  `).join('');

    // Expose passwords for inline onclick copy
    window.history_items = hist.map(h => h.pw);
}

function addToHistory(pw) {
    if (!pw) return;
    const { level } = analyzePassword(pw);
    if (!level) return;
    const hist = loadHistory();
    if (hist[0] && hist[0].pw === pw) { showToast('Senha já está no histórico'); return; }
    hist.unshift({ pw, level, time: now() });
    if (hist.length > 30) hist.pop();
    saveHistory(hist);
    renderHistory();
    showToast('Salvo no histórico!');
}

window.deleteEntry = function (i) {
    const hist = loadHistory();
    hist.splice(i, 1);
    saveHistory(hist);
    renderHistory();
    showToast('Removido!');
};

document.getElementById('saveBtn').addEventListener('click', () => {
    addToHistory(document.getElementById('pwInput').value);
});

document.getElementById('copyInputBtn').addEventListener('click', () => {
    const v = document.getElementById('pwInput').value;
    if (v) copyText(v); else showToast('Campo vazio');
});

document.getElementById('clearHistBtn').addEventListener('click', () => {
    if (!loadHistory().length) return;
    localStorage.removeItem('pw_history');
    renderHistory();
    showToast('Histórico limpo!');
});

// ─── GERADOR ────────────────────────────────────────────────────────
const lenRange = document.getElementById('lenRange');
const lenVal = document.getElementById('lenVal');
lenRange.addEventListener('input', () => { lenVal.textContent = lenRange.value; });

document.querySelectorAll('.gen-opt').forEach(label => {
    label.addEventListener('click', () => {
        const cb = label.querySelector('input');
        cb.checked = !cb.checked;
        label.classList.toggle('active', cb.checked);
    });
});

function generatePassword() {
    let charset = '';
    document.querySelectorAll('.gen-opt input').forEach(cb => {
        if (cb.checked) charset += cb.dataset.charset;
    });
    if (!charset) { showToast('Selecione ao menos um tipo!'); return ''; }
    const len = parseInt(lenRange.value);
    const arr = new Uint32Array(len);
    crypto.getRandomValues(arr);
    let pw = '';
    for (let i = 0; i < len; i++) pw += charset[arr[i] % charset.length];
    return pw;
}

document.getElementById('genBtn').addEventListener('click', () => {
    const pw = generatePassword();
    if (!pw) return;
    const el = document.getElementById('genPwText');
    el.textContent = pw;
    el.classList.remove('empty');
});

document.getElementById('copyGenBtn').addEventListener('click', () => {
    const el = document.getElementById('genPwText');
    if (el.classList.contains('empty')) { showToast('Gere uma senha primeiro!'); return; }
    copyText(el.textContent);
});

document.getElementById('useGenBtn').addEventListener('click', () => {
    const el = document.getElementById('genPwText');
    if (el.classList.contains('empty')) { showToast('Gere uma senha primeiro!'); return; }
    const pw = el.textContent;
    document.getElementById('pwInput').value = pw;
    updateUI(pw);
    addToHistory(pw);
    document.getElementById('pwInput').scrollIntoView({ behavior: 'smooth' });
});

// ─── INIT ────────────────────────────────────────────────────────────
renderHistory();
