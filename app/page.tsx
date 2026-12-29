import { ClassicsScene } from "@/components/classics-scene";

// This page is the same for everyone, so the host can keep it ready and send it
// straight away. Reading the address or cookies here would make it slower.
export default function Home() {
  return (
    <main>
      <ClassicsScene />
    </main>
  );
}
