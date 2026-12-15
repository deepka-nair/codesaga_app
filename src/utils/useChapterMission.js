import useStore from '../store/useStore';
import { assignChapterMission } from '../services/worldPractice';

export default function useChapterMission(world, chapter, index) {
  const level = useStore(state => state.worldDifficulties[world]);
  const identity = useStore(state => state.user?.email || state.user?.id);
  const original = chapter.missions[index] || chapter.missions[0];
  return assignChapterMission(world, level, identity, original, chapter.id);
}
