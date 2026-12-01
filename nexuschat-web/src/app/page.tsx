import BuscarAmigo from "@/app/components/amigos/buscarAmigo";
import ChatGeral from "@/app/components/chat/ChatGeral";

export default function Home() {
  return (
      <main className="flex min-h-screen items-center justify-center bg-[#15121f] p-6">
        <ChatGeral />
      </main>
  );
}