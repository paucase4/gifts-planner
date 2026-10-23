import { useLocalSearchParams } from 'expo-router';

import { GiftIdeaFormScreen } from '@/features/gifts/GiftIdeaFormScreen';

export default function NewGiftIdeaScreen() {
  const { id = '', occasionId } = useLocalSearchParams<{
    id: string;
    occasionId?: string;
  }>();

  return <GiftIdeaFormScreen personId={id} initialOccasionId={occasionId} />;
}
