export default function AuthLayout({ children }: { children: React.ReactNode }) {
    return (
        <div className="flex min-h-screen w-full flex-col bg-fundo p-6 text-texto sm:p-8">
            <header>
                <span className="font-titulo text-2xl font-semibold">Kova</span>
            </header>
            <main className="flex flex-1 items-center justify-center py-8">{children}</main>
        </div>
    );
}
