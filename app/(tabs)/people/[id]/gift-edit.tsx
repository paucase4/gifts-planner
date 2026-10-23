import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';

import { FeedbackState } from '@/components/ui/FeedbackState';
import { Screen } from '@/components/ui/Screen';
import { useAuth } from '@/features/auth/AuthProvider';
import { GiftIdeaFormScreen } from '@/features/gifts/GiftIdeaFormScreen';
import { listPersonGiftIdeas } from '@/features/gifts/gifts-service';
import { queryKeys } from '@/features/query/query-keys';

export default function EditGiftIdeaScreen() {
  const { id = '', giftId = '' } = useLocalSearchParams<{
    id: string;
    giftId: string;
  }>();
  const { session } = useAuth();
  const userId = session?.user.id ?? '';
  const giftsQuery = useQuery({
    queryKey: queryKeys.gifts(userId, id),
    queryFn: () => listPersonGiftIdeas(id),
    enabled: Boolean(userId && id),
  });

  if (giftsQuery.isPending) {
    return (
      <Screen>
        <FeedbackState kind="loading" title="Carregant idea…" />
      </Screen>
    );
  }
  const giftIdea = giftsQuery.data?.find((gift) => gift.id === giftId);
  if (giftsQuery.isError || !giftIdea) {
    return (
      <Screen>
        <FeedbackState
          kind="error"
          title="No s’ha pogut trobar la idea"
          message={giftsQuery.error?.message}
        />
      </Screen>
    );
  }

  return <GiftIdeaFormScreen personId={id} giftIdea={giftIdea} />;
}
