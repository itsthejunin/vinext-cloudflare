import { DashboardStats } from "./dashboard-stats";

export default function Dashboard() {
  return (
    <div className="min-h-screen bg-gray-950 text-white">
      <header className="border-b border-gray-800 p-6">
        <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent">
          Content Hub
        </h1>
        <p className="text-gray-400 mt-1">Cloudflare Services Dashboard</p>
      </header>

      <main className="p-6 max-w-6xl mx-auto">
        <DashboardStats />

        <section className="mt-12">
          <h2 className="text-2xl font-bold mb-4">How it works</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-gray-400">
            <div className="bg-gray-900 rounded-lg p-4 border border-gray-800">
              <h3 className="text-white font-semibold mb-2">1. Create a Post</h3>
              <p>Posts salvos em D1, enviados para fila de processamento.</p>
            </div>
            <div className="bg-gray-900 rounded-lg p-4 border border-gray-800">
              <h3 className="text-white font-semibold mb-2">2. AI Processing</h3>
              <p>Workflow gera resumo com Workers AI, sugere tags, atualiza KV.</p>
            </div>
            <div className="bg-gray-900 rounded-lg p-4 border border-gray-800">
              <h3 className="text-white font-semibold mb-2">3. Edge Delivery</h3>
              <p>Posts cacheados em KV para entrega rápida na edge.</p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
