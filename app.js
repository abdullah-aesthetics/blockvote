const CONTRACT_ADDRESS = "0x0018443903591c70DcC11555082E2B5729b8c6d8";
/* ============================================================
   BlockVote — app.js
   Full DApp Logic: State, Wallet, Voting, Rendering
   ============================================================ */

// ─── GLOBAL STATE ────────────────────────────────────────────
const STATE = {
  wallet: null,
  walletType: null,
  tab: 'dashboard',
  selectedCandidate: null,
  hasVoted: false,
  votedFor: null,
  voteTxHash: null,
  electionActive: true,
  electionEnded: false,
  timer: 7200,
  candidates: [
    {
      id: 0, name: 'Abdullah Khan', party: 'Progressive Alliance',
      emoji: '🧑‍💼', color: '#00e87a', votes: 2940,
      policies: ['Education', 'Healthcare', 'Green Energy'],
      manifesto: 'Universal education reform, affordable healthcare for all, 40% renewable energy by 2030.'
    },
    {
      id: 1, name: 'Arooj Fatimah', party: 'Reform Coalition',
      emoji: '👩‍⚖️', color: '#00d4c8', votes: 2450,
      policies: ['Economy', 'Infrastructure', 'Tech'],
      manifesto: 'GDP growth through SME support, nationwide fiber broadband, digital government services.'
    },
    {
      id: 2, name: 'Eman Fatima', party: 'National Unity Party',
      emoji: '👨‍🔬', color: '#a78bfa', votes: 1050,
      policies: ['Security', 'Defense', 'Law'],
      manifesto: 'Stronger border security, judicial reform, anti-corruption task force.'
    },
    {
      id: 3, name: 'Imran Khan', party: 'Green Future',
      emoji: '👩‍🌾', color: '#ffe066', votes: 560,
      policies: ['Climate', 'Agriculture', 'Water'],
      manifesto: 'Net-zero by 2040, sustainable farming incentives, national water conservation act.'
    },
  ],
  transactions: [
    { hash: '0x3f8a21...b4c9', voter: '0xAb3...12F', candidate: 'Ayaan Khan',  time: '2 min ago'  },
    { hash: '0x9d11e4...a07b', voter: '0xCd7...88A', candidate: 'Sara Malik',  time: '5 min ago'  },
    { hash: '0x72f3cc...991d', voter: '0xEf9...44B', candidate: 'Ayaan Khan',  time: '8 min ago'  },
    { hash: '0x1a8be0...c543', voter: '0x3D1...67C', candidate: 'Omar Raza',   time: '12 min ago' },
    { hash: '0xb6234a...f88e', voter: '0x9E4...21D', candidate: 'Nadia Ali',   time: '19 min ago' },
    { hash: '0x4c991b...3701', voter: '0x2A8...55F', candidate: 'Sara Malik',  time: '24 min ago' },
  ],
  adminLog: [
    'Election created on Sepolia at block #8,342,910',
    'Contract deployed: 0x7aF4...2301',
    '4 candidates registered on-chain',
    'Election started at 09:00 UTC'
  ]
};

// ─── COUNTDOWN TIMER ─────────────────────────────────────────
setInterval(() => {
  if (STATE.electionActive && STATE.timer > 0) STATE.timer--;
  const el   = document.getElementById('countdownTimer');
  const fill = document.getElementById('timerFill');
  if (el)   el.textContent  = formatTimer(STATE.timer);
  if (fill) fill.style.width = Math.max(0, (STATE.timer / 7200) * 100) + '%';
}, 1000);

