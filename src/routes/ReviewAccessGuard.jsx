import { Navigate, useLocation, useParams } from 'react-router-dom';
import { useEffect, useState } from 'react';
import PageLoading from '../components/PageLoading';
import { getReviewRequest, isReviewRequestAccessible } from '../services/collaboration';

export default function ReviewAccessGuard({ children }) {
  const { reviewId } = useParams();
  const location = useLocation();
  const [reviewRequest, setReviewRequest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    async function validateAccess() {
      try {
        const token = new window.URLSearchParams(location.search).get('token');
        const request = await getReviewRequest(reviewId);
        setAllowed(isReviewRequestAccessible(request, token));
        setReviewRequest(request);
      } catch {
        setAllowed(false);
      } finally {
        setLoading(false);
      }
    }

    validateAccess();
  }, [location.search, reviewId]);

  if (loading) {
    return <PageLoading label="Checking Review Access..." />;
  }

  if (!allowed) {
    return <Navigate to="/unauthorized" replace />;
  }

  return children(reviewRequest);
}
