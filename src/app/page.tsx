import SkyHopperGame from "@/components/sky-hopper-game";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-4 md:p-8">
      <h1 className="text-5xl font-bold font-headline mb-4 text-primary">Sky Hopper</h1>
      <SkyHopperGame />
    </main>
  );
}