// ─── HELPERS ─────────────────────────────────────────────────
function formatTimer(s) {
  const h   = Math.floor(s / 3600);
  const m   = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(sec).padStart(2,'0')}`;
}

function shortAddr(a) {
  return a.slice(0, 6) + '...' + a.slice(-4);
}

function randHash() {
  const part = (n) => [...Array(n)].map(() => Math.floor(Math.random()*16).toString(16)).join('');
  return '0x' + part(8) + '...' + part(4);
}

function getPct(cand) {
  const total = STATE.candidates.reduce((s, c) => s + c.votes, 0);
  return total ? Math.round((cand.votes / total) * 100) : 0;
}

function getTotal() {
  return STATE.candidates.reduce((s, c) => s + c.votes, 0);
}

function getWinner() {
  return STATE.candidates.reduce((a, b) => a.votes > b.votes ? a : b);
}

// ─── TAB NAVIGATION ──────────────────────────────────────────
function showTab(tab) {
  STATE.tab = tab;
  const tabNames = ['dashboard', 'vote', 'results', 'history', 'admin'];
  document.querySelectorAll('.tab').forEach((t, i) => {
    t.classList.toggle('active', tabNames[i] === tab);
  });
  render();
}

// ─── WALLET ──────────────────────────────────────────────────
function handleWallet() {
  if (STATE.wallet) disconnectWallet();
  else document.getElementById('walletModal').style.display = 'flex';
}

function connectWallet(type) {
  // Simulate wallet address (replace with ethers.js in production)
  STATE.wallet     = '0x' + [...Array(40)].map(() => Math.floor(Math.random()*16).toString(16)).join('');
  STATE.walletType = type;
  closeModal();

  const btn = document.getElementById('walletBtn');
  btn.textContent = '◉ ' + shortAddr(STATE.wallet);
  btn.style.cssText = `
    background: rgba(0,232,122,0.1);
    border: 1px solid rgba(0,232,122,0.35);
    color: var(--accent);
    padding: 9px 16px;
    font-size: 12px;
    border-radius: 9px;
    cursor: pointer;
    font-family: Syne, sans-serif;
    font-weight: 700;
  `;
  showToast('✅', 'Wallet Connected', type + ': ' + shortAddr(STATE.wallet));
  render();
}

function disconnectWallet() {
  STATE.wallet     = null;
  STATE.walletType = null;
  const btn = document.getElementById('walletBtn');
  btn.textContent  = '🔗 Connect Wallet';
  btn.style.cssText = '';
  btn.className     = 'btn btn-primary btn-sm';
  showToast('ℹ️', 'Wallet Disconnected', 'You have been signed out');
  render();
}

function closeModal() {
  document.getElementById('walletModal').style.display = 'none';
}

// ─── OTP ─────────────────────────────────────────────────────
function closeOTP() {
  document.getElementById('otpModal').style.display = 'none';
}

function otpNext(i) {
  if (document.getElementById('otp' + i).value && i < 5) {
    document.getElementById('otp' + (i + 1)).focus();
  }
}

// ─── VOTE FLOW ───────────────────────────────────────────────
function tryVote() {
  if (!STATE.wallet) {
    document.getElementById('walletModal').style.display = 'flex';
    return;
  }
  if (!STATE.selectedCandidate) {
    showToast('⚠️', 'No Candidate Selected', 'Please pick a candidate first');
    return;
  }
  document.getElementById('otpModal').style.display = 'flex';
  setTimeout(() => document.getElementById('otp0').focus(), 100);
}

function confirmVote() {
  const code = [0,1,2,3,4,5].map(i => document.getElementById('otp'+i).value).join('');
  if (code !== '123456') {
    showToast('❌', 'Wrong OTP', 'Enter the correct 6-digit code');
    return;
  }
  closeOTP();
  STATE.hasVoted   = true;
  STATE.votedFor   = STATE.selectedCandidate;
  STATE.voteTxHash = randHash();
  STATE.candidates[STATE.selectedCandidate.id].votes++;
  STATE.transactions.unshift({
    hash:      STATE.voteTxHash,
    voter:     STATE.wallet,
    candidate: STATE.selectedCandidate.name,
    time:      'Just now'
  });
  showToast('🎉', 'Vote Broadcast!', 'TX: ' + STATE.voteTxHash);
  render();
}

function selectCandidate(id) {
  if (!STATE.hasVoted) {
    STATE.selectedCandidate = STATE.candidates[id];
    render();
  }
}

// ─── ADMIN ACTIONS ───────────────────────────────────────────
function toggleElection() {
  if (STATE.electionEnded) {
    STATE.electionEnded  = false;
    STATE.electionActive = true;
    STATE.timer          = 7200;
    STATE.adminLog.unshift('Election restarted at ' + new Date().toLocaleTimeString());
    showToast('✅', 'Election Restarted', 'Voting is open');
  } else if (STATE.electionActive) {
    STATE.electionActive = false;
    STATE.electionEnded  = true;
    STATE.adminLog.unshift('Election ended at ' + new Date().toLocaleTimeString());
    showToast('🛑', 'Election Ended', 'Results are final');
  } else {
    STATE.electionActive = true;
    STATE.adminLog.unshift('Election started at ' + new Date().toLocaleTimeString());
    showToast('✅', 'Election Started', 'Voting is open');
  }
  render();
}

function addCandidate() {
  const name  = document.getElementById('newName').value.trim();
  const party = document.getElementById('newParty').value.trim();
  if (!name || !party) {
    showToast('⚠️', 'Missing Fields', 'Fill in candidate name and party');
    return;
  }
  const emojis = ['👤','🧑‍💼','👩‍💼','🎩','🌟','💼'];
  const colors = ['#00e87a','#00d4c8','#a78bfa','#ffe066','#ff8a65'];
  STATE.candidates.push({
    id:        STATE.candidates.length,
    name,
    party,
    emoji:     emojis[Math.floor(Math.random() * emojis.length)],
    color:     colors[Math.floor(Math.random() * colors.length)],
    votes:     0,
    policies:  ['Policy A', 'Policy B'],
    manifesto: 'Manifesto to be updated by candidate.'
  });
  STATE.adminLog.unshift('Candidate added: ' + name + ' (' + party + ')');
  document.getElementById('newName').value  = '';
  document.getElementById('newParty').value = '';
  showToast('✅', 'Candidate Added', name + ' is now registered on-chain');
  render();
}

// ─── TOAST ───────────────────────────────────────────────────
function showToast(icon, title, msg) {
  document.getElementById('toastIcon').textContent  = icon;
  document.getElementById('toastTitle').textContent = title;
  document.getElementById('toastMsg').textContent   = msg;
  const t = document.getElementById('toast');
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 4500);
}

// ─── MASTER RENDER ───────────────────────────────────────────
function render() {
  const c      = document.getElementById('mainContent');
  c.innerHTML  = '';
  const total  = getTotal();
  const winner = getWinner();

  if      (STATE.tab === 'dashboard') renderDashboard(c, total, winner);
  else if (STATE.tab === 'vote')      renderVote(c, total, winner);
  else if (STATE.tab === 'results')   renderResults(c, total, winner);
  else if (STATE.tab === 'history')   renderHistory(c);
  else if (STATE.tab === 'admin')     renderAdmin(c, total);
}

// ─── DASHBOARD ───────────────────────────────────────────────
function renderDashboard(c, total, winner) {
  c.innerHTML = `<div class="fade-in">
  <div class="stats-bar">
    <div class="stat-card">
      <div class="stat-label">Total Votes</div>
      <div class="stat-value sv-green">${total.toLocaleString()}</div>
      <div class="stat-sub">On-chain transactions</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">Candidates</div>
      <div class="stat-value sv-teal">${STATE.candidates.length}</div>
      <div class="stat-sub">Registered on contract</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">Status</div>
      <div class="stat-value ${STATE.electionActive ? 'sv-green' : 'sv-purple'}">${STATE.electionActive ? 'Live' : 'Ended'}</div>
      <div class="stat-sub">${STATE.electionActive ? 'Polls open' : 'Results final'}</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">Current Leader</div>
      <div class="stat-value sv-gold" style="font-size:17px">${winner.name.split(' ')[0]}</div>
      <div class="stat-sub">${getPct(winner)}% share</div>
    </div>
  </div>

  <div class="election-banner">
    <div>
      <div class="election-title">🏛 University Student Council Election 2025</div>
      <div class="election-meta">
        <span class="${STATE.electionEnded ? 'badge badge-ended' : 'badge badge-live'}">
          <span class="${STATE.electionActive ? 'dot-green' : ''}"></span>
          ${STATE.electionEnded ? 'Ended' : 'Live Now'}
        </span>
        <span class="timer">⏱ <strong id="countdownTimer">${formatTimer(STATE.timer)}</strong></span>
        <span class="timer mono" style="font-size:11px;color:var(--text3)">0x7aF4...2301</span>
      </div>
      <div class="progress-bar">
        <div class="progress-fill" id="timerFill" style="width:${(STATE.timer / 7200) * 100}%"></div>
      </div>
    </div>
    <div style="text-align:right">
      <div style="font-size:34px;font-weight:800;letter-spacing:-2px;color:var(--accent)">${total.toLocaleString()}</div>
      <div style="font-size:10px;color:var(--text3)">votes on-chain</div>
      <div class="mono" style="font-size:10px;color:var(--text3);margin-top:4px">Block #8,342,${910 + STATE.transactions.length}</div>
    </div>
  </div>

  <div class="section-header">
    <div class="section-title">Registered Candidates</div>
    <div class="section-hint">Click a card to select & vote</div>
  </div>
  <div class="candidates-grid">
    ${STATE.candidates.map(cand => `
    <div class="candidate-card ${STATE.electionEnded && cand.id === winner.id ? 'winner-card' : ''}"
         onclick="selectAndGoVote(${cand.id})">
      ${STATE.electionEnded && cand.id === winner.id
        ? `<div class="selected-check" style="opacity:1;background:var(--gold);color:#020c08">👑</div>` : ''}
      <div class="candidate-avatar" style="background:${cand.color}14;border:1px solid ${cand.color}30">
        <span>${cand.emoji}</span>
        ${STATE.electionEnded && cand.id === winner.id ? `<div class="winner-crown">👑</div>` : ''}
      </div>
      <div class="candidate-name">${cand.name}</div>
      <div class="candidate-party" style="color:${cand.color}">${cand.party}</div>
      <div class="vote-bar-header">
        <span>${cand.votes.toLocaleString()} votes</span>
        <span style="color:${cand.color};font-weight:800">${getPct(cand)}%</span>
      </div>
      <div class="vote-bar">
        <div class="vote-fill" style="width:${getPct(cand)}%;background:${cand.color};box-shadow:0 0 8px ${cand.color}50"></div>
      </div>
      <div class="candidate-policies">
        ${cand.policies.map(p => `<span class="policy-tag">${p}</span>`).join('')}
      </div>
    </div>`).join('')}
  </div>
  </div>`;
}

function selectAndGoVote(id) {
  if (!STATE.electionActive || STATE.hasVoted) return;
  STATE.selectedCandidate = STATE.candidates[id];
  showTab('vote');
}

// ─── VOTE TAB ────────────────────────────────────────────────
function renderVote(c, total, winner) {
  c.innerHTML = `<div class="fade-in">
  ${STATE.hasVoted ? `
  <div class="voted-overlay">
    <div class="voted-icon">✅</div>
    <div>
      <div class="voted-title">Vote recorded on-chain!</div>
      <div style="font-size:12px;color:var(--text2);margin:3px 0">
        Voted for <strong>${STATE.votedFor.name}</strong> · ${STATE.votedFor.party}
      </div>
      <div class="voted-tx">TX: ${STATE.voteTxHash}</div>
    </div>
  </div>` : ''}

  ${!STATE.wallet && !STATE.hasVoted ? `
  <div style="background:rgba(0,232,122,0.06);border:1px solid rgba(0,232,122,0.2);border-radius:14px;padding:18px 22px;margin-bottom:20px;display:flex;align-items:center;gap:14px">
    <div style="font-size:26px">🔗</div>
    <div>
      <div style="font-weight:700;margin-bottom:3px">Connect Your Wallet First</div>
      <div style="font-size:12px;color:var(--text2)">Your wallet address = your unique voter ID on the blockchain</div>
    </div>
    <button class="btn btn-primary" style="margin-left:auto;white-space:nowrap"
      onclick="document.getElementById('walletModal').style.display='flex'">Connect</button>
  </div>` : ''}

  ${STATE.electionEnded ? `
  <div style="background:rgba(255,94,94,0.07);border:1px solid rgba(255,94,94,0.2);border-radius:14px;padding:18px;margin-bottom:20px;text-align:center;color:var(--accent3);font-weight:700">
    🛑 Election ended. Voting is closed. See the Results tab.
  </div>` : ''}

  <div class="section-header">
    <div class="section-title">Select a Candidate</div>
    <div class="section-hint">${STATE.hasVoted ? 'You have already voted' : '1 wallet = 1 vote · Immutable on-chain'}</div>
  </div>
  <div class="candidates-grid">
    ${STATE.candidates.map(cand => `
    <div class="candidate-card
      ${STATE.selectedCandidate && STATE.selectedCandidate.id === cand.id && !STATE.hasVoted ? 'selected' : ''}
      ${STATE.hasVoted && STATE.votedFor && STATE.votedFor.id === cand.id ? 'selected' : ''}"
      onclick="${STATE.hasVoted ? '' : 'selectCandidate(' + cand.id + ')'}"
      style="cursor:${STATE.hasVoted ? 'default' : 'pointer'}">
      <div class="selected-check">✓</div>
      <div class="candidate-avatar" style="background:${cand.color}14;border:1px solid ${cand.color}30">
        <span>${cand.emoji}</span>
      </div>
      <div class="candidate-name">${cand.name}</div>
      <div class="candidate-party" style="color:${cand.color}">${cand.party}</div>
      <div style="font-size:11px;color:var(--text2);line-height:1.55;margin:8px 0">${cand.manifesto}</div>
      <div class="candidate-policies">
        ${cand.policies.map(p => `<span class="policy-tag">${p}</span>`).join('')}
      </div>
    </div>`).join('')}
  </div>

  ${!STATE.hasVoted && STATE.electionActive ? `
  <div class="voting-panel">
    <h3>Confirm Your Vote</h3>
    <div class="vote-action">
      <div class="selected-preview">
        ${STATE.selectedCandidate
          ? `<div class="sel-avatar" style="background:${STATE.selectedCandidate.color}14">${STATE.selectedCandidate.emoji}</div>
             <div>
               <div class="sel-name">${STATE.selectedCandidate.name}</div>
               <div class="sel-party">${STATE.selectedCandidate.party}</div>
             </div>`
          : `<div style="color:var(--text3);font-size:12px">No candidate selected yet</div>`}
      </div>
      <button class="btn-vote" onclick="tryVote()"
        ${!STATE.selectedCandidate || !STATE.wallet ? 'disabled' : ''}>
        🔐 Cast Vote
      </button>
    </div>
    <div style="font-size:10px;color:var(--text3);margin-top:10px;display:flex;gap:14px;flex-wrap:wrap">
      <span>🔒 OTP required</span>
      <span>⛓ Stored on Ethereum</span>
      <span>🚫 Irreversible</span>
      <span>✅ Publicly verifiable</span>
    </div>
  </div>` : ''}
  </div>`;
}

// ─── RESULTS TAB ─────────────────────────────────────────────
function renderResults(c, total, winner) {
  const colors = ['#00e87a','#00d4c8','#a78bfa','#ffe066','#ff8a65'];
  const sorted = [...STATE.candidates].sort((a, b) => b.votes - a.votes);

  // Build SVG donut
  const r = 60, cx = 75, cy = 75;
  let cum = 0;
  const slices = sorted.map((cand, i) => {
    const ang = (cand.votes / total) * 2 * Math.PI;
    const x1 = cx + r * Math.sin(cum), y1 = cy - r * Math.cos(cum);
    cum += ang;
    const x2 = cx + r * Math.sin(cum), y2 = cy - r * Math.cos(cum);
    return {
      cand,
      path: `M${cx},${cy} L${x1},${y1} A${r},${r} 0 ${ang > Math.PI ? 1 : 0},1 ${x2},${y2} Z`,
      color: colors[i]
    };
  });

  const donut = `
  <svg width="150" height="150" viewBox="0 0 150 150">
    ${slices.map(s => `<path d="${s.path}" fill="${s.color}" stroke="var(--bg2)" stroke-width="2"/>`).join('')}
    <circle cx="${cx}" cy="${cy}" r="36" fill="var(--bg2)"/>
    <text x="${cx}" y="${cy - 5}" text-anchor="middle" fill="var(--accent)" font-size="18" font-weight="800" font-family="Syne">${total}</text>
    <text x="${cx}" y="${cy + 10}" text-anchor="middle" fill="var(--text3)" font-size="9" font-family="Syne">total</text>
  </svg>`;

  c.innerHTML = `<div class="fade-in">
  ${STATE.electionEnded ? `
  <div style="background:linear-gradient(135deg,rgba(255,224,102,0.07),rgba(0,232,122,0.07));border:1px solid rgba(255,224,102,0.25);border-radius:18px;padding:22px 28px;margin-bottom:22px;display:flex;align-items:center;gap:18px;box-shadow:0 0 32px rgba(255,224,102,0.06)">
    <div style="font-size:42px">🏆</div>
    <div>
      <div style="font-size:10px;color:var(--gold);letter-spacing:0.1em;text-transform:uppercase;font-weight:700;margin-bottom:4px">Election Winner</div>
      <div style="font-size:24px;font-weight:800;letter-spacing:-0.5px">${winner.name}</div>
      <div style="font-size:12px;color:var(--text2)">${winner.party} · ${winner.votes.toLocaleString()} votes (${getPct(winner)}%)</div>
    </div>
    <div style="margin-left:auto;text-align:right">
      <div class="mono" style="font-size:10px;color:var(--accent)">Verified on-chain</div>
      <div class="mono" style="font-size:10px;color:var(--text3);margin-top:4px">Block #8,343,200</div>
    </div>
  </div>` : ''}

  <div class="results-section">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:18px">
      <div class="section-title">Vote Distribution</div>
      <div style="font-size:11px;color:var(--text3)">${total.toLocaleString()} total · live</div>
    </div>
    <div class="chart-row">
      <div class="donut-wrap">${donut}</div>
      <div class="legend">
        ${sorted.map((cand, i) => `
        <div class="legend-item">
          <div class="legend-dot" style="background:${colors[i]}"></div>
          <span>${cand.name} — <strong>${getPct(cand)}%</strong></span>
        </div>`).join('')}
      </div>
    </div>
    ${sorted.map((cand, i) => `
    <div class="results-row">
      <div class="res-rank">${i===0?'🥇':i===1?'🥈':i===2?'🥉':i+1}</div>
      <div class="res-avatar" style="background:${colors[i]}14">${cand.emoji}</div>
      <div class="res-info">
        <div class="res-name">${cand.name}
          <span style="font-size:10px;font-weight:500;color:${colors[i]}">${cand.party}</span>
        </div>
        <div class="res-bar-wrap">
          <div class="res-bar">
            <div class="res-bar-fill" style="width:${getPct(cand)}%;background:${colors[i]};box-shadow:0 0 8px ${colors[i]}50"></div>
          </div>
          <div class="res-pct" style="color:${colors[i]}">${getPct(cand)}%</div>
          <div class="res-votes">${cand.votes.toLocaleString()}</div>
        </div>
      </div>
    </div>`).join('')}
  </div>
  </div>`;
}

// ─── BLOCKCHAIN LOG ──────────────────────────────────────────
function renderHistory(c) {
  c.innerHTML = `<div class="fade-in">
  <div style="background:rgba(0,232,122,0.05);border:1px solid rgba(0,232,122,0.15);border-radius:14px;padding:14px 22px;margin-bottom:20px;display:flex;gap:20px;font-size:11px;flex-wrap:wrap">
    <span>⛓ <strong>Sepolia Testnet</strong></span>
    <span>📦 Contract: <span class="mono" style="color:var(--accent)">0x7aF4...2301</span></span>
    <span><a href="#" style="color:var(--accent)">View on Etherscan ↗</a></span>
    <span style="margin-left:auto" class="mono">Block: #8,342,${910 + STATE.transactions.length}</span>
  </div>
  <div class="tx-log">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px">
      <div class="section-title">Blockchain Transaction Log</div>
      <div style="font-size:11px;color:var(--text3)">${STATE.transactions.length} transactions</div>
    </div>
    ${STATE.transactions.map(tx => `
    <div class="tx-row">
      <div class="tx-icon">🗳</div>
      <div style="flex:1">
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
          <span class="tx-hash"
            onclick="showToast('🔗','TX Details','${tx.hash}')">${tx.hash}</span>
          <span class="tx-status">CONFIRMED</span>
        </div>
        <div style="font-size:10px;color:var(--text3);margin-top:3px">
          <span class="mono">${typeof tx.voter === 'string' && tx.voter.length > 20 ? shortAddr(tx.voter) : tx.voter}</span>
          → voted for <strong style="color:var(--text2)">${tx.candidate}</strong>
        </div>
      </div>
      <div class="tx-time">${tx.time}</div>
    </div>`).join('')}
  </div>
  </div>`;
}

// ─── ADMIN PANEL ─────────────────────────────────────────────
function renderAdmin(c, total) {
  c.innerHTML = `<div class="fade-in">
  ${!STATE.wallet ? `
  <div style="text-align:center;padding:56px 24px">
    <div style="font-size:44px;margin-bottom:12px">🛡</div>
    <div style="font-size:17px;font-weight:800;margin-bottom:8px">Admin Access Required</div>
    <div style="font-size:12px;color:var(--text2);margin-bottom:18px">Connect the admin wallet to manage this election</div>
    <button class="btn btn-primary"
      onclick="document.getElementById('walletModal').style.display='flex'">Connect Admin Wallet</button>
  </div>` : `
  <div class="admin-grid">
    <div class="admin-card">
      <h3>➕ Add Candidate</h3>
      <div class="form-group">
        <label>Full Name</label>
        <input id="newName" placeholder="e.g. Ali Hassan" type="text">
      </div>
      <div class="form-group">
        <label>Party / Affiliation</label>
        <input id="newParty" placeholder="e.g. Green Alliance" type="text">
      </div>
      <div class="form-group">
        <label>Policy Focus 1</label>
        <input placeholder="e.g. Education" type="text">
      </div>
      <div class="form-group">
        <label>Policy Focus 2</label>
        <input placeholder="e.g. Healthcare" type="text">
      </div>
      <button class="btn btn-primary" style="width:100%;margin-top:4px" onclick="addCandidate()">
        Deploy On-Chain ⛓
      </button>
    </div>
    <div class="admin-card">
      <h3>🎛 Election Controls</h3>
      <div class="control-card">
        <div class="control-label">Current Status</div>
        <div class="control-value ${STATE.electionActive ? 'sv-green' : STATE.electionEnded ? '' : 'sv-gold'}">
          ${STATE.electionActive ? '🟢 Live' : STATE.electionEnded ? '🔴 Ended' : '⏸ Paused'}
        </div>
        <button class="btn ${STATE.electionActive ? 'btn-danger' : 'btn-primary'}"
          style="width:100%" onclick="toggleElection()">
          ${STATE.electionActive ? '🛑 End Election' : '🚀 Start Election'}
        </button>
      </div>
      <div class="control-card">
        <div class="control-label">Quick Stats</div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:6px">
          <div><div style="font-size:10px;color:var(--text3)">Total Votes</div><div style="font-size:18px;font-weight:800;color:var(--accent)">${total}</div></div>
          <div><div style="font-size:10px;color:var(--text3)">Candidates</div><div style="font-size:18px;font-weight:800;color:var(--teal)">${STATE.candidates.length}</div></div>
          <div><div style="font-size:10px;color:var(--text3)">Transactions</div><div style="font-size:18px;font-weight:800;color:var(--gold)">${STATE.transactions.length}</div></div>
          <div>
            <div style="font-size:10px;color:var(--text3)">Admin</div>
            <div style="font-size:11px;font-weight:700;color:var(--accent)" class="mono">${shortAddr(STATE.wallet)}</div>
          </div>
        </div>
      </div>
    </div>
  </div>
  <div class="admin-card" style="margin-top:0">
    <h3 style="margin-bottom:14px">📋 Contract Activity Log</h3>
    ${STATE.adminLog.map((log, i) => `
    <div style="display:flex;align-items:center;gap:10px;padding:9px 0;border-bottom:${i < STATE.adminLog.length - 1 ? '1px solid var(--border)' : 'none'}">
      <div style="width:6px;height:6px;background:var(--accent);border-radius:50%;flex-shrink:0;box-shadow:0 0 6px var(--accent)"></div>
      <div style="font-size:12px;color:var(--text2)">${log}</div>
    </div>`).join('')}
  </div>`}
  </div>`;
}

// ─── BOOT ────────────────────────────────────────────────────
render();
