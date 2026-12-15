/* Bộ luật cờ tướng + máy đánh cờ. Tọa độ (cột 1-9, hàng 1-10 tính từ phía Đỏ). Ô i = (hàng-1)*9 + (cột-1). */
(function (root) {
  'use strict';
  var NAME = { K: 'Tướng', A: 'Sĩ', E: 'Tượng', R: 'Xe', H: 'Mã', C: 'Pháo', P: 'Tốt' };
  var VAL = { K: 0, A: 2, E: 2, R: 9, H: 4, C: 4.5, P: 1 };
  var START = 'rR1,1 rH2,1 rE3,1 rA4,1 rK5,1 rA6,1 rE7,1 rH8,1 rR9,1 rC2,3 rC8,3 rP1,4 rP3,4 rP5,4 rP7,4 rP9,4 ' +
    'bR1,10 bH2,10 bE3,10 bA4,10 bK5,10 bA6,10 bE7,10 bH8,10 bR9,10 bC2,8 bC8,8 bP1,7 bP3,7 bP5,7 bP7,7 bP9,7';
  function idx(c, r) { return (r - 1) * 9 + (c - 1); }
  function col(i) { return i % 9 + 1; }
  function row(i) { return Math.floor(i / 9) + 1; }
  function on(c, r) { return c >= 1 && c <= 9 && r >= 1 && r <= 10; }
  function opp(s) { return s === 'r' ? 'b' : 'r'; }
  function inPalace(s, c, r) { return c >= 4 && c <= 6 && (s === 'r' ? r <= 3 : r >= 8); }
  function ownSide(s, r) { return s === 'r' ? r <= 5 : r >= 6; }
  function parse(str) {
    var b = new Array(90).fill(null);
    str.trim().split(/\s+/).forEach(function (t) {
      if (!t) return; var p = t.slice(2).split(','); b[idx(+p[0], +p[1])] = t[0] + t[1];
    });
    return b;
  }
  function serialize(b) {
    var out = [];
    for (var i = 0; i < 90; i++) if (b[i]) out.push(b[i] + col(i) + ',' + row(i));
    return out.join(' ');
  }
  function sqName(i) { return '(' + col(i) + ',' + row(i) + ')'; }

  // Các nước "giả hợp lệ" (chưa xét Tướng mình có bị chiếu).
  function pseudo(b, i) {
    var p = b[i]; if (!p) return [];
    var s = p[0], t = p[1], c = col(i), r = row(i), out = [];
    function add(cc, rr) { if (!on(cc, rr)) return; var j = idx(cc, rr); if (!b[j] || b[j][0] !== s) out.push(j); }
    var k, d;
    if (t === 'K') {
      [[1,0],[-1,0],[0,1],[0,-1]].forEach(function (d) { if (inPalace(s, c + d[0], r + d[1])) add(c + d[0], r + d[1]); });
    } else if (t === 'A') {
      [[1,1],[1,-1],[-1,1],[-1,-1]].forEach(function (d) { if (inPalace(s, c + d[0], r + d[1])) add(c + d[0], r + d[1]); });
    } else if (t === 'E') {
      [[2,2],[2,-2],[-2,2],[-2,-2]].forEach(function (d) {
        var cc = c + d[0], rr = r + d[1];
        if (on(cc, rr) && ownSide(s, rr) && !b[idx(c + d[0] / 2, r + d[1] / 2)]) add(cc, rr);
      });
    } else if (t === 'H') {
      [[[0,1],[[1,2],[-1,2]]],[[0,-1],[[1,-2],[-1,-2]]],[[1,0],[[2,1],[2,-1]]],[[-1,0],[[-2,1],[-2,-1]]]].forEach(function (g) {
        var lc = c + g[0][0], lr = r + g[0][1];
        if (!on(lc, lr) || b[idx(lc, lr)]) return;
        g[1].forEach(function (d) { add(c + d[0], r + d[1]); });
      });
    } else if (t === 'R' || t === 'C') {
      [[1,0],[-1,0],[0,1],[0,-1]].forEach(function (d) {
        var x = c + d[0], y = r + d[1], screen = false;
        while (on(x, y)) {
          var j = idx(x, y);
          if (!screen) {
            if (b[j]) { if (t === 'R') { if (b[j][0] !== s) out.push(j); break; } screen = true; }
            else out.push(j);
          } else if (b[j]) { if (b[j][0] !== s) out.push(j); break; }
          x += d[0]; y += d[1];
        }
      });
    } else if (t === 'P') {
      var f = s === 'r' ? 1 : -1;
      add(c, r + f);
      if (!ownSide(s, r)) { add(c + 1, r); add(c - 1, r); }
    }
    return out;
  }
  function kingIdx(b, s) { var k = s + 'K'; for (var i = 0; i < 90; i++) if (b[i] === k) return i; return -1; }
  // Bên s có đang bị chiếu không (kể cả hai Tướng đối mặt).
  function inCheck(b, s) {
    var k = kingIdx(b, s); if (k < 0) return true;
    var e = opp(s), c = col(k), r = row(k), dirs = [[1,0],[-1,0],[0,1],[0,-1]];
    for (var n = 0; n < 4; n++) {
      var d = dirs[n], x = c + d[0], y = r + d[1], seen = 0;
      while (on(x, y)) {
        var p = b[idx(x, y)];
        if (p) {
          if (seen === 0) {
            if (p === e + 'R') return true;
            if (p === e + 'K' && d[0] === 0) return true;
            if (p === e + 'P') { var f = e === 'r' ? 1 : -1; if ((d[0] === 0 && y === r - f && Math.abs(y - r) === 1) || (d[1] === 0 && Math.abs(x - c) === 1 && !ownSide(e, y))) return true; }
            seen = 1;
          } else { if (p === e + 'C') return true; break; }
        }
        x += d[0]; y += d[1];
      }
    }
    var H = [[1,2],[-1,2],[1,-2],[-1,-2],[2,1],[2,-1],[-2,1],[-2,-1]];
    for (n = 0; n < 8; n++) {
      var hc = c + H[n][0], hr = r + H[n][1];
      if (!on(hc, hr) || b[idx(hc, hr)] !== e + 'H') continue;
      var dc = c - hc, dr = r - hr, leg = Math.abs(dc) === 2 ? idx(hc + dc / 2, hr) : idx(hc, hr + dr / 2);
      if (!b[leg]) return true;
    }
    return false;
  }
  function legalFrom(b, i) {
    var p = b[i]; if (!p) return [];
    var s = p[0], out = [];
    pseudo(b, i).forEach(function (j) {
      var cap = b[j]; b[j] = p; b[i] = null;
      if (!inCheck(b, s)) out.push(j);
      b[i] = p; b[j] = cap;
    });
    return out;
  }
  function legal(b, s) {
    var out = [];
    for (var i = 0; i < 90; i++) if (b[i] && b[i][0] === s) legalFrom(b, i).forEach(function (j) { out.push([i, j]); });
    return out;
  }
  function apply(b, f, t) { var n = b.slice(); n[t] = n[f]; n[f] = null; return n; }
  function givesCheck(b, f, t) { var n = apply(b, f, t); return inCheck(n, opp(b[f][0])); }
  function isMate(b, s) { return inCheck(b, s) && legal(b, s).length === 0; }
  // Những quân đối phương đang chiếu / sẽ ăn được Tướng s.
  function checkers(b, s) {
    var k = kingIdx(b, s), out = [];
    for (var i = 0; i < 90; i++) if (b[i] && b[i][0] !== s && b[i][1] !== 'K' && pseudo(b, i).indexOf(k) >= 0) out.push(i);
    return out;
  }
  function between(b, a, z) {
    var out = [], ca = col(a), ra = row(a), cz = col(z), rz = row(z);
    if (ca === cz) { for (var y = Math.min(ra, rz) + 1; y < Math.max(ra, rz); y++) if (b[idx(ca, y)]) out.push(idx(ca, y)); }
    else if (ra === rz) { for (var x = Math.min(ca, cz) + 1; x < Math.max(ca, cz); x++) if (b[idx(x, ra)]) out.push(idx(x, ra)); }
    return out;
  }
  // Giải thích vì sao một nước đi sai luật. Trả về {ok:true} hoặc {ok:false, code, msg, mark:[ô]}.
  function explain(b, f, t, turn) {
    var p = b[f];
    if (!p) return { ok: false, code: 'empty', msg: 'Chưa chọn quân.', mark: [] };
    if (turn && p[0] !== turn) return { ok: false, code: 'turn', msg: 'Chưa tới lượt bên này.', mark: [] };
    if (b[t] && b[t][0] === p[0]) return { ok: false, code: 'own', msg: 'Không được ăn quân cùng màu.', mark: [t] };
    var s = p[0], k = p[1], dc = col(t) - col(f), dr = row(t) - row(f), adc = Math.abs(dc), adr = Math.abs(dr);
    if (pseudo(b, f).indexOf(t) < 0) {
      if (k === 'K') {
        if (adc + adr !== 1) return { ok: false, code: 'dir', msg: 'Tướng chỉ đi 1 bước ngang hoặc dọc.', mark: [] };
        return { ok: false, code: 'palace', msg: 'Tướng chỉ được đi trong cung (vùng có đường chéo).', mark: [] };
      }
      if (k === 'A') {
        if (!(adc === 1 && adr === 1)) return { ok: false, code: 'dir', msg: 'Sĩ chỉ đi chéo 1 bước.', mark: [] };
        return { ok: false, code: 'palace', msg: 'Sĩ chỉ được đi trong cung.', mark: [] };
      }
      if (k === 'E') {
        if (!(adc === 2 && adr === 2)) return { ok: false, code: 'dir', msg: 'Tượng đi chéo đúng 2 bước (hình chữ điền).', mark: [] };
        if (!ownSide(s, row(t))) return { ok: false, code: 'river', msg: 'Tượng không được qua sông.', mark: [] };
        return { ok: false, code: 'eye', msg: 'Có quân đứng ở mắt Tượng (điểm giữa đường chéo) nên Tượng không đi hướng này được.', mark: [idx(col(f) + dc / 2, row(f) + dr / 2)] };
      }
      if (k === 'H') {
        if (!((adc === 1 && adr === 2) || (adc === 2 && adr === 1))) return { ok: false, code: 'dir', msg: 'Mã đi 1 bước thẳng rồi 1 bước chéo (hình chữ nhật 2 ô).', mark: [] };
        var leg = adc === 2 ? idx(col(f) + dc / 2, row(f)) : idx(col(f), row(f) + dr / 2);
        return { ok: false, code: 'leg', msg: 'Có quân sát bên Mã theo hướng này (chân Mã) nên Mã bị cản.', mark: [leg] };
      }
      if (k === 'R' || k === 'C') {
        if (dc !== 0 && dr !== 0) return { ok: false, code: 'dir', msg: NAME[k] + ' chỉ đi thẳng theo hàng ngang hoặc hàng dọc.', mark: [] };
        var mid = between(b, f, t);
        if (k === 'R' || !b[t]) return { ok: false, code: 'block', msg: NAME[k] + ' không được nhảy qua quân khi không ăn.', mark: mid };
        return { ok: false, code: 'screen', msg: 'Pháo muốn ăn phải nhảy qua đúng 1 quân (ngòi). Ở đây có ' + mid.length + ' quân nằm giữa.', mark: mid };
      }
      if (k === 'P') {
        var fwd = s === 'r' ? 1 : -1;
        if (dr === -fwd && dc === 0) return { ok: false, code: 'back', msg: 'Tốt không bao giờ được đi lùi.', mark: [] };
        if (dr === 0 && adc === 1 && ownSide(s, row(f))) return { ok: false, code: 'sideways', msg: 'Tốt chỉ được đi ngang sau khi đã qua sông.', mark: [] };
        return { ok: false, code: 'dir', msg: 'Tốt chỉ đi 1 bước: tiến thẳng, hoặc sang ngang khi đã qua sông.', mark: [] };
      }
    }
    var n = apply(b, f, t);
    if (inCheck(n, s)) {
      var mk = kingIdx(n, s), ek = kingIdx(n, opp(s));
      if (mk >= 0 && ek >= 0 && col(mk) === col(ek) && between(n, mk, ek).length === 0)
        return { ok: false, code: 'face', msg: 'Nước này làm hai Tướng nhìn thẳng nhau mà không có quân chắn giữa.', mark: [mk, ek] };
      if (inCheck(b, s)) return { ok: false, code: 'check', msg: 'Tướng của bạn đang bị chiếu. Hãy chạy Tướng, ăn quân đang chiếu, hoặc chắn đường chiếu.', mark: checkers(b, s) };
      return { ok: false, code: 'self', msg: 'Nước này để Tướng của bạn bị ăn (quân này đang che cho Tướng, gọi là bị ghim).', mark: checkers(n, s) };
    }
    return { ok: true };
  }

  // ---------- Ván cờ: lượt, kết thúc, hòa 60 hồi, lặp thế cờ ----------
  function key(b, turn) { return b.map(function (x) { return x || '.'; }).join('') + turn; }
  function newGame(pos, turn) {
    var b = parse(pos || START), t = turn || 'r';
    return { board: b, turn: t, moves: [], keys: [key(b, t)], noCap: 0, result: null };
  }
  // Áp nước đi vào ván, trả về kết quả (nếu ván kết thúc).
  function play(g, f, t) {
    var p = g.board[f], cap = g.board[t];
    g.board = apply(g.board, f, t);
    var mover = g.turn; g.turn = opp(mover);
    var chk = inCheck(g.board, g.turn);
    g.noCap = cap ? 0 : g.noCap + 1;
    g.moves.push({ f: f, t: t, p: p, cap: cap || null, chk: chk });
    var k = key(g.board, g.turn); g.keys.push(k);
    g.result = judge(g);
    return g.result;
  }
  function undo(g) {
    var m = g.moves.pop(); if (!m) return;
    g.keys.pop(); g.board[m.f] = m.p; g.board[m.t] = m.cap; g.turn = m.p[0];
    var n = 0; for (var i = g.moves.length - 1; i >= 0 && !g.moves[i].cap; i--) n++; g.noCap = n;
    g.result = null;
  }
  function judge(g) {
    if (legal(g.board, g.turn).length === 0) {
      var w = opp(g.turn);
      return { winner: w, reason: inCheck(g.board, g.turn) ? 'mate' : 'stalemate' };
    }
    var last = g.keys[g.keys.length - 1], hits = [];
    for (var i = 0; i < g.keys.length; i++) if (g.keys[i] === last) hits.push(i);
    if (hits.length >= 3) {
      var from = hits[0], span = g.moves.slice(from), allChk = { r: true, b: true }, any = { r: false, b: false };
      span.forEach(function (m) { var s = m.p[0]; any[s] = true; if (!m.chk) allChk[s] = false; });
      var rc = any.r && allChk.r, bc = any.b && allChk.b;
      if (rc && !bc) return { winner: 'b', reason: 'perpetual' };
      if (bc && !rc) return { winner: 'r', reason: 'perpetual' };
      return { winner: null, reason: 'repetition' };
    }
    if (g.noCap >= 120) return { winner: null, reason: 'sixty' };
    return null;
  }
  // Cảnh báo đuổi mãi (chỉ nhắc, không xử thua): cùng 1 quân đe dọa ăn cùng 1 quân đối phương 3 nước liền.
  function chaseWarning(g) {
    var mv = g.moves; if (mv.length < 5) return null;
    var tgts = [];
    for (var n = 0; n < 3; n++) {
      var m = mv[mv.length - 1 - 2 * n]; if (!m || m.chk || m.cap) return null;
      tgts.push(m);
    }
    var s = tgts[0].p[0], b = g.board, last = tgts[0], att = pseudo(b, last.t).filter(function (j) { return b[j] && b[j][0] !== s && b[j][1] !== 'K'; });
    if (!att.length) return null;
    var victim = b[att[0]];
    var same = tgts.every(function (m) { return m.p === last.p; });
    return same ? { piece: last.p, victim: victim } : null;
  }

  // ---------- Máy đánh cờ ----------
  var PV = { K: 0, A: 200, E: 200, R: 900, H: 400, C: 450, P: 100 };
  function evalSide(b, s) {
    var sc = 0;
    for (var i = 0; i < 90; i++) {
      var p = b[i]; if (!p) continue;
      var v = PV[p[1]], c = col(i), r = row(i), adv = p[0] === 'r' ? r : 11 - r;
      if (p[1] === 'P') { if (adv >= 6) v += 100 + (adv <= 9 ? 20 * (5 - Math.abs(c - 5)) / 4 : 0) + (adv >= 7 && adv <= 9 ? 30 : 0); }
      else if (p[1] === 'H') v += 12 * (4 - Math.abs(c - 5)) / 4 + (adv >= 4 && adv <= 8 ? 20 : 0);
      else if (p[1] === 'R') v += (adv >= 6 ? 20 : 0);
      else if (p[1] === 'C') v += (c === 5 ? 15 : 0);
      sc += p[0] === s ? v : -v;
    }
    return sc;
  }
  var MATE = 100000;
  function orderMoves(b, ms) {
    return ms.map(function (m) { var cap = b[m[1]]; return { m: m, k: cap ? PV[cap[1]] * 10 - PV[b[m[0]][1]] / 10 + 1 : 0 }; })
      .sort(function (x, y) { return y.k - x.k; }).map(function (x) { return x.m; });
  }
  function Search(limitMs) { this.deadline = limitMs ? Date.now() + limitMs : Infinity; this.nodes = 0; this.stop = false; }
  Search.prototype.qs = function (b, s, alpha, beta, d) {
    var stand = evalSide(b, s);
    if (stand >= beta) return stand; if (stand > alpha) alpha = stand;
    if (d <= 0) return stand;
    var ms = legal(b, s).filter(function (m) { return b[m[1]]; });
    ms = orderMoves(b, ms);
    for (var i = 0; i < ms.length; i++) {
      var f = ms[i][0], t = ms[i][1], p = b[f], cap = b[t]; b[t] = p; b[f] = null;
      var v = -this.qs(b, opp(s), -beta, -alpha, d - 1);
      b[f] = p; b[t] = cap;
      if (v >= beta) return v; if (v > alpha) alpha = v;
    }
    return alpha;
  };
  Search.prototype.nega = function (b, s, depth, alpha, beta, ply, quiet) {
    if ((++this.nodes & 1023) === 0 && Date.now() > this.deadline) this.stop = true;
    if (this.stop) return 0;
    var ms = legal(b, s);
    if (!ms.length) return -MATE + ply;
    if (depth <= 0) return quiet ? this.qs(b, s, alpha, beta, 4) : evalSide(b, s);
    ms = orderMoves(b, ms);
    var best = -Infinity;
    for (var i = 0; i < ms.length; i++) {
      var f = ms[i][0], t = ms[i][1], p = b[f], cap = b[t]; b[t] = p; b[f] = null;
      var v = -this.nega(b, opp(s), depth - 1, -beta, -alpha, ply + 1, quiet);
      b[f] = p; b[t] = cap;
      if (this.stop) return best === -Infinity ? 0 : best;
      if (v > best) best = v; if (v > alpha) alpha = v; if (alpha >= beta) break;
    }
    return best;
  };
  // Trả về danh sách nước gốc kèm điểm, xếp từ tốt nhất.
  function rootScores(b, s, depth, quiet, limitMs) {
    var S = new Search(limitMs), ms = orderMoves(b, legal(b, s)), res = [];
    for (var i = 0; i < ms.length; i++) {
      var f = ms[i][0], t = ms[i][1], p = b[f], cap = b[t]; b[t] = p; b[f] = null;
      var v = -S.nega(b, opp(s), depth - 1, -Infinity, Infinity, 1, quiet);
      b[f] = p; b[t] = cap;
      if (S.stop) return null;
      res.push({ m: ms[i], v: v });
    }
    res.sort(function (x, y) { return y.v - x.v; });
    return res;
  }
  function rnd(a) { return a[Math.floor(Math.random() * a.length)]; }
  function chooseMove(b, s, level) {
    var ms = legal(b, s); if (!ms.length) return null;
    var caps = ms.filter(function (m) { return b[m[1]]; });
    if (level <= 1) { if (caps.length && Math.random() < 0.5) return rnd(caps); return rnd(ms); }
    if (level === 2) {
      var mates = ms.filter(function (m) { return isMate(apply(b, m[0], m[1]), opp(s)); });
      if (mates.length) return mates[0];
      if (caps.length) { var top = Math.max.apply(null, caps.map(function (m) { return PV[b[m[1]][1]]; })); return rnd(caps.filter(function (m) { return PV[b[m[1]][1]] === top; })); }
      return rnd(ms);
    }
    var w = b.slice();
    if (level === 3) {
      var r3 = rootScores(w, s, 2, false);
      if (r3.length > 1 && Math.random() < 0.1 && r3[0].v < MATE / 2 && r3[1].v > -MATE / 2) return r3[1].m;
      return pickBest(r3);
    }
    if (level === 4) return deepen(w, s, 4, 4, 0, 8000);
    return deepen(w, s, 4, 6, 4000, 8000);
  }
  // Tìm sâu dần: luôn xong độ sâu minD (trừ khi quá hardMs), rồi thử sâu thêm tới maxD trong softMs.
  function rootBest(b, s, depth, order, limitMs) {
    var S = new Search(limitMs), alpha = -Infinity, best = null;
    for (var i = 0; i < order.length; i++) {
      var f = order[i][0], t = order[i][1], p = b[f], cap = b[t]; b[t] = p; b[f] = null;
      var v = -S.nega(b, opp(s), depth - 1, -Infinity, -alpha, 1, true);
      b[f] = p; b[t] = cap;
      if (S.stop) return null;
      if (v > alpha) { alpha = v; best = order[i]; }
    }
    return { m: best, v: alpha };
  }
  function deepen(b, s, minD, maxD, softMs, hardMs) {
    var start = Date.now(), order = orderMoves(b, legal(b, s).sort(function () { return Math.random() - 0.5; })), res = null;
    for (var d = 1; d <= maxD; d++) {
      var budget = d <= minD ? hardMs - (Date.now() - start) : softMs - (Date.now() - start);
      if (budget <= 30) break;
      var r = rootBest(b, s, d, order, budget); if (!r) break; res = r;
      order = [r.m].concat(order.filter(function (m) { return m !== r.m; }));
      if (r.v > MATE / 2) break;
    }
    return (res || { m: order[0] }).m;
  }
  function pickBest(r) { var top = r[0].v; return rnd(r.filter(function (x) { return x.v === top; })).m; }
  function hint(b, s) {
    var r = rootScores(b.slice(), s, 3, true, 2500) || rootScores(b.slice(), s, 2, true);
    var m = r[0].m, n = apply(b, m[0], m[1]), why;
    if (isMate(n, opp(s))) why = 'Nước này chiếu bí!';
    else if (b[m[1]]) why = 'Ăn ' + NAME[b[m[1]][1]] + (attackedBy(n, m[1], opp(s)) ? '.' : ' mà không bị ăn lại.');
    else if (inCheck(n, opp(s))) why = 'Chiếu Tướng đối phương.';
    else if (threatened(b, m[0], s) && !attackedBy(n, m[1], opp(s))) why = 'Đưa ' + NAME[b[m[0]][1]] + ' ra khỏi chỗ đang bị đe dọa.';
    else why = 'Nước tốt nhất máy tìm được ở thế này.';
    return { m: m, why: why };
  }
  function attackedBy(b, sq, s) { for (var i = 0; i < 90; i++) if (b[i] && b[i][0] === s && legalFrom(b, i).indexOf(sq) >= 0) return true; return false; }
  function threatened(b, sq, s) { return attackedBy(b, sq, opp(s)); }

  var API = { NAME: NAME, VAL: VAL, START: START, idx: idx, col: col, row: row, opp: opp, parse: parse, serialize: serialize,
    sqName: sqName, pseudo: pseudo, inCheck: inCheck, legal: legal, legalFrom: legalFrom, apply: apply, givesCheck: givesCheck,
    isMate: isMate, explain: explain, newGame: newGame, play: play, undo: undo, judge: judge, chaseWarning: chaseWarning,
    chooseMove: chooseMove, hint: hint, attackedBy: attackedBy, kingIdx: kingIdx, checkers: checkers, ownSide: ownSide };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.XQ = API;
})(this);
