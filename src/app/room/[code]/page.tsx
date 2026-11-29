import { GameRoomClient } from '@/components/game/GameRoomClient';

interface RoomPageProps {
  params: {
    code: string;
  };
}

export default function RoomPage({ params }: RoomPageProps) {
  return <GameRoomClient code={params.code} />;
}
