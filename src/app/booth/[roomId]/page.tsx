'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useParams } from 'next/navigation';
import type Peer from 'peerjs';
import type { DataConnection, MediaConnection } from 'peerjs';
import type {
  BoothScreen,
  FilterId,
  PairedPhoto,
  PeerMessage,
  StripCustomization,
} from '@/types/photobooth';
import { WaitingScreen } from '@/components/WaitingScreen';
import { PartnerJoinScreen } from '@/components/PartnerJoinScreen';
import { DualCameraBooth } from '@/components/DualCameraBooth';
import { StripStudio } from '@/components/StripStudio';
import { RevealScreen } from '@/components/RevealScreen';

const iceServers: RTCIceServer[] = [
  {
    urls: 'stun:stun.relay.metered.ca:80',
  },
  {
    urls: 'turn:global.relay.metered.ca:80',
    username: '24dae3158c4daed27d30b765',
    credential: 'DYWnO/4jysYmn2e4',
  },
  {
    urls: 'turn:global.relay.metered.ca:80?transport=tcp',
    username: '24dae3158c4daed27d30b765',
    credential: 'DYWnO/4jysYmn2e4',
  },
  {
    urls: 'turn:global.relay.metered.ca:443',
    username: '24dae3158c4daed27d30b765',
    credential: 'DYWnO/4jysYmn2e4',
  },
  {
    urls: 'turns:global.relay.metered.ca:443?transport=tcp',
    username: '24dae3158c4daed27d30b765',
    credential: 'DYWnO/4jysYmn2e4',
  },
];

const PEER_RTC_CONFIG = {
  iceServers,
  iceTransportPolicy: 'all' as RTCIceTransportPolicy,
  sdpSemantics: 'unified-plan',
} as RTCConfiguration;

