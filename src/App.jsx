import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import AppShell from './components/AppShell.jsx';
import PageLoading from './components/PageLoading.jsx';
import ProtectedRoute from './routes/ProtectedRoute.jsx';
import ReviewAccessGuard from './routes/ReviewAccessGuard.jsx';

const Dashboard = lazy(() => import('./pages/Dashboard.jsx'));
const LandingPage = lazy(() => import('./pages/LandingPage.jsx'));
const CreatePortfolio = lazy(() => import('./pages/CreatePortfolio.jsx'));
const PortfolioSetup = lazy(() => import('./pages/PortfolioSetup.jsx'));
const PortfolioGenerate = lazy(() => import('./pages/PortfolioGenerate.jsx'));
const PortfolioPreviewPage = lazy(() => import('./pages/PortfolioPreviewPage.jsx'));
const MyPortfolios = lazy(() => import('./pages/MyPortfolios.jsx'));
const PortfolioDetails = lazy(() => import('./pages/PortfolioDetails.jsx'));
const PublicPortfolio = lazy(() => import('./pages/PublicPortfolio.jsx'));
const RecruiterPortal = lazy(() => import('./pages/RecruiterPortal.jsx'));
const Collaboration = lazy(() => import('./pages/Collaboration.jsx'));
const PortfolioReviewPage = lazy(() => import('./pages/PortfolioReviewPage.jsx'));
const Profile = lazy(() => import('./pages/Profile.jsx'));
const NotFound = lazy(() => import('./pages/NotFound.jsx'));
const Unauthorized = lazy(() => import('./pages/Unauthorized.jsx'));
const ServerError = lazy(() => import('./pages/ServerError.jsx'));

export default function App() {
  return (
    <AppShell>
      <Suspense fallback={<PageLoading label="Loading ProfileCraft AI..." />}>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/unauthorized" element={<Unauthorized />} />
          <Route path="/server-error" element={<ServerError />} />
          <Route path="/p/:portfolioId" element={<PublicPortfolio />} />
          <Route path="/recruiter" element={<RecruiterPortal />} />
          <Route
            path="/review/:reviewId"
            element={
              <ReviewAccessGuard>
                {(reviewRequest) => <PortfolioReviewPage reviewRequest={reviewRequest} />}
              </ReviewAccessGuard>
            }
          />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/my-portfolios"
            element={
              <ProtectedRoute>
                <MyPortfolios />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            }
          />
          <Route
            path="/collaboration"
            element={
              <ProtectedRoute>
                <Collaboration />
              </ProtectedRoute>
            }
          />
          <Route
            path="/portfolio/create"
            element={
              <ProtectedRoute>
                <CreatePortfolio />
              </ProtectedRoute>
            }
          />
          <Route
            path="/portfolio/setup"
            element={
              <ProtectedRoute>
                <PortfolioSetup />
              </ProtectedRoute>
            }
          />
          <Route
            path="/portfolio/generate"
            element={
              <ProtectedRoute>
                <PortfolioGenerate />
              </ProtectedRoute>
            }
          />
          <Route
            path="/portfolio/preview/:portfolioId"
            element={
              <ProtectedRoute>
                <PortfolioPreviewPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/portfolio/:portfolioId"
            element={
              <ProtectedRoute>
                <PortfolioDetails />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </AppShell>
  );
}
