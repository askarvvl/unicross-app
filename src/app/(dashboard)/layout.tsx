import Sidebar from '@/components/layout/Sidebar';
import Header from '@/components/layout/Header';
import OnboardingGate from '@/components/features/OnboardingGate';
import ChatBot from '@/components/features/ChatBot';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="relative min-h-screen bg-dark">
      <Sidebar />
      <div className="lg:pl-64">
        <Header />
        <main className="p-6">{children}</main>
      </div>
      <OnboardingGate />
      <ChatBot />
    </div>
  );
}
