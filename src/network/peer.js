// Camada P2P sobre WebRTC DataChannel usando PeerJS.
// Mantém dois canais por conexão: "state" (sem retransmissão) e "events" (confiável).
// Independente de Three.js e preparado para suportar múltiplos clientes no futuro.

import Peer from 'peerjs';
import { NETWORK } from '../config.js';
import { CHANNELS, generateRoomCode, parseRoomCode } from './protocol.js';

export class PeerNetwork {
  constructor() {
    this.peer = null;
    this.isHost = false;
    this.roomCode = null;
    this.localPeerId = null;

    // Map<remotePeerId, { stateConn, eventsConn, ready }>
    this.connections = new Map();

    // Callbacks registrados pelo game.js
    this.onReady = null;
    this.onPeerConnected = null;
    this.onPeerDisconnected = null;
    this.onStateMessage = null;
    this.onEventMessage = null;
    this.onError = null;
  }

  createRoom(mode = 'democracy') {
    this.disconnect();
    this.isHost = true;
    this.roomCode = generateRoomCode(mode, NETWORK.CODE_LENGTH);
    const peerId = NETWORK.ROOM_PREFIX + this.roomCode;

    return new Promise((resolve, reject) => {
      let settled = false;
      this.peer = new Peer(peerId, {
        config: { iceServers: NETWORK.ICE_SERVERS },
      });

      this.peer.on('open', (id) => {
        this.localPeerId = id;
        if (!settled) {
          settled = true;
          resolve({ roomCode: this.roomCode, peerId: id, mode });
        }
        if (this.onReady) this.onReady({ isHost: true, roomCode: this.roomCode, peerId: id });
      });

      this.peer.on('connection', (conn) => {
        this._registerConnection(conn);
      });

      this.peer.on('error', (err) => {
        if (!settled) {
          settled = true;
          reject(err);
        }
        if (this.onError) this.onError(err);
      });
    });
  }

  async joinRoom(rawCode) {
    const { code, mode } = parseRoomCode(rawCode, NETWORK.CODE_LENGTH);
    this.disconnect();
    this.isHost = false;
    this.roomCode = code;
    const hostPeerId = NETWORK.ROOM_PREFIX + this.roomCode;

    return new Promise((resolve, reject) => {
      let settled = false;
      this.peer = new Peer(undefined, {
        config: { iceServers: NETWORK.ICE_SERVERS },
      });

      this.peer.on('open', (id) => {
        this.localPeerId = id;

        // Abre os dois canais dedicados para o host:
        // 1) state: sem retransmissão e sem ordenação obrigatória (UDP-like)
        const stateConn = this.peer.connect(hostPeerId, {
          label: CHANNELS.STATE,
          reliable: false,
          serialization: 'json',
        });

        // 2) events: confiável e ordenado para eventos críticos de combate
        const eventsConn = this.peer.connect(hostPeerId, {
          label: CHANNELS.EVENTS,
          reliable: true,
          serialization: 'json',
        });

        this._registerConnection(stateConn);
        this._registerConnection(eventsConn);

        const timeout = setTimeout(() => {
          if (!settled) {
            settled = true;
            reject(new Error('Tempo esgotado ao conectar na sala. Verifique o código ou a rede (NAT/TURN).'));
          }
        }, 12000);

        const prevOnPeerConnected = this.onPeerConnected;
        this.onPeerConnected = (remoteId) => {
          clearTimeout(timeout);
          this.onPeerConnected = prevOnPeerConnected;
          if (!settled) {
            settled = true;
          resolve({ roomCode: this.roomCode, peerId: id, hostPeerId: remoteId, mode });
          }
          if (prevOnPeerConnected) prevOnPeerConnected(remoteId);
        };
      });

      this.peer.on('error', (err) => {
        if (!settled) {
          settled = true;
          reject(err);
        }
        if (this.onError) this.onError(err);
      });
    });
  }

  _registerConnection(conn) {
    const remoteId = conn.peer;
    if (!this.connections.has(remoteId)) {
      this.connections.set(remoteId, {
        stateConn: null,
        eventsConn: null,
        ready: false,
      });
    }

    const entry = this.connections.get(remoteId);
    const isState = conn.label === CHANNELS.STATE;

    if (isState) {
      entry.stateConn = conn;
    } else {
      entry.eventsConn = conn;
    }

    conn.on('open', () => {
      if (entry.stateConn?.open && entry.eventsConn?.open && !entry.ready) {
        entry.ready = true;
        if (this.onPeerConnected) this.onPeerConnected(remoteId);
      }
    });

    conn.on('data', (data) => {
      if (isState) {
        if (this.onStateMessage) this.onStateMessage(remoteId, data);
      } else {
        if (this.onEventMessage) this.onEventMessage(remoteId, data);
      }
    });

    const handleClose = () => {
      if (!this.connections.has(remoteId)) return;
      const wasReady = entry.ready;
      this.connections.delete(remoteId);
      try { entry.stateConn?.close(); } catch (_) {}
      try { entry.eventsConn?.close(); } catch (_) {}
      if (wasReady && this.onPeerDisconnected) {
        this.onPeerDisconnected(remoteId);
      }
    };

    conn.on('close', handleClose);
    conn.on('error', (err) => {
      if (this.onError) this.onError(err);
    });
  }

  sendState(targetPeerId, message) {
    const entry = this.connections.get(targetPeerId);
    if (entry?.stateConn?.open) {
      entry.stateConn.send(message);
    }
  }

  sendEvent(targetPeerId, message) {
    const entry = this.connections.get(targetPeerId);
    if (entry?.eventsConn?.open) {
      entry.eventsConn.send(message);
    }
  }

  broadcastState(message, excludePeerId = null) {
    for (const [peerId, entry] of this.connections.entries()) {
      if (peerId !== excludePeerId && entry.stateConn?.open) {
        entry.stateConn.send(message);
      }
    }
  }

  broadcastEvent(message, excludePeerId = null) {
    for (const [peerId, entry] of this.connections.entries()) {
      if (peerId !== excludePeerId && entry.eventsConn?.open) {
        entry.eventsConn.send(message);
      }
    }
  }

  hasConnectedPeers() {
    for (const entry of this.connections.values()) {
      if (entry.ready) return true;
    }
    return false;
  }

  disconnect() {
    for (const entry of this.connections.values()) {
      try { entry.stateConn?.close(); } catch (_) {}
      try { entry.eventsConn?.close(); } catch (_) {}
    }
    this.connections.clear();
    if (this.peer) {
      try { this.peer.destroy(); } catch (_) {}
      this.peer = null;
    }
    this.roomCode = null;
    this.localPeerId = null;
  }
}
