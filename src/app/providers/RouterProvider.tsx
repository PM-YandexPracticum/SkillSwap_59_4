import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { ProtectedRoute } from './ProtectedRoute'
import { lazy, Suspense } from 'react'
import { AppLayout } from '@/app/layouts/AppLayout'
import { ROUTES } from '@/shared/lib/constants'
import { Loader } from '@/shared/ui/Loader'

// Lazy-загрузка страниц — каждая страница грузится только при переходе на неё
const AboutPage = lazy(() => import('@/pages/AboutPage'))
const CatalogPage = lazy(() => import('@/pages/CatalogPage'))
const AllSkillsPage = lazy(() => import('@/pages/AllSkillsPage'))
const SkillPage = lazy(() => import('@/pages/SkillPage'))
const ProfilePage = lazy(() => import('@/pages/ProfilePage'))
const FavoritesPage = lazy(() => import('@/pages/FavoritesPage'))
const CreateSkillPage = lazy(() => import('@/pages/CreateSkillPage'))
const LoginPage = lazy(() => import('@/pages/LoginPage'))
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage'))
const RegistrationPage = lazy(() => import('@/pages/RegistrationPage'))
const Step1Account = lazy(() => import('@/features/registration/steps/Step1Account'))
const Step2Account = lazy(() => import('@/features/registration/steps/Step2Account'))
const Step3Account = lazy(() => import('@/features/registration/steps/Step3Account'))

export function AppRouter() {
  return (
    <BrowserRouter>
      <Suspense fallback={<Loader />}>
        <Routes>
          <Route element={<AppLayout />}>
            <Route path={ROUTES.ABOUT} element={<AboutPage />} />
            <Route path={ROUTES.HOME} element={<CatalogPage />} />
            <Route path={ROUTES.ALL_SKILLS} element={<AllSkillsPage />} />
            <Route path={ROUTES.SKILL} element={<SkillPage />} />
            <Route path={ROUTES.FAVORITES} element={<FavoritesPage />} />

            <Route element={<ProtectedRoute />}>
              <Route path={ROUTES.PROFILE} element={<ProfilePage />} />
              <Route path={ROUTES.CREATE} element={<CreateSkillPage />} />
            </Route>

            <Route path="*" element={<NotFoundPage />} />
          </Route>

          <Route path={ROUTES.LOGIN} element={<LoginPage />} />
          <Route path={ROUTES.REGISTER} element={<RegistrationPage />}>
            <Route index element={<Step1Account />} />
            <Route path="step-2" element={<Step2Account />} />
            <Route path="step-3" element={<Step3Account />} />
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}
