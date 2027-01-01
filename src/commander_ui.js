import { TALENT_BRANCHES } from './commanders.js';

/**
 * Interactive Rise-of-Kingdoms-style Commander Modal UI:
 * - Left/Top Roster Strip of 5 Commanders (Rarity frames, Stars, Level, Unlocked/Locked)
 * - 3 Rich Tabs:
 *    1. Profil, Étoiles & Compétences (1★->6★ Promotion, XP Tomes, 4 Skills 1/5->5/5 + Expertise, Legion Primary/Secondary Assignment)
 *    2. Arbre de Talents (3-Branch connected interactive 15-node Talent Tree!)
 *    3. Taverne (Golden Chests with Gold Keys / Gems!)
 */
export function openCommanderHub({
  cmdSys,
  state,
  playerArmies,
  openModal,
  showToast,
  onSyncAll,
  initialCmdId = 'aldric',
  initialTab = 'profile'
}) {
  let activeId = initialCmdId;
  let activeTab = initialTab; // 'profile' | 'talents' | 'tavern'

  function render() {
    const inv = cmdSys.inventory;
    const cmd = cmdSys.get(activeId) || cmdSys.get('aldric');
    const maxLvl = cmdSys.getMaxLevelForStars(cmd.stars);
    const availPts = cmdSys.getAvailableTalentPoints(cmd);
    const awakened = cmdSys.isExpertiseAwakened(cmd);

    // 1. Inventory Resource Strip (RoK Style)
    const invStrip = `
      <div class="cmd-inv-bar">
        <span title="Tomes d'XP (Niveaux & Points de Talent)">📘 Tomes XP : <strong>${inv.xpTomes}</strong></span>
        <span title="Étoiles Dorées (Promotion 1★ → 6★)">⭐ Étoiles : <strong>${inv.starMedals}</strong></span>
        <span title="Sculptures (Améliorer Compétences & Débloquer)">🗿 Sculptures : <strong>${inv.sculptures}</strong></span>
        <span title="Clés d'Or (Coffres de la Taverne)">🔑 Clés d'Or : <strong>${inv.goldKeys}</strong></span>
      </div>`;

    // 2. Commander Roster Strip (5 Commanders)
    const rosterHtml = cmdSys.getAll().map((c) => {
      const sel = c.id === activeId;
      const pts = c.unlocked ? cmdSys.getAvailableTalentPoints(c) : 0;
      const starsStr = '★'.repeat(c.stars);
      return `
        <button class="cmd-roster-item ${c.rarity} ${sel ? 'selected' : ''} ${c.unlocked ? '' : 'locked'}" data-cid="${c.id}">
          <span class="cri-avatar" style="border-color:${c.color}">${c.avatar}</span>
          <span class="cri-meta">
            <span class="cri-name">${c.name.split(' ')[0]}</span>
            <span class="cri-sub">${c.unlocked ? `Niv.${c.level} · <span style="color:#f7da88">${starsStr}</span>` : `🔒 ${c.unlockCostSculptures} Sculp.`}</span>
          </span>
          ${pts > 0 ? `<span class="cri-dot">${pts}</span>` : ''}
        </button>`;
    }).join('');

    // 3. Main Tab Navigation
    const tabsHtml = `
      <div class="cmd-tabs">
        <button class="cmd-tab ${activeTab === 'profile' ? 'active' : ''}" data-tab="profile">👑 Profil &amp; Compétences</button>
        <button class="cmd-tab ${activeTab === 'talents' ? 'active' : ''}" data-tab="talents">🌳 Arbre de Talents ${availPts > 0 ? `<span class="ct-pill">${availPts}</span>` : ''}</button>
        <button class="cmd-tab ${activeTab === 'tavern' ? 'active' : ''}" data-tab="tavern">🍺 Taverne ${inv.goldKeys > 0 ? `<span class="ct-pill">${inv.goldKeys}</span>` : ''}</button>
      </div>`;

    // 4. Tab Content
    let contentHtml = '';

    if (activeTab === 'profile') {
      const starIcons = Array.from({ length: 6 }, (_, i) =>
        `<span class="star-pip ${i < cmd.stars ? 'lit' : ''}">★</span>`
      ).join('');
      const starCost = cmd.stars;
      const canPromote = cmd.unlocked && cmd.stars < 6 && inv.starMedals >= starCost;
      const canLevel = cmd.unlocked && cmd.level < maxLvl && inv.xpTomes > 0;

      // Current assignments display
      const assignHtml = playerArmies.map((leg) => {
        const pair = cmdSys.assignments[leg.id] || { primary: null, secondary: null };
        const pri = cmdSys.get(pair.primary);
        const sec = pair.secondary ? cmdSys.get(pair.secondary) : null;
        const secUnlocked = pri && pri.stars >= 3;
        const isPri = pair.primary === cmd.id;
        const isSec = pair.secondary === cmd.id;
        return `
          <div class="cmd-assign-row">
            <div style="min-width:0">
              <strong style="color:${leg.hex}">${leg.name}</strong>
              <div style="font-size:10.5px; color:var(--text-muted)">
                Principal : <strong>${pri ? pri.name.split(' ')[0] : '—'}</strong> ·
                Secondaire : <strong>${sec ? sec.name.split(' ')[0] : (secUnlocked ? 'Libre' : '🔒 3★ requis')}</strong>
              </div>
            </div>
            <div style="display:flex; gap:5px; flex-shrink:0">
              <button class="btn btn-primary btn-asg" data-leg="${leg.id}" data-role="primary" ${!cmd.unlocked || isPri ? 'disabled' : ''}>${isPri ? '✓ Principal' : 'Principal'}</button>
              <button class="btn btn-ghost btn-asg" data-leg="${leg.id}" data-role="secondary" ${!cmd.unlocked || isSec || isPri || !secUnlocked ? 'disabled' : ''}>${isSec ? '✓ Second.' : 'Secondaire'}</button>
            </div>
          </div>`;
      }).join('');

      const skillsHtml = cmd.skills.map((sk, idx) => {
        const lv = cmd.skillLevels[idx] || 0;
        const reqStars = idx + 1;
        const unlocked = cmd.unlocked && cmd.stars >= reqStars;
        const cost = lv + 1;
        const canUp = unlocked && lv < 5 && inv.sculptures >= cost;
        return `
          <div class="cmd-skill-card ${unlocked ? '' : 'locked'}">
            <div class="csk-top">
              <div>
                <span class="csk-badge ${idx === 0 ? 'act' : ''}">${sk.type}</span>
                <strong>${sk.name}</strong>
              </div>
              <span class="csk-lvl">${unlocked ? `${lv}/5` : `🔒 ${reqStars}★`}</span>
            </div>
            <div class="csk-desc">${sk.desc}</div>
            ${unlocked && lv < 5
              ? `<button class="btn btn-primary csk-up-btn" data-sidx="${idx}" ${canUp ? '' : 'disabled'}>Améliorer (${cost} Sculptures)</button>`
              : (lv >= 5 ? '<div style="font-size:10.5px; color:var(--green); font-weight:800">✓ Rang Maximum</div>' : '')}
          </div>`;
      }).join('');

      contentHtml = `
        <div class="cmd-hero-header ${cmd.rarity}">
          <div class="chh-avatar" style="border-color:${cmd.color}">${cmd.avatar}</div>
          <div class="chh-info">
            <div style="display:flex; align-items:center; gap:7px; flex-wrap:wrap">
              <span class="rarity-tag ${cmd.rarity}">${cmd.rarityLabel}</span>
              <strong style="font-size:15px; color:var(--gold-bright)">${cmd.name}</strong>
            </div>
            <div style="font-size:11px; color:var(--cyan)">${cmd.title} · ${cmd.specialty.join(' · ')}</div>
            <div class="chh-stars">${starIcons} <span style="font-size:11px; color:var(--text-muted); margin-left:4px">Niv. ${cmd.level} / ${maxLvl}</span></div>
            <div style="font-size:11px; color:#c8d5e5; font-style:italic; margin-top:2px">« ${cmd.lore} »</div>
          </div>
        </div>

        ${!cmd.unlocked ? `
          <div class="sub-card highlight" style="text-align:center">
            <strong>Commandant non recruté</strong>
            <div style="font-size:11.5px; color:var(--text-muted)">Invoquez-le avec ${cmd.unlockCostSculptures} Sculptures (ou ouvrez des Coffres d'Or à la Taverne !).</div>
            <button class="btn btn-primary" id="btn-cmd-unlock" ${inv.sculptures >= cmd.unlockCostSculptures ? '' : 'disabled'}>
              🗿 Recruter ${cmd.name} (${cmd.unlockCostSculptures} Sculptures)
            </button>
          </div>
        ` : `
          <div class="cmd-prog-actions">
            <button class="btn btn-success" id="btn-cmd-lvl1" ${canLevel ? '' : 'disabled'}>📘 +1 Niveau (1 Tome XP)</button>
            <button class="btn btn-success" id="btn-cmd-lvl5" ${canLevel ? '' : 'disabled'}>📘 +5 Niveaux</button>
            <button class="btn btn-primary" id="btn-cmd-star" ${canPromote ? '' : 'disabled'}>
              ${cmd.stars >= 6 ? '⭐ Max (6★)' : `⭐ Promouvoir ${cmd.stars + 1}★ (${starCost} Étoile${starCost > 1 ? 's' : ''})`}
            </button>
          </div>

          <div class="sub-card">
            <strong style="color:var(--gold-bright)">Compétences (Style 5-5-5-5 + Expertise)</strong>
            <div class="grid-2">${skillsHtml}</div>
            <div class="cmd-expertise ${awakened ? 'lit' : ''}">
              <span>${awakened ? '🌟' : '🔒'} <strong>Expertise — ${cmd.expertise.name} :</strong> ${cmd.expertise.desc}</span>
            </div>
          </div>

          <div class="sub-card">
            <strong style="color:var(--gold-bright)">Assignation aux Légions 3D (Duo Principal + Secondaire à 3★)</strong>
            ${assignHtml}
          </div>
        `}`;
    } else if (activeTab === 'talents') {
      if (!cmd.unlocked) {
        contentHtml = `<div class="sub-card" style="text-align:center; padding:20px">Recrutez d'abord <strong>${cmd.name}</strong> pour configurer son Arbre de Talents.</div>`;
      } else {
        const branchesHtml = TALENT_BRANCHES.map((br) => {
          const nodesHtml = br.nodes.map((node, i) => {
            const rank = cmd.talents[node.id] || 0;
            const maxed = rank >= node.max;
            const canClick = cmdSys.canUpgradeTalentNode(cmd, node);
            const unlocked = !node.req || (cmd.talents[node.req] || 0) >= 1;
            return `
              ${i > 0 ? `<div class="tt-connector ${unlocked ? 'lit' : ''}" style="--bcol:${br.color}"></div>` : ''}
              <button class="tt-node ${maxed ? 'maxed' : canClick ? 'avail' : unlocked ? 'open' : 'locked'} ${node.isMaster ? 'master' : ''}"
                      style="--bcol:${br.color}" data-nid="${node.id}" title="${node.desc}">
                <div class="ttn-head">
                  <span class="ttn-name">${node.name}</span>
                  <span class="ttn-rank">${rank}/${node.max}</span>
                </div>
                <div class="ttn-desc">${node.desc}</div>
              </button>`;
          }).join('');
          return `
            <div class="tt-branch">
              <div class="tt-branch-title" style="border-color:${br.color}; color:${br.color}">${br.name}</div>
              <div class="tt-col">${nodesHtml}</div>
            </div>`;
        }).join('');

        contentHtml = `
          <div class="tt-topbar">
            <div>
              <strong style="color:var(--gold-bright)">${cmd.name} · Niv.${cmd.level}</strong>
              <div style="font-size:11px; color:var(--text-muted)">Les talents du Commandant Principal s'appliquent en temps réel à sa Légion 3D !</div>
            </div>
            <div style="display:flex; align-items:center; gap:8px">
              <span class="tt-pts-pill">Points dispo : <strong>${availPts}</strong></span>
              <button class="btn btn-ghost" id="btn-tt-reset" ${cmd.talentPointsSpent > 0 ? '' : 'disabled'}>↺ Réinitialiser</button>
            </div>
          </div>
          <div class="tt-grid">${branchesHtml}</div>`;
      }
    } else if (activeTab === 'tavern') {
      contentHtml = `
        <div class="sub-card highlight" style="text-align:center; gap:10px; padding:16px">
          <div style="font-size:36px">🗝️🎁</div>
          <strong style="font-size:15px; color:var(--gold-bright)">Taverne Royale — Coffres d'Or</strong>
          <div style="font-size:12px; color:var(--text-muted)">
            Ouvrez des Coffres d'Or pour obtenir des <strong>Sculptures de Commandants</strong>, des <strong>Étoiles Dorées ⭐</strong>, des <strong>Tomes d'XP</strong> et recruter directement des Commandants Épiques (Seraïa, Gromm) !
          </div>
          <div style="display:flex; justify-content:center; gap:8px; flex-wrap:wrap">
            <button class="btn btn-primary" id="btn-open-chest" ${inv.goldKeys > 0 ? '' : 'disabled'}>
              🔑 Ouvrir 1 Coffre d'Or (${inv.goldKeys} Clé${inv.goldKeys > 1 ? 's' : ''})
            </button>
            <button class="btn btn-success" id="btn-buy-key" ${state.resources.gems >= 80 ? '' : 'disabled'}>
              💎 Acheter 1 Clé d'Or (80 Gemmes)
            </button>
          </div>
          <div id="tavern-result" style="font-size:12px; font-weight:800; color:var(--gold-bright); min-height:18px"></div>
        </div>
        <div class="sub-card">
          <strong>Comment gagner plus de Clés, d'Étoiles ⭐ &amp; de Sculptures ?</strong>
          <ul style="margin:4px 0 0 16px; padding:0; font-size:11.5px; color:var(--text-muted)">
            <li><strong>Armées Barbares</strong> : +2 Tomes d'XP et +1 Sculpture par victoire.</li>
            <li><strong>Escorte de Caravane Marchande</strong> : +2 Clés d'Or, +3 Étoiles ⭐ et +5 Sculptures !</li>
            <li><strong>Chasse aux Mammouths Géants</strong> : +2 Clés d'Or, +3 Étoiles ⭐ et +6 Tomes d'XP !</li>
            <li><strong>Béhémoth Dragon Ignis</strong> : +3 Clés d'Or, +5 Étoiles ⭐ et +10 Sculptures !</li>
          </ul>
        </div>`;
    }

    openModal('👑 Commandants, Étoiles & Arbre de Talents', `${invStrip}<div class="cmd-roster">${rosterHtml}</div>${tabsHtml}${contentHtml}`);

    // Wire interactive handlers
    document.querySelectorAll('.cmd-roster-item').forEach((el) => {
      el.onclick = () => { activeId = el.dataset.cid; render(); };
    });
    document.querySelectorAll('.cmd-tab').forEach((el) => {
      el.onclick = () => { activeTab = el.dataset.tab; render(); };
    });

    const btnUnlock = document.getElementById('btn-cmd-unlock');
    if (btnUnlock) btnUnlock.onclick = () => {
      const res = cmdSys.unlockCommander(activeId);
      showToast(res.msg, res.ok ? 'good' : 'warn');
      if (res.ok) onSyncAll();
      render();
    };

    const btnL1 = document.getElementById('btn-cmd-lvl1');
    if (btnL1) btnL1.onclick = () => {
      const res = cmdSys.levelUpCommander(activeId, 1);
      showToast(res.msg, res.ok ? 'good' : 'warn');
      if (res.ok) onSyncAll();
      render();
    };
    const btnL5 = document.getElementById('btn-cmd-lvl5');
    if (btnL5) btnL5.onclick = () => {
      const res = cmdSys.levelUpCommander(activeId, 5);
      showToast(res.msg, res.ok ? 'good' : 'warn');
      if (res.ok) onSyncAll();
      render();
    };
    const btnStar = document.getElementById('btn-cmd-star');
    if (btnStar) btnStar.onclick = () => {
      const res = cmdSys.promoteStar(activeId);
      showToast(res.msg, res.ok ? 'good' : 'warn');
      if (res.ok) onSyncAll();
      render();
    };

    document.querySelectorAll('.csk-up-btn').forEach((btn) => {
      btn.onclick = () => {
        const res = cmdSys.upgradeSkill(activeId, parseInt(btn.dataset.sidx, 10));
        showToast(res.msg, res.ok ? 'good' : 'warn');
        if (res.ok) onSyncAll();
        render();
      };
    });

    document.querySelectorAll('.btn-asg').forEach((btn) => {
      btn.onclick = () => {
        const res = cmdSys.assignToLegion(btn.dataset.leg, btn.dataset.role, activeId);
        showToast(res.msg, res.ok ? 'good' : 'warn');
        if (res.ok) onSyncAll();
        render();
      };
    });

    document.querySelectorAll('.tt-node').forEach((btn) => {
      btn.onclick = () => {
        const res = cmdSys.investTalent(activeId, btn.dataset.nid);
        showToast(res.msg, res.ok ? 'good' : 'warn');
        if (res.ok) onSyncAll();
        render();
      };
    });

    const btnReset = document.getElementById('btn-tt-reset');
    if (btnReset) btnReset.onclick = () => {
      const res = cmdSys.resetTalents(activeId);
      showToast(res.msg, res.ok ? 'good' : 'warn');
      if (res.ok) onSyncAll();
      render();
    };

    const btnChest = document.getElementById('btn-open-chest');
    if (btnChest) btnChest.onclick = () => {
      const res = cmdSys.openGoldenChest();
      showToast(res.msg, res.ok ? 'good' : 'warn');
      if (res.ok) onSyncAll();
      render();
      const tr = document.getElementById('tavern-result');
      if (tr) tr.textContent = res.msg;
    };

    const btnBuyKey = document.getElementById('btn-buy-key');
    if (btnBuyKey) btnBuyKey.onclick = () => {
      if (state.resources.gems < 80) return;
      state.resources.gems -= 80;
      cmdSys.inventory.goldKeys++;
      showToast('🔑 +1 Clé d\'Or achetée !', 'good');
      onSyncAll();
      render();
    };
  }

  render();
}
