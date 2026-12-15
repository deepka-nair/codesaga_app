import useStore from '../store/useStore';
import { assignChapterMission } from '../services/worldPractice';

export default function useChapterMission(world, chapter, index) {
  const level = useStore(state => state.worldDifficulties[world]);
  const guest = useStore(state => state.isGuest);
  const guestId = useStore(state => state.user?.id);
  const original = chapter.missions[index] || chapter.missions[0];
  const assignment = useStore(state => state.worldPlans[world]?.questions[original.id]);
  if (guest) return assignChapterMission(world, level, guestId, original, chapter.id);
  if (!assignment) return original;
  return { ...original, ...assignment, conceptExplanation: undefined };
}
