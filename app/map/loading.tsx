import Header from "../_components/header/Header";
import AppLoadingScreen from "../_components/ui/AppLoadingScreen";

export default function Loading() {
  return (
    <div className="flex flex-col h-[100dvh] w-full bg-background text-foreground p-3.5 sm:p-5 gap-3.5 sm:gap-4 pt-4 sm:pt-6 pb-4 sm:pb-5">
      <Header activeView="map" />
      <main className="relative flex-1" aria-busy="true">
        <AppLoadingScreen isLoading />
      </main>
    </div>
  );
}
