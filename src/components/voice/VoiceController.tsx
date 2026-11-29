'use client';

import { useEffect, useState } from 'react';
import {
  LiveKitRoom,
  RoomAudioRenderer,
  useLocalParticipant,
  useParticipants,
} from '@livekit/components-react';
import { Mic, MicOff, Radio, VolumeX } from 'lucide-react';
import type { GameStatus } from '@/types/game';
import { cn } from '@/lib/utils';

interface VoiceControllerProps {
  roomCode: string;
  username: string;
  sessionToken: string;
  isAlive: boolean;
  gameStatus: GameStatus;
  onSpeakingChange: (speakingNames: Set<string>) => void;
}

interface InnerVoiceControlsProps {
  isAlive: boolean;
  gameStatus: GameStatus;
  canPublishFromToken: boolean;
  onSpeakingChange: (speakingNames: Set<string>) => void;
}

function InnerVoiceControls({
  isAlive,
  gameStatus,
  canPublishFromToken,
  onSpeakingChange,
}: InnerVoiceControlsProps) {
  const participants = useParticipants();
  const { localParticipant, isMicrophoneEnabled } = useLocalParticipant();
  const [toggling, setToggling] = useState(false);

  const canSpeak = isAlive && canPublishFromToken;

  useEffect(() => {
    const speaking = new Set<string>();
    for (const p of participants) {
      if (p.isSpeaking && p.name) {
        speaking.add(p.name);
      }
    }
    onSpeakingChange(speaking);
  }, [participants, onSpeakingChange]);

  useEffect(() => {
    if (!canSpeak && isMicrophoneEnabled && localParticipant) {
      void localParticipant.setMicrophoneEnabled(false);
    }
  }, [canSpeak, isMicrophoneEnabled, localParticipant]);

  const toggleMic = async () => {
    if (!canSpeak || !localParticipant || toggling) return;
    setToggling(true);
    try {
      await localParticipant.setMicrophoneEnabled(!isMicrophoneEnabled);
    } finally {
      setToggling(false);
    }
  };

  return (
    <div className="flex items-center gap-3">
      <div className="hidden items-center gap-1.5 text-xs font-medium text-slate-600 sm:flex">
        <Radio className="h-3.5 w-3.5 text-emerald-500" />
        <span>
          {canSpeak
            ? gameStatus === 'discussion' || gameStatus === 'voting'
              ? 'Эфир открыт'
              : 'Голос подключён'
            : 'Наблюдатель (без микрофона)'}
        </span>
      </div>

      <button
        type="button"
        onClick={toggleMic}
        disabled={!canSpeak || toggling}
        className={cn(
          'flex items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-semibold transition-all',
          !canSpeak
            ? 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400'
            : isMicrophoneEnabled
              ? 'border-emerald-300 bg-emerald-50 text-emerald-700 shadow-sm hover:bg-emerald-100'
              : 'border-red-200 bg-red-50 text-red-700 hover:bg-red-100'
        )}
      >
        {!canSpeak ? (
          <>
            <VolumeX className="h-4 w-4" />
            <span>Только слушать</span>
          </>
        ) : isMicrophoneEnabled ? (
          <>
            <Mic className="h-4 w-4 animate-pulse" />
            <span>Микрофон вкл</span>
          </>
        ) : (
          <>
            <MicOff className="h-4 w-4" />
            <span>Микрофон выкл</span>
          </>
        )}
      </button>
    </div>
  );
}

export function VoiceController({
  roomCode,
  username,
  sessionToken,
  isAlive,
  gameStatus,
  onSpeakingChange,
}: VoiceControllerProps) {
  const [token, setToken] = useState<string | null>(null);
  const [canPublish, setCanPublish] = useState<boolean>(true);
  const [voiceError, setVoiceError] = useState<string | null>(null);

  const livekitUrl = process.env.NEXT_PUBLIC_LIVEKIT_URL;

  useEffect(() => {
    if (!livekitUrl) {
      setVoiceError('LiveKit URL не задан');
      return;
    }

    let cancelled = false;
    const fetchToken = async () => {
      try {
        const res = await fetch('/api/livekit/token', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            roomId: roomCode,
            username,
            sessionToken,
          }),
        });
        const data = (await res.json()) as {
          token?: string;
          canPublish?: boolean;
          error?: string;
        };

        if (!cancelled) {
          if (res.ok && data.token) {
            setToken(data.token);
            setCanPublish(data.canPublish ?? isAlive);
            setVoiceError(null);
          } else {
            setVoiceError(data.error ?? 'Голосовой чат не настроен');
          }
        }
      } catch {
        if (!cancelled) {
          setVoiceError('Нет связи с голосовым сервером');
        }
      }
    };

    void fetchToken();
    return () => {
      cancelled = true;
    };
  }, [roomCode, username, sessionToken, isAlive, livekitUrl]);

  if (!livekitUrl || voiceError || !token) {
    return (
      <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-100 px-3 py-2 text-xs font-medium text-slate-500">
        <MicOff className="h-4 w-4 text-slate-400" />
        <span>{voiceError ?? 'Подключение голоса...'}</span>
      </div>
    );
  }

  return (
    <LiveKitRoom
      token={token}
      serverUrl={livekitUrl}
      connect={true}
      audio={isAlive && canPublish}
      video={false}
      className="flex items-center"
    >
      <RoomAudioRenderer />
      <InnerVoiceControls
        isAlive={isAlive}
        gameStatus={gameStatus}
        canPublishFromToken={canPublish}
        onSpeakingChange={onSpeakingChange}
      />
    </LiveKitRoom>
  );
}
