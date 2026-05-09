import { SignIn } from "@clerk/nextjs";

export default function Page() {
  return (
    // Вот та самая "стильная обертка" с градиентами на фоне
    <div className="relative min-h-screen bg-white flex items-center justify-center p-4 overflow-hidden">
      
      {/* Декоративные пятна на фоне (имитация прибыли и убытка) */}
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-green-50 rounded-full blur-[120px] opacity-60" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-blue-50 rounded-full blur-[120px] opacity-60" />
      
      <div className="z-10 w-full max-w-md flex flex-col items-center">

        {/* --- ВОТ НАШЕ НОВОЕ ФОТО-КРУЖОЧЕК --- */}
          <div className="mb-6">
            <img 
              src="/logo.jpg" // Путь к файлу в папке public
              alt="SNG Academy Logo"
              className="w-20 h-20 rounded-full object-cover shadow-lg border-2 border-white" // w-20 h-20 - размер, rounded-full - кружок
            />
          </div>
        
        {/* Твой брендинг над формой входа */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">
            SNG Academy Journal
          </h1>
          <p className="text-gray-500 mt-2 font-medium">
            Analyze your trades, improve your edge.
          </p>
        </div>
        

        {/* Сама форма Clerk с подправленными цветами */}
        <SignIn 
          appearance={{
            variables: {
              colorPrimary: "#2563eb", // Синий как в твоем календаре
            },
            elements: {
              card: "shadow-2xl border border-gray-100 rounded-2xl",
              headerTitle: "text-gray-900",
              headerSubtitle: "text-gray-500",
              formButtonPrimary: "bg-blue-600 hover:bg-blue-700 transition-all py-3 text-sm",
              footerActionLink: "text-blue-600 hover:text-blue-700 font-semibold"
            }
          }}
        />

        {/* Маленький футер под формой */}
        <p className="mt-8 text-sm text-gray-400">
          © 2026 Trading Journal App
        </p>
      </div>
    </div>
  );
}