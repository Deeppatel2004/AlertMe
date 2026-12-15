import Logo from './Logo';

export default function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-linear-to-br from-indigo-50 via-white to-indigo-100 px-4 py-8 dark:from-gray-900 dark:via-gray-900 dark:to-gray-800">
      <div className="w-full max-w-md">
        <div className="mb-6 animate-fade-up text-center">
          <Logo size={64} className="mx-auto mb-3 animate-float shadow-lg" />
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{title}</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{subtitle}</p>
        </div>

        <div
          className="animate-fade-up rounded-2xl bg-white p-6 shadow-sm ring-1 ring-gray-200 dark:bg-gray-800 dark:ring-gray-700"
          style={{ animationDelay: '80ms' }}
        >
          {children}
        </div>

        <p
          className="mt-4 animate-fade-in text-center text-sm text-gray-500 dark:text-gray-400"
          style={{ animationDelay: '200ms' }}
        >
          {footer}
        </p>
      </div>
    </div>
  );
}