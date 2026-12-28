import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { api } from '../../shared/services/api';
import { StarRating } from '../../shared/components/StarRating';
import { Button } from '../../shared/components/Button';
import { LoadingSpinner } from '../../shared/components/LoadingSpinner';
import { formatDateTime } from '../../shared/utils/formatTime';
import { Title, Empty, card } from './parts';

export function ReviewsAdmin() {
  const { data: reviews, error } = useQuery({ queryKey: ['manage', 'reviews'], queryFn: () => api('/manage/reviews').then((d) => d.reviews), staleTime: 0 });
  if (error) return <Empty title="Could not load reviews" text={error.message} />;
  if (!reviews) return <div className="flex justify-center py-16"><LoadingSpinner size="lg" /></div>;
  return (
    <div className="space-y-4">
      <Title note="Your reply appears under the review.">Reviews</Title>
      {!reviews.length && <Empty title="No reviews yet" text="Customers can review a kitchen after ordering from it." />}
      {reviews.map((r) => <Review key={r.id} review={r} />)}
    </div>
  );
}

function Review({ review }) {
  const client = useQueryClient();
  const [reply, setReply] = useState(review.reply);
  const send = useMutation({
    mutationFn: () => api(`/manage/reviews/${review.id}/reply`, { method: 'POST', body: { reply } }),
    onSuccess: () => { toast.success('Reply posted'); client.invalidateQueries({ queryKey: ['manage', 'reviews'] }); },
    onError: (e) => toast.error(e.message),
  });
  return (
    <article className="rise rounded-2xl border p-4" style={card}>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <StarRating rating={review.rating} size="sm" />
        <strong>{review.userName}</strong>
        <span style={{ color: 'var(--color-text-secondary)' }}>{review.restaurant} · {formatDateTime(review.createdAt)}</span>
      </div>
      <p className="text-sm mt-2">{review.comment}</p>
      <form className="mt-3 flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); send.mutate(); }}>
        <input className="admin-input flex-1 min-w-48" value={reply} onChange={(e) => setReply(e.target.value.slice(0, 400))} placeholder="Write a reply" aria-label={`Reply to ${review.userName}`} />
        <Button type="submit" size="sm" loading={send.isPending} disabled={reply.trim().length < 2}>{review.reply ? 'Update reply' : 'Reply'}</Button>
      </form>
    </article>
  );
}
