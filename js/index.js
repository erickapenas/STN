const IndexUI = {
  activeCategory: "turrets",
  searchQuery: "",

  init() {
    const subBtns = document.querySelectorAll("#indexTab .index-sub-btn[data-index-cat]");
    subBtns.forEach(btn => {
      btn.addEventListener("click", () => {
        this.selectCategory(btn.dataset.indexCat);
      });
    });

    const searchInput = document.getElementById("indexSearchInput");
    if (searchInput) {
      searchInput.addEventListener("input", () => {
        this.searchQuery = searchInput.value.trim().toLowerCase();
        this.render();
      });
    }

    const modal = document.getElementById("indexDetailModal");
    const closeBtn = document.getElementById("indexModalCloseBtn");
    if (closeBtn) {
      closeBtn.addEventListener("click", () => this.closeModal());
    }
    if (modal) {
      modal.addEventListener("click", (e) => {
        if (e.target === modal) this.closeModal();
      });
    }
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") this.closeModal();
    });

    this.selectCategory("turrets");
  },

  selectCategory(cat) {
    this.activeCategory = cat || "turrets";
    const subBtns = document.querySelectorAll("#indexTab .index-sub-btn[data-index-cat]");
    subBtns.forEach(b => {
      b.classList.toggle("active", b.dataset.indexCat === this.activeCategory);
    });
    this.render();
  },

  getItemsForCategory() {
    if (this.activeCategory === "turrets") {
      return ITEMS.filter(it => it.role !== "PET");
    }
    if (this.activeCategory === "pets") {
      return ITEMS.filter(it => it.role === "PET");
    }
    if (this.activeCategory === "zombies") {
      return INDEX_ZOMBIES;
    }
    if (this.activeCategory === "bosses") {
      return INDEX_BOSSES;
    }
    return [];
  },

  openModal(item, tier, tierColor, invEntry) {
    const modal = document.getElementById("indexDetailModal");
    const body = document.getElementById("indexModalBody");
    if (!modal || !body) return;

    const details = (typeof INDEX_DETAILS !== "undefined") ? INDEX_DETAILS[item.detailKey || item.name] : null;
    const isOwned = !!(invEntry && invEntry.owned);
    const isEvo = !!(isOwned && item.canEvo && invEntry.lvl > item.max);

    const artHtml = item.img
      ? `<div class="detail-art-box" style="border-color:${isEvo ? '#a855f7' : tierColor};"><img src="${item.img}" alt="${escapeXml(item.name)}"></div>`
      : `<div class="detail-art-box detail-art-emoji" style="border-color:${tierColor};"><span>${item.icon || "❓"}</span></div>`;

    const tags = details && details.tags
      ? details.tags
      : [
          tier.key.toUpperCase(),
          ...(item.role ? [item.role] : []),
          ...(item.canEvo ? ["EVOLUTION"] : [])
        ];

    const tagsHtml = tags.map(t => {
      const upper = t.toUpperCase();
      let cls = "detail-tag";
      if (upper === "EVOLUTION") cls += " detail-tag-evo";
      else if (upper === tier.key.toUpperCase()) cls += " detail-tag-rarity";
      return `<span class="${cls}" ${upper === tier.key.toUpperCase() ? `style="border-color:${tierColor}; color:${tierColor};"` : ""}>${escapeXml(upper)}</span>`;
    }).join("");

    let summaryStatsHtml = "";
    if (details && details.summaryStats) {
      summaryStatsHtml = `
        <div class="detail-summary-stats">
          ${details.summaryStats.map(s => {
            let valHtml = "";
            if (typeof s.bars === "number") {
              const segColor = s.barColor || tierColor || "#4ade80";
              const segs = Array.from({ length: 5 }, (_, i) =>
                `<span class="detail-stat-seg${i < s.bars ? " filled" : ""}" ${i < s.bars ? `style="background:${segColor};"` : ""}></span>`
              ).join("");
              valHtml = `<span class="detail-stat-bars" title="${s.bars}/5">${segs}</span>`;
            } else {
              valHtml = `<span class="detail-summary-val">${escapeXml(s.value)}</span>`;
            }
            return `
              <div class="detail-summary-row">
                <span class="detail-summary-label">${s.label}</span>
                ${valHtml}
              </div>
            `;
          }).join("")}
        </div>
        ${details.hideLevelSub ? "" : `<div class="detail-summary-sub">LEVEL 1 → MAX LEVEL</div>`}
      `;
    } else {
      summaryStatsHtml = `
        <div class="detail-summary-stats">
          ${item.role ? `<div class="detail-summary-row"><span class="detail-summary-label">ROLE</span><span class="detail-summary-val">${escapeXml(item.role)}</span></div>` : ""}
          ${item.max ? `<div class="detail-summary-row"><span class="detail-summary-label">MAX LEVEL</span><span class="detail-summary-val">${item.max}${item.canEvo ? " (+ EVO)" : ""}</span></div>` : ""}
          ${item.trait ? `<div class="detail-summary-row"><span class="detail-summary-label">TRAIT</span><span class="detail-summary-val">${escapeXml(item.trait)}</span></div>` : ""}
        </div>
      `;
    }

    let sectionsHtml = "";

    if (details) {
      // Total Unlock Coins, Cash & DPS calculation from levels (or petLevels)
      const levels = details.levels || [];
      const petLevels = details.petLevels || [];
      const totalUnlockCoins = levels.length > 0
        ? levels.reduce((sum, r) => sum + (r.unlockCoins || 0), 0)
        : petLevels.reduce((sum, r) => sum + (r.upgradeCoins || 0), 0);
      const totalMatchCash = levels.reduce((sum, r) => sum + (r.cashCost || 0), 0);

      const parseNum = (v) => parseFloat(String(v).replace(/[^0-9.]/g, "")) || 0;
      const formatDps = (n) => {
        if (!isFinite(n) || n <= 0) return "-";
        return Number.isInteger(n)
          ? n.toLocaleString()
          : Number(n.toFixed(1)).toLocaleString();
      };
      const bossMult = details.bossMultiplier || 1;
      const hasBossBonus = bossMult > 1;
      const rfConfig = details.rapidFire || null;
      const hasRapidFire = !!(rfConfig && rfConfig.multiplier > 1);
      const hasBlast = levels.some(lv => lv.blast !== undefined);
      const hasSlow = levels.some(lv => lv.slow !== undefined);
      const hasSplat = levels.some(lv => lv.splat !== undefined);
      const hasBlind = levels.some(lv => lv.blind !== undefined);
      const hasPop = levels.some(lv => lv.pop !== undefined);
      const hasFuse = levels.some(lv => lv.fuse !== undefined);
      const hasStartsAt = levels.some(lv => lv.startsAt !== undefined);
      const hasPoolSize = levels.some(lv => lv.poolSize !== undefined);
      const hasCharge = levels.some(lv => lv.charge !== undefined);
      const hasNozzles = levels.some(lv => lv.nozzles !== undefined);
      const hasDrones = levels.some(lv => lv.drones !== undefined);
      const hasCone = levels.some(lv => lv.cone !== undefined);
      const hasZombies = levels.some(lv => lv.zombies !== undefined);
      const hasRollsOn = levels.some(lv => lv.rollsOn !== undefined);
      const hasKnock = levels.some(lv => lv.knock !== undefined);
      const hasBarrelsTable = levels.some(lv => lv.barrels !== undefined && lv.rfCooldown !== undefined);
      const hasPoisonTable = levels.some(lv => lv.poisonStack !== undefined);
      const hasCrowsTable = levels.some(lv => lv.crows !== undefined && lv.peckDmg !== undefined);
      const hasCollapseTable = levels.some(lv => lv.collapseBurst !== undefined);

      const isSlam = !!details.isSlam;
      const isGolem = !!details.isGolem;
      const isEconomy = !!details.isEconomy;
      const isFarmPayout = !!details.isFarmPayout;
      const isWaveFarm = !!details.isWaveFarm;
      const isVoidFarm = !!details.isVoidFarm;
      const isBoostBase = !!details.isBoostBase;
      const isProtectorBase = !!details.isProtectorBase;
      const isRangeBase = !!details.isRangeBase;
      const isHealBase = !!details.isHealBase;
      const isSleighBomber = !!details.isSleighBomber;
      const poolMult = details.poolDuration || 1;
      const comboCfg = details.combo || null;
      const superShotCfg = details.superShot || null;
      const levelsWithDps = levels.map(lv => {
        const dmg = parseNum(lv.damage);
        const rel = parseNum(lv.reload);
        const droneMult = lv.drones ? (Number(lv.drones) || 1) : 1;
        const presentMult = lv.presents ? (Number(lv.presents) || 1) : 1;
        let dps = rel > 0 ? (dmg * poolMult * droneMult * presentMult) / rel : 0;
        if (lv.crows && lv.peckDmg && lv.peckEvery) {
          const pDmg = parseNum(lv.peckDmg);
          const pRel = parseNum(lv.peckEvery);
          if (pRel > 0) dps += (Number(lv.crows) * pDmg) / pRel;
        }
        if (lv.collapseBurst && lv.collapseEvery) {
          const cBurst = parseNum(lv.collapseBurst);
          const cEvery = parseNum(lv.collapseEvery);
          // 40% burst while pulled + 100% burst on collapse = 1.4x burst every cycle
          if (cEvery > 0) dps += (cBurst * 1.4) / cEvery;
        }
        if (dps > 0 && comboCfg && comboCfg.every > 0 && comboCfg.hits > 0) {
          const cycleHits = comboCfg.every + comboCfg.hits;
          const cycleTime = comboCfg.every * rel + comboCfg.hits * (comboCfg.hitInterval || 0.14);
          dps = cycleTime > 0 ? (cycleHits * dmg) / cycleTime : dps;
        }
        if (dps > 0 && superShotCfg && superShotCfg.every > 0 && superShotCfg.multiplier > 1) {
          dps = dps * ((superShotCfg.every - 1 + superShotCfg.multiplier) / superShotCfg.every);
        }
        const bossDps = dps * bossMult;
        const rfDps = hasRapidFire ? dps * rfConfig.multiplier : 0;
        const rfBurstDmg = hasRapidFire ? rfDps * (rfConfig.duration || 5) : 0;
        const fullDmg = isSlam ? parseNum(lv.fullSlam) : 0;
        const fullRel = isSlam ? parseNum(lv.toFull) : 0;
        const fullDps = isSlam && fullRel > 0 ? fullDmg / fullRel : 0;
        return { ...lv, dps, bossDps, rfDps, rfBurstDmg, fullDps };
      });

      const firstLv = levelsWithDps[0];
      const maxLv = levelsWithDps[levelsWithDps.length - 1];

      // Bullets
      if (details.bullets && details.bullets.length > 0) {
        sectionsHtml += `
          <ul class="detail-bullets">
            ${details.bullets.map(b => `<li>${b}</li>`).join("")}
          </ul>
        `;
      }

      // Boss Ability Cards (supports single bossAbility or multi-form bossAbilities[])
      const bossAbList = Array.isArray(details.bossAbilities)
        ? details.bossAbilities
        : (details.bossAbility ? [details.bossAbility] : []);
      bossAbList.forEach(ab => {
        const whenHtml = Array.isArray(ab.when) && ab.when.length > 0
          ? `<div class="boss-ability-subhead" style="color:${tierColor};">WHEN</div><ul class="detail-bullets">${ab.when.map(w => `<li>${w}</li>`).join("")}</ul>`
          : "";
        const stopHtml = Array.isArray(ab.howToStop) && ab.howToStop.length > 0
          ? `<div class="boss-ability-subhead" style="color:#4ade80;">HOW TO STOP IT</div><ul class="detail-bullets">${ab.howToStop.map(s => `<li>${s}</li>`).join("")}</ul>`
          : "";
        sectionsHtml += `
          <div class="detail-section boss-ability-box" style="border-color:${tierColor}88;">
            <div class="boss-ability-eyebrow" style="color:${tierColor};">${escapeXml(ab.eyebrow || "ABILITY")}</div>
            <div class="boss-ability-title">${escapeXml(ab.name)}</div>
            ${Array.isArray(ab.bullets) && ab.bullets.length > 0 ? `<ul class="detail-bullets">${ab.bullets.map(b => `<li>${b}</li>`).join("")}</ul>` : ""}
            ${whenHtml}
            ${stopHtml}
          </div>
        `;
      });

      // Key Numbers (injecting TOTAL DPS, TOTAL DPS (BOSS) or RAPID FIRE, and COINS TO MAX IT)
      const keyNumbersList = [...(details.keyNumbers || [])];
      if (maxLv && maxLv.dps > 0) {
        const dpsRows = [
          {
            label: "TOTAL DPS",
            value: `<strong>${formatDps(maxLv.dps)} DPS</strong> at Max Level <span style="color:#94a3b8;">(${formatDps(firstLv.dps)} → ${formatDps(maxLv.dps)})</span>`,
            highlight: true
          }
        ];
        if (hasBossBonus) {
          const pct = Math.round((bossMult - 1) * 100);
          dpsRows.push({
            label: "TOTAL DPS (BOSS)",
            value: `<strong>${formatDps(maxLv.bossDps)} DPS</strong> at Max Level (+${pct}%) <span style="color:#94a3b8;">(${formatDps(firstLv.bossDps)} → ${formatDps(maxLv.bossDps)})</span>`,
            highlight: true
          });
        }
        if (details.evoDpsMultiplier && details.evoDpsMultiplier > 1) {
          const evoDps = maxLv.dps * details.evoDpsMultiplier;
          const evoBossDps = hasBossBonus ? maxLv.bossDps * details.evoDpsMultiplier : 0;
          const evoName = (details.evolution && details.evolution.name) ? details.evolution.name : "Evolution";
          dpsRows.push({
            label: `⚡ EVO DPS (${evoName.toUpperCase()} ${details.evoDpsMultiplier}x)`,
            value: `<strong>${formatDps(evoDps)} DPS</strong>${evoBossDps ? ` <span style="color:#fbbf24;">(${formatDps(evoBossDps)} Boss DPS)</span>` : ""}`,
            highlight: true
          });
        }
        if (hasRapidFire) {
          const calcAvgRf = (lv) => {
            const cd = parseNum(lv.rfCooldown);
            if (!cd || !lv.dps) return lv.dps;
            return lv.dps * ((rfConfig.duration * rfConfig.multiplier + cd) / (rfConfig.duration + cd));
          };
          const firstAvgRf = calcAvgRf(firstLv);
          const maxAvgRf = calcAvgRf(maxLv);
          dpsRows.push({
            label: `EFFECTIVE AVG DPS (INCL. ${rfConfig.multiplier}x/${rfConfig.duration}s)`,
            value: `<strong>${formatDps(maxAvgRf)} DPS</strong> at Max Level <span style="color:#94a3b8;">(${formatDps(firstAvgRf)} → ${formatDps(maxAvgRf)})</span>`,
            highlight: true
          });
          dpsRows.push({
            label: `RAPID FIRE BURST (${rfConfig.multiplier}x / ${rfConfig.duration}s)`,
            value: `<strong>${formatDps(maxLv.rfDps)} DPS</strong> (<strong>${formatDps(maxLv.rfBurstDmg)}</strong> dmg in ${rfConfig.duration}s) <span style="color:#94a3b8;">(${formatDps(firstLv.rfDps)} → ${formatDps(maxLv.rfDps)})</span>`,
            highlight: true
          });
          if (rfConfig.evoBurstMultiplier > 1) {
            const cd = parseNum(maxLv.rfCooldown);
            const evoRfMult = rfConfig.multiplier * rfConfig.evoBurstMultiplier;
            const evoAvg = cd > 0 ? maxLv.dps * ((rfConfig.duration * evoRfMult + cd) / (rfConfig.duration + cd)) : maxLv.dps;
            const evoBurstDps = maxLv.dps * evoRfMult;
            const evoName = (details.evolution && details.evolution.name) ? details.evolution.name : "Evolution";
            dpsRows.push({
              label: `⚡ EVO AVG DPS (${evoName.toUpperCase()})`,
              value: `<strong>${formatDps(evoAvg)} DPS</strong> <span style="color:#fbbf24;">(${formatDps(evoBurstDps)} DPS during Rapid Fire)</span>`,
              highlight: true
            });
          }
        }
        if (isSlam && maxLv.fullDps > 0) {
          dpsRows.push({
            label: "FULL CHARGE DPS (6x)",
            value: `<strong>${formatDps(maxLv.fullDps)} DPS</strong> at Max Level <span style="color:#94a3b8;">(${formatDps(firstLv.fullDps)} → ${formatDps(maxLv.fullDps)})</span>`,
            highlight: true
          });
        }
        keyNumbersList.unshift(...dpsRows);
      }

      if (totalUnlockCoins > 0) {
        const cashIdx = keyNumbersList.findIndex(k => k.label.toUpperCase().includes("CASH TO MAX"));
        const levelCount = levels.length > 0 ? levels.length : petLevels.length;
        const coinsRow = {
          label: petLevels.length > 0 ? "COINS TO MAX IT (UPGRADE)" : "COINS TO MAX IT (UNLOCK)",
          value: `<strong>${totalUnlockCoins.toLocaleString()} Coins</strong> in the lobby (all <strong>${levelCount} levels</strong>)`,
          highlight: true
        };
        if (cashIdx >= 0) {
          keyNumbersList.splice(cashIdx + 1, 0, coinsRow);
        } else {
          keyNumbersList.push(coinsRow);
        }
      }

      if (keyNumbersList.length > 0) {
        sectionsHtml += `
          <div class="detail-section">
            <div class="detail-section-title">KEY NUMBERS</div>
            <div class="detail-kv-list">
              ${keyNumbersList.map(k => `
                <div class="detail-kv-row${k.highlight ? " detail-kv-highlight" : ""}">
                  <span class="detail-kv-label">${k.label}</span>
                  <span class="detail-kv-val">${k.value}</span>
                </div>
              `).join("")}
            </div>
          </div>
        `;
      }

      // Evolution box
      if (details.evolution) {
        sectionsHtml += `
          <div class="detail-evo-box">
            <div class="detail-evo-eyebrow">⚡ EVOLUTION</div>
            <div class="detail-evo-name">${escapeXml(details.evolution.name)}</div>
            <div class="detail-evo-desc">${escapeXml(details.evolution.description)}</div>
            <div class="detail-evo-quest">${escapeXml(details.evolution.quest)}</div>
          </div>
        `;
      }

      // Every Level Table
      if (levelsWithDps.length > 0 && isBoostBase) {
        sectionsHtml += `
          <div class="detail-section">
            <div class="detail-section-head">
              <div class="detail-section-title">EVERY LEVEL</div>
              <div class="detail-section-note">UNLOCK = COINS IN THE LOBBY</div>
            </div>
            <div class="detail-table-wrap">
              <table class="detail-table">
                <thead>
                  <tr>
                    <th>LVL</th>
                    <th>CASH COST</th>
                    <th>DAMAGE BUFF</th>
                    <th>RANGE BUFF</th>
                    <th>REACH</th>
                    <th>UNLOCK</th>
                  </tr>
                </thead>
                <tbody>
                  ${levelsWithDps.map(lv => `
                    <tr>
                      <td class="col-lvl">${lv.level}</td>
                      <td>$${lv.cashCost.toLocaleString()}</td>
                      <td style="color:#f87171;">${escapeXml(lv.dmgBuff)}</td>
                      <td style="color:#60a5fa;">${escapeXml(lv.rangeBuff)}</td>
                      <td>${escapeXml(lv.reach)}</td>
                      <td class="col-unlock">${lv.unlockCoins === 0 ? "FREE" : lv.unlockCoins.toLocaleString()}</td>
                    </tr>
                  `).join("")}
                </tbody>
                <tfoot>
                  <tr class="detail-table-total">
                    <td>TOTAL</td>
                    <td>$${totalMatchCash.toLocaleString()}</td>
                    <td colspan="3">Coins to Max (Lobby Unlock)</td>
                    <td class="col-unlock-total">${totalUnlockCoins.toLocaleString()}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        `;
      } else if (levelsWithDps.length > 0 && isProtectorBase) {
        sectionsHtml += `
          <div class="detail-section">
            <div class="detail-section-head">
              <div class="detail-section-title">EVERY LEVEL</div>
              <div class="detail-section-note">UNLOCK = COINS IN THE LOBBY</div>
            </div>
            <div class="detail-table-wrap">
              <table class="detail-table">
                <thead>
                  <tr>
                    <th>LVL</th>
                    <th>CASH COST</th>
                    <th>RELOAD BUFF</th>
                    <th>REACH</th>
                    <th>SHIELD BACK IN</th>
                    <th>UNLOCK</th>
                  </tr>
                </thead>
                <tbody>
                  ${levelsWithDps.map(lv => `
                    <tr>
                      <td class="col-lvl">${lv.level}</td>
                      <td>$${lv.cashCost.toLocaleString()}</td>
                      <td style="color:#fbbf24;">${escapeXml(lv.reloadBuff)}</td>
                      <td>${escapeXml(lv.reach)}</td>
                      <td style="color:#60a5fa;">${escapeXml(lv.shieldBack)}</td>
                      <td class="col-unlock">${lv.unlockCoins === 0 ? "FREE" : lv.unlockCoins.toLocaleString()}</td>
                    </tr>
                  `).join("")}
                </tbody>
                <tfoot>
                  <tr class="detail-table-total">
                    <td>TOTAL</td>
                    <td>$${totalMatchCash.toLocaleString()}</td>
                    <td colspan="3">Coins to Max (Lobby Unlock)</td>
                    <td class="col-unlock-total">${totalUnlockCoins.toLocaleString()}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        `;
      } else if (levelsWithDps.length > 0 && isRangeBase) {
        sectionsHtml += `
          <div class="detail-section">
            <div class="detail-section-head">
              <div class="detail-section-title">EVERY LEVEL</div>
              <div class="detail-section-note">UNLOCK = COINS IN THE LOBBY</div>
            </div>
            <div class="detail-table-wrap">
              <table class="detail-table">
                <thead>
                  <tr>
                    <th>LVL</th>
                    <th>CASH COST</th>
                    <th>RANGE BUFF</th>
                    <th>REACH</th>
                    <th>UNLOCK</th>
                  </tr>
                </thead>
                <tbody>
                  ${levelsWithDps.map(lv => `
                    <tr>
                      <td class="col-lvl">${lv.level}</td>
                      <td>$${lv.cashCost.toLocaleString()}</td>
                      <td style="color:#60a5fa; font-weight:700;">${escapeXml(lv.rangeBuff)}</td>
                      <td>${escapeXml(lv.reach)}</td>
                      <td class="col-unlock">${lv.unlockCoins === 0 ? "FREE" : lv.unlockCoins.toLocaleString()}</td>
                    </tr>
                  `).join("")}
                </tbody>
                <tfoot>
                  <tr class="detail-table-total">
                    <td>TOTAL</td>
                    <td>$${totalMatchCash.toLocaleString()}</td>
                    <td colspan="2">Coins to Max (Lobby Unlock)</td>
                    <td class="col-unlock-total">${totalUnlockCoins.toLocaleString()}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        `;
      } else if (levelsWithDps.length > 0 && isWaveFarm) {
        sectionsHtml += `
          <div class="detail-section">
            <div class="detail-section-head">
              <div class="detail-section-title">EVERY LEVEL</div>
              <div class="detail-section-note">UNLOCK = COINS IN THE LOBBY</div>
            </div>
            <div class="detail-table-wrap">
              <table class="detail-table">
                <thead>
                  <tr>
                    <th>LVL</th>
                    <th>CASH COST</th>
                    <th>EVERY WAVE</th>
                    <th>BOSS WAVE</th>
                    <th>BOSS WAVE PAYS</th>
                    <th>UNLOCK</th>
                  </tr>
                </thead>
                <tbody>
                  ${levelsWithDps.map(lv => `
                    <tr>
                      <td class="col-lvl">${lv.level}</td>
                      <td>$${lv.cashCost.toLocaleString()}</td>
                      <td style="color:#4ade80; font-weight:700;">${escapeXml(lv.everyWave)}</td>
                      <td style="color:#fbbf24;">${escapeXml(lv.bossWave)}</td>
                      <td style="color:#fbbf24; font-weight:700;">${escapeXml(lv.bossWavePays)}</td>
                      <td class="col-unlock">${lv.unlockCoins === 0 ? "FREE" : lv.unlockCoins.toLocaleString()}</td>
                    </tr>
                  `).join("")}
                </tbody>
                <tfoot>
                  <tr class="detail-table-total">
                    <td>TOTAL</td>
                    <td>$${totalMatchCash.toLocaleString()}</td>
                    <td colspan="3">Coins to Max (Lobby Unlock)</td>
                    <td class="col-unlock-total">${totalUnlockCoins.toLocaleString()}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        `;
      } else if (levelsWithDps.length > 0 && isSleighBomber) {
        sectionsHtml += `
          <div class="detail-section">
            <div class="detail-section-head">
              <div class="detail-section-title">EVERY LEVEL</div>
              <div class="detail-section-note">UNLOCK = COINS IN THE LOBBY</div>
            </div>
            <div class="detail-table-wrap">
              <table class="detail-table">
                <thead>
                  <tr>
                    <th>LVL</th>
                    <th>CASH COST</th>
                    <th>PRESENT</th>
                    <th>🎁 PRESENTS</th>
                    <th>FLIES EVERY</th>
                    <th>FLIGHT DPS</th>
                    <th>💰 GOLD PRESENT</th>
                    <th>UNLOCK</th>
                  </tr>
                </thead>
                <tbody>
                  ${levelsWithDps.map(lv => `
                    <tr>
                      <td class="col-lvl">${lv.level}</td>
                      <td>$${lv.cashCost.toLocaleString()}</td>
                      <td>${escapeXml(lv.damage)}</td>
                      <td style="color:#f87171; font-weight:800;">${lv.presents}</td>
                      <td>${escapeXml(lv.reload)}</td>
                      <td style="color:#60a5fa;">${formatDps(lv.dps)}</td>
                      <td style="color:#fbbf24; font-weight:700;">${escapeXml(lv.goldPresent)}</td>
                      <td class="col-unlock">${lv.unlockCoins === 0 ? "FREE" : lv.unlockCoins.toLocaleString()}</td>
                    </tr>
                  `).join("")}
                </tbody>
                <tfoot>
                  <tr class="detail-table-total">
                    <td>TOTAL</td>
                    <td>$${totalMatchCash.toLocaleString()}</td>
                    <td colspan="5">Coins to Max (Lobby Unlock)</td>
                    <td class="col-unlock-total">${totalUnlockCoins.toLocaleString()}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        `;
      } else if (levelsWithDps.length > 0 && isHealBase) {
        sectionsHtml += `
          <div class="detail-section">
            <div class="detail-section-head">
              <div class="detail-section-title">EVERY LEVEL</div>
              <div class="detail-section-note">UNLOCK = COINS IN THE LOBBY</div>
            </div>
            <div class="detail-table-wrap">
              <table class="detail-table">
                <thead>
                  <tr>
                    <th>LVL</th>
                    <th>CASH COST</th>
                    <th>💚 HEALS / SEC</th>
                    <th>🎯 RANGE</th>
                    <th>UNLOCK</th>
                  </tr>
                </thead>
                <tbody>
                  ${levelsWithDps.map(lv => `
                    <tr>
                      <td class="col-lvl">${lv.level}</td>
                      <td>$${lv.cashCost.toLocaleString()}</td>
                      <td style="color:#4ade80;">${escapeXml(lv.healsPerSec)}</td>
                      <td>${escapeXml(lv.range)}</td>
                      <td class="col-unlock">${lv.unlockCoins === 0 ? "FREE" : lv.unlockCoins.toLocaleString()}</td>
                    </tr>
                  `).join("")}
                </tbody>
                <tfoot>
                  <tr class="detail-table-total">
                    <td>TOTAL</td>
                    <td>$${totalMatchCash.toLocaleString()}</td>
                    <td colspan="2">Coins to Max (Lobby Unlock)</td>
                    <td class="col-unlock-total">${totalUnlockCoins.toLocaleString()}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        `;
      } else if (levelsWithDps.length > 0 && isVoidFarm) {
        sectionsHtml += `
          <div class="detail-section">
            <div class="detail-section-head">
              <div class="detail-section-title">EVERY LEVEL</div>
              <div class="detail-section-note">UNLOCK = COINS IN THE LOBBY</div>
            </div>
            <div class="detail-table-wrap">
              <table class="detail-table">
                <thead>
                  <tr>
                    <th>LVL</th>
                    <th>CASH COST</th>
                    <th>PAYS</th>
                    <th>EVERY</th>
                    <th>PER MINUTE</th>
                    <th>UNLOCK</th>
                  </tr>
                </thead>
                <tbody>
                  ${levelsWithDps.map(lv => `
                    <tr>
                      <td class="col-lvl">${lv.level}</td>
                      <td>$${lv.cashCost.toLocaleString()}</td>
                      <td style="color:#4ade80;">${escapeXml(lv.pays)}</td>
                      <td>${escapeXml(lv.every)}</td>
                      <td style="color:#fbbf24;">${escapeXml(lv.perMin)}</td>
                      <td class="col-unlock">${lv.unlockCoins === 0 ? "FREE" : lv.unlockCoins.toLocaleString()}</td>
                    </tr>
                  `).join("")}
                </tbody>
                <tfoot>
                  <tr class="detail-table-total">
                    <td>TOTAL</td>
                    <td>$${totalMatchCash.toLocaleString()}</td>
                    <td colspan="3">Coins to Max (Lobby Unlock)</td>
                    <td class="col-unlock-total">${totalUnlockCoins.toLocaleString()}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          <div class="detail-section">
            <div class="detail-section-title">${ICON_PULSE} PULSE BY LEVEL</div>
            <div class="detail-table-wrap">
              <table class="detail-table">
                <thead>
                  <tr>
                    <th>LEVEL</th>
                    <th>${ICON_PULSE} PULSE EVERY</th>
                    <th>NEIGHBORS EARN</th>
                  </tr>
                </thead>
                <tbody>
                  ${levelsWithDps.map(lv => `
                    <tr>
                      <td class="col-lvl">${lv.level}</td>
                      <td style="color:#c084fc;">${ICON_PULSE} ${escapeXml(lv.pulseEvery)}</td>
                      <td style="color:#4ade80;">${escapeXml(lv.neighborsEarn)}</td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>
          </div>
        `;
      } else if (levelsWithDps.length > 0 && isFarmPayout) {
        sectionsHtml += `
          <div class="detail-section">
            <div class="detail-section-head">
              <div class="detail-section-title">EVERY LEVEL</div>
              <div class="detail-section-note">UNLOCK = COINS IN THE LOBBY</div>
            </div>
            <div class="detail-table-wrap">
              <table class="detail-table">
                <thead>
                  <tr>
                    <th>LVL</th>
                    <th>CASH COST</th>
                    <th>PAYS</th>
                    <th>EVERY</th>
                    <th>PER MINUTE</th>
                    <th>UNLOCK</th>
                  </tr>
                </thead>
                <tbody>
                  ${levelsWithDps.map(lv => `
                    <tr>
                      <td class="col-lvl">${lv.level}</td>
                      <td>$${lv.cashCost.toLocaleString()}</td>
                      <td style="color:#4ade80; font-weight:800;">${escapeXml(lv.pays)}</td>
                      <td>${escapeXml(lv.every)}</td>
                      <td style="color:#fbbf24;">${escapeXml(lv.perMinute)}</td>
                      <td class="col-unlock">${lv.unlockCoins === 0 ? "FREE" : lv.unlockCoins.toLocaleString()}</td>
                    </tr>
                  `).join("")}
                </tbody>
                <tfoot>
                  <tr class="detail-table-total">
                    <td>TOTAL</td>
                    <td>$${totalMatchCash.toLocaleString()}</td>
                    <td colspan="3">Coins to Max (Lobby Unlock)</td>
                    <td class="col-unlock-total">${totalUnlockCoins.toLocaleString()}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        `;
      } else if (levelsWithDps.length > 0 && isEconomy) {
        sectionsHtml += `
          <div class="detail-section">
            <div class="detail-section-head">
              <div class="detail-section-title">EVERY LEVEL</div>
              <div class="detail-section-note">UNLOCK = COINS IN THE LOBBY</div>
            </div>
            <div class="detail-table-wrap">
              <table class="detail-table">
                <thead>
                  <tr>
                    <th>LVL</th>
                    <th>CASH COST</th>
                    <th>HOLDS UP TO</th>
                    <th>UNLOCK</th>
                  </tr>
                </thead>
                <tbody>
                  ${levelsWithDps.map(lv => `
                    <tr>
                      <td class="col-lvl">${lv.level}</td>
                      <td>$${lv.cashCost.toLocaleString()}</td>
                      <td style="color:#4ade80;">${escapeXml(lv.holdsUpTo)}</td>
                      <td class="col-unlock">${lv.unlockCoins === 0 ? "FREE" : lv.unlockCoins.toLocaleString()}</td>
                    </tr>
                  `).join("")}
                </tbody>
                <tfoot>
                  <tr class="detail-table-total">
                    <td>TOTAL</td>
                    <td>$${totalMatchCash.toLocaleString()}</td>
                    <td>Coins to Max (Lobby Unlock)</td>
                    <td class="col-unlock-total">${totalUnlockCoins.toLocaleString()}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        `;
      } else if (levelsWithDps.length > 0 && isGolem) {
        sectionsHtml += `
          <div class="detail-section">
            <div class="detail-section-head">
              <div class="detail-section-title">EVERY LEVEL</div>
              <div class="detail-section-note">UNLOCK = COINS IN THE LOBBY</div>
            </div>
            <div class="detail-table-wrap">
              <table class="detail-table">
                <thead>
                  <tr>
                    <th>LVL</th>
                    <th>CASH COST</th>
                    <th>PUNCH</th>
                    <th>PUNCH EVERY</th>
                    <th>PUNCH DPS</th>
                    <th>HEALTH</th>
                    <th>UNLOCK</th>
                  </tr>
                </thead>
                <tbody>
                  ${levelsWithDps.map(lv => `
                    <tr>
                      <td class="col-lvl">${lv.level}</td>
                      <td>$${lv.cashCost.toLocaleString()}</td>
                      <td>${escapeXml(lv.damage)}</td>
                      <td>${escapeXml(lv.reload)}</td>
                      <td style="color:#60a5fa;">${formatDps(lv.dps)}</td>
                      <td style="color:#4ade80;">${escapeXml(lv.health)}</td>
                      <td class="col-unlock">${lv.unlockCoins === 0 ? "FREE" : lv.unlockCoins.toLocaleString()}</td>
                    </tr>
                  `).join("")}
                </tbody>
                <tfoot>
                  <tr class="detail-table-total">
                    <td>TOTAL</td>
                    <td>$${totalMatchCash.toLocaleString()}</td>
                    <td colspan="4">Coins to Max (Lobby Unlock)</td>
                    <td class="col-unlock-total">${totalUnlockCoins.toLocaleString()}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          <div class="detail-section">
            <div class="detail-section-title">THROW AND FORGE BY LEVEL</div>
            <div class="detail-table-wrap">
              <table class="detail-table">
                <thead>
                  <tr>
                    <th>LEVEL</th>
                    <th>THROW DAMAGE</th>
                    <th>THROW EVERY</th>
                    <th>SPLASH SIZE</th>
                    <th>NEW GOLEM</th>
                  </tr>
                </thead>
                <tbody>
                  ${levelsWithDps.map(lv => `
                    <tr>
                      <td class="col-lvl">${lv.level}</td>
                      <td style="color:#fbbf24;">${escapeXml(lv.throwDmg)}</td>
                      <td>${escapeXml(lv.throwEvery)}</td>
                      <td>${escapeXml(lv.splash)}</td>
                      <td>${escapeXml(lv.newGolem)}</td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>
          </div>
        `;
      } else if (levelsWithDps.length > 0 && isSlam) {
        sectionsHtml += `
          <div class="detail-section">
            <div class="detail-section-head">
              <div class="detail-section-title">EVERY LEVEL</div>
              <div class="detail-section-note">UNLOCK = COINS IN THE LOBBY</div>
            </div>
            <div class="detail-table-wrap">
              <table class="detail-table">
                <thead>
                  <tr>
                    <th>LVL</th>
                    <th>CASH COST</th>
                    <th>HALF SLAM</th>
                    <th>FULL SLAM</th>
                    <th>TO HALF</th>
                    <th>TO FULL</th>
                    <th>HALF DPS</th>
                    <th>FULL DPS</th>
                    <th>UNLOCK</th>
                  </tr>
                </thead>
                <tbody>
                  ${levelsWithDps.map(lv => `
                    <tr>
                      <td class="col-lvl">${lv.level}</td>
                      <td>$${lv.cashCost.toLocaleString()}</td>
                      <td>${escapeXml(lv.damage)}</td>
                      <td>${escapeXml(lv.fullSlam)}</td>
                      <td>${escapeXml(lv.reload)}</td>
                      <td>${escapeXml(lv.toFull)}</td>
                      <td style="color:#60a5fa;">${formatDps(lv.dps)}</td>
                      <td style="color:#fbbf24;">${formatDps(lv.fullDps)}</td>
                      <td class="col-unlock">${lv.unlockCoins === 0 ? "FREE" : lv.unlockCoins.toLocaleString()}</td>
                    </tr>
                  `).join("")}
                </tbody>
                <tfoot>
                  <tr class="detail-table-total">
                    <td>TOTAL</td>
                    <td>$${totalMatchCash.toLocaleString()}</td>
                    <td colspan="6">Coins to Max (Lobby Unlock)</td>
                    <td class="col-unlock-total">${totalUnlockCoins.toLocaleString()}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        `;
      } else if (levelsWithDps.length > 0) {
        const showDpsCols = levelsWithDps.some(lv => lv.dps > 0);
        const totalColSpan =
          3 +
          (showDpsCols ? 1 : 0) +
          (showDpsCols && hasBossBonus ? 1 : 0) +
          (showDpsCols && hasRapidFire ? 1 : 0) +
          (hasBlast ? 1 : 0) +
          (hasSlow ? 1 : 0) +
          (hasSplat ? 1 : 0) +
          (hasBlind ? 1 : 0) +
          (hasPop ? 1 : 0) +
          (hasFuse ? 1 : 0) +
          (hasStartsAt ? 1 : 0) +
          (hasPoolSize ? 1 : 0) +
          (hasCharge ? 1 : 0) +
          (hasNozzles ? 1 : 0) +
          (hasDrones ? 1 : 0) +
          (hasCone ? 1 : 0) +
          (hasZombies ? 1 : 0) +
          (hasRollsOn ? 1 : 0) +
          (hasKnock ? 1 : 0);

        sectionsHtml += `
          <div class="detail-section">
            <div class="detail-section-head">
              <div class="detail-section-title">${hasDrones ? "DRONES BY LEVEL" : hasCollapseTable ? "GRAVITY ORBS" : "EVERY LEVEL"}</div>
              <div class="detail-section-note">UNLOCK = COINS IN THE LOBBY</div>
            </div>
            <div class="detail-table-wrap">
              <table class="detail-table">
                <thead>
                  <tr>
                    <th>LVL</th>
                    <th>CASH COST</th>
                    ${hasDrones ? `<th>${ICON_DRONE} DRONES</th>` : ""}
                    <th>DAMAGE</th>
                    <th>${hasDrones ? "FIRES EVERY" : "RELOAD"}</th>
                    ${showDpsCols ? "<th>TOTAL DPS</th>" : ""}
                    ${showDpsCols && hasBossBonus ? "<th>BOSS DPS</th>" : ""}
                    ${showDpsCols && hasRapidFire ? `<th>RAPID FIRE (${rfConfig.duration}s)</th>` : ""}
                    <th>RANGE</th>
                    ${hasBlast ? "<th>BLAST</th>" : ""}
                    ${hasSlow ? "<th>🧊 SLOW</th>" : ""}
                    ${hasSplat ? "<th>🥧 SPLAT</th>" : ""}
                    ${hasBlind ? "<th>😵 BLIND</th>" : ""}
                    ${hasPop ? "<th>🍿 POP</th>" : ""}
                    ${hasFuse ? "<th>⏳ FUSE</th>" : ""}
                    ${hasStartsAt ? `<th>${ICON_DMG_PURPLE} STARTS AT</th>` : ""}
                    ${hasPoolSize ? `<th>${ICON_POOL_SIZE} POOL SIZE</th>` : ""}
                    ${hasCharge ? `<th>${ICON_CHARGE_CYAN} CHARGE</th>` : ""}
                    ${hasNozzles ? `<th>${ICON_NOZZLE} NOZZLES</th>` : ""}
                    ${hasCone ? "<th>🔥 CONE</th>" : ""}
                    ${hasZombies ? "<th>⚡ ZOMBIES</th>" : ""}
                    ${hasRollsOn ? "<th>❄️ ROLLS ON</th>" : ""}
                    ${hasKnock ? "<th>💨 KNOCK</th>" : ""}
                    <th>UNLOCK</th>
                  </tr>
                </thead>
                <tbody>
                  ${levelsWithDps.map(lv => `
                    <tr>
                      <td class="col-lvl">${lv.level}</td>
                      <td>$${lv.cashCost.toLocaleString()}</td>
                      ${hasDrones ? `<td style="color:#f87171; font-weight:800;">${lv.drones}</td>` : ""}
                      <td>${escapeXml(lv.damage)}</td>
                      <td>${escapeXml(lv.reload)}</td>
                      ${showDpsCols ? `<td style="color:#60a5fa;">${formatDps(lv.dps)}</td>` : ""}
                      ${showDpsCols && hasBossBonus ? `<td style="color:#fbbf24;">${formatDps(lv.bossDps)}</td>` : ""}
                      ${showDpsCols && hasRapidFire ? `<td style="color:#fbbf24;" title="${formatDps(lv.rfDps)} DPS × ${rfConfig.duration}s">${formatDps(lv.rfDps)}/s <small style="color:#94a3b8;">(${formatDps(lv.rfBurstDmg)})</small></td>` : ""}
                      <td>${escapeXml(lv.range)}</td>
                      ${hasBlast ? `<td>${escapeXml(lv.blast)}</td>` : ""}
                      ${hasSlow ? `<td style="color:#38bdf8;">🧊 ${escapeXml(lv.slow)}</td>` : ""}
                      ${hasSplat ? `<td>${escapeXml(lv.splat)}</td>` : ""}
                      ${hasBlind ? `<td style="color:#fbbf24;">${escapeXml(lv.blind)}</td>` : ""}
                      ${hasPop ? `<td>${escapeXml(lv.pop)}</td>` : ""}
                      ${hasFuse ? `<td style="color:#fbbf24;">${escapeXml(lv.fuse)}</td>` : ""}
                      ${hasStartsAt ? `<td style="color:#c084fc;">${escapeXml(lv.startsAt)}</td>` : ""}
                      ${hasPoolSize ? `<td style="color:#fb923c;">${escapeXml(lv.poolSize)}</td>` : ""}
                      ${hasCharge ? `<td style="color:#38bdf8;">${escapeXml(lv.charge)}</td>` : ""}
                      ${hasNozzles ? `<td style="color:#fb923c;">${escapeXml(lv.nozzles)}</td>` : ""}
                      ${hasCone ? `<td style="color:#fb923c;">${escapeXml(lv.cone)}</td>` : ""}
                      ${hasZombies ? `<td style="color:#38bdf8; font-weight:800;">${escapeXml(lv.zombies)}</td>` : ""}
                      ${hasRollsOn ? `<td style="color:#38bdf8;">${escapeXml(lv.rollsOn)}</td>` : ""}
                      ${hasKnock ? `<td style="color:#93c5fd;">${escapeXml(lv.knock)}</td>` : ""}
                      <td class="col-unlock">${lv.unlockCoins === 0 ? "FREE" : lv.unlockCoins.toLocaleString()}</td>
                    </tr>
                  `).join("")}
                </tbody>
                <tfoot>
                  <tr class="detail-table-total">
                    <td>TOTAL</td>
                    <td>$${totalMatchCash.toLocaleString()}</td>
                    <td colspan="${totalColSpan}">Coins to Max (Lobby Unlock)</td>
                    <td class="col-unlock-total">${totalUnlockCoins.toLocaleString()}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        `;
      }

      // Generic Extra Table(s) (e.g. Horse Stampede, Unicorn Wishes, Jinx Reels & Modes)
      const allExtraTables = [];
      if (details.extraTable && Array.isArray(details.extraTable.rows) && details.extraTable.rows.length > 0) {
        allExtraTables.push(details.extraTable);
      }
      if (Array.isArray(details.extraTables)) {
        details.extraTables.forEach(t => {
          if (t && Array.isArray(t.rows) && t.rows.length > 0) allExtraTables.push(t);
        });
      }
      allExtraTables.forEach(tbl => {
        sectionsHtml += `
          <div class="detail-section">
            <div class="detail-section-head">
              <div class="detail-section-title">${escapeXml(tbl.title)}</div>
              ${tbl.note ? `<div class="detail-section-note">${escapeXml(tbl.note)}</div>` : ""}
            </div>
            <div class="detail-table-wrap">
              <table class="detail-table">
                <thead>
                  <tr>
                    ${tbl.headers.map(h => `<th>${escapeXml(h)}</th>`).join("")}
                  </tr>
                </thead>
                <tbody>
                  ${tbl.rows.map(r => `
                    <tr>
                      ${r.map((cell, idx) => `<td${idx === 0 ? ' class="col-lvl"' : ''}>${escapeXml(cell)}</td>`).join("")}
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>
          </div>
        `;
      });

      // Pet Every Level Table (when petLevels is present)
      if (petLevels.length > 0) {
        const buffColTitle = details.buffColumnLabel || "BUFF";
        const hasBuff2 = petLevels.some(lv => lv.buff2 !== undefined);
        const buff2ColTitle = details.buff2ColumnLabel || "BUFF 2";
        const hasBuff3 = petLevels.some(lv => lv.buff3 !== undefined);
        const buff3ColTitle = details.buff3ColumnLabel || "BUFF 3";
        const extraCols = 1 + (hasBuff2 ? 1 : 0) + (hasBuff3 ? 1 : 0);
        sectionsHtml += `
          <div class="detail-section">
            <div class="detail-section-head">
              <div class="detail-section-title">EVERY LEVEL</div>
              <div class="detail-section-note">UPGRADE = COINS</div>
            </div>
            <div class="detail-table-wrap">
              <table class="detail-table">
                <thead>
                  <tr>
                    <th>LEVEL</th>
                    <th>${buffColTitle}</th>
                    ${hasBuff2 ? `<th>${buff2ColTitle}</th>` : ""}
                    ${hasBuff3 ? `<th>${buff3ColTitle}</th>` : ""}
                    <th>UPGRADE</th>
                  </tr>
                </thead>
                <tbody>
                  ${petLevels.map(lv => `
                    <tr>
                      <td class="col-lvl">${lv.level}</td>
                      <td style="color:#4ade80;">${escapeXml(lv.buff)}</td>
                      ${hasBuff2 ? `<td style="color:#38bdf8;">${escapeXml(lv.buff2)}</td>` : ""}
                      ${hasBuff3 ? `<td style="color:#c084fc;">${escapeXml(lv.buff3)}</td>` : ""}
                      <td class="col-unlock">${lv.upgradeCoins === 0 ? "—" : lv.upgradeCoins.toLocaleString()}</td>
                    </tr>
                  `).join("")}
                </tbody>
                <tfoot>
                  <tr class="detail-table-total">
                    <td>TOTAL</td>
                    <td colspan="${extraCols}">Coins to Max (Upgrades)</td>
                    <td class="col-unlock-total">${totalUnlockCoins.toLocaleString()}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        `;
      }

      // Barrels & Rapid Fire Cooldown Table (when available)
      if (hasBarrelsTable) {
        sectionsHtml += `
          <div class="detail-section">
            <div class="detail-section-title">BARRELS AND RAPID FIRE BY LEVEL</div>
            <div class="detail-table-wrap">
              <table class="detail-table">
                <thead>
                  <tr>
                    <th>LEVEL</th>
                    <th>BARRELS</th>
                    <th>RAPID FIRE COOLDOWN</th>
                  </tr>
                </thead>
                <tbody>
                  ${levelsWithDps.map(lv => `
                    <tr>
                      <td class="col-lvl">${lv.level}</td>
                      <td>${lv.barrels}</td>
                      <td style="color:#fbbf24;">${escapeXml(lv.rfCooldown)}</td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>
          </div>
        `;
      }

      // Poison by Level Table (when available)
      if (hasPoisonTable) {
        sectionsHtml += `
          <div class="detail-section">
            <div class="detail-section-title">${ICON_POISON} POISON BY LEVEL</div>
            <div class="detail-table-wrap">
              <table class="detail-table">
                <thead>
                  <tr>
                    <th>LVL</th>
                    <th>${ICON_POISON} 1 STACK / SEC</th>
                    <th>SPLASH STACK</th>
                    <th>${ICON_POISON_SPLASH} SPLASH SIZE</th>
                  </tr>
                </thead>
                <tbody>
                  ${levelsWithDps.map(lv => `
                    <tr>
                      <td class="col-lvl">${lv.level}</td>
                      <td style="color:#4ade80;">${escapeXml(lv.poisonStack)}</td>
                      <td>${escapeXml(lv.splashStack)}</td>
                      <td style="color:#86efac;">${escapeXml(lv.splashSize)}</td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>
          </div>
        `;
      }

      // Crows by Level Table (for Scarecrow)
      if (hasCrowsTable) {
        sectionsHtml += `
          <div class="detail-section">
            <div class="detail-section-title">🐦‍⬛ CROWS BY LEVEL</div>
            <div class="detail-table-wrap">
              <table class="detail-table">
                <thead>
                  <tr>
                    <th>LVL</th>
                    <th>CROWS</th>
                    <th>PECK DAMAGE</th>
                    <th>PECK EVERY</th>
                  </tr>
                </thead>
                <tbody>
                  ${levelsWithDps.map(lv => `
                    <tr>
                      <td class="col-lvl">${lv.level}</td>
                      <td style="color:#c084fc; font-weight:800;">${lv.crows}</td>
                      <td style="color:#fbbf24;">${escapeXml(lv.peckDmg)}</td>
                      <td>${escapeXml(lv.peckEvery)}</td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>
          </div>
        `;
      }

      // Collapse Table (for Singularity)
      if (hasCollapseTable) {
        sectionsHtml += `
          <div class="detail-section">
            <div class="detail-section-title">🌀 COLLAPSE</div>
            <div class="detail-table-wrap">
              <table class="detail-table">
                <thead>
                  <tr>
                    <th>LVL</th>
                    <th>BURST</th>
                    <th>EVERY</th>
                    <th>PULL</th>
                    <th>DELETES UNDER</th>
                  </tr>
                </thead>
                <tbody>
                  ${levelsWithDps.map(lv => `
                    <tr>
                      <td class="col-lvl">${lv.level}</td>
                      <td style="color:#f472b6; font-weight:800;">${escapeXml(lv.collapseBurst)}</td>
                      <td>${escapeXml(lv.collapseEvery)}</td>
                      <td style="color:#c084fc;">${escapeXml(lv.collapsePull)}</td>
                      <td style="color:#fbbf24; font-weight:800;">${escapeXml(lv.deletesUnder)}</td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>
          </div>
        `;
      }

      // Where to get it
      if (details.whereToGet && details.whereToGet.length > 0) {
        sectionsHtml += `
          <div class="detail-section">
            <div class="detail-section-title">WHERE TO GET IT</div>
            <div class="detail-kv-list">
              ${details.whereToGet.map(w => `
                <div class="detail-kv-row">
                  <span class="detail-kv-label">${escapeXml(w.source)}</span>
                  <span class="detail-kv-val">${w.chance}</span>
                </div>
              `).join("")}
            </div>
          </div>
        `;
      }
    } else {
      sectionsHtml += `
        <div class="detail-coming-soon">
          📊 Full level breakdown &amp; unlock coin stats for <strong>${escapeXml(item.name)}</strong> haven't been added yet.
        </div>
      `;
    }

    body.innerHTML = `
      <div class="detail-hero">
        ${artHtml}
        <div class="detail-hero-info">
          <h2 class="detail-title" style="color:${tierColor};">${escapeXml(item.name)}</h2>
          <div class="detail-tags">${tagsHtml}</div>
          ${summaryStatsHtml}
        </div>
      </div>
      ${sectionsHtml}
    `;

    modal.classList.add("open");
    document.body.style.overflow = "hidden";
  },

  closeModal() {
    const modal = document.getElementById("indexDetailModal");
    if (modal && modal.classList.contains("open")) {
      modal.classList.remove("open");
      document.body.style.overflow = "";
    }
  },

  render() {
    const container = document.getElementById("indexContainer");
    const countBadge = document.getElementById("indexCountBadge");
    if (!container) return;

    container.innerHTML = "";
    const inv = StorageManager.loadInventory();
    const rawItems = this.getItemsForCategory();
    const filtered = this.searchQuery
      ? rawItems.filter(it =>
          it.name.toLowerCase().includes(this.searchQuery) ||
          (it.role && it.role.toLowerCase().includes(this.searchQuery)) ||
          (it.trait && it.trait.toLowerCase().includes(this.searchQuery))
        )
      : rawItems;

    if (countBadge) {
      if (this.activeCategory === "turrets" || this.activeCategory === "pets") {
        const ownedCount = filtered.filter(it => inv[it.name] && inv[it.name].owned).length;
        countBadge.textContent = `${filtered.length} Total • ${ownedCount} Owned`;
      } else {
        countBadge.textContent = `${filtered.length} Entries`;
      }
    }

    let renderedAny = false;

    // Use Difficulty tiers for Zombies & Bosses (Easy > Hard > Nightmare > Impossible > Crazy > Clans Apocalypse > Harvest Feast),
    // and strict Rarity order for Turrets/Pets
    const isDifficultyCat = this.activeCategory === "zombies" || this.activeCategory === "bosses";
    const tiersToUse = (isDifficultyCat && typeof ZOMBIE_DIFFICULTY_TIERS !== "undefined")
      ? ZOMBIE_DIFFICULTY_TIERS
      : RARITY_TIERS;

    tiersToUse.forEach(tier => {
      const tierItems = filtered.filter(it => it.rarity === tier.key);
      if (tierItems.length === 0) return;
      renderedAny = true;

      const block = document.createElement("div");
      block.className = "inventory-category-block";

      const tierColor = isDifficultyCat
        ? tier.color
        : getAnsiHex(userColors[tier.key] || DEFAULT_COLORS[tier.key] || "37");
      const title = document.createElement("div");
      title.className = "inv-cat-title";
      title.style.color = tierColor;
      title.innerHTML = `<span>${tier.label}</span> <span class="index-tier-count">(${tierItems.length})</span>`;
      block.appendChild(title);

      const grid = document.createElement("div");
      grid.className = "index-grid";

      tierItems.forEach(item => {
        const isPlayable = this.activeCategory === "turrets" || this.activeCategory === "pets";
        const invEntry = isPlayable ? inv[item.name] : null;
        const isOwned = !!(invEntry && invEntry.owned);
        const isEvo = !!(isOwned && item.canEvo && invEntry.lvl > item.max);
        const hasDetails = (typeof INDEX_DETAILS !== "undefined") && !!INDEX_DETAILS[item.detailKey || item.name];

        const card = document.createElement("div");
        card.className = `index-card${isEvo ? ' is-evo' : ''}${isPlayable && isOwned ? ' is-owned' : ''}${hasDetails ? ' has-details' : ''}`;
        card.style.setProperty("--rarity-color", isEvo ? "#a855f7" : tierColor);
        card.style.cursor = "pointer";
        card.onclick = () => this.openModal(item, tier, tierColor, invEntry);

        const thumbHtml = item.img
          ? `<div class="index-thumb"><img src="${item.img}" alt="${escapeXml(item.name)}" onerror="this.style.display='none'"></div>`
          : `<div class="index-thumb index-thumb-emoji"><span>${item.icon || "❓"}</span></div>`;

        const infoBadgeHtml = hasDetails
          ? `<span class="index-info-dot" title="Click for full stats">📊</span>`
          : "";

        let metaHtml = "";
        if (isPlayable) {
          const roleColor = getAnsiHex(userColors[item.role] || "37");
          const evoPill = item.canEvo
            ? `<span class="index-pill index-pill-evo">⚡ EVO</span>`
            : "";
          const statusPill = isEvo
            ? `<span class="index-pill index-pill-owned-evo">EVOLVED</span>`
            : isOwned
            ? `<span class="index-pill index-pill-owned">Lvl ${invEntry.lvl}/${item.max}</span>`
            : `<span class="index-pill index-pill-locked">Max Lvl ${item.max}</span>`;

          metaHtml = `
            <div class="index-meta-row">
              <span class="index-role-tag" style="color:${roleColor};">[${item.role}]</span>
              ${evoPill}
            </div>
            <div class="index-status-row">${statusPill}</div>
          `;
        } else {
          metaHtml = `
            <div class="index-trait">${escapeXml(item.trait || tier.label)}</div>
          `;
        }

        card.innerHTML = `
          ${infoBadgeHtml}
          ${thumbHtml}
          <div class="index-card-name" style="color:${tierColor};">${escapeXml(item.name)}</div>
          ${metaHtml}
        `;
        grid.appendChild(card);
      });

      block.appendChild(grid);
      container.appendChild(block);
    });

    if (!renderedAny) {
      container.innerHTML = `<div class="index-empty">No entries found matching "${escapeXml(this.searchQuery)}".</div>`;
    }
  }
};
