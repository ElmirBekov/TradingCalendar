import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server'

// Указываем, какие страницы доступны без логина (наши будущие страницы входа и регистрации)
const isPublicRoute = createRouteMatcher(['/sign-in(.*)', '/sign-up(.*)'])

export default clerkMiddleware(async (auth, request) => {
  if (!isPublicRoute(request)) {
    await auth.protect()
  }
})

export const config = {
  matcher: [
    // Пропускаем внутренние файлы Next.js и статику (картинки, шрифты)
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    // Обязательно проверяем API роуты
    '/(api|trpc)(.*)',
  ],
}