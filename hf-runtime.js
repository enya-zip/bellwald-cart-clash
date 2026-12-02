"use strict";
(() => {
  var __defProp = Object.defineProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };

  // app/pages/web-shim.js
  var NativeRequest = globalThis.Request;
  var NativeResponse = globalThis.Response;
  function copyHeaders(target, source) {
    if (!source) return;
    new Headers(source).forEach((value, key) => target.set(key, value));
  }
  var Request = class _Request extends NativeRequest {
    constructor(input, init) {
      let bodyInit;
      let method;
      const headers = new Headers();
      if (input instanceof _Request) {
        copyHeaders(headers, input._h);
        bodyInit = input._body;
        method = input.method;
      } else if (input instanceof NativeRequest) {
        copyHeaders(headers, input.headers);
        method = input.method;
      }
      if (init instanceof _Request) {
        init = { method: init.method, body: init._body, headers: init._h };
      }
      if (init) {
        if (init.headers !== void 0) {
          const fresh = new Headers();
          copyHeaders(fresh, init.headers);
          headers.forEach((_, key) => headers.delete(key));
          fresh.forEach((value, key) => headers.set(key, value));
        }
        if (init.method !== void 0) method = init.method;
        if (init.body !== void 0) bodyInit = init.body;
      }
      const url = typeof input === "string" || input instanceof URL ? String(input) : input.url;
      const m = String(method || "GET").toUpperCase();
      super(url, { method: m, body: m === "GET" || m === "HEAD" ? void 0 : bodyInit });
      this._h = headers;
      this._body = m === "GET" || m === "HEAD" ? void 0 : bodyInit;
    }
    get headers() {
      return this._h;
    }
    clone() {
      return new _Request(this);
    }
  };
  var Response = class _Response extends NativeResponse {
    constructor(body, init = {}) {
      const upgrade = init && init.status === 101;
      super(upgrade ? null : body, upgrade ? { status: 200 } : init);
      this.webSocket = init && init.webSocket || null;
      if (upgrade) Object.defineProperty(this, "status", { value: 101 });
    }
    static json(data, init = {}) {
      const headers = new Headers(init.headers);
      if (!headers.has("content-type")) headers.set("content-type", "application/json");
      return new _Response(JSON.stringify(data), { ...init, headers });
    }
  };
  var SocketEnd = class {
    constructor() {
      this.readyState = 1;
      this.peer = null;
      this.listeners = {};
      this._att = null;
      this.onDeliver = null;
      this.onPeerClose = null;
    }
    accept() {
    }
    addEventListener(type, fn) {
      var _a;
      ((_a = this.listeners)[type] || (_a[type] = [])).push(fn);
    }
    removeEventListener(type, fn) {
      this.listeners[type] = (this.listeners[type] || []).filter((f) => f !== fn);
    }
    dispatch(type, event) {
      for (const fn of this.listeners[type] || []) {
        try {
          fn(event);
        } catch (err) {
          console.error(err);
        }
      }
    }
    send(data) {
      if (this.readyState !== 1) throw new Error("WebSocket is closed");
      const peer = this.peer;
      setTimeout(() => {
        if (peer.readyState !== 1) return;
        if (peer.onDeliver) peer.onDeliver(data);
        else peer.dispatch("message", { type: "message", data });
      }, 0);
    }
    close(code = 1e3, reason = "") {
      if (this.readyState === 3) return;
      this.readyState = 3;
      const peer = this.peer;
      if (peer && peer.readyState !== 3) {
        peer.readyState = 3;
        setTimeout(() => {
          if (peer.onPeerClose) peer.onPeerClose(code, reason);
          else peer.dispatch("close", { type: "close", code, reason, wasClean: true });
        }, 0);
      }
    }
    serializeAttachment(value) {
      this._att = value === void 0 ? null : JSON.parse(JSON.stringify(value));
    }
    deserializeAttachment() {
      return this._att === null ? null : JSON.parse(JSON.stringify(this._att));
    }
  };
  var WebSocketPair = class {
    constructor() {
      const a = new SocketEnd();
      const b = new SocketEnd();
      a.peer = b;
      b.peer = a;
      this[0] = a;
      this[1] = b;
    }
  };
  var WebSocketRequestResponsePair = class {
    constructor(request, response) {
      this.request = request;
      this.response = response;
    }
  };

  // app/src/worker.ts
  var worker_exports = {};
  __export(worker_exports, {
    Room: () => Room,
    default: () => worker_default
  });

  // app/pages/cf-shim.js
  var DurableObject = class {
    constructor(ctx, env) {
      this.ctx = ctx;
      this.env = env;
    }
  };

  // app/src/logic.js
  var meta = { game: "Bellwald Cart Clash", minPlayers: 1, maxPlayers: 1 };
  var lanes = [-0.64, 0.12, 0.62, -0.18, 0.72, -0.72, 0.32, -0.42];
  function objects() {
    const a = [];
    for (let i = 0; i < 82; i++) {
      const kind = ["coin", "rock", "coin", "ramp", "coin", "gate", "rock", "coin"][i % 8];
      a.push({ id: i, z: 100 + i * 36, x: lanes[(i * 3 + 2) % 8], kind });
    }
    return a;
  }
  function setup(players) {
    return { players: [...players], phase: "ready", mode: "race", distance: 0, x: 0, speed: 0, steer: 0, vx: 0, time: 90, elapsed: 0, tick: 0, hearts: 3, energy: 20, boost: 0, jump: 0, invincible: 0, score: 0, coins: 0, drifts: 0, shortcuts: 0, hits: 0, cursor: 0, goal: 3e3, objects: objects(), event: "", eventId: 0 };
  }
  function validateAction(s, id, a) {
    if (!s.players.includes(id)) return { ok: false, error: "player" };
    if (!a || typeof a !== "object") return { ok: false, error: "action" };
    if (a.type === "start" && s.phase === "ready" && (a.mode === "race" || a.mode === "training")) return { ok: true };
    if (a.type === "pause" && s.phase === "running") return { ok: true };
    if (a.type === "resume" && s.phase === "paused") return { ok: true };
    if (a.type === "tick" && s.phase === "running" && Number.isFinite(a.steer) && Math.abs(a.steer) <= 1 && typeof a.turbo === "boolean") return { ok: true };
    return { ok: false, error: "state" };
  }
  function applyAction(s, id, a) {
    if (!validateAction(s, id, a).ok) return s;
    if (a.type === "start") return { ...s, phase: "running", mode: a.mode, goal: a.mode === "training" ? 800 : 3e3, time: a.mode === "training" ? 35 : 90, speed: 8 };
    if (a.type === "pause") return { ...s, phase: "paused" };
    if (a.type === "resume") return { ...s, phase: "running" };
    const dt = 1 / 60, n = { ...s, event: "", tick: s.tick + 1, elapsed: s.elapsed + dt, time: Math.max(0, s.time - dt), boost: Math.max(0, s.boost - dt), jump: Math.max(0, s.jump - dt), invincible: Math.max(0, s.invincible - dt) };
    function event(name) {
      n.event = name;
      n.eventId++;
    }
    if (a.turbo && n.energy >= 55 && n.boost === 0) {
      n.boost = 2.8;
      n.energy -= 55;
      event("boost");
    }
    const curve = Math.cos(s.distance / 180) * 0.1 + Math.cos(s.distance / 65) * 0.077;
    n.steer = (s.steer || 0) + (a.steer - (s.steer || 0)) * (1 - Math.exp(-14 * dt));
    const lateralTarget = n.steer * 1.45 * (0.65 + 0.35 * Math.min(1, s.speed / 38));
    n.vx = (s.vx || 0) + (lateralTarget - (s.vx || 0)) * (1 - Math.exp(-12 * dt));
    n.x = Math.max(-1.35, Math.min(1.35, s.x + n.vx * dt - curve * s.speed * 0.012 * dt));
    const off = Math.abs(n.x) > 1.06;
    const target = off ? 17 : n.boost > 0 ? 52 : 35 + Math.min(s.elapsed / 20, 3);
    n.speed = s.speed + (target - s.speed) * Math.min(1, dt * 3.2);
    n.distance = Math.min(n.goal, s.distance + n.speed * dt);
    const drifting = Math.abs(n.steer) > 0.22 && !off && n.speed > 25;
    if (drifting) {
      n.energy = Math.min(100, n.energy + 19 * dt);
      n.drifts += dt;
      n.score += 14 * dt;
    } else n.energy = Math.min(100, n.energy + 1.8 * dt);
    n.score += n.speed * dt * 0.45;
    while (n.cursor < n.objects.length && n.objects[n.cursor].z <= n.distance) {
      const o = n.objects[n.cursor++];
      const near = Math.abs(n.x - o.x);
      if (o.kind === "coin" && near < 0.31) {
        n.coins++;
        n.score += 100;
        n.energy = Math.min(100, n.energy + 8);
        event("coin");
      }
      if (o.kind === "ramp" && near < 0.38) {
        n.jump = 1.05;
        n.score += 160;
        n.energy = Math.min(100, n.energy + 12);
        event("jump");
      }
      if (o.kind === "gate" && near < 0.4) {
        n.shortcuts++;
        n.score += 250;
        n.energy = Math.min(100, n.energy + 18);
        event("shortcut");
      }
      if (o.kind === "rock" && near < 0.31 && n.jump <= 0 && n.invincible <= 0) {
        n.hearts -= n.mode === "training" ? 0 : 1;
        n.hits++;
        n.speed = 12;
        n.invincible = 1.65;
        n.energy = Math.max(0, n.energy - 8);
        event("hit");
      }
    }
    if (n.distance >= n.goal) {
      n.phase = "won";
      n.score = Math.round(n.score + n.time * 45 + n.hearts * 120);
      event("finish");
    } else if (n.hearts <= 0 || n.time <= 0) {
      n.phase = "lost";
      n.score = Math.round(n.score);
      event("finish");
    }
    return n;
  }
  function isGameOver(s) {
    return s.phase === "won" || s.phase === "lost" ? { over: true, winner: s.phase === "won" ? s.players[0] : null } : { over: false };
  }
  function viewFor(s, id) {
    return { ...s, yourGame: s.players.includes(id) };
  }

  // app/src/protocol.ts
  var MAX_FRAME_BYTES = 16 * 1024;
  var MAX_PLAYER_ID = 64;
  var MAX_ACTION_BYTES = 4 * 1024;
  function isRecord(v) {
    return typeof v === "object" && v !== null && !Array.isArray(v);
  }
  function parseClientMessage(raw) {
    if (typeof raw !== "string") return { ok: false, error: "expected a text frame" };
    if (new TextEncoder().encode(raw).byteLength > MAX_FRAME_BYTES) {
      return { ok: false, error: "message too large" };
    }
    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch {
      return { ok: false, error: "invalid json" };
    }
    if (!isRecord(parsed)) return { ok: false, error: "expected a json object" };
    switch (parsed.type) {
      case "join": {
        const rawId = parsed.playerId;
        if (typeof rawId !== "string" && typeof rawId !== "number") {
          return { ok: false, error: "playerId required" };
        }
        const playerId = String(rawId).slice(0, MAX_PLAYER_ID);
        if (!playerId) return { ok: false, error: "playerId required" };
        return { ok: true, msg: { type: "join", playerId } };
      }
      case "action": {
        if (!("action" in parsed)) return { ok: false, error: "action required" };
        let size;
        try {
          size = new TextEncoder().encode(JSON.stringify(parsed.action) ?? "").byteLength;
        } catch {
          return { ok: false, error: "action is not serializable" };
        }
        if (size > MAX_ACTION_BYTES) return { ok: false, error: "action too large" };
        return { ok: true, msg: { type: "action", action: parsed.action } };
      }
      case "reset":
        return { ok: true, msg: { type: "reset" } };
      default:
        return { ok: false, error: `unknown message type: ${String(parsed.type)}` };
    }
  }

  // app/src/room.ts
  function freshGame() {
    return { status: "waiting", seats: [], state: null, result: null };
  }
  function resolveMeta(raw) {
    const meta2 = raw ?? {};
    const players = Array.isArray(meta2.players) ? meta2.players : [];
    const seats = (value, fallback) => Number.isInteger(value) && value >= 1 ? value : fallback;
    const minPlayers = seats(meta2.minPlayers, seats(players[0], 1));
    const maxPlayers = seats(meta2.maxPlayers, seats(players[1], minPlayers));
    const named = [meta2.game, meta2.name, meta2.title].find(
      (value) => typeof value === "string" && value.trim().length > 0
    );
    return {
      game: named ?? "Game",
      minPlayers,
      // A declared max below the min would wedge the room the same way.
      maxPlayers: Math.max(minPlayers, maxPlayers)
    };
  }
  var META = resolveMeta(meta);
  var PING = "__ping";
  var PONG = "__pong";
  var Room = class extends DurableObject {
    constructor(ctx, env) {
      super(ctx, env);
      ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair(PING, PONG));
    }
    // ── persistence ────────────────────────────────────────────────────────
    async load() {
      const [game, conns] = await Promise.all([
        this.ctx.storage.get("game"),
        this.ctx.storage.get("conns")
      ]);
      return { game: game ?? freshGame(), conns: conns ?? {} };
    }
    async save(game, conns) {
      await this.ctx.storage.put({ game, conns });
    }
    // ── protocol helpers ───────────────────────────────────────────────────
    /** Everyone's view of the room. Each player sees only `viewFor(state, them)`. */
    broadcast(game, conns) {
      const connected = Object.keys(conns).length;
      return Object.entries(conns).map(([connId, playerId]) => ({
        to: connId,
        data: {
          type: "state",
          status: game.status,
          seats: game.seats,
          you: playerId,
          connected,
          serverNow: Date.now(),
          view: game.state ? viewFor(game.state, playerId) : null,
          result: game.result,
          meta: META
        }
      }));
    }
    error(connId, error) {
      return [{ to: connId, data: { type: "error", error } }];
    }
    // ── connection lifecycle ───────────────────────────────────────────────
    /**
     * The only entry point: a WebSocket upgrade routed here by the Worker
     * (`/ws/<room>`). Anything else is a routing bug in the Worker, not a client
     * error, so it fails loudly rather than quietly serving something.
     */
    async fetch(request) {
      const path = new URL(request.url).pathname;
      if (path === "/internal/board") {
        const records = await this.ctx.storage.get("board-v2") ?? [];
        if (request.method === "GET") return Response.json({ season: "Cart Clash \xB7 2026", records: records.map(({ id, ...r }) => r) }, { headers: { "Cache-Control": "no-store" } });
        if (request.method === "POST") {
          const entry = await request.json();
          const rateKey = request.headers.get("X-Rate-Key") || entry.id;
          const bucketKey = "rate:" + rateKey;
          const now = Date.now();
          const recent = (await this.ctx.storage.get(bucketKey) ?? []).filter((t) => now - t < 36e5);
          if (recent.length >= 20) return Response.json({ error: "Zu viele Eintr\xE4ge. Bitte sp\xE4ter erneut versuchen." }, { status: 429 });
          await this.ctx.storage.put(bucketKey, [...recent, now]);
          const old = records.find((r) => r.id === entry.id);
          const next = old && (old.score > entry.score || old.score === entry.score && old.floors <= entry.floors) ? records : [...records.filter((r) => r.id !== entry.id), entry].sort((a, b) => b.score - a.score || a.floors - b.floors || a.date - b.date).slice(0, 100);
          await this.ctx.storage.put("board-v2", next);
          return Response.json({ ok: true, rank: next.findIndex((r) => r.id === entry.id) + 1 });
        }
        return new Response("method not allowed", { status: 405 });
      }
      if (path === "/start-run") {
        const body = await request.json();
        if (!body || typeof body.playerId !== "string" || !/^[a-f0-9-]{36}$/.test(body.playerId) || body.mode !== "race") return Response.json({ error: "Ung\xFCltiger Rennen." }, { status: 400 });
        const day = Number(new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Zurich", year: "numeric", month: "2-digit", day: "2-digit" }).format(/* @__PURE__ */ new Date()).replaceAll("-", ""));
        const run = { token: crypto.randomUUID(), playerId: body.playerId, mode: body.mode, day, startedAt: Date.now() };
        await this.ctx.storage.put("race-v2", run);
        return Response.json({ ok: true, token: run.token, day });
      }
      if (path === "/submit") {
        const raw = await request.text();
        if (raw.length > 24e4) return Response.json({ error: "Fahrtprotokoll zu lang." }, { status: 413 });
        let body;
        try {
          body = JSON.parse(raw);
        } catch {
          return Response.json({ error: "Ung\xFCltiges Fahrtprotokoll." }, { status: 400 });
        }
        const run = await this.ctx.storage.get("race-v2");
        if (!run || body.playerId !== run.playerId || body.token !== run.token) return Response.json({ error: "Starte einen neuen Rennen." }, { status: 400 });
        const name = (typeof body.name === "string" ? body.name : "").trim().replace(/[<>\x00-\x1f]/g, "").slice(0, 20);
        if (name.length < 2) return Response.json({ error: "Bitte mindestens zwei Zeichen eingeben." }, { status: 400 });
        if (!Array.isArray(body.frames) || !body.frames.length || body.frames.length > 5401) return Response.json({ error: "Fahrtprotokoll fehlt." }, { status: 400 });
        const previous = await this.ctx.storage.get("submitted-v2");
        if (previous === run.token) return Response.json({ ok: true, alreadySaved: true });
        let state = applyAction(setup([run.playerId]), run.playerId, { type: "start", mode: "race" });
        let ticks = 0;
        for (const segment of body.frames) {
          if (!Array.isArray(segment) || segment.length !== 3 || !segment.every(Number.isFinite) || !Number.isInteger(segment[0]) || segment[0] < 1 || segment[0] > 600) return Response.json({ error: "Ung\xFCltiger Fahrtverlauf." }, { status: 400 });
          ticks += segment[0];
          if (ticks > 5401) return Response.json({ error: "Rennen zu lang." }, { status: 400 });
          if (Math.abs(segment[1]) > 1e3 || !Number.isInteger(segment[1]) || ![0, 1].includes(segment[2])) return Response.json({ error: "Ung\xFCltige Lenkung." }, { status: 400 });
          const action = { type: "tick", steer: segment[1] / 1e3, turbo: segment[2] === 1 };
          for (let i = 0; i < segment[0]; i++) {
            if (!validateAction(state, run.playerId, action).ok) return Response.json({ error: "Fahrtverlauf konnte nicht best\xE4tigt werden." }, { status: 400 });
            state = applyAction(state, run.playerId, action);
          }
        }
        const flight = state;
        if (!isGameOver(state).over || ticks / 60 > (Date.now() - run.startedAt) / 1e3 + 2 || flight.score < 0 || flight.score > 3e4) return Response.json({ error: "Beende den Rennen regul\xE4r." }, { status: 400 });
        const last = await this.ctx.storage.get("submit-at");
        if (last && Date.now() - last < 5e3) return Response.json({ error: "Bitte kurz warten und nochmals versuchen." }, { status: 429 });
        const key = "__board_v2_bell" + (request.headers.get("X-Game-QA") === "1" ? "_qa" : "");
        const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(request.headers.get("X-Game-IP") || run.playerId));
        const rateKey = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
        const response = await this.env.ROOMS.get(this.env.ROOMS.idFromName(key)).fetch(new Request("https://internal/internal/board", { method: "POST", headers: { "X-Rate-Key": rateKey }, body: JSON.stringify({ id: run.playerId, name, score: flight.score, date: Date.now(), floors: ticks }) }));
        if (response.status === 429) return response;
        if (!response.ok) return Response.json({ error: "Speichern fehlgeschlagen. Bitte erneut versuchen." }, { status: 503 });
        await this.ctx.storage.put({ "submitted-v2": run.token, "submit-at": Date.now() });
        return response;
      }
      if (request.headers.get("Upgrade") !== "websocket") {
        return new Response("expected a websocket upgrade", { status: 426 });
      }
      const pair = new WebSocketPair();
      const server = pair[1];
      this.ctx.acceptWebSocket(server);
      const connId = crypto.randomUUID().slice(0, 8);
      server.serializeAttachment({ connId });
      return new Response(null, { status: 101, webSocket: pair[0] });
    }
    connIdOf(ws) {
      const att = ws.deserializeAttachment();
      return att?.connId;
    }
    async webSocketMessage(ws, raw) {
      const connId = this.connIdOf(ws);
      if (!connId) return;
      try {
        await this.dispatch(await this.onMessage(connId, raw));
      } catch (err) {
        console.error("room message failed:", err instanceof Error ? err.stack : String(err));
        try {
          ws.send(JSON.stringify({ type: "error", error: "server error" }));
        } catch {
        }
      }
    }
    async webSocketClose(ws) {
      const connId = this.connIdOf(ws);
      if (!connId) return;
      const { game, conns } = await this.load();
      if (conns[connId] === void 0) return;
      const departing = conns[connId];
      delete conns[connId];
      const current = game.state;
      if (current?.phase === "active" && current.owner === departing && !Object.values(conns).includes(departing)) {
        const pause = { type: "pause", seq: current.seq, now: Date.now() };
        if (validateAction(game.state, departing, pause).ok) game.state = applyAction(game.state, departing, pause);
        await this.ctx.storage.deleteAlarm();
      }
      await this.save(game, conns);
      await this.dispatch(this.broadcast(game, conns));
    }
    async webSocketError(ws) {
      await this.webSocketClose(ws);
    }
    /**
     * Timer tick, requested by a handler returning `wakeIn`. The turn-based kernel
     * never schedules one; real-time games (countdowns, tick loops) do.
     */
    async alarm() {
      try {
        await this.dispatch(await this.onWake());
      } catch (err) {
        console.error("room alarm failed:", err instanceof Error ? err.stack : String(err));
      }
    }
    // ── game semantics (the previous engine's kernel, behaviour preserved) ──
    async onMessage(connId, raw) {
      const parsed = parseClientMessage(raw);
      if (!parsed.ok) return this.error(connId, parsed.error);
      const msg = parsed.msg;
      const { game, conns } = await this.load();
      if (msg.type === "join") {
        conns[connId] = msg.playerId;
        if (!game.seats.includes(msg.playerId) && game.seats.length < META.maxPlayers) {
          game.seats.push(msg.playerId);
        }
        if (game.status === "waiting" && game.seats.length >= META.minPlayers) {
          game.state = setup(game.seats);
          game.status = "playing";
        }
        await this.save(game, conns);
        return this.broadcast(game, conns);
      }
      const playerId = conns[connId];
      if (!playerId) return this.error(connId, "join first");
      if (msg.type === "action") {
        if (game.status !== "playing") return this.error(connId, "game is not in progress");
        if (!game.seats.includes(playerId)) return this.error(connId, "spectators cannot act");
        const input = msg.action;
        const receivedAt = Date.now();
        const timedAction = { ...input, now: receivedAt };
        const verdict = validateAction(game.state, playerId, timedAction);
        if (!verdict.ok) return this.error(connId, verdict.error ?? "invalid action");
        game.state = applyAction(game.state, playerId, timedAction);
        const end = isGameOver(game.state);
        if (end.over) {
          game.status = "over";
          game.result = end;
        }
        await this.save(game, conns);
        return { out: this.broadcast(game, conns), wakeIn: null };
      }
      if (!game.seats.includes(playerId)) return this.error(connId, "spectators cannot reset");
      const enough = game.seats.length >= META.minPlayers;
      game.state = enough ? setup(game.seats) : null;
      game.status = enough ? "playing" : "waiting";
      game.result = null;
      await this.save(game, conns);
      return this.broadcast(game, conns);
    }
    /** Turn-based games schedule no timers; override for real-time loops. */
    async onWake() {
      return { wakeIn: null };
    }
    // ── fan-out ────────────────────────────────────────────────────────────
    /**
     * Send a handler's messages to their target sockets and apply any `wakeIn`.
     * Sockets are matched by the connId on their attachment, because after
     * hibernation `ctx.getWebSockets()` is the only handle we have on them.
     */
    async dispatch(res) {
      if (!res) return;
      const msgs = Array.isArray(res) ? res : res.out ?? [];
      const wakeIn = Array.isArray(res) ? void 0 : res.wakeIn;
      if (msgs.length) {
        const sockets = this.ctx.getWebSockets();
        const byId = /* @__PURE__ */ new Map();
        for (const s of sockets) {
          const id = this.connIdOf(s);
          if (id) byId.set(id, s);
        }
        for (const m of msgs) {
          if (!m) continue;
          const data = typeof m.data === "string" ? m.data : JSON.stringify(m.data);
          const targets = m.to === "*" ? sockets : Array.isArray(m.to) ? m.to.map((id) => byId.get(id)).filter((s) => Boolean(s)) : [byId.get(m.to)].filter((s) => Boolean(s));
          for (const t of targets) {
            try {
              t.send(data);
            } catch {
            }
          }
        }
      }
      if (wakeIn === null) await this.ctx.storage.deleteAlarm();
      else if (typeof wakeIn === "number") await this.ctx.storage.setAlarm(Date.now() + wakeIn);
    }
  };

  // app/src/worker.ts
  var WS_PREFIX = "/ws";
  var ROOM_RE = /^[A-Za-z0-9_-]{1,64}$/;
  var DEFAULT_ROOM = "main";
  var worker_default = {
    async fetch(request, env) {
      const url = new URL(request.url);
      if (url.pathname === "/api/leaderboard" && request.method === "GET") {
        const key = "__board_v2_bell" + (url.searchParams.get("qa") === "1" ? "_qa" : "");
        return env.ROOMS.get(env.ROOMS.idFromName(key)).fetch(new Request("https://internal/internal/board"));
      }
      for (const [prefix, endpoint] of [["/api/start/", "/start-run"], ["/api/submit/", "/submit"]]) if (url.pathname.startsWith(prefix)) {
        if (request.method !== "POST") return new Response("method not allowed", { status: 405 });
        if (request.headers.get("Origin") !== url.origin) return new Response("invalid origin", { status: 403 });
        const room = url.pathname.slice(prefix.length);
        if (!/^solo-v2-[a-f0-9-]{36}$/.test(room)) return new Response("invalid room", { status: 400 });
        if (Number(request.headers.get("Content-Length")) > 24e4) return new Response("too large", { status: 413 });
        const forwarded = new Request("https://internal" + endpoint, request);
        forwarded.headers.set("X-Game-QA", url.searchParams.get("qa") === "1" ? "1" : "0");
        forwarded.headers.set("X-Game-IP", request.headers.get("CF-Connecting-IP") || "unknown");
        return env.ROOMS.get(env.ROOMS.idFromName(room)).fetch(forwarded);
      }
      if (url.pathname === WS_PREFIX || url.pathname.startsWith(WS_PREFIX + "/")) {
        if (request.headers.get("Upgrade") !== "websocket") {
          return new Response("expected a websocket upgrade", { status: 426 });
        }
        const raw = url.pathname.slice(WS_PREFIX.length).replace(/^\/+/, "");
        const room = raw === "" ? DEFAULT_ROOM : raw;
        if (!ROOM_RE.test(room) || room.startsWith("__")) {
          return new Response("invalid room name", { status: 400 });
        }
        const id = env.ROOMS.idFromName(room);
        return env.ROOMS.get(id).fetch(request);
      }
      if (request.method === "GET" && request.headers.get("Accept")?.includes("text/html")) {
        return env.ASSETS.fetch(new Request(new URL("/", url), request));
      }
      return new Response("not found", { status: 404 });
    }
  };

  // app/pages/runtime.js
  (() => {
    const host = location.hostname;
    const params = new URLSearchParams(location.search);
    if (!(host.endsWith("github.io") || params.get("local") === "1")) return;
    const NativeWebSocket = globalThis.WebSocket;
    const NativeRequest2 = globalThis.Request;
    const nativeFetch = globalThis.fetch.bind(globalThis);
    const script = document.currentScript;
    const BASE = new URL("./", script && script.src || location.href);
    const basePath = BASE.pathname;
    const PREFIX = "hf-local:" + basePath + ":";
    const clone = (v) => v === void 0 ? void 0 : JSON.parse(JSON.stringify(v));
    class Storage {
      constructor(key, owner) {
        this.key = key;
        this.owner = owner;
        let data = null;
        try {
          data = JSON.parse(localStorage.getItem(key) || "null");
        } catch {
        }
        this.kv = data && data.kv || {};
        this.alarmAt = data && data.alarm || null;
        this.timer = null;
        if (this.alarmAt !== null) this.schedule();
      }
      save() {
        try {
          localStorage.setItem(this.key, JSON.stringify({ kv: this.kv, alarm: this.alarmAt }));
        } catch (err) {
          console.warn("Spielstand konnte nicht gespeichert werden", err);
        }
      }
      async get(key) {
        if (Array.isArray(key)) {
          const out = /* @__PURE__ */ new Map();
          for (const k of key) if (k in this.kv) out.set(k, clone(this.kv[k]));
          return out;
        }
        return clone(this.kv[key]);
      }
      async put(key, value) {
        if (typeof key === "object" && key !== null) {
          for (const [k, v] of Object.entries(key)) if (v !== void 0) this.kv[k] = clone(v);
        } else if (value !== void 0) {
          this.kv[key] = clone(value);
        }
        this.save();
      }
      async delete(key) {
        if (Array.isArray(key)) {
          let n = 0;
          for (const k of key) if (k in this.kv) {
            delete this.kv[k];
            n++;
          }
          this.save();
          return n;
        }
        const had = key in this.kv;
        delete this.kv[key];
        this.save();
        return had;
      }
      async deleteAll() {
        this.kv = {};
        this.save();
      }
      async list(options = {}) {
        let keys = Object.keys(this.kv).sort();
        if (options.prefix) keys = keys.filter((k) => k.startsWith(options.prefix));
        if (options.start) keys = keys.filter((k) => k >= options.start);
        if (options.startAfter) keys = keys.filter((k) => k > options.startAfter);
        if (options.end) keys = keys.filter((k) => k < options.end);
        if (options.reverse) keys.reverse();
        if (options.limit) keys = keys.slice(0, options.limit);
        return new Map(keys.map((k) => [k, clone(this.kv[k])]));
      }
      async transaction(fn) {
        return fn(this);
      }
      async sync() {
      }
      async getAlarm() {
        return this.alarmAt;
      }
      async setAlarm(at) {
        this.alarmAt = at instanceof Date ? at.getTime() : Number(at);
        this.save();
        this.schedule();
      }
      async deleteAlarm() {
        this.alarmAt = null;
        clearTimeout(this.timer);
        this.save();
      }
      schedule() {
        clearTimeout(this.timer);
        if (this.alarmAt === null) return;
        const due = this.alarmAt;
        this.timer = setTimeout(() => {
          if (this.alarmAt !== due) return;
          this.alarmAt = null;
          this.save();
          this.owner.run(async () => {
            if (this.owner.instance && typeof this.owner.instance.alarm === "function") {
              await this.owner.instance.alarm({ retryCount: 0, isRetry: false });
            }
          });
        }, Math.max(0, due - Date.now()));
      }
    }
    class Host {
      constructor(Klass, nsName, id) {
        this.queue = Promise.resolve();
        this.sockets = [];
        this.autoResponse = null;
        const host2 = this;
        const storage = new Storage(PREFIX + nsName + ":" + id.toString(), this);
        this.ctx = {
          id,
          storage,
          waitUntil() {
          },
          blockConcurrencyWhile: (fn) => fn(),
          acceptWebSocket(ws, tags = []) {
            ws._tags = tags;
            host2.sockets.push(ws);
            ws.onDeliver = (data) => {
              const auto = host2.autoResponse;
              if (auto && data === auto.request) {
                try {
                  ws.send(auto.response);
                } catch {
                }
                return;
              }
              host2.run(() => host2.instance.webSocketMessage && host2.instance.webSocketMessage(ws, data));
            };
            ws.onPeerClose = (code, reason) => {
              host2.sockets = host2.sockets.filter((s) => s !== ws);
              host2.run(() => host2.instance.webSocketClose && host2.instance.webSocketClose(ws, code, reason, true));
            };
          },
          getWebSockets(tag) {
            return host2.sockets.filter((s) => s.readyState === 1 && (!tag || (s._tags || []).includes(tag)));
          },
          getTags(ws) {
            return ws._tags || [];
          },
          setWebSocketAutoResponse(pair) {
            host2.autoResponse = pair || null;
          },
          getWebSocketAutoResponse() {
            return host2.autoResponse;
          },
          abort() {
          }
        };
        this.instance = new Klass(this.ctx, env);
      }
      run(fn) {
        const next = this.queue.then(fn);
        this.queue = next.catch((err) => console.error(err));
        return next;
      }
    }
    function makeNamespace(name, Klass) {
      const hosts = /* @__PURE__ */ new Map();
      const idFor = (key) => ({ name: key, toString: () => key, equals: (o) => o && o.toString() === key });
      const ns = {
        idFromName: (n) => idFor(String(n)),
        idFromString: (s) => idFor(String(s)),
        newUniqueId: () => idFor(crypto.randomUUID().replace(/-/g, "")),
        get(id) {
          const key = id.toString();
          if (!hosts.has(key)) hosts.set(key, new Host(Klass, name, id));
          const h = hosts.get(key);
          const stub = {
            id,
            name: id.name,
            fetch(input, init) {
              const req = input instanceof Request && !init ? input : new Request(input, init);
              return h.run(() => h.instance.fetch(req));
            }
          };
          return new Proxy(stub, {
            get(target, prop) {
              if (prop in target || typeof prop === "symbol") return target[prop];
              if (prop === "then") return void 0;
              return (...args) => h.run(() => h.instance[prop](...args));
            }
          });
        }
      };
      ns.getByName = (n) => ns.get(ns.idFromName(n));
      return ns;
    }
    const env = {
      HF_ENV: "prod",
      APP_SLUG: basePath.replace(/\//g, "") || "game",
      ASSETS: {
        fetch(input) {
          const u = new URL(typeof input === "string" ? input : input.url);
          return nativeFetch(new URL("." + u.pathname, BASE));
        }
      }
    };
    const classes = Object.values(worker_exports).filter(
      (v) => typeof v === "function" && v.prototype instanceof DurableObject
    );
    const roomClass = Room || classes[0];
    if (roomClass) env.ROOMS = makeNamespace("ROOMS", roomClass);
    for (const k of classes) {
      const n = k.name.toUpperCase();
      if (!env[n]) env[n] = makeNamespace(n, k);
    }
    const execCtx = { waitUntil() {
    }, passThroughOnException() {
    } };
    const def = worker_default;
    let entry = def;
    if (typeof def === "function") entry = new def(execCtx, env);
    const callWorker = (req) => typeof entry.fetch === "function" && entry.fetch.length >= 2 ? entry.fetch(req, env, execCtx) : entry.fetch(req, env, execCtx);
    function route(raw) {
      let u;
      try {
        u = new URL(raw, location.href);
      } catch {
        return null;
      }
      if (u.host !== location.host) return null;
      let p = u.pathname;
      if (p.startsWith(basePath)) p = "/" + p.slice(basePath.length);
      if (!/^\/(ws|api)(\/|$)/.test(p)) return null;
      return location.origin + p + u.search;
    }
    globalThis.fetch = async function(input, init) {
      const isReq = input instanceof NativeRequest2;
      const target = route(isReq ? input.url : String(input));
      if (!target) return nativeFetch(input, init);
      try {
        const method = String(init && init.method || (isReq ? input.method : "GET")).toUpperCase();
        const headers = new Headers(isReq ? input.headers : void 0);
        if (init && init.headers) new Headers(init.headers).forEach((v, k) => headers.set(k, v));
        let body = init && init.body !== void 0 ? init.body : void 0;
        if (body === void 0 && isReq && method !== "GET" && method !== "HEAD") body = await input.text();
        if (body instanceof Blob) body = await body.text();
        headers.set("Origin", location.origin);
        if (!headers.has("CF-Connecting-IP")) headers.set("CF-Connecting-IP", "127.0.0.1");
        const req = new Request(target, { method, headers, body });
        const res = await callWorker(req);
        return res || new Response("not found", { status: 404 });
      } catch (err) {
        console.error(err);
        return new Response(JSON.stringify({ error: "Lokaler Spielserver: Fehler" }), {
          status: 500,
          headers: { "content-type": "application/json" }
        });
      }
    };
    class LocalWebSocket {
      constructor(url, protocols) {
        const target = route(String(url).replace(/^ws(s?):/, "http$1:"));
        if (!target) return new NativeWebSocket(url, protocols);
        this.url = String(url);
        this.readyState = 0;
        this.protocol = "";
        this.extensions = "";
        this.bufferedAmount = 0;
        this.binaryType = "blob";
        this.onopen = this.onmessage = this.onclose = this.onerror = null;
        this._listeners = {};
        this._end = null;
        this._connect(target);
      }
      async _connect(target) {
        try {
          const res = await callWorker(new Request(target, { headers: { Upgrade: "websocket" } }));
          if (this.readyState === 3) return;
          if (!res || res.status !== 101 || !res.webSocket) throw new Error("upgrade refused");
          const end = res.webSocket;
          this._end = end;
          end.onDeliver = (data) => this._emit("message", { data });
          end.onPeerClose = (code, reason) => {
            this.readyState = 3;
            this._emit("close", { code, reason, wasClean: true });
          };
          this.readyState = 1;
          this._emit("open", {});
        } catch (err) {
          console.error(err);
          this.readyState = 3;
          this._emit("error", {});
          this._emit("close", { code: 1006, reason: "", wasClean: false });
        }
      }
      _emit(type, extra) {
        const event = Object.assign({ type, target: this, currentTarget: this }, extra);
        const handler = this["on" + type];
        if (typeof handler === "function") {
          try {
            handler.call(this, event);
          } catch (err) {
            console.error(err);
          }
        }
        for (const fn of this._listeners[type] || []) {
          try {
            typeof fn === "function" ? fn.call(this, event) : fn.handleEvent(event);
          } catch (err) {
            console.error(err);
          }
        }
      }
      addEventListener(type, fn, opts) {
        var _a;
        if (!fn) return;
        const once = opts && opts.once;
        const wrapped = once ? (e) => {
          this.removeEventListener(type, wrapped);
          typeof fn === "function" ? fn.call(this, e) : fn.handleEvent(e);
        } : fn;
        ((_a = this._listeners)[type] || (_a[type] = [])).push(wrapped);
      }
      removeEventListener(type, fn) {
        this._listeners[type] = (this._listeners[type] || []).filter((f) => f !== fn);
      }
      send(data) {
        if (this.readyState !== 1 || !this._end) return;
        if (typeof data !== "string") data = String(data);
        this._end.send(data);
      }
      close(code = 1e3, reason = "") {
        if (this.readyState === 3) return;
        this.readyState = 3;
        if (this._end) this._end.close(code, reason);
        setTimeout(() => this._emit("close", { code, reason, wasClean: true }), 0);
      }
    }
    for (const [k, v] of Object.entries({ CONNECTING: 0, OPEN: 1, CLOSING: 2, CLOSED: 3 })) {
      LocalWebSocket[k] = v;
      LocalWebSocket.prototype[k] = v;
    }
    globalThis.WebSocket = LocalWebSocket;
  })();
})();