function formatNowStamp(): string {
  const d = new Date();
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }) + ' • ' + d.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export default function BoothRoomPage() {
  const params = useParams<{ roomId: string }>();
  const roomId = params?.roomId ?? '';

  const [role, setRole] = useState<'host' | 'guest'>('guest');
  const [screen, setScreen] = useState<BoothScreen>('join');
  const [curtainsOpen, setCurtainsOpen] = useState(false);

  const [hostName, setHostName] = useState<string>('');
  const [guestName, setGuestName] = useState<string>('');
  const [hasJoined, setHasJoined] = useState(false);
  const [roomUrl, setRoomUrl] = useState<string>('');
  const [isJoining, setIsJoining] = useState(false);

  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const [connectionStatus, setConnectionStatus] = useState<
    'connected' | 'reconnecting' | 'disconnected'
  >('connected');
  const [connectionSlow, setConnectionSlow] = useState(false);
  const [retryTick, setRetryTick] = useState(0);

  const [activeFilter, setActiveFilter] = useState<FilterId>('fresh');
  const [sequenceStartAt, setSequenceStartAt] = useState<number | null>(null);
  const [isDeveloping, setIsDeveloping] = useState(false);
  const [pairedPhotos, setPairedPhotos] = useState<PairedPhoto[]>([]);

  const [customization, setCustomization] = useState<StripCustomization>(() => ({
    template: 'four-cut',
    filter: 'fresh',
    caption: '',
    city1: '',
    city2: '',
    dateTime: formatNowStamp(),
  }));

  const peerRef = useRef<Peer | null>(null);
  const dataConnRef = useRef<DataConnection | null>(null);
  const mediaConnRef = useRef<MediaConnection | null>(null);
  const pendingCallRef = useRef<MediaConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const cameraPromiseRef = useRef<Promise<MediaStream | null> | null>(null);
  const remotePeerIdRef = useRef<string | null>(null);
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);

  const hostNameRef = useRef(hostName);
  hostNameRef.current = hostName;
  const guestNameRef = useRef(guestName);
  guestNameRef.current = guestName;
  const hasJoinedRef = useRef(hasJoined);
  hasJoinedRef.current = hasJoined;
  const roleRef = useRef(role);
  roleRef.current = role;
  const activeFilterRef = useRef(activeFilter);
  activeFilterRef.current = activeFilter;

  const localShotsRef = useRef<Record<number, string>>({});
  const remoteShotsRef = useRef<Record<number, string>>({});
  const developTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const sendMessage = useCallback((msg: PeerMessage) => {
    const conn = dataConnRef.current;
    if (conn && conn.open) {
      conn.send(msg);
    }
  }, []);

  const wireMediaConnection = useCallback((call: MediaConnection) => {
    mediaConnRef.current = call;
    call.on('stream', (remote) => {
      setRemoteStream(remote);
      setConnectionSlow(false);
      const el = remoteVideoRef.current;
      if (el) {
        if (el.srcObject !== remote) {
          el.srcObject = remote;
        }
        el.play().catch(() => {});
      }
    });
  }, []);

  const requestCamera = useCallback(async (): Promise<MediaStream | null> => {
    if (localStreamRef.current) {
      return localStreamRef.current;
    }
    if (cameraPromiseRef.current) {
      return cameraPromiseRef.current;
    }
    const promise = (async () => {
      try {
        setCameraError(null);
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: 'user',
            width: { ideal: 1280 },
            height: { ideal: 960 },
          },
          audio: false,
        });
        localStreamRef.current = stream;
        setLocalStream(stream);

        // Answer any incoming WebRTC call that arrived before camera was ready
        if (pendingCallRef.current) {
          const call = pendingCallRef.current;
          pendingCallRef.current = null;
          call.answer(stream);
          wireMediaConnection(call);
        }

        return stream;
      } catch (err) {
        const msg =
          err instanceof DOMException && err.name === 'NotAllowedError'
            ? 'Please allow camera access in your browser settings (Safari / Chrome), then tap "Try camera again".'
            : 'Could not access your camera. Make sure no other app is using it and that you are on HTTPS.';
        setCameraError(msg);
        return null;
      } finally {
        cameraPromiseRef.current = null;
      }
    })();

    cameraPromiseRef.current = promise;
    return promise;
  }, [wireMediaConnection]);

  const tryFinalizeStrip = useCallback(() => {
    const localCount = Object.keys(localShotsRef.current).length;
    const remoteCount = Object.keys(remoteShotsRef.current).length;

    if (localCount === 4 && remoteCount === 4) {
      if (developTimeoutRef.current) {
        clearTimeout(developTimeoutRef.current);
        developTimeoutRef.current = null;
      }
      const pairs: PairedPhoto[] = [0, 1, 2, 3].map((idx) => ({
        shotIndex: idx,
        hostDataUrl:
          roleRef.current === 'host'
            ? localShotsRef.current[idx]
            : remoteShotsRef.current[idx],
        guestDataUrl:
          roleRef.current === 'guest'
            ? localShotsRef.current[idx]
            : remoteShotsRef.current[idx],
      }));
      setPairedPhotos(pairs);
      setIsDeveloping(false);
      setSequenceStartAt(null);
      setCustomization((prev) => ({
        ...prev,
        filter: activeFilterRef.current,
        dateTime: formatNowStamp(),
      }));
      setScreen('studio');
    }
  }, []);

  const handlePeerMessage = useCallback(
    (msg: PeerMessage) => {
      switch (msg.type) {
        case 'HOST_INFO':
          setHostName(msg.name);
          break;
        case 'GUEST_JOIN':
          setGuestName(msg.name);
          setConnectionStatus('connected');
          setCurtainsOpen(true);
          setScreen((prev) => (prev === 'waiting' ? 'camera' : prev));
          requestCamera();
          break;
        case 'FILTER_CHANGE':
          setActiveFilter(msg.filter);
          break;
        case 'START_SEQUENCE':
          localShotsRef.current = {};
          remoteShotsRef.current = {};
          setIsDeveloping(false);
          setSequenceStartAt(msg.startAt);
          break;
        case 'SHOT_CAPTURED':
          remoteShotsRef.current[msg.shotIndex] = msg.dataUrl;
          tryFinalizeStrip();
          break;
        case 'RETAKE_STRIP':
          localShotsRef.current = {};
          remoteShotsRef.current = {};
          setSequenceStartAt(null);
          setIsDeveloping(false);
          setScreen('camera');
          break;
        case 'PING':
          sendMessage({ type: 'PONG' });
          break;
        case 'PONG':
          setConnectionStatus('connected');
          break;
      }
    },
    [requestCamera, sendMessage, tryFinalizeStrip]
  );

  const wireDataConnection = useCallback(
    (conn: DataConnection) => {
      dataConnRef.current = conn;

      conn.on('open', async () => {
        setConnectionStatus('connected');
        setConnectionSlow(false);
        remotePeerIdRef.current = conn.peer;

        if (roleRef.current === 'host') {
          // Open curtains as soon as DataConnection opens (without waiting for video)
          setCurtainsOpen(true);
          if (hostNameRef.current) {
            conn.send({ type: 'HOST_INFO', name: hostNameRef.current } satisfies PeerMessage);
          }

          // Transition host from "Partner arrived!" to DualCameraBooth after 750ms
          setTimeout(() => {
            setScreen((prev) => (prev === 'waiting' ? 'camera' : prev));
          }, 750);

          // Wait until local MediaStream is ready, then place PeerJS media call
          const stream = await requestCamera();
          if (stream && peerRef.current && !peerRef.current.destroyed) {
            const call = peerRef.current.call(conn.peer, stream);
            if (call) {
              wireMediaConnection(call);
            }
          }
        } else if (hasJoinedRef.current && guestNameRef.current) {
          // Re-announce guest name on reconnect without ever returning to PartnerJoinScreen
          conn.send({ type: 'GUEST_JOIN', name: guestNameRef.current } satisfies PeerMessage);
        }
      });

      conn.on('data', (raw) => {
        if (raw && typeof raw === 'object' && 'type' in raw) {
          handlePeerMessage(raw as PeerMessage);
        }
      });

      conn.on('close', () => {
        setConnectionStatus('reconnecting');
      });

      conn.on('error', () => {
        setConnectionStatus('reconnecting');
      });
    },
    [handlePeerMessage, requestCamera, wireMediaConnection]
  );

  const wireDataConnectionRef = useRef(wireDataConnection);
  wireDataConnectionRef.current = wireDataConnection;
  const wireMediaConnectionRef = useRef(wireMediaConnection);
  wireMediaConnectionRef.current = wireMediaConnection;

  // Initialize role & PeerJS on mount (only depends on roomId so UI state never tears down PeerJS)
  useEffect(() => {
    if (!roomId) return;
    setRoomUrl(`${window.location.origin}/booth/${roomId}`);

    let detectedRole: 'host' | 'guest' = 'guest';
    let storedName = '';
    try {
      const raw = sessionStorage.getItem(`vp_session_${roomId}`);
      if (raw) {
        const parsed = JSON.parse(raw) as { role: 'host' | 'guest'; name: string };
        detectedRole = parsed.role;
        storedName = parsed.name;
      }
    } catch {
      // ignore
    }

    setRole(detectedRole);
    roleRef.current = detectedRole;

    if (detectedRole === 'host') {
      setHostName(storedName || 'Partner 1');
      hostNameRef.current = storedName || 'Partner 1';
      setScreen('waiting');
    } else {
      setScreen('join');
    }

    let destroyed = false;

    async function initPeer() {
      const { default: PeerClass } = await import('peerjs');
      if (destroyed) return;

      const peer =
        detectedRole === 'host'
          ? new PeerClass(roomId, { config: PEER_RTC_CONFIG })
          : new PeerClass({ config: PEER_RTC_CONFIG });

      peerRef.current = peer;

      peer.on('open', () => {
        if (destroyed) return;
        if (detectedRole === 'guest') {
          const conn = peer.connect(roomId, { reliable: true });
          wireDataConnectionRef.current(conn);
        }
      });

      peer.on('connection', (conn) => {
        wireDataConnectionRef.current(conn);
      });

      peer.on('call', (call) => {
        if (localStreamRef.current) {
          call.answer(localStreamRef.current);
          wireMediaConnectionRef.current(call);
        } else {
          // Never drop incoming call if local stream is still loading
          pendingCallRef.current = call;
        }
      });

      peer.on('disconnected', () => {
        setConnectionStatus('reconnecting');
        if (!peer.destroyed) {
          peer.reconnect();
        }
      });
    }

    initPeer();

    return () => {
      destroyed = true;
      if (developTimeoutRef.current) clearTimeout(developTimeoutRef.current);
      mediaConnRef.current?.close();
      dataConnRef.current?.close();
      peerRef.current?.destroy();
      localStreamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, [roomId]);

  // Show "Reconnecting..." / "Retry" if DataConnection or remote video takes > 10s
  useEffect(() => {
    const waitingForPartner =
      (screen === 'join' && !hostName) ||
      (screen === 'camera' && (!remoteStream || connectionStatus !== 'connected'));

    if (!waitingForPartner) {
      setConnectionSlow(false);
      return;
    }

    const timer = setTimeout(() => {
      setConnectionSlow(true);
    }, 10000);

    return () => clearTimeout(timer);
  }, [screen, hostName, remoteStream, connectionStatus, retryTick]);

  const handleRetryConnection = useCallback(() => {
    setConnectionSlow(false);
    if (!dataConnRef.current?.open) {
      setConnectionStatus('reconnecting');
    }
    setRetryTick((t) => t + 1);

    const peer = peerRef.current;
    if (!peer || peer.destroyed) return;

    if (peer.disconnected) {
      peer.reconnect();
    }

    if (roleRef.current === 'guest') {
      if (!dataConnRef.current || !dataConnRef.current.open) {
        const conn = peer.connect(roomId, { reliable: true });
        wireDataConnection(conn);
      }
      if (localStreamRef.current) {
        const call = peer.call(roomId, localStreamRef.current);
        if (call) wireMediaConnection(call);
      }
    } else if (remotePeerIdRef.current && localStreamRef.current) {
      const call = peer.call(remotePeerIdRef.current, localStreamRef.current);
      if (call) wireMediaConnection(call);
    }
  }, [roomId, wireDataConnection, wireMediaConnection]);

  // Guest clicks "Step inside"
  const handleGuestJoin = async (name: string) => {
    setIsJoining(true);
    setHasJoined(true);
    hasJoinedRef.current = true;
    setGuestName(name);
    guestNameRef.current = name;
    sendMessage({ type: 'GUEST_JOIN', name });

    const stream = await requestCamera();
    setScreen('camera');
    setIsJoining(false);

    if (
      stream &&
      !mediaConnRef.current &&
      peerRef.current &&
      !peerRef.current.destroyed
    ) {
      const call = peerRef.current.call(roomId, stream);
      if (call) wireMediaConnection(call);
    }
  };

  const handleSelectFilter = useCallback((filter: FilterId) => {
    setActiveFilter(filter);
    const conn = dataConnRef.current;
    if (conn && conn.open) {
      conn.send({ type: 'FILTER_CHANGE', filter } satisfies PeerMessage);
    }
  }, []);

  const handleTriggerStartSequence = () => {
    localShotsRef.current = {};
    remoteShotsRef.current = {};
    setIsDeveloping(false);
    const startAt = Date.now() + 350;
    setSequenceStartAt(startAt);
    sendMessage({ type: 'START_SEQUENCE', startAt });
  };

  const handleLocalShotCaptured = useCallback(
    (shotIndex: number, dataUrl: string) => {
      localShotsRef.current[shotIndex] = dataUrl;
      sendMessage({
        type: 'SHOT_CAPTURED',
        shotIndex,
        dataUrl,
        from: roleRef.current,
      });

      if (shotIndex === 3) {
        setIsDeveloping(true);
        // Safety fallback in case a remote frame packet was dropped on cellular
        developTimeoutRef.current = setTimeout(() => {
          const rv = remoteVideoRef.current;
          for (let i = 0; i < 4; i++) {
            if (!remoteShotsRef.current[i]) {
              const fallbackCanvas = document.createElement('canvas');
              const w = rv?.videoWidth || 720;
              const h = rv?.videoHeight || 960;
              fallbackCanvas.width = w;
              fallbackCanvas.height = h;
              const fctx = fallbackCanvas.getContext('2d');
              if (fctx && rv && rv.readyState >= 2) {
                fctx.drawImage(rv, 0, 0, w, h);
              } else if (fctx) {
                fctx.fillStyle = '#FFE8EC';
                fctx.fillRect(0, 0, w, h);
              }
              remoteShotsRef.current[i] = fallbackCanvas.toDataURL('image/jpeg', 0.85);
            }
          }
          tryFinalizeStrip();
        }, 4000);
      }

      tryFinalizeStrip();
    },
    [sendMessage, tryFinalizeStrip]
  );

  const handleTakeAnother = () => {
    localShotsRef.current = {};
    remoteShotsRef.current = {};
    setSequenceStartAt(null);
    setIsDeveloping(false);
    setScreen('camera');
    sendMessage({ type: 'RETAKE_STRIP' });
  };

  if (screen === 'waiting') {
    return (
      <WaitingScreen
        roomUrl={roomUrl}
        hostName={hostName}
        curtainsOpen={curtainsOpen}
      />
    );
  }

  if (screen === 'join' && !hasJoined) {
    return (
      <PartnerJoinScreen
        hostName={hostName || null}
        onJoin={handleGuestJoin}
        isJoining={isJoining}
        connectionSlow={connectionSlow}
        onRetryConnection={handleRetryConnection}
      />
    );
  }

  if (screen === 'camera') {
    return (
      <DualCameraBooth
        role={role}
        hostName={hostName}
        guestName={guestName}
        localStream={localStream}
        remoteStream={remoteStream}
        cameraError={cameraError}
        onRetryCamera={() => {
          localStreamRef.current = null;
          requestCamera();
        }}
        connectionStatus={connectionStatus}
        connectionSlow={connectionSlow}
        onRetryConnection={handleRetryConnection}
        onRemoteVideoReady={() => setConnectionSlow(false)}
        activeFilter={activeFilter}
        onSelectFilter={handleSelectFilter}
        sequenceStartAt={sequenceStartAt}
        onTriggerStartSequence={handleTriggerStartSequence}
        onLocalShotCaptured={handleLocalShotCaptured}
        isDeveloping={isDeveloping}
        localVideoRefOut={localVideoRef}
        remoteVideoRefOut={remoteVideoRef}
      />
    );
  }

  if (screen === 'studio') {
    return (
      <StripStudio
        photos={pairedPhotos}
        hostName={hostName}
        guestName={guestName}
        role={role}
        customization={customization}
        onChangeCustomization={setCustomization}
        onPrintTwoCopies={() => setScreen('reveal')}
      />
    );
  }

  return (
    <RevealScreen
      photos={pairedPhotos}
      customization={customization}
      hostName={hostName}
      guestName={guestName}
      role={role}
      onTakeAnother={handleTakeAnother}
    />
  );
}
